/**
 * Analytics Routes
 * Defines analytics and reporting endpoints
 */

import { Router } from 'express';
import analyticsController from '../controllers/analytics.controller';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validator';
import Joi from 'joi';
import { UserRole } from '../types';

const router = Router();

// Validation schemas
const dateRangeSchema = {
  query: Joi.object({
    startDate: Joi.date().iso().optional(),
    endDate: Joi.date().iso().optional(),
  }),
};

const trendsSchema = {
  query: Joi.object({
    days: Joi.number().integer().min(1).max(365).optional(),
  }),
};

const reportSchema = {
  body: Joi.object({
    startDate: Joi.date().iso().required(),
    endDate: Joi.date().iso().required(),
    metrics: Joi.array()
      .items(Joi.string().valid('overview', 'trends', 'agents', 'ai', 'satisfaction'))
      .min(1)
      .required(),
    groupBy: Joi.string().valid('day', 'week', 'month').optional(),
  }),
};

// All routes require authentication
router.use(authenticate);

// Dashboard (accessible to all authenticated users)
router.get('/dashboard', validate(dateRangeSchema), analyticsController.getDashboard);

// Trends
router.get('/trends', validate(trendsSchema), analyticsController.getTrends);

// Agent performance (agents can see their own, admins see all)
router.get('/agents/:agentId?', analyticsController.getAgentPerformance);

// AI performance (admin/agent only)
router.get(
  '/ai-performance',
  authorize(UserRole.AGENT, UserRole.ADMIN),
  validate(dateRangeSchema),
  analyticsController.getAIPerformance
);

// Customer satisfaction
router.get(
  '/satisfaction',
  authorize(UserRole.AGENT, UserRole.ADMIN),
  validate(dateRangeSchema),
  analyticsController.getSatisfaction
);

// Generate custom reports (admin only)
router.post(
  '/reports',
  authorize(UserRole.ADMIN),
  validate(reportSchema),
  analyticsController.generateReport
);

export default router;

