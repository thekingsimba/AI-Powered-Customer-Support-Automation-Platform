/**
 * Analytics Controller
 * Handles HTTP requests for analytics and reporting
 */

import { Request, Response } from 'express';
import { analyticsService } from '../services/analytics';
import { ApiResponse } from '../utils/response';
import { asyncHandler } from '../middleware/async-handler';
import logger from '../utils/logger';

export class AnalyticsController {
  /**
   * Get dashboard overview
   * GET /api/v1/analytics/dashboard
   */
  getDashboard = asyncHandler(async (req: Request, res: Response) => {
    const { startDate, endDate } = req.query;

    const dateRange =
      startDate && endDate
        ? {
            startDate: new Date(startDate as string),
            endDate: new Date(endDate as string),
          }
        : undefined;

    const dashboard = await analyticsService.getDashboardOverview(dateRange);

    logger.info('Dashboard data retrieved');

    return ApiResponse.success(res, dashboard, 'Dashboard data retrieved');
  });

  /**
   * Get ticket trends
   * GET /api/v1/analytics/trends
   */
  getTrends = asyncHandler(async (req: Request, res: Response) => {
    const days = parseInt(req.query.days as string) || 30;

    const trends = await analyticsService.getTicketTrends(days);

    return ApiResponse.success(res, trends, 'Ticket trends retrieved');
  });

  /**
   * Get agent performance
   * GET /api/v1/analytics/agents/:agentId?
   */
  getAgentPerformance = asyncHandler(async (req: Request, res: Response) => {
    const { agentId } = req.params;

    const performance = await analyticsService.getAgentPerformance(agentId);

    return ApiResponse.success(res, performance, 'Agent performance retrieved');
  });

  /**
   * Get AI performance metrics
   * GET /api/v1/analytics/ai-performance
   */
  getAIPerformance = asyncHandler(async (req: Request, res: Response) => {
    const { startDate, endDate } = req.query;

    const dateRange =
      startDate && endDate
        ? {
            startDate: new Date(startDate as string),
            endDate: new Date(endDate as string),
          }
        : undefined;

    const aiPerformance = await analyticsService.getAIPerformance(dateRange);

    return ApiResponse.success(res, aiPerformance, 'AI performance retrieved');
  });

  /**
   * Get customer satisfaction metrics
   * GET /api/v1/analytics/satisfaction
   */
  getSatisfaction = asyncHandler(async (req: Request, res: Response) => {
    const { startDate, endDate } = req.query;

    const dateRange =
      startDate && endDate
        ? {
            startDate: new Date(startDate as string),
            endDate: new Date(endDate as string),
          }
        : undefined;

    const satisfaction = await analyticsService.getCustomerSatisfaction(dateRange);

    return ApiResponse.success(res, satisfaction, 'Customer satisfaction retrieved');
  });

  /**
   * Generate custom report
   * POST /api/v1/analytics/reports
   */
  generateReport = asyncHandler(async (req: Request, res: Response) => {
    const { startDate, endDate, metrics, groupBy } = req.body;

    const report = await analyticsService.generateReport({
      startDate: new Date(startDate),
      endDate: new Date(endDate),
      metrics,
      groupBy,
    });

    logger.info('Custom report generated', { startDate, endDate, metrics });

    return ApiResponse.success(res, report, 'Report generated successfully');
  });
}

export default new AnalyticsController();

