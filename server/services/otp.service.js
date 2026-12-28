import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { sendEmail } from './email.service.js';

export const digest = (id, code) =>
  crypto
    .createHmac('sha256', env.jwtSecret)
    .update('otp:' + id + ':' + code)
    .digest('hex');

async function sms(path) {
  const key = process.env.TWOFACTOR_API_KEY;
  if (!key) throw new Error('SMS unavailable');
  const response = await fetch('https://2factor.in/API/V1/' + encodeURIComponent(key) + '/SMS/' + path, {
    redirect: 'error',
    signal: AbortSignal.timeout(9000),
  });
  const data = await response.json();
  if (!response.ok || data.Status !== 'Success' || !data.Details) throw new Error('SMS failed');
  return data.Details;
}

export async function deliver(id, channel, address) {
  if (channel === 'sms') {
    const template = process.env.TWOFACTOR_TEMPLATE;
    return {
      session: await sms('91' + address + '/AUTOGEN' + (template ? '/' + encodeURIComponent(template) : '')),
    };
  }
  const code = crypto.randomInt(100000, 1000000).toString();
  await sendEmail({
    to: address,
    subject: 'Your DevVerse recovery code',
    text: 'Your password reset code is ' + code + '. It expires in 5 minutes. Never share this code.',
  });
  return { hash: digest(id, code) };
}

export async function matches(otp, code) {
  if (otp.session)
    return (await sms('VERIFY/' + encodeURIComponent(otp.session) + '/' + code)) === 'OTP Matched';
  return !!otp.hash && crypto.timingSafeEqual(Buffer.from(otp.hash), Buffer.from(digest(otp.id, code)));
}
