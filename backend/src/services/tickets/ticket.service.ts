/**
 * Ticket Service
 * Business logic for ticket management with AI integration
 */

import { Op } from 'sequelize';
import { Ticket, Message, User } from '../../models';
import { classifierService, sentimentService, ragService } from '../ai';
import {
  TicketStatus,
  TicketPriority,
  TicketCategory,
  MessageSender,
  UserRole,
  IPaginationParams,
} from '../../types';
import { NotFoundError, AuthorizationError } from '../../utils/errors';
import { generateUUID } from '../../utils/helpers';
import logger from '../../utils/logger';

export class TicketService {
  /**
   * Create a new ticket with AI auto-classification
   */
  async createTicket(data: {
    userId: string;
    subject: string;
    description: string;
    priority?: TicketPriority;
    category?: TicketCategory;
  }): Promise<Ticket> {
    try {
      logger.info('Creating new ticket', { userId: data.userId });

      // AI Analysis
      const [aiAnalysis, sentimentAnalysis] = await Promise.all([
        classifierService.analyzeTicket(data.subject, data.description),
        sentimentService.analyzeMessage(data.description),
      ]);

      // Determine priority (user override or AI suggestion)
      const priority = data.priority || sentimentAnalysis.priority;

      // Create ticket
      const ticket = await Ticket.create({
        id: generateUUID(),
        user_id: data.userId,
        subject: data.subject,
        description: data.description,
        status: TicketStatus.OPEN,
        priority,
        category: data.category || aiAnalysis.category,
        sentiment: sentimentAnalysis.sentiment,
        tags: aiAnalysis.tags,
        ai_handled: false,
        ai_attempts: 0,
        metadata: {
          aiClassification: aiAnalysis,
          aiSentiment: sentimentAnalysis,
        },
      });

      // Create initial message
      await Message.create({
        id: generateUUID(),
        ticket_id: ticket.id,
        sender_id: data.userId,
        sender_type: MessageSender.USER,
        content: data.description,
        is_ai_generated: false,
        metadata: {},
      });

      logger.info('Ticket created successfully', {
        ticketId: ticket.id,
        category: ticket.category,
        sentiment: ticket.sentiment,
        priority: ticket.priority,
      });

      return ticket;
    } catch (error) {
      logger.error('Failed to create ticket', { error, userId: data.userId });
      throw error;
    }
  }

  /**
   * Get ticket by ID with messages
   */
  async getTicketById(
    ticketId: string,
    userId: string,
    userRole: UserRole
  ): Promise<Ticket> {
    try {
      const ticket = await Ticket.findByPk(ticketId, {
        include: [
          {
            model: User,
            as: 'user',
            attributes: ['id', 'email', 'first_name', 'last_name'],
          },
          {
            model: User,
            as: 'assigned_agent',
            attributes: ['id', 'email', 'first_name', 'last_name'],
          },
          {
            model: Message,
            as: 'messages',
            include: [
              {
                model: User,
                as: 'sender',
                attributes: ['id', 'email', 'first_name', 'last_name'],
              },
            ],
            order: [['created_at', 'ASC']],
          },
        ],
      });

      if (!ticket) {
        throw new NotFoundError('Ticket');
      }

      // Authorization check
      if (
        userRole === UserRole.CUSTOMER &&
        ticket.user_id !== userId &&
        ticket.assigned_agent_id !== userId
      ) {
        throw new AuthorizationError('You do not have access to this ticket');
      }

      return ticket;
    } catch (error) {
      logger.error('Failed to get ticket', { error, ticketId });
      throw error;
    }
  }

  /**
   * List tickets with pagination and filters
   */
  async listTickets(
    userId: string,
    userRole: UserRole,
    params: IPaginationParams & {
      status?: TicketStatus;
      priority?: TicketPriority;
      category?: TicketCategory;
      assignedToMe?: boolean;
    }
  ) {
    try {
      const { page = 1, limit = 20, sortBy = 'created_at', sortOrder = 'DESC' } = params;

      // Build where clause based on role
      const where: any = {};

      if (userRole === UserRole.CUSTOMER) {
        where.user_id = userId;
      } else if (params.assignedToMe && userRole === UserRole.AGENT) {
        where.assigned_agent_id = userId;
      }

      // Add filters
      if (params.status) where.status = params.status;
      if (params.priority) where.priority = params.priority;
      if (params.category) where.category = params.category;

      // Query tickets
      const { count, rows } = await Ticket.findAndCountAll({
        where,
        include: [
          {
            model: User,
            as: 'user',
            attributes: ['id', 'email', 'first_name', 'last_name'],
          },
          {
            model: User,
            as: 'assigned_agent',
            attributes: ['id', 'email', 'first_name', 'last_name'],
          },
        ],
        order: [[sortBy, sortOrder]],
        limit,
        offset: (page - 1) * limit,
      });

      return {
        data: rows,
        pagination: {
          page,
          limit,
          total: count,
          totalPages: Math.ceil(count / limit),
        },
      };
    } catch (error) {
      logger.error('Failed to list tickets', { error, userId });
      throw error;
    }
  }

  /**
   * Update ticket status
   */
  async updateTicketStatus(
    ticketId: string,
    status: TicketStatus,
    userId: string,
    userRole: UserRole
  ): Promise<Ticket> {
    try {
      const ticket = await this.getTicketById(ticketId, userId, userRole);

      const updates: any = { status };

      // Set timestamps based on status
      if (status === TicketStatus.RESOLVED && !ticket.resolved_at) {
        updates.resolved_at = new Date();
      } else if (status === TicketStatus.CLOSED && !ticket.closed_at) {
        updates.closed_at = new Date();
      }

      await ticket.update(updates);

      logger.info('Ticket status updated', { ticketId, status });

      return ticket;
    } catch (error) {
      logger.error('Failed to update ticket status', { error, ticketId });
      throw error;
    }
  }

