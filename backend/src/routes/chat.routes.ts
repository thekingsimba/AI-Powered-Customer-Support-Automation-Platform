/**
 * Chat Routes
 * Defines real-time chat endpoints
 */

import { Router } from 'express';
import chatController from '../controllers/chat.controller';
import { authenticate } from '../middleware/auth';
import { validate } from '../middleware/validator';
import { aiChatLimiter } from '../middleware/rate-limiter';
import Joi from 'joi';

const router = Router();

// Validation schemas
const sendMessageSchema = {
  body: Joi.object({
    ticketId: Joi.string().uuid().required(),
    content: Joi.string().min(1).max(10000).required(),
    isInternal: Joi.boolean().optional(),
  }),
};

const aiResponseSchema = {
  body: Joi.object({
    ticketId: Joi.string().uuid().required(),
    message: Joi.string().min(1).max(2000).required(),
  }),
};

// All routes require authentication
router.use(authenticate);

// Send message
router.post('/messages', validate(sendMessageSchema), chatController.sendMessage);

// Get AI response
router.post(
  '/ai-response',
  aiChatLimiter,
  validate(aiResponseSchema),
  chatController.getAIResponse
);

// Online users
router.get('/online-users', chatController.getOnlineUsers);
router.get('/online-status/:userId', chatController.checkUserOnline);

export default router;

