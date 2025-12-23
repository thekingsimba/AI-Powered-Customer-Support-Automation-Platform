/**
 * Winston Logger Configuration
 * Structured logging with CloudWatch integration
 */

import winston from 'winston';
import config from '../config';

const { combine, timestamp, printf, errors, json, colorize } = winston.format;

// Custom log format for development
const devFormat = printf(({ level, message, timestamp, ...metadata }) => {
  let msg = `${timestamp} [${level}]: ${message}`;
  
  if (Object.keys(metadata).length > 0) {
    msg += ` ${JSON.stringify(metadata)}`;
  }
  
  return msg;
});

// Create logger instance
const logger = winston.createLogger({
  level: config.logging.level,
  format: combine(
    errors({ stack: true }),
    timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    config.logging.format === 'json' ? json() : devFormat
  ),
  defaultMeta: {
    service: config.app.name,
    environment: config.app.env,
  },
  transports: [
    // Console transport
    new winston.transports.Console({
      format: config.app.env === 'development' 
        ? combine(colorize(), devFormat)
        : json(),
    }),
    
    // File transport for errors
    new winston.transports.File({
      filename: 'logs/error.log',
      level: 'error',
      maxsize: 5242880, // 5MB
      maxFiles: 5,
    }),
    
    // File transport for all logs
    new winston.transports.File({
      filename: 'logs/combined.log',
      maxsize: 5242880, // 5MB
      maxFiles: 5,
    }),
  ],
  exceptionHandlers: [
    new winston.transports.File({ filename: 'logs/exceptions.log' }),
  ],
  rejectionHandlers: [
    new winston.transports.File({ filename: 'logs/rejections.log' }),
  ],
});

// Add CloudWatch transport in production
if (config.app.env === 'production' && config.aws.cloudWatchLogGroup) {
  // CloudWatch integration would go here
  // Commented out for now as it requires AWS credentials
  /*
  import CloudWatchTransport from 'winston-cloudwatch';
  
  logger.add(new CloudWatchTransport({
    logGroupName: config.aws.cloudWatchLogGroup,
    logStreamName: `${config.app.name}-${new Date().toISOString().split('T')[0]}`,
    awsRegion: config.aws.region,
    jsonMessage: true,
  }));
  */
}

export default logger;

