import { z } from 'zod';
import { requestCode, enroll, confirmPhone, resetCode } from '../controllers/otp.controller.js';
import { emailField, passwordField } from '../validators/auth.validator.js';
import { phoneLimiter, recoveryLimiter, recoveryAccountLimiter } from '../middleware/rateLimiter.js';
import { Router } from 'express';
import {
  register,
  login,
  logout,
  getMe,
  forgotPassword,
  resetPassword,
  changePassword,
} from '../controllers/auth.controller.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { authLimiter, loginAccountLimiter } from '../middleware/rateLimiter.js';
import {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  changePasswordSchema,
} from '../validators/auth.validator.js';

const router = Router();

router.post('/register', authLimiter, validate(registerSchema), register);
router.post('/login', authLimiter, validate(loginSchema), loginAccountLimiter, login);
router.post('/logout', logout);
router.get('/me', protect, getMe);
const code = z.string().regex(/^\d{6}$/, 'Enter a six-digit code');
router.post(
  '/forgot-password',
  recoveryLimiter,
  validate(forgotPasswordSchema),
  recoveryAccountLimiter,
  forgotPassword,
);
router.post(
  '/otp',
  recoveryLimiter,
  validate(z.object({ email: emailField, channel: z.enum(['email', 'sms']) })),
  recoveryAccountLimiter,
  requestCode,
);
router.post(
  '/otp/reset',
  authLimiter,
  validate(z.object({ email: emailField, code, password: passwordField })),
  resetCode,
);
router.post(
  '/phone',
  protect,
  recoveryLimiter,
  validate(
    z.object({
      phone: z.string().regex(/^[6-9]\d{9}$/, 'Enter an Indian mobile number'),
      currentPassword: z.string().min(1).max(72),
    }),
  ),
  recoveryAccountLimiter,
  phoneLimiter,
  enroll,
);
router.post('/phone/confirm', protect, authLimiter, validate(z.object({ code })), confirmPhone);
router.post('/reset-password', authLimiter, validate(resetPasswordSchema), resetPassword);
router.put('/change-password', protect, authLimiter, validate(changePasswordSchema), changePassword);

export default router;
