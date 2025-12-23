/**
 * Chat Controller
 * Handles HTTP requests for real-time chat operations
 */

import { Request, Response } from 'express';
import { chatService } from '../services/websocket';
import { MessageSender } from '../types';
import { ApiResponse } from '../utils/response';
import { asyncHandler } from '../middleware/async-handler';
import logger from '../utils/logger';

export class ChatController {
  /**
   * Send message via HTTP (for clients without WebSocket)
   * POST /api/v1/chat/messages
   */
  sendMessage = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const userRole = req.userRole!;
    const { ticketId, content, isInternal } = req.body;

    const senderType =
      userRole === 'agent' ? MessageSender.AGENT : MessageSender.USER;

    const message = await chatService.sendMessage({
      ticketId,
      senderId: userId,
      senderType,
      content,
      isInternal,
    });

    logger.info('Message sent via HTTP', { ticketId, messageId: message.id });

    return ApiResponse.created(res, message, 'Message sent successfully');
  });

  /**
   * Get AI response via HTTP
   * POST /api/v1/chat/ai-response
   */
  getAIResponse = asyncHandler(async (req: Request, res: Response) => {
    const { ticketId, message } = req.body;

    const aiMessage = await chatService.getAIResponse(ticketId, message);

    if (!aiMessage) {
      return ApiResponse.success(
        res,
        { escalated: true },
        'Ticket escalated to human agent'
      );
    }

    logger.info('AI response generated via HTTP', {
      ticketId,
      messageId: aiMessage.id,
    });

    return ApiResponse.success(res, aiMessage, 'AI response generated');
  });

  /**
   * Get online users
   * GET /api/v1/chat/online-users
   */
  getOnlineUsers = asyncHandler(async (_req: Request, res: Response) => {
    const onlineUsers = chatService.getOnlineUsers();
    const count = chatService.getOnlineUsersCount();

    return ApiResponse.success(
      res,
      {
        count,
        users: onlineUsers,
      },
      'Online users retrieved'
    );
  });

  /**
   * Check if user is online
   * GET /api/v1/chat/online-status/:userId
   */
  checkUserOnline = asyncHandler(async (req: Request, res: Response) => {
    const { userId } = req.params;

    const isOnline = chatService.isUserOnline(userId);

    return ApiResponse.success(
      res,
      {
        userId,
        isOnline,
      },
      'User status retrieved'
    );
  });
}

export default new ChatController();

