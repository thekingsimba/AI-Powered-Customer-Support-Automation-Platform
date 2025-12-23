/**
 * Chat Service
 * Handles real-time chat operations with WebSocket integration
 */

import { messageService } from '../tickets';
import { ragService } from '../ai';
import websocketService from './websocket.service';
import { MessageSender } from '../../types';
import logger from '../../utils/logger';

export class ChatService {
  /**
   * Send message in real-time
   */
  async sendMessage(data: {
    ticketId: string;
    senderId: string;
    senderType: MessageSender;
    content: string;
    isInternal?: boolean;
  }) {
    try {
      // Create message in database
      const message = await messageService.addMessage(data);

      // Broadcast via WebSocket
      websocketService.sendToTicket(data.ticketId, 'message-created', {
        message: message.toJSON(),
        timestamp: new Date(),
      });

      logger.info('Real-time message sent', {
        ticketId: data.ticketId,
        messageId: message.id,
      });

      return message;
    } catch (error) {
      logger.error('Failed to send real-time message', { error });
      throw error;
    }
  }

  /**
   * Get AI response in real-time
   */
  async getAIResponse(ticketId: string, userMessage: string) {
    try {
      // Notify that AI is processing
      websocketService.sendToTicket(ticketId, 'ai-thinking', {
        ticketId,
        timestamp: new Date(),
      });

      // Generate AI response
      const aiMessage = await messageService.generateAIResponse(ticketId, userMessage);

      if (aiMessage) {
        // Broadcast AI response
        websocketService.sendToTicket(ticketId, 'ai-response', {
          message: aiMessage.toJSON(),
          timestamp: new Date(),
        });

        logger.info('Real-time AI response sent', {
          ticketId,
          messageId: aiMessage.id,
          confidence: aiMessage.confidence,
        });
      } else {
        // Ticket was escalated
        websocketService.sendToTicket(ticketId, 'ticket-escalated', {
          ticketId,
          reason: 'AI confidence below threshold',
          timestamp: new Date(),
        });
      }

      return aiMessage;
    } catch (error) {
      logger.error('Failed to get AI response', { error });
      
      // Notify error via WebSocket
      websocketService.sendToTicket(ticketId, 'ai-error', {
        ticketId,
        error: 'Failed to generate AI response',
        timestamp: new Date(),
      });

      throw error;
    }
  }

  /**
   * Notify ticket status change
   */
  notifyStatusChange(ticketId: string, newStatus: string, userId: string) {
    websocketService.sendToTicket(ticketId, 'ticket-status-changed', {
      ticketId,
      status: newStatus,
      changedBy: userId,
      timestamp: new Date(),
    });

    logger.info('Ticket status change notified', { ticketId, newStatus });
  }

  /**
   * Notify ticket assignment
   */
  notifyTicketAssigned(ticketId: string, agentId: string, assignedBy: string) {
    // Notify the ticket room
    websocketService.sendToTicket(ticketId, 'ticket-assigned', {
      ticketId,
      agentId,
      assignedBy,
      timestamp: new Date(),
    });

    // Notify the agent
    websocketService.sendToUser(agentId, 'new-ticket-assigned', {
      ticketId,
      assignedBy,
      timestamp: new Date(),
    });

    logger.info('Ticket assignment notified', { ticketId, agentId });
  }

  /**
   * Notify new ticket created
   */
  notifyNewTicket(ticketId: string, userId: string, category: string) {
    // Broadcast to all agents
    websocketService.broadcast('new-ticket-created', {
      ticketId,
      userId,
      category,
      timestamp: new Date(),
    });

    logger.info('New ticket notification sent', { ticketId });
  }

  /**
   * Send typing indicator
   */
  sendTypingIndicator(ticketId: string, userId: string, isTyping: boolean) {
    websocketService.sendToTicket(ticketId, 'user-typing', {
      ticketId,
      userId,
      isTyping,
      timestamp: new Date(),
    });
  }

  /**
   * Broadcast agent availability status
   */
  broadcastAgentStatus(agentId: string, status: 'online' | 'offline' | 'busy') {
    websocketService.broadcast('agent-status', {
      agentId,
      status,
      timestamp: new Date(),
    });

    logger.info('Agent status broadcasted', { agentId, status });
  }

  /**
   * Get online users count
   */
  getOnlineUsersCount(): number {
    return websocketService.getOnlineUsersCount();
  }

  /**
   * Check if user is online
   */
  isUserOnline(userId: string): boolean {
    return websocketService.isUserOnline(userId);
  }

  /**
   * Get all online users
   */
  getOnlineUsers(): string[] {
    return websocketService.getOnlineUserIds();
  }
}

export default new ChatService();

