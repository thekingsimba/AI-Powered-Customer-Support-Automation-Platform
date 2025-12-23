/**
 * Ticket Routes
 * Defines all ticket-related endpoints
 */

import { Router } from 'express';
import ticketController from '../controllers/ticket.controller';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validator';
import { aiChatLimiter } from '../middleware/rate-limiter';
import Joi from 'joi';
import { TicketStatus, TicketPriority, TicketCategory, UserRole } from '../types';

const router = Router();

// Validation schemas
const createTicketSchema = {
  body: Joi.object({
    subject: Joi.string().min(5).max(500).required(),
    description: Joi.string().min(10).max(10000).required(),
    priority: Joi.string()
      .valid(...Object.values(TicketPriority))
      .optional(),
    category: Joi.string()
      .valid(...Object.values(TicketCategory))
      .optional(),
  }),
};

const updateStatusSchema = {
  body: Joi.object({
    status: Joi.string()
      .valid(...Object.values(TicketStatus))
      .required(),
  }),
};

const assignTicketSchema = {
  body: Joi.object({
    agentId: Joi.string().uuid().required(),
  }),
};

const updatePrioritySchema = {
  body: Joi.object({
    priority: Joi.string()
      .valid(...Object.values(TicketPriority))
      .required(),
  }),
};

const satisfactionSchema = {
  body: Joi.object({
    score: Joi.number().integer().min(1).max(5).required(),
    feedback: Joi.string().max(1000).optional(),
  }),
};

const addMessageSchema = {
  body: Joi.object({
    content: Joi.string().min(1).max(10000).required(),
    isInternal: Joi.boolean().optional(),
  }),
};

const aiResponseSchema = {
  body: Joi.object({
    message: Joi.string().min(1).max(2000).required(),
  }),
};

const escalateSchema = {
  body: Joi.object({
    reason: Joi.string().max(500).optional(),
  }),
};

const searchSchema = {
  query: Joi.object({
    q: Joi.string().min(1).required(),
    page: Joi.number().integer().min(1).optional(),
    limit: Joi.number().integer().min(1).max(100).optional(),
  }),
};

// All routes require authentication
router.use(authenticate);

// Get statistics (before /:id to avoid route conflicts)
router.get('/statistics', ticketController.getStatistics);

// Search tickets
router.get('/search', validate(searchSchema), ticketController.searchTickets);

// Escalation stats (agent/admin only)
router.get(
  '/escalation/stats',
  authorize(UserRole.AGENT, UserRole.ADMIN),
  ticketController.getEscalationStats
);

// Ticket CRUD
router.post('/', validate(createTicketSchema), ticketController.createTicket);
router.get('/', ticketController.listTickets);
router.get('/:id', ticketController.getTicket);

// Ticket actions
router.patch(
  '/:id/status',
  authorize(UserRole.AGENT, UserRole.ADMIN),
  validate(updateStatusSchema),
  ticketController.updateStatus
);

router.post(
  '/:id/assign',
  authorize(UserRole.AGENT, UserRole.ADMIN),
  validate(assignTicketSchema),
  ticketController.assignTicket
);

router.patch(
  '/:id/priority',
  authorize(UserRole.AGENT, UserRole.ADMIN),
  validate(updatePrioritySchema),
  ticketController.updatePriority
);

router.post(
  '/:id/satisfaction',
  validate(satisfactionSchema),
  ticketController.addSatisfactionScore
);

router.post(
  '/:id/escalate',
  validate(escalateSchema),
  ticketController.escalateTicket
);

// Messages
router.get('/:id/messages', ticketController.getMessages);
router.post('/:id/messages', validate(addMessageSchema), ticketController.addMessage);
router.post(
  '/:id/ai-response',
  aiChatLimiter,
  validate(aiResponseSchema),
  ticketController.getAIResponse
);

export default router;

