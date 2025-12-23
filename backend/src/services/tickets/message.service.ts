/**
 * Message Service
 * Handles ticket messages and AI responses
 */

import { Message, Ticket } from '../../models';
import { ragService } from '../ai';
import escalationService from './escalation.service';
import { MessageSender, TicketStatus } from '../../types';
import { NotFoundError } from '../../utils/errors';
import { generateUUID } from '../../utils/helpers';
import logger from '../../utils/logger';

export class MessageService {
  /**
   * Add message to ticket
   */
  async addMessage(data: {
    ticketId: string;
    senderId: string;
    senderType: MessageSender;
    content: string;
    isInternal?: boolean;
  }): Promise<Message> {
    try {
      const ticket = await Ticket.findByPk(data.ticketId);
      if (!ticket) {
        throw new NotFoundError('Ticket');
      }

      const message = await Message.create({
        id: generateUUID(),
        ticket_id: data.ticketId,
        sender_id: data.senderId,
        sender_type: data.senderType,
        content: data.content,
        is_ai_generated: false,
        is_internal: data.isInternal || false,
        metadata: {},
      });

      // Update ticket first_response_at if this is the first response
      if (!ticket.first_response_at && data.senderType !== MessageSender.USER) {
        await ticket.update({ first_response_at: new Date() });
      }

      logger.info('Message added to ticket', {
        ticketId: data.ticketId,
        messageId: message.id,
        senderType: data.senderType,
      });

      return message;
    } catch (error) {
      logger.error('Failed to add message', { error, ticketId: data.ticketId });
      throw error;
    }
  }

  /**
   * Generate AI response for ticket
   */
  async generateAIResponse(ticketId: string, userMessage: string): Promise<Message | null> {
    try {
      const ticket = await Ticket.findByPk(ticketId, {
        include: [
          {
            model: Message,
            as: 'messages',
            order: [['created_at', 'ASC']],
          },
        ],
      });

      if (!ticket) {
        throw new NotFoundError('Ticket');
      }

      // Get conversation history
      const conversationHistory = ticket.messages.map((msg) => ({
        role: msg.sender_type === MessageSender.AI ? 'assistant' : 'user',
        content: msg.content,
      }));

      // Generate AI response using RAG
      const aiResponse = await ragService.answerQuery(userMessage, {
        ticketId: ticket.id,
        userId: ticket.user_id,
        conversationHistory,
      });

      // Update ticket AI attempts and confidence
      await ticket.update({
        ai_attempts: (ticket.ai_attempts || 0) + 1,
        ai_confidence: aiResponse.confidence,
        ai_handled: !aiResponse.shouldEscalate,
      });

      // Check if escalation is needed
      if (aiResponse.shouldEscalate) {
        await escalationService.escalateTicket(
          ticketId,
          aiResponse.escalationReason || 'AI confidence below threshold',
          true
        );

        logger.info('Ticket escalated after AI response', {
          ticketId,
          reason: aiResponse.escalationReason,
        });

        return null; // Don't send AI response if escalating
      }

      // Create AI message
      const aiMessage = await Message.create({
        id: generateUUID(),
        ticket_id: ticketId,
        sender_id: ticket.user_id, // System user ID
        sender_type: MessageSender.AI,
        content: aiResponse.answer,
        is_ai_generated: true,
        confidence: aiResponse.confidence,
        sources: aiResponse.sources.map((s) => s.id),
        metadata: {
          sourceDocuments: aiResponse.sources,
          model: 'gpt-4-turbo-preview',
        },
      });

      logger.info('AI response generated', {
        ticketId,
        messageId: aiMessage.id,
        confidence: aiResponse.confidence,
      });

      return aiMessage;
    } catch (error) {
      logger.error('Failed to generate AI response', { error, ticketId });
      throw error;
    }
  }

  /**
   * Get messages for ticket
   */
  async getMessages(ticketId: string, includeInternal: boolean = false) {
    try {
      const where: any = { ticket_id: ticketId };

      if (!includeInternal) {
        where.is_internal = false;
      }

      const messages = await Message.findAll({
        where,
        order: [['created_at', 'ASC']],
      });

      return messages;
    } catch (error) {
      logger.error('Failed to get messages', { error, ticketId });
      throw error;
    }
  }

  /**
   * Mark message as read
   */
  async markAsRead(messageId: string): Promise<Message> {
    try {
      const message = await Message.findByPk(messageId);
      if (!message) {
        throw new NotFoundError('Message');
      }

      await message.update({
        is_read: true,
        read_at: new Date(),
      });

      return message;
    } catch (error) {
      logger.error('Failed to mark message as read', { error, messageId });
      throw error;
    }
  }

  /**
   * Get unread message count for ticket
   */
  async getUnreadCount(ticketId: string): Promise<number> {
    try {
      const count = await Message.count({
        where: {
          ticket_id: ticketId,
          is_read: false,
        },
      });

      return count;
    } catch (error) {
      logger.error('Failed to get unread count', { error, ticketId });
      throw error;
    }
  }
}

export default new MessageService();

