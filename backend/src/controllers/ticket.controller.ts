/**
 * Ticket Controller
 * Handles HTTP requests for ticket management
 */

import { Request, Response } from 'express';
import { ticketService, messageService, escalationService } from '../services/tickets';
import { ApiResponse } from '../utils/response';
import { asyncHandler } from '../middleware/async-handler';
import logger from '../utils/logger';

export class TicketController {
  /**
   * Create new ticket
   * POST /api/v1/tickets
   */
  createTicket = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const { subject, description, priority, category } = req.body;

    const ticket = await ticketService.createTicket({
      userId,
      subject,
      description,
      priority,
      category,
    });

    logger.info('Ticket created via API', { ticketId: ticket.id, userId });

    return ApiResponse.created(res, ticket, 'Ticket created successfully');
  });

  /**
   * Get ticket by ID
   * GET /api/v1/tickets/:id
   */
  getTicket = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const userId = req.userId!;
    const userRole = req.userRole!;

    const ticket = await ticketService.getTicketById(id, userId, userRole);

    return ApiResponse.success(res, ticket, 'Ticket retrieved');
  });

  /**
   * List tickets
   * GET /api/v1/tickets
   */
  listTickets = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const userRole = req.userRole!;
    const { page, limit, sortBy, sortOrder, status, priority, category, assignedToMe } =
      req.query;

    const result = await ticketService.listTickets(userId, userRole, {
      page: Number(page) || 1,
      limit: Number(limit) || 20,
      sortBy: (sortBy as string) || 'created_at',
      sortOrder: (sortOrder as 'ASC' | 'DESC') || 'DESC',
      status: status as any,
      priority: priority as any,
      category: category as any,
      assignedToMe: assignedToMe === 'true',
    });

    return ApiResponse.paginated(
      res,
      result.data,
      result.pagination.page,
      result.pagination.limit,
      result.pagination.total,
      'Tickets retrieved'
    );
  });

  /**
   * Update ticket status
   * PATCH /api/v1/tickets/:id/status
   */
  updateStatus = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const { status } = req.body;
    const userId = req.userId!;
    const userRole = req.userRole!;

    const ticket = await ticketService.updateTicketStatus(id, status, userId, userRole);

    logger.info('Ticket status updated via API', { ticketId: id, status });

    return ApiResponse.success(res, ticket, 'Ticket status updated');
  });

  /**
   * Assign ticket to agent
   * POST /api/v1/tickets/:id/assign
   */
  assignTicket = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const { agentId } = req.body;
    const userId = req.userId!;
    const userRole = req.userRole!;

    const ticket = await ticketService.assignTicket(id, agentId, userId, userRole);

    logger.info('Ticket assigned via API', { ticketId: id, agentId });

    return ApiResponse.success(res, ticket, 'Ticket assigned successfully');
  });

  /**
   * Update ticket priority
   * PATCH /api/v1/tickets/:id/priority
   */
  updatePriority = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const { priority } = req.body;
    const userId = req.userId!;
    const userRole = req.userRole!;

    const ticket = await ticketService.updatePriority(id, priority, userId, userRole);

    logger.info('Ticket priority updated via API', { ticketId: id, priority });

    return ApiResponse.success(res, ticket, 'Ticket priority updated');
  });

  /**
   * Add customer satisfaction score
   * POST /api/v1/tickets/:id/satisfaction
   */
  addSatisfactionScore = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const userId = req.userId!;
    const { score, feedback } = req.body;

    const ticket = await ticketService.addSatisfactionScore(id, userId, score, feedback);

    logger.info('Satisfaction score added via API', { ticketId: id, score });

    return ApiResponse.success(res, ticket, 'Satisfaction score recorded');
  });

  /**
   * Get ticket statistics
   * GET /api/v1/tickets/statistics
   */
  getStatistics = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId;
    const userRole = req.userRole;

    const stats = await ticketService.getStatistics(userId, userRole);

    return ApiResponse.success(res, stats, 'Statistics retrieved');
  });

  /**
   * Search tickets
   * GET /api/v1/tickets/search
   */
  searchTickets = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const userRole = req.userRole!;
    const { q, page, limit } = req.query;

    const result = await ticketService.searchTickets(q as string, userId, userRole, {
      page: Number(page) || 1,
      limit: Number(limit) || 20,
    });

    return ApiResponse.paginated(
      res,
      result.data,
      result.pagination.page,
      result.pagination.limit,
      result.pagination.total,
      'Search results'
    );
  });

  /**
   * Add message to ticket
   * POST /api/v1/tickets/:id/messages
   */
  addMessage = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const userId = req.userId!;
    const { content, isInternal } = req.body;

    const message = await messageService.addMessage({
      ticketId: id,
      senderId: userId,
      senderType: req.userRole === 'agent' ? 'agent' : 'user',
      content,
      isInternal,
    });

    logger.info('Message added via API', { ticketId: id, messageId: message.id });

    return ApiResponse.created(res, message, 'Message added');
  });

  /**
   * Get AI response for message
   * POST /api/v1/tickets/:id/ai-response
   */
  getAIResponse = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const { message } = req.body;

    const aiMessage = await messageService.generateAIResponse(id, message);

    if (!aiMessage) {
      return ApiResponse.success(
        res,
        { escalated: true },
        'Ticket escalated to human agent'
      );
    }

    logger.info('AI response generated via API', { ticketId: id, messageId: aiMessage.id });

    return ApiResponse.success(res, aiMessage, 'AI response generated');
  });

  /**
   * Get messages for ticket
   * GET /api/v1/tickets/:id/messages
   */
  getMessages = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const includeInternal = req.query.includeInternal === 'true';

    const messages = await messageService.getMessages(id, includeInternal);

    return ApiResponse.success(res, messages, 'Messages retrieved');
  });

  /**
   * Escalate ticket
   * POST /api/v1/tickets/:id/escalate
   */
  escalateTicket = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const { reason } = req.body;

    const ticket = await escalationService.escalateTicket(
      id,
      reason || 'User requested escalation',
      true
    );

    logger.info('Ticket escalated via API', { ticketId: id, reason });

    return ApiResponse.success(res, ticket, 'Ticket escalated successfully');
  });

  /**
   * Get escalation statistics
   * GET /api/v1/tickets/escalation/stats
   */
  getEscalationStats = asyncHandler(async (_req: Request, res: Response) => {
    const stats = await escalationService.getEscalationStats();

    return ApiResponse.success(res, stats, 'Escalation statistics retrieved');
  });
}

export default new TicketController();

