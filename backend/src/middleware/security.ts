import { Express } from 'express';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';

const tooManyRequests = {
  error: {
    code: 'TOO_MANY_REQUESTS',
    message: 'Too many attempts. Please try again later.',
  },
};

export function applySecurity(app: Express): void {
  app.disable('x-powered-by');
  app.use(helmet());
}

//Login: 10 FAILED attempts per 15 minutes per IP (successful logins don't count)
export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: tooManyRequests,
});

//Register: 5 new accounts per hour per IP
export const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: tooManyRequests,
});

//Refresh: stops token-guessing / hammering.
export const refreshLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: tooManyRequests,
});

//General API limiter: 120 requests per minute per IP
export const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 120,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: tooManyRequests,
});