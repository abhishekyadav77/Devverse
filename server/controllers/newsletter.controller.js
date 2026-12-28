import crypto from 'node:crypto';
import Subscriber from '../models/Subscriber.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { ApiError } from '../utils/ApiError.js';
import { env } from '../config/env.js';
import { sendEmail } from '../services/email.service.js';

const digest = (token) => crypto.createHash('sha256').update(token).digest('hex');
export const unsubscribeToken = (id) =>
  crypto
    .createHmac('sha256', env.jwtSecret)
    .update('unsubscribe:' + id)
    .digest('hex');

export const subscribe = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const token = crypto.randomBytes(32).toString('hex');
  const sub = await Subscriber.findOneAndUpdate(
    { email },
    { $setOnInsert: { email } },
    { upsert: true, returnDocument: 'after' },
  );
  if (!sub.confirmedAt) {
    await Subscriber.updateOne(
      { _id: sub._id },
      { confirmation: digest(token), expires: new Date(Date.now() + 86400000) },
    );
    await sendEmail({
      to: email,
      subject: 'Confirm your DevVerse newsletter',
      text:
        'Confirm within 24 hours at ' +
        env.clientUrl +
        '/newsletter#confirm/' +
        token +
        ' . Ignore this message if you did not subscribe.',
    });
  }
  sendSuccess(res, { message: 'Check your inbox to confirm.' }, 201);
});

export const confirm = asyncHandler(async (req, res) => {
  const result = await Subscriber.updateOne(
    { confirmation: digest(req.body.token), expires: { $gt: new Date() } },
    { $set: { confirmedAt: new Date() }, $unset: { confirmation: 1, expires: 1 } },
  );
  if (!result.modifiedCount) throw ApiError.badRequest('Confirmation link expired or already used.');
  sendSuccess(res, { message: 'Subscription confirmed.' });
});

export const unsubscribe = asyncHandler(async (req, res) => {
  const { id, token } = req.body;
  if (!crypto.timingSafeEqual(Buffer.from(token), Buffer.from(unsubscribeToken(id))))
    throw ApiError.badRequest('Invalid unsubscribe link');
  await Subscriber.deleteOne({ _id: id });
  sendSuccess(res, { message: 'You have unsubscribed.' });
});
