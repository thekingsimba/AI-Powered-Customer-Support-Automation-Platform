/**
 * Analytics Service
 * Provides comprehensive analytics and metrics
 */

import { Op } from 'sequelize';
import { Ticket, Message, User, Analytics } from '../../models';
import {
  TicketStatus,
  TicketPriority,
  TicketCategory,
  Sentiment,
  UserRole,
} from '../../types';
import { generateUUID } from '../../utils/helpers';
import logger from '../../utils/logger';

export class AnalyticsService {
  /**
   * Get dashboard overview
   */
  async getDashboardOverview(dateRange?: { startDate: Date; endDate: Date }) {
    try {
      const where: any = {};

      if (dateRange) {
        where.created_at = {
          [Op.between]: [dateRange.startDate, dateRange.endDate],
        };
      }

      const [
        totalTickets,
        openTickets,
        resolvedTickets,
        avgResolutionTime,
        avgFirstResponseTime,
        aiHandlingRate,
        escalationRate,
        sentimentDistribution,
        categoryDistribution,
        priorityDistribution,
        avgSatisfactionScore,
      ] = await Promise.all([
        this.getTotalTickets(where),
        this.getTicketsByStatus(TicketStatus.OPEN, where),
        this.getTicketsByStatus(TicketStatus.RESOLVED, where),
        this.getAvgResolutionTime(where),
        this.getAvgFirstResponseTime(where),
        this.getAIHandlingRate(where),
        this.getEscalationRate(where),
        this.getSentimentDistribution(where),
        this.getCategoryDistribution(where),
        this.getPriorityDistribution(where),
        this.getAvgSatisfactionScore(where),
      ]);

      return {
        overview: {
          totalTickets,
          openTickets,
          resolvedTickets,
          closedTickets: await this.getTicketsByStatus(TicketStatus.CLOSED, where),
          inProgressTickets: await this.getTicketsByStatus(
            TicketStatus.IN_PROGRESS,
            where
          ),
        },
        performance: {
          avgResolutionTimeMs: avgResolutionTime,
          avgFirstResponseTimeMs: avgFirstResponseTime,
          aiHandlingRate,
          escalationRate,
          avgSatisfactionScore,
        },
        distribution: {
          sentiment: sentimentDistribution,
          category: categoryDistribution,
          priority: priorityDistribution,
        },
      };
    } catch (error) {
      logger.error('Failed to get dashboard overview', { error });
      throw error;
    }
  }

