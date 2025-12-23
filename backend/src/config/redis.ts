/**
 * Redis Configuration
 * Caching and session management
 */

import Redis from 'ioredis';
import config from './index';
import logger from '../utils/logger';

const redis = new Redis({
  host: config.redis.host,
  port: config.redis.port,
  password: config.redis.password,
  db: config.redis.db,
  retryStrategy: (times: number) => {
    const delay = Math.min(times * 50, 2000);
    return delay;
  },
  maxRetriesPerRequest: 3,
});

redis.on('connect', () => {
  logger.info('✅ Redis connection established');
});

redis.on('error', (error) => {
  logger.error('❌ Redis connection error:', error);
});

redis.on('ready', () => {
  logger.info('✅ Redis is ready to accept commands');
});

redis.on('close', () => {
  logger.warn('⚠️  Redis connection closed');
});

export const closeRedis = async (): Promise<void> => {
  try {
    await redis.quit();
    logger.info('✅ Redis connection closed gracefully');
  } catch (error) {
    logger.error('❌ Error closing Redis connection:', error);
    throw error;
  }
};

export default redis;

