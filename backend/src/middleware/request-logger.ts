/**
 * Request Logger Middleware
 * Logs all incoming HTTP requests
 */

import { Request, Response, NextFunction } from 'express';
import morgan from 'morgan';
import logger from '../utils/logger';
import config from '../config';

// Custom token for response time
morgan.token('response-time-ms', (_req: Request, res: Response) => {
  return res.getHeader('X-Response-Time') as string;
});

// Custom morgan format
const morganFormat = config.app.env === 'production'
  ? ':method :url :status :response-time ms - :res[content-length]'
  : ':method :url :status :response-time ms - :res[content-length] - :remote-addr';

// Morgan stream to winston
const stream = {
  write: (message: string) => {
    logger.http(message.trim());
  },
};

export const requestLogger = morgan(morganFormat, { stream });

// Request timing middleware
export const requestTimer = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const startTime = Date.now();

  res.on('finish', () => {
    const duration = Date.now() - startTime;
    res.setHeader('X-Response-Time', `${duration}ms`);

    // Log slow requests
    if (duration > 1000) {
      logger.warn('Slow request detected', {
        method: req.method,
        path: req.path,
        duration: `${duration}ms`,
        statusCode: res.statusCode,
      });
    }
  });

  next();
};

