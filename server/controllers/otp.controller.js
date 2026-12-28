import crypto from 'node:crypto';
import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { deliver, matches } from '../services/otp.service.js';
import { replacePassword } from './auth.controller.js';

async function issue(user, purpose, channel, address) {
  const id = crypto.randomUUID();
  const otp = {
    id,
    purpose,
    channel,
    attempts: 0,
    expires: new Date(Date.now() + 300000),
    ...(purpose === 'enroll' && { phone: address }),
  };
  const reserved = await User.updateOne(
    {
      _id: user._id,
      status: 'active',
      password: user.password,
      $or: [
        { 'otp.expires': { $exists: false } },
        { 'otp.channel': { $ne: channel } },
        { 'otp.expires': { $lte: new Date(Date.now() + 240000) } },
      ],
    },
    { $set: { otp } },
  );
  if (!reserved.modifiedCount) return false;
  try {
    const proof = await deliver(id, channel, address);
    await User.updateOne({ _id: user._id, 'otp.id': id }, { $set: { otp: { ...otp, ...proof } } });
    return true;
  } catch {
    await User.updateOne({ _id: user._id, 'otp.id': id }, { $unset: { otp: 1 } });
    throw new ApiError(503, 'Code delivery unavailable');
  }
}

export const requestCode = asyncHandler(async (req, res) => {
  const { email, channel } = req.body;
  if (
    channel === 'sms'
      ? !process.env.TWOFACTOR_API_KEY
      : !(process.env.RESEND_API_KEY && process.env.EMAIL_FROM)
  )
    throw new ApiError(503, 'This recovery method is unavailable');
  const user = await User.findOne({ email, status: 'active' }).select('+password +recoveryPhone');
  const address = channel === 'sms' ? user?.recoveryPhone : user?.email;
  if (address)
    void issue(user, 'reset', channel, address).catch(() => console.error('Recovery delivery failed'));
  sendSuccess(res, { message: 'If eligible, you will receive a code shortly.' }, 202);
});

export const enroll = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('+password');
  if (!user || !(await user.comparePassword(req.body.currentPassword)))
    throw ApiError.badRequest('Check your password');
  if (!(await issue(user, 'enroll', 'sms', req.body.phone)))
    throw new ApiError(429, 'Wait one minute before requesting another code');
  sendSuccess(res, { message: 'Check your phone for the verification code.' });
});

async function verify(filter, purpose, code) {
  const invalid = ApiError.badRequest('Code invalid or expired. Request a new code after five attempts.');
  const user = await User.findOneAndUpdate(
    {
      ...filter,
      status: 'active',
      'otp.purpose': purpose,
      'otp.expires': { $gt: new Date() },
      'otp.attempts': { $lt: 5 },
      $or: [{ 'otp.hash': { $exists: true } }, { 'otp.session': { $exists: true } }],
    },
    { $inc: { 'otp.attempts': 1 } },
    { returnDocument: 'after' },
  ).select('+otp');
  if (!user || !(await matches(user.otp, code).catch(() => false))) throw invalid;
  return {
    match: { _id: user._id, 'otp.id': user.otp.id, 'otp.expires': { $gt: new Date() } },
    phone: user.otp.phone,
  };
}

export const confirmPhone = asyncHandler(async (req, res) => {
  const { match, phone } = await verify({ _id: req.user._id }, 'enroll', req.body.code);
  const result = await User.updateOne(match, { $set: { recoveryPhone: phone }, $unset: { otp: 1 } });
  if (!result.modifiedCount) throw ApiError.badRequest('Code expired');
  sendSuccess(res, { message: 'Recovery phone verified.' });
});

export const resetCode = asyncHandler(async (req, res) => {
  const { match } = await verify({ email: req.body.email }, 'reset', req.body.code);
  await replacePassword(match, req.body.password);
  sendSuccess(res, { message: 'Password updated.' });
});
