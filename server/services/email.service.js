import { env } from '../config/env.js';
import { site } from '../config/site.js';
import { escapeHtml } from '../utils/escape.js';

// Sends through Resend (https://resend.com). Never log credentials or recovery links.
export const sendPasswordResetEmail = async ({ to, resetUrl }) => {
  const { resendApiKey, from } = env.email;

  if (!resendApiKey || !from) {
    throw new Error('Email is not configured. Set RESEND_API_KEY and EMAIL_FROM.');
  }

  const text = `Someone asked to reset your ${site.name} password.\n\nOpen this link within 15 minutes:\n${resetUrl}\n\nIf this wasn't you, ignore this email. Your password stays the same.`;
  const html = `<p>Someone asked to reset your ${escapeHtml(site.name)} password.</p>
<p><a href="${escapeHtml(resetUrl)}">Choose a new password</a></p>
<p>The link works for 15 minutes. If this wasn't you, ignore this email. Your password stays the same.</p>`;

  return sendEmail({ to, subject: 'Reset your ' + site.name + ' password', html, text });
};

export async function sendEmail({ to, subject, html, text, idempotencyKey }) {
  const { resendApiKey, from } = env.email;
  if (!resendApiKey || !from) throw new Error('Email delivery unavailable');
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${resendApiKey}`,
      'Content-Type': 'application/json',
      ...(idempotencyKey && { 'Idempotency-Key': idempotencyKey }),
    },
    body: JSON.stringify({ from, to: [to], subject, html, text }),
    signal: AbortSignal.timeout(10000),
  });

  if (!response.ok) throw new Error(`Email provider responded with ${response.status}`);
}
