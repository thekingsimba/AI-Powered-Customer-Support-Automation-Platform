/**
 * Rate Limiting Middleware
 * Prevents abuse and DDoS attacks
 */

import rateLimit from 'express-rate-limit';
import config from '../config';
import { RateLimitError } from '../utils/errors';

// General API rate limiter
export const apiLimiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.maxRequests,
  message: 'Too many requests from this IP, please try again later',
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, _res, _next) => {
    throw new RateLimitError('Too many requests, please try again later');
  },
});

// Strict limiter for authentication endpoints
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 requests per window
  message: 'Too many authentication attempts, please try again later',
  skipSuccessfulRequests: true,
  handler: (_req, _res, _next) => {
    throw new RateLimitError('Too many authentication attempts');
  },
});

// AI chat limiter (more restrictive due to cost)
export const aiChatLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 10, // 10 messages per minute
  message: 'Too many AI requests, please slow down',
  handler: (_req, _res, _next) => {
    throw new RateLimitError('AI rate limit exceeded');
  },
});