  /**
   * Get ticket trends over time
   */
  async getTicketTrends(days: number = 30) {
    try {
      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - days);

      const tickets = await Ticket.findAll({
        where: {
          created_at: {
            [Op.between]: [startDate, endDate],
          },
        },
        attributes: ['created_at', 'status', 'category', 'sentiment'],
        raw: true,
      });

      // Group by date
      const trendsByDate: Record<string, any> = {};

      tickets.forEach((ticket: any) => {
        const date = new Date(ticket.created_at).toISOString().split('T')[0];

        if (!trendsByDate[date]) {
          trendsByDate[date] = {
            date,
            total: 0,
            open: 0,
            resolved: 0,
            positive: 0,
            neutral: 0,
            negative: 0,
          };
        }

        trendsByDate[date].total++;

        if (ticket.status === TicketStatus.OPEN) trendsByDate[date].open++;
        if (ticket.status === TicketStatus.RESOLVED) trendsByDate[date].resolved++;

        if (ticket.sentiment === Sentiment.POSITIVE) trendsByDate[date].positive++;
        if (ticket.sentiment === Sentiment.NEUTRAL) trendsByDate[date].neutral++;
        if (ticket.sentiment === Sentiment.NEGATIVE) trendsByDate[date].negative++;
      });

      return Object.values(trendsByDate).sort((a: any, b: any) =>
        a.date.localeCompare(b.date)
      );
    } catch (error) {
      logger.error('Failed to get ticket trends', { error });
      throw error;
    }
  }

  /**
   * Get agent performance metrics
   */
  async getAgentPerformance(agentId?: string) {
    try {
      const where: any = { role: UserRole.AGENT };
      if (agentId) where.id = agentId;

      const agents = await User.findAll({ where });

      const performanceData = await Promise.all(
        agents.map(async (agent) => {
          const [
            ticketsHandled,
            ticketsResolved,
            avgResolutionTime,
            avgSatisfactionScore,
            avgFirstResponseTime,
          ] = await Promise.all([
            Ticket.count({ where: { assigned_agent_id: agent.id } }),
            Ticket.count({
              where: {
                assigned_agent_id: agent.id,
                status: TicketStatus.RESOLVED,
              },
            }),
            this.getAgentAvgResolutionTime(agent.id),
            this.getAgentAvgSatisfactionScore(agent.id),
            this.getAgentAvgFirstResponseTime(agent.id),
          ]);

          return {
            agentId: agent.id,
            agentName: `${agent.first_name} ${agent.last_name}`,
            agentEmail: agent.email,
            metrics: {
              ticketsHandled,
              ticketsResolved,
              resolutionRate:
                ticketsHandled > 0
                  ? Math.round((ticketsResolved / ticketsHandled) * 100)
                  : 0,
              avgResolutionTimeMs: avgResolutionTime,
              avgFirstResponseTimeMs: avgFirstResponseTime,
              avgSatisfactionScore,
            },
          };
        })
      );

      return agentId ? performanceData[0] : performanceData;
    } catch (error) {
      logger.error('Failed to get agent performance', { error });
      throw error;
    }
  }

  /**
   * Get AI performance metrics
   */
  async getAIPerformance(dateRange?: { startDate: Date; endDate: Date }) {
    try {
      const where: any = {};

      if (dateRange) {
        where.created_at = {
          [Op.between]: [dateRange.startDate, dateRange.endDate],
        };
      }

      const [
        totalAIResponses,
        successfulAIHandling,
        escalatedTickets,
        avgAIConfidence,
        aiResponsesByConfidence,
      ] = await Promise.all([
        Message.count({
          where: {
            ...where,
            is_ai_generated: true,
          },
        }),
        Ticket.count({
          where: {
            ...where,
            ai_handled: true,
          },
        }),
        Ticket.count({
          where: {
            ...where,
            status: TicketStatus.ESCALATED,
          },
        }),
        this.getAvgAIConfidence(where),
        this.getAIResponsesByConfidence(where),
      ]);

      return {
        totalAIResponses,
        successfulAIHandling,
        escalatedTickets,
        aiHandlingRate:
          totalAIResponses > 0
            ? Math.round((successfulAIHandling / totalAIResponses) * 100)
            : 0,
        escalationRate:
          totalAIResponses > 0
            ? Math.round((escalatedTickets / totalAIResponses) * 100)
            : 0,
        avgAIConfidence: Math.round(avgAIConfidence * 100),
        confidenceDistribution: aiResponsesByConfidence,
      };
    } catch (error) {
      logger.error('Failed to get AI performance', { error });
      throw error;
    }
  }

  /**
   * Get customer satisfaction metrics
   */
  async getCustomerSatisfaction(dateRange?: { startDate: Date; endDate: Date }) {
    try {
      const where: any = {
        customer_satisfaction_score: { [Op.not]: null },
      };

      if (dateRange) {
        where.created_at = {
          [Op.between]: [dateRange.startDate, dateRange.endDate],
        };
      }

      const tickets = await Ticket.findAll({
        where,
        attributes: ['customer_satisfaction_score', 'customer_feedback'],
      });

      const scores = tickets.map((t) => t.customer_satisfaction_score!);
      const totalResponses = scores.length;

      if (totalResponses === 0) {
        return {
          totalResponses: 0,
          avgScore: 0,
          distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
          nps: 0,
        };
      }

      const avgScore = scores.reduce((sum, score) => sum + score, 0) / totalResponses;

      const distribution = scores.reduce((acc, score) => {
        acc[score] = (acc[score] || 0) + 1;
        return acc;
      }, {} as Record<number, number>);

      // Calculate NPS (Net Promoter Score)
      // Promoters: 4-5, Passives: 3, Detractors: 1-2
      const promoters = (distribution[4] || 0) + (distribution[5] || 0);
      const detractors = (distribution[1] || 0) + (distribution[2] || 0);
      const nps = Math.round(((promoters - detractors) / totalResponses) * 100);

      return {
        totalResponses,
        avgScore: Math.round(avgScore * 10) / 10,
        distribution,
        nps,
      };
    } catch (error) {
      logger.error('Failed to get customer satisfaction', { error });
      throw error;
    }
  }

  /**
   * Generate custom report
   */
  async generateReport(params: {
    startDate: Date;
    endDate: Date;
    metrics: string[];
    groupBy?: 'day' | 'week' | 'month';
  }) {
    try {
      const { startDate, endDate, metrics } = params;
      const dateRange = { startDate, endDate };

      const report: Record<string, any> = {
        period: {
          startDate,
          endDate,
          days: Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)),
        },
        data: {},
      };

      // Generate requested metrics
      for (const metric of metrics) {
        switch (metric) {
          case 'overview':
            report.data.overview = await this.getDashboardOverview(dateRange);
            break;
          case 'trends':
            report.data.trends = await this.getTicketTrends(report.period.days);
            break;
          case 'agents':
            report.data.agents = await this.getAgentPerformance();
            break;
          case 'ai':
            report.data.ai = await this.getAIPerformance(dateRange);
            break;
          case 'satisfaction':
            report.data.satisfaction = await this.getCustomerSatisfaction(dateRange);
            break;
        }
      }

      logger.info('Custom report generated', { startDate, endDate, metrics });

      return report;
    } catch (error) {
      logger.error('Failed to generate report', { error });
      throw error;
    }
  }

  // Helper methods

  private async getTotalTickets(where: any): Promise<number> {
    return Ticket.count({ where });
  }

  private async getTicketsByStatus(status: TicketStatus, where: any): Promise<number> {
    return Ticket.count({ where: { ...where, status } });
  }

  private async getAvgResolutionTime(where: any): Promise<number> {
    const tickets = await Ticket.findAll({
      where: {
        ...where,
        resolved_at: { [Op.not]: null },
      },
      attributes: ['created_at', 'resolved_at'],
    });

    if (tickets.length === 0) return 0;

    const totalTime = tickets.reduce((sum, ticket) => {
      return (
        sum +
        (new Date(ticket.resolved_at!).getTime() - new Date(ticket.created_at).getTime())
      );
    }, 0);

    return Math.round(totalTime / tickets.length);
  }

  private async getAvgFirstResponseTime(where: any): Promise<number> {
    const tickets = await Ticket.findAll({
      where: {
        ...where,
        first_response_at: { [Op.not]: null },
      },
      attributes: ['created_at', 'first_response_at'],
    });

    if (tickets.length === 0) return 0;

    const totalTime = tickets.reduce((sum, ticket) => {
      return (
        sum +
        (new Date(ticket.first_response_at!).getTime() -
          new Date(ticket.created_at).getTime())
      );
    }, 0);

    return Math.round(totalTime / tickets.length);
  }

  private async getAIHandlingRate(where: any): Promise<number> {
    const [total, aiHandled] = await Promise.all([
      Ticket.count({ where }),
      Ticket.count({ where: { ...where, ai_handled: true } }),
    ]);

    return total > 0 ? Math.round((aiHandled / total) * 100) : 0;
  }

  private async getEscalationRate(where: any): Promise<number> {
    const [total, escalated] = await Promise.all([
      Ticket.count({ where }),
      Ticket.count({ where: { ...where, status: TicketStatus.ESCALATED } }),
    ]);

    return total > 0 ? Math.round((escalated / total) * 100) : 0;
  }

  private async getSentimentDistribution(where: any) {
    const tickets = await Ticket.findAll({
      where,
      attributes: ['sentiment'],
    });

    return tickets.reduce((acc, ticket) => {
      acc[ticket.sentiment] = (acc[ticket.sentiment] || 0) + 1;
      return acc;
    }, {} as Record<Sentiment, number>);
  }

  private async getCategoryDistribution(where: any) {
    const tickets = await Ticket.findAll({
      where,
      attributes: ['category'],
    });

    return tickets.reduce((acc, ticket) => {
      acc[ticket.category] = (acc[ticket.category] || 0) + 1;
      return acc;
    }, {} as Record<TicketCategory, number>);
  }

  private async getPriorityDistribution(where: any) {
    const tickets = await Ticket.findAll({
      where,
      attributes: ['priority'],
    });

    return tickets.reduce((acc, ticket) => {
      acc[ticket.priority] = (acc[ticket.priority] || 0) + 1;
      return acc;
    }, {} as Record<TicketPriority, number>);
  }

  private async getAvgSatisfactionScore(where: any): Promise<number> {
    const tickets = await Ticket.findAll({
      where: {
        ...where,
        customer_satisfaction_score: { [Op.not]: null },
      },
      attributes: ['customer_satisfaction_score'],
    });

    if (tickets.length === 0) return 0;

    const avgScore =
      tickets.reduce((sum, ticket) => sum + ticket.customer_satisfaction_score!, 0) /
      tickets.length;

    return Math.round(avgScore * 10) / 10;
  }

  private async getAgentAvgResolutionTime(agentId: string): Promise<number> {
    return this.getAvgResolutionTime({ assigned_agent_id: agentId });
  }

  private async getAgentAvgSatisfactionScore(agentId: string): Promise<number> {
    return this.getAvgSatisfactionScore({ assigned_agent_id: agentId });
  }

  private async getAgentAvgFirstResponseTime(agentId: string): Promise<number> {
    return this.getAvgFirstResponseTime({ assigned_agent_id: agentId });
  }

  private async getAvgAIConfidence(where: any): Promise<number> {
    const messages = await Message.findAll({
      where: {
        ...where,
        is_ai_generated: true,
        confidence: { [Op.not]: null },
      },
      attributes: ['confidence'],
    });

    if (messages.length === 0) return 0;

    const avgConfidence =
      messages.reduce((sum, msg) => sum + msg.confidence!, 0) / messages.length;

    return avgConfidence;
  }

  private async getAIResponsesByConfidence(where: any) {
    const messages = await Message.findAll({
      where: {
        ...where,
        is_ai_generated: true,
        confidence: { [Op.not]: null },
      },
      attributes: ['confidence'],
    });

    // Group by confidence ranges
    const ranges = {
      high: 0, // 0.8 - 1.0
      medium: 0, // 0.6 - 0.8
      low: 0, // 0 - 0.6
    };

    messages.forEach((msg) => {
      const conf = msg.confidence!;
      if (conf >= 0.8) ranges.high++;
      else if (conf >= 0.6) ranges.medium++;
      else ranges.low++;
    });

    return ranges;
  }
}

export default new AnalyticsService();

