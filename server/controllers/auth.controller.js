import crypto from 'crypto';
import User from '../models/User.js';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { signToken, setAuthCookie, clearAuthCookie } from '../utils/token.js';
import { sendPasswordResetEmail } from '../services/email.service.js';
import bcrypt from 'bcryptjs';

const startSession = (res, user) => setAuthCookie(res, signToken(user._id, user.sessionVersion));

// Used so a login attempt for an unknown email still performs one bcrypt comparison
const DUMMY_HASH = bcrypt.hashSync('devverse-timing-guard', 12);

export const register = asyncHandler(async (req, res) => {
  const { name, username, email, password } = req.body;

  if (await User.exists({ email })) throw new ApiError(409, 'An account with that email already exists');
  if (await User.exists({ username })) throw new ApiError(409, 'That username is already taken');

  // role is never read from the request: everyone registers as a normal user
  const user = await User.create({ name, username, email, password });
  startSession(res, user);
  sendSuccess(res, { user }, 201);
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+password');

  // Always run exactly one bcrypt comparison, so response time doesn't reveal whether the email exists
  const passwordOk = await bcrypt.compare(password, user ? user.password : DUMMY_HASH);

  // Same message for unknown email and wrong password
  if (!user || !passwordOk) throw ApiError.unauthorized('Invalid email or password');
  if (user.status === 'suspended') throw ApiError.forbidden('Your account has been suspended');

  startSession(res, user);
  sendSuccess(res, { user });
});

export const logout = asyncHandler(async (req, res) => {
  clearAuthCookie(res);
  sendSuccess(res, { message: 'Logged out' });
});

export const getMe = asyncHandler(async (req, res) => {
  sendSuccess(res, { user: req.user });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const genericReply = { message: 'If an account exists for that email, a reset link has been sent.' };
  if (!env.email.resendApiKey || !env.email.from) throw new ApiError(503, 'Email delivery unavailable');
  const user = await User.findOne({ email: req.body.email, status: 'active' }).select('+password');
  if (user) {
    const rawToken = user.createPasswordResetToken();
    const reserved = await User.updateOne(
      { _id: user._id, password: user.password },
      {
        $set: {
          resetPasswordToken: user.resetPasswordToken,
          resetPasswordExpires: user.resetPasswordExpires,
        },
      },
    );
    if (reserved.modifiedCount)
      void sendPasswordResetEmail({ to: user.email, resetUrl: env.clientUrl + '/reset-password/' + rawToken })
        .catch(async () => {
          console.error('Password reset delivery failed');
          await User.updateOne(
            { _id: user._id, resetPasswordToken: user.resetPasswordToken },
            { $unset: { resetPasswordToken: 1, resetPasswordExpires: 1 } },
          );
        })
        .catch(() => console.error('Reset cleanup failed'));
  }
  sendSuccess(res, genericReply);
});

export const resetPassword = asyncHandler(async (req, res) => {
  const hashed = crypto.createHash('sha256').update(req.body.token).digest('hex');
  const match = { resetPasswordToken: hashed, resetPasswordExpires: { $gt: new Date() } };
  await replacePassword(match, req.body.password);
  sendSuccess(res, { message: 'Password updated. You can now log in.' });
});

export async function replacePassword(match, password) {
  const hash = await bcrypt.hash(password, 12);
  if (match.resetPasswordExpires) match.resetPasswordExpires.$gt = new Date();
  if (match['otp.expires']) match['otp.expires'].$gt = new Date();
  const user = await User.findOneAndUpdate(
    { ...match, status: 'active' },
    {
      $set: { password: hash, passwordChangedAt: new Date() },
      $inc: { sessionVersion: 1 },
      $unset: { resetPasswordToken: 1, resetPasswordExpires: 1, otp: 1 },
    },
    { returnDocument: 'after' },
  );
  if (!user) throw ApiError.badRequest('Invalid or expired recovery request');
  return user;
}

export const changePassword = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('+password');
  if (!user || !(await user.comparePassword(req.body.currentPassword))) {
    throw ApiError.badRequest('Current password is incorrect');
  }
  const updated = await replacePassword({ _id: user._id, password: user.password }, req.body.newPassword);
  startSession(res, updated);
  sendSuccess(res, { message: 'Password changed' });
});
