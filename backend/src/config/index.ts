/**
 * Centralized Configuration Management
 * Loads and validates all environment variables
 */

import dotenv from 'dotenv';
import path from 'path';

// Load environment variables
dotenv.config({ path: path.join(__dirname, '../../.env') });

interface IConfig {
  app: {
    name: string;
    env: string;
    port: number;
    apiVersion: string;
  };
  database: {
    host: string;
    port: number;
    name: string;
    user: string;
    password: string;
    pool: {
      min: number;
      max: number;
    };
  };
  redis: {
    host: string;
    port: number;
    password?: string;
    db: number;
  };
  jwt: {
    secret: string;
    expiresIn: string;
    refreshSecret: string;
    refreshExpiresIn: string;
  };
  openai: {
    apiKey: string;
    model: string;
    embeddingModel: string;
    maxTokens: number;
    temperature: number;
  };
  pinecone: {
    apiKey: string;
    environment: string;
    indexName: string;
    dimension: number;
    metric: string;
  };
  aws: {
    region: string;
    accessKeyId: string;
    secretAccessKey: string;
    s3Bucket: string;
    cloudWatchLogGroup: string;
  };
  email: {
    host: string;
    port: number;
    secure: boolean;
    user: string;
    password: string;
    from: string;
  };
  rateLimit: {
    windowMs: number;
    maxRequests: number;
  };
  cors: {
    origin: string;
    credentials: boolean;
  };
  logging: {
    level: string;
    format: string;
  };
  ai: {
    confidenceThreshold: number;
    maxRetries: number;
    timeoutMs: number;
  };
  rag: {
    topK: number;
    chunkSize: number;
    chunkOverlap: number;
  };
  escalation: {
    sentimentThreshold: string;
    timeoutMs: number;
    maxAiAttempts: number;
  };
  websocket: {
    pingInterval: number;
    pingTimeout: number;
  };
  features: {
    enableAiChat: boolean;
    enableAutoClassification: boolean;
    enableSentimentAnalysis: boolean;
    enableAnalytics: boolean;
  };
}

const config: IConfig = {
  app: {
    name: process.env.APP_NAME || 'AI Support Platform',
    env: process.env.NODE_ENV || 'development',
    port: parseInt(process.env.PORT || '3000', 10),
    apiVersion: process.env.API_VERSION || 'v1',
  },
  database: {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432', 10),
    name: process.env.DB_NAME || 'ai_support_platform',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || '',
    pool: {
      min: parseInt(process.env.DB_POOL_MIN || '2', 10),
      max: parseInt(process.env.DB_POOL_MAX || '10', 10),
    },
  },
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379', 10),
    password: process.env.REDIS_PASSWORD,
    db: parseInt(process.env.REDIS_DB || '0', 10),
  },
  jwt: {
    secret: process.env.JWT_SECRET || 'your-secret-key',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    refreshSecret: process.env.JWT_REFRESH_SECRET || 'your-refresh-secret',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '30d',
  },
  openai: {
    apiKey: process.env.OPENAI_API_KEY || '',
    model: process.env.OPENAI_MODEL || 'gpt-4-turbo-preview',
    embeddingModel: process.env.OPENAI_EMBEDDING_MODEL || 'text-embedding-ada-002',
    maxTokens: parseInt(process.env.OPENAI_MAX_TOKENS || '2000', 10),
    temperature: parseFloat(process.env.OPENAI_TEMPERATURE || '0.7'),
  },
  pinecone: {
    apiKey: process.env.PINECONE_API_KEY || '',
    environment: process.env.PINECONE_ENVIRONMENT || 'us-east-1-aws',
    indexName: process.env.PINECONE_INDEX_NAME || 'support-knowledge-base',
    dimension: parseInt(process.env.PINECONE_DIMENSION || '1536', 10),
    metric: process.env.PINECONE_METRIC || 'cosine',
  },
  aws: {
    region: process.env.AWS_REGION || 'us-east-1',
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || '',
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || '',
    s3Bucket: process.env.AWS_S3_BUCKET || '',
    cloudWatchLogGroup: process.env.AWS_CLOUDWATCH_LOG_GROUP || '',
  },
  email: {
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT || '587', 10),
    secure: process.env.SMTP_SECURE === 'true',
    user: process.env.SMTP_USER || '',
    password: process.env.SMTP_PASSWORD || '',
    from: process.env.SMTP_FROM || 'noreply@aisupport.com',
  },
  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000', 10),
    maxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100', 10),
  },
  cors: {
    origin: process.env.CORS_ORIGIN || 'http://localhost:4200',
    credentials: process.env.CORS_CREDENTIALS === 'true',
  },
  logging: {
    level: process.env.LOG_LEVEL || 'info',
    format: process.env.LOG_FORMAT || 'json',
  },
  ai: {
    confidenceThreshold: parseFloat(process.env.AI_CONFIDENCE_THRESHOLD || '0.6'),
    maxRetries: parseInt(process.env.AI_MAX_RETRIES || '3', 10),
    timeoutMs: parseInt(process.env.AI_TIMEOUT_MS || '30000', 10),
  },
  rag: {
    topK: parseInt(process.env.RAG_TOP_K || '5', 10),
    chunkSize: parseInt(process.env.RAG_CHUNK_SIZE || '1000', 10),
    chunkOverlap: parseInt(process.env.RAG_CHUNK_OVERLAP || '200', 10),
  },
  escalation: {
    sentimentThreshold: process.env.ESCALATION_SENTIMENT_THRESHOLD || 'negative',
    timeoutMs: parseInt(process.env.ESCALATION_TIMEOUT_MS || '3600000', 10),
    maxAiAttempts: parseInt(process.env.ESCALATION_MAX_AI_ATTEMPTS || '3', 10),
  },
  websocket: {
    pingInterval: parseInt(process.env.WS_PING_INTERVAL || '25000', 10),
    pingTimeout: parseInt(process.env.WS_PING_TIMEOUT || '60000', 10),
  },
  features: {
    enableAiChat: process.env.ENABLE_AI_CHAT !== 'false',
    enableAutoClassification: process.env.ENABLE_AUTO_CLASSIFICATION !== 'false',
    enableSentimentAnalysis: process.env.ENABLE_SENTIMENT_ANALYSIS !== 'false',
    enableAnalytics: process.env.ENABLE_ANALYTICS !== 'false',
  },
};

// Validate critical configuration
const validateConfig = (): void => {
  const requiredEnvVars = [
    'JWT_SECRET',
    'DB_PASSWORD',
  ];

  const missingVars = requiredEnvVars.filter((varName) => !process.env[varName]);

  if (missingVars.length > 0 && config.app.env === 'production') {
    throw new Error(
      `Missing required environment variables: ${missingVars.join(', ')}`
    );
  }

  // Warn about missing AI service keys
  if (!config.openai.apiKey) {
    console.warn('⚠️  OPENAI_API_KEY is not set. AI features will be disabled.');
  }

  if (!config.pinecone.apiKey) {
    console.warn('⚠️  PINECONE_API_KEY is not set. RAG features will be disabled.');
  }
};

// Run validation
validateConfig();

export default config;

