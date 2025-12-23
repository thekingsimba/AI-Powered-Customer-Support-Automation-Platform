/**
 * Main Routes Index
 * Aggregates all route modules
 */

import { Router } from 'express';
import authRoutes from './auth.routes';
import ticketRoutes from './ticket.routes';
import chatRoutes from './chat.routes';
import analyticsRoutes from './analytics.routes';
import voiceRoutes from './voice.routes';

const router = Router();

// Mount routes
router.use('/auth', authRoutes);
router.use('/tickets', ticketRoutes);
router.use('/chat', chatRoutes);
router.use('/analytics', analyticsRoutes);
router.use('/voice', voiceRoutes);

// Health check for API
router.get('/health', (_req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date(),
    service: 'api',
  });
});

export default router;
