/**
 * Authentication Middleware
 * Verifies JWT tokens and attaches user to request
 */

import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { User } from '../models';
import config from '../config';
import { IJwtPayload, UserRole } from '../types';
import { AuthenticationError, AuthorizationError } from '../utils/errors';
import logger from '../utils/logger';

// Extend Express Request type
declare global {
  namespace Express {
    interface Request {
      user?: User;
      userId?: string;
      userRole?: UserRole;
    }
  }
}

/**
 * Authenticate user from JWT token
 */
export const authenticate = async (
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    // Get token from header
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AuthenticationError('No token provided');
    }

    const token = authHeader.substring(7);

    // Verify token
    const decoded = jwt.verify(token, config.jwt.secret) as IJwtPayload;

    // Find user
    const user = await User.findByPk(decoded.userId);
    if (!user) {
      throw new AuthenticationError('User not found');
    }

    // Check if user is active
    if (!user.is_active) {
      throw new AuthenticationError('Account is deactivated');
    }

    // Attach user to request
    req.user = user;
    req.userId = user.id;
    req.userRole = user.role;

    next();
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      logger.warn('Invalid JWT token', { error: error.message });
      next(new AuthenticationError('Invalid token'));
    } else if (error instanceof jwt.TokenExpiredError) {
      logger.warn('Expired JWT token');
      next(new AuthenticationError('Token expired'));
    } else {
      next(error);
    }
  }
};

/**
 * Optional authentication - doesn't fail if no token
 */
export const optionalAuth = async (
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next();
    }

    const token = authHeader.substring(7);
    const decoded = jwt.verify(token, config.jwt.secret) as IJwtPayload;

    const user = await User.findByPk(decoded.userId);
    if (user && user.is_active) {
      req.user = user;
      req.userId = user.id;
      req.userRole = user.role;
    }

    next();
  } catch (error) {
    // Silently fail for optional auth
    next();
  }
};

/**
 * Authorize user by role
 */
export const authorize = (...allowedRoles: UserRole[]) => {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user || !req.userRole) {
      throw new AuthenticationError('Authentication required');
    }

    if (!allowedRoles.includes(req.userRole)) {
      logger.warn('Unauthorized access attempt', {
        userId: req.userId,
        userRole: req.userRole,
        requiredRoles: allowedRoles,
        path: req.path,
      });
      throw new AuthorizationError('Insufficient permissions');
    }

    next();
  };
};

/**
 * Check if user owns the resource
 */
export const authorizeOwnership = (userIdParam: string = 'id') => {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user || !req.userId) {
      throw new AuthenticationError('Authentication required');
    }

    const resourceUserId = req.params[userIdParam] || req.body[userIdParam];

    // Admins can access any resource
    if (req.userRole === UserRole.ADMIN) {
      return next();
    }

    // Check ownership
    if (req.userId !== resourceUserId) {
      logger.warn('Ownership authorization failed', {
        userId: req.userId,
        resourceUserId,
        path: req.path,
      });
      throw new AuthorizationError('You do not have permission to access this resource');
    }

    next();
  };
};

/**
 * Rate limit per user
 */
export const userRateLimit = (maxRequests: number, windowMs: number) => {
  const requests = new Map<string, number[]>();

  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.userId) {
      return next();
    }

    const now = Date.now();
    const userRequests = requests.get(req.userId) || [];

    // Filter out old requests
    const recentRequests = userRequests.filter((time) => now - time < windowMs);

    if (recentRequests.length >= maxRequests) {
      throw new AuthorizationError('Rate limit exceeded');
    }

    recentRequests.push(now);
    requests.set(req.userId, recentRequests);

    // Cleanup old entries periodically
    if (Math.random() < 0.01) {
      for (const [userId, times] of requests.entries()) {
        const validTimes = times.filter((time) => now - time < windowMs);
        if (validTimes.length === 0) {
          requests.delete(userId);
        } else {
          requests.set(userId, validTimes);
        }
      }
    }

    next();
  };
};

