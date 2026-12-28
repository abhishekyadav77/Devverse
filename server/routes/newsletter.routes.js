import { Router } from 'express';
import { z } from 'zod';
import { confirm, unsubscribe, subscribe } from '../controllers/newsletter.controller.js';
import { validate } from '../middleware/validate.js';
import { newsletterLimiter } from '../middleware/rateLimiter.js';
import { newsletterSchema } from '../validators/newsletter.validator.js';

const router = Router();
router.post('/', newsletterLimiter, validate(newsletterSchema), subscribe);

const token = z.string().regex(/^[a-f0-9]{64}$/);
router.post('/confirm', validate(z.object({ token })), confirm);
router.post(
  '/unsubscribe',
  validate(z.object({ token, id: z.string().regex(/^[a-f0-9]{24}$/) })),
  unsubscribe,
);
export default router;
