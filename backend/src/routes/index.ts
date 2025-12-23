/**
 * Main Routes Index
 * Aggregates all route modules
 */

import { Router } from 'express';
import authRoutes from './auth.routes';
import ticketRoutes from './ticket.routes';

const router = Router();

// Mount routes
router.use('/auth', authRoutes);
router.use('/tickets', ticketRoutes);

// Health check for API
router.get('/health', (_req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date(),
    service: 'api',
  });
});

export default router;
