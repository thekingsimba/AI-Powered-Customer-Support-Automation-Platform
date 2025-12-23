/**
 * Pinecone Configuration
 * Vector database for RAG knowledge base
 */

import { Pinecone } from '@pinecone-database/pinecone';
import config from './index';
import logger from '../utils/logger';

let pineconeClient: Pinecone | null = null;

export const initializePinecone = async (): Promise<Pinecone> => {
  if (pineconeClient) {
    return pineconeClient;
  }

  if (!config.pinecone.apiKey) {
    logger.warn('⚠️  Pinecone API key not configured. RAG features will be disabled.');
    throw new Error('Pinecone API key is required');
  }

  try {
    pineconeClient = new Pinecone({
      apiKey: config.pinecone.apiKey,
    });

    logger.info('✅ Pinecone client initialized');
    return pineconeClient;
  } catch (error) {
    logger.error('❌ Failed to initialize Pinecone:', error);
    throw error;
  }
};

export const getPineconeIndex = async () => {
  const client = await initializePinecone();
  return client.index(config.pinecone.indexName);
};

export default {
  initializePinecone,
  getPineconeIndex,
};

