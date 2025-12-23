/**
 * Escalation Service
 * Handles ticket escalation logic and agent assignment
 */

import { Op } from 'sequelize';
import { Ticket, User } from '../../models';
import { TicketStatus, UserRole, Sentiment } from '../../types';
import { NotFoundError } from '../../utils/errors';
import config from '../../config';
import logger from '../../utils/logger';

export class EscalationService {
  /**
   * Check if ticket should be escalated
   */
  shouldEscalate(ticket: Ticket, additionalContext?: any): boolean {
    // Already escalated
    if (ticket.status === TicketStatus.ESCALATED) {
      return false;
    }

    // Check sentiment
    if (ticket.sentiment === Sentiment.NEGATIVE) {
      return true;
    }

    // Check AI confidence
    if (ticket.ai_confidence && ticket.ai_confidence < config.ai.confidenceThreshold) {
      return true;
    }

    // Check AI attempts
    if (ticket.ai_attempts && ticket.ai_attempts >= config.escalation.maxAiAttempts) {
      return true;
    }

    // Check ticket age
    const ticketAge = Date.now() - new Date(ticket.created_at).getTime();
    if (ticketAge > config.escalation.timeoutMs && ticket.status === TicketStatus.OPEN) {
      return true;
    }

    // Check if explicitly requested
    if (additionalContext?.userRequestedHuman) {
      return true;
    }

    return false;
  }

  /**
   * Escalate ticket to human agent
   */
  async escalateTicket(
    ticketId: string,
    reason: string,
    autoAssign: boolean = true
  ): Promise<Ticket> {
    try {
      const ticket = await Ticket.findByPk(ticketId);
      if (!ticket) {
        throw new NotFoundError('Ticket');
      }

      logger.info('Escalating ticket', { ticketId, reason });

      const updates: any = {
        status: TicketStatus.ESCALATED,
        escalation_reason: reason,
      };

      // Auto-assign to available agent
      if (autoAssign) {
        const agent = await this.findAvailableAgent();
        if (agent) {
          updates.assigned_agent_id = agent.id;
          updates.status = TicketStatus.IN_PROGRESS;
          logger.info('Ticket assigned to agent', { ticketId, agentId: agent.id });
        }
      }

      await ticket.update(updates);

      // TODO: Notify agent
      // await notificationService.notifyAgent(agent, ticket);

      logger.info('Ticket escalated successfully', { ticketId });

      return ticket;
    } catch (error) {
      logger.error('Failed to escalate ticket', { error, ticketId });
      throw error;
    }
  }

  /**
   * Find available agent with least workload
   */
  async findAvailableAgent(): Promise<User | null> {
    try {
      // Get all active agents
      const agents = await User.findAll({
        where: {
          role: UserRole.AGENT,
          is_active: true,
        },
      });

      if (agents.length === 0) {
        logger.warn('No available agents found');
        return null;
      }

      // Count active tickets for each agent
      const agentWorkloads = await Promise.all(
        agents.map(async (agent) => {
          const activeTickets = await Ticket.count({
            where: {
              assigned_agent_id: agent.id,
              status: {
                [Op.in]: [TicketStatus.OPEN, TicketStatus.IN_PROGRESS, TicketStatus.ESCALATED],
              },
            },
          });

          return {
            agent,
            workload: activeTickets,
          };
        })
      );

      // Sort by workload (ascending) and return agent with least workload
      agentWorkloads.sort((a, b) => a.workload - b.workload);

      const selectedAgent = agentWorkloads[0].agent;

      logger.info('Agent selected for assignment', {
        agentId: selectedAgent.id,
        workload: agentWorkloads[0].workload,
      });

      return selectedAgent;
    } catch (error) {
      logger.error('Failed to find available agent', { error });
      return null;
    }
  }

  /**
   * Get escalation statistics
   */
  async getEscalationStats() {
    try {
      const [totalEscalated, escalatedToday, avgEscalationTime] = await Promise.all([
        // Total escalated tickets
        Ticket.count({
          where: {
            status: TicketStatus.ESCALATED,
          },
        }),

        // Escalated today
        Ticket.count({
          where: {
            status: TicketStatus.ESCALATED,
            created_at: {
              [Op.gte]: new Date(new Date().setHours(0, 0, 0, 0)),
            },
          },
        }),

        // Average time to escalation
        this.calculateAvgEscalationTime(),
      ]);

      // Escalation reasons breakdown
      const escalationReasons = await Ticket.findAll({
        where: {
          escalation_reason: { [Op.not]: null },
        },
        attributes: ['escalation_reason'],
      });

      const reasonCounts = escalationReasons.reduce((acc, ticket) => {
        const reason = ticket.escalation_reason || 'Unknown';
        acc[reason] = (acc[reason] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      return {
        totalEscalated,
        escalatedToday,
        avgEscalationTimeMs: avgEscalationTime,
        escalationReasons: reasonCounts,
      };
    } catch (error) {
      logger.error('Failed to get escalation stats', { error });
      throw error;
    }
  }

  /**
   * Calculate average time to escalation
   */
  private async calculateAvgEscalationTime(): Promise<number> {
    const escalatedTickets = await Ticket.findAll({
      where: {
        status: TicketStatus.ESCALATED,
        escalation_reason: { [Op.not]: null },
      },
      attributes: ['created_at', 'updated_at'],
      limit: 100, // Last 100 escalated tickets
      order: [['updated_at', 'DESC']],
    });

    if (escalatedTickets.length === 0) return 0;

    const totalTime = escalatedTickets.reduce((sum, ticket) => {
      const time =
        new Date(ticket.updated_at).getTime() - new Date(ticket.created_at).getTime();
      return sum + time;
    }, 0);

    return Math.round(totalTime / escalatedTickets.length);
  }

  /**
   * Re-assign ticket to different agent
   */
  async reassignTicket(ticketId: string, newAgentId: string): Promise<Ticket> {
    try {
      const [ticket, agent] = await Promise.all([
        Ticket.findByPk(ticketId),
        User.findOne({
          where: {
            id: newAgentId,
            role: UserRole.AGENT,
            is_active: true,
          },
        }),
      ]);

      if (!ticket) {
        throw new NotFoundError('Ticket');
      }

      if (!agent) {
        throw new NotFoundError('Agent');
      }

      await ticket.update({
        assigned_agent_id: newAgentId,
      });

      logger.info('Ticket reassigned', { ticketId, newAgentId });

      return ticket;
    } catch (error) {
      logger.error('Failed to reassign ticket', { error, ticketId });
      throw error;
    }
  }
}

export default new EscalationService();

