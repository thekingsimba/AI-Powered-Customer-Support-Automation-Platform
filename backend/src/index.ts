/**
 * Application Entry Point
 * Initializes and starts the Express server
 */

import { createServer } from 'http';
import app from './app';
import config from './config';
import { connectDatabase, closeDatabase } from './config/database';
import { closeRedis } from './config/redis';
import { websocketService } from './services/websocket';
import logger from './utils/logger';

const PORT = config.app.port;

// Graceful shutdown handler
const gracefulShutdown = async (signal: string): Promise<void> => {
  logger.info(`${signal} received. Starting graceful shutdown...`);

  try {
    // Close WebSocket server
    await websocketService.shutdown();
    
    // Close database connections
    await closeDatabase();
    await closeRedis();

    logger.info('✅ All connections closed. Shutting down...');
    process.exit(0);
  } catch (error) {
    logger.error('❌ Error during shutdown:', error);
    process.exit(1);
  }
};

// Start server
const startServer = async (): Promise<void> => {
  try {
    // Connect to database
    await connectDatabase();

    // Create HTTP server
    const httpServer = createServer(app);

    // Initialize WebSocket
    websocketService.initialize(httpServer);

    // Start server
    const server = httpServer.listen(PORT, () => {
      logger.info(`
╔════════════════════════════════════════════════════════════════╗
║                                                                ║
║   🚀 AI-Powered Customer Support Platform - Backend API       ║
║                                                                ║
║   Environment: ${config.app.env.padEnd(47)}║
║   Port:        ${PORT.toString().padEnd(47)}║
║   API Version: ${config.app.apiVersion.padEnd(47)}║
║                                                                ║
║   Health:      http://localhost:${PORT}/health${' '.repeat(24)}║
║   API:         http://localhost:${PORT}/api/${config.app.apiVersion}${' '.repeat(18)}║
║                                                                ║
╚════════════════════════════════════════════════════════════════╝
      `);
    });

    // Graceful shutdown handlers
    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));

    // Handle uncaught exceptions
    process.on('uncaughtException', (error: Error) => {
      logger.error('Uncaught Exception:', error);
      gracefulShutdown('uncaughtException');
    });

    // Handle unhandled promise rejections
    process.on('unhandledRejection', (reason: any) => {
      logger.error('Unhandled Rejection:', reason);
      gracefulShutdown('unhandledRejection');
    });

  } catch (error) {
    logger.error('❌ Failed to start server:', error);
    process.exit(1);
  }
};

// Initialize application
startServer();