  /**
   * Assign ticket to agent
   */
  async assignTicket(
    ticketId: string,
    agentId: string,
    assignedBy: string,
    assignedByRole: UserRole
  ): Promise<Ticket> {
    try {
      // Only agents and admins can assign tickets
      if (![UserRole.AGENT, UserRole.ADMIN].includes(assignedByRole)) {
        throw new AuthorizationError('Only agents and admins can assign tickets');
      }

      // Verify agent exists and is an agent
      const agent = await User.findByPk(agentId);
      if (!agent || ![UserRole.AGENT, UserRole.ADMIN].includes(agent.role)) {
        throw new NotFoundError('Agent');
      }

      const ticket = await Ticket.findByPk(ticketId);
      if (!ticket) {
        throw new NotFoundError('Ticket');
      }

      await ticket.update({
        assigned_agent_id: agentId,
        status: TicketStatus.IN_PROGRESS,
      });

      logger.info('Ticket assigned', { ticketId, agentId, assignedBy });

      return ticket;
    } catch (error) {
      logger.error('Failed to assign ticket', { error, ticketId });
      throw error;
    }
  }

  /**
   * Update ticket priority
   */
  async updatePriority(
    ticketId: string,
    priority: TicketPriority,
    userId: string,
    userRole: UserRole
  ): Promise<Ticket> {
    try {
      const ticket = await this.getTicketById(ticketId, userId, userRole);

      await ticket.update({ priority });

      logger.info('Ticket priority updated', { ticketId, priority });

      return ticket;
    } catch (error) {
      logger.error('Failed to update ticket priority', { error, ticketId });
      throw error;
    }
  }

  /**
   * Add customer satisfaction score
   */
  async addSatisfactionScore(
    ticketId: string,
    userId: string,
    score: number,
    feedback?: string
  ): Promise<Ticket> {
    try {
      const ticket = await Ticket.findOne({
        where: {
          id: ticketId,
          user_id: userId,
          status: TicketStatus.CLOSED,
        },
      });

      if (!ticket) {
        throw new NotFoundError('Closed ticket');
      }

      await ticket.update({
        customer_satisfaction_score: score,
        customer_feedback: feedback,
      });

      logger.info('Customer satisfaction score added', { ticketId, score });

      return ticket;
    } catch (error) {
      logger.error('Failed to add satisfaction score', { error, ticketId });
      throw error;
    }
  }

  /**
   * Get ticket statistics
   */
  async getStatistics(userId?: string, userRole?: UserRole) {
    try {
      const where: any = {};

      // Filter by user role
      if (userRole === UserRole.CUSTOMER && userId) {
        where.user_id = userId;
      } else if (userRole === UserRole.AGENT && userId) {
        where.assigned_agent_id = userId;
      }

      const [
        totalTickets,
        openTickets,
        inProgressTickets,
        resolvedTickets,
        closedTickets,
        urgentTickets,
      ] = await Promise.all([
        Ticket.count({ where }),
        Ticket.count({ where: { ...where, status: TicketStatus.OPEN } }),
        Ticket.count({ where: { ...where, status: TicketStatus.IN_PROGRESS } }),
        Ticket.count({ where: { ...where, status: TicketStatus.RESOLVED } }),
        Ticket.count({ where: { ...where, status: TicketStatus.CLOSED } }),
        Ticket.count({ where: { ...where, priority: TicketPriority.URGENT } }),
      ]);

      // Calculate average resolution time
      const resolvedWithTime = await Ticket.findAll({
        where: {
          ...where,
          resolved_at: { [Op.not]: null },
        },
        attributes: ['created_at', 'resolved_at'],
      });

      const avgResolutionTime =
        resolvedWithTime.length > 0
          ? resolvedWithTime.reduce((sum, ticket) => {
              const time =
                new Date(ticket.resolved_at!).getTime() -
                new Date(ticket.created_at).getTime();
              return sum + time;
            }, 0) / resolvedWithTime.length
          : 0;

      return {
        totalTickets,
        openTickets,
        inProgressTickets,
        resolvedTickets,
        closedTickets,
        urgentTickets,
        avgResolutionTimeMs: Math.round(avgResolutionTime),
      };
    } catch (error) {
      logger.error('Failed to get ticket statistics', { error });
      throw error;
    }
  }

  /**
   * Search tickets
   */
  async searchTickets(
    query: string,
    userId: string,
    userRole: UserRole,
    params: IPaginationParams
  ) {
    try {
      const { page = 1, limit = 20 } = params;

      const where: any = {
        [Op.or]: [
          { subject: { [Op.iLike]: `%${query}%` } },
          { description: { [Op.iLike]: `%${query}%` } },
          { tags: { [Op.contains]: [query.toLowerCase()] } },
        ],
      };

      // Apply role-based filtering
      if (userRole === UserRole.CUSTOMER) {
        where.user_id = userId;
      }

      const { count, rows } = await Ticket.findAndCountAll({
        where,
        include: [
          {
            model: User,
            as: 'user',
            attributes: ['id', 'email', 'first_name', 'last_name'],
          },
        ],
        order: [['created_at', 'DESC']],
        limit,
        offset: (page - 1) * limit,
      });

      return {
        data: rows,
        pagination: {
          page,
          limit,
          total: count,
          totalPages: Math.ceil(count / limit),
        },
      };
    } catch (error) {
      logger.error('Failed to search tickets', { error, query });
      throw error;
    }
  }
}

export default new TicketService();

