/**
 * Database Configuration - Sequelize Setup
 * PostgreSQL connection with connection pooling
 */

import { Sequelize } from 'sequelize-typescript';
import config from './index';
import logger from '../utils/logger';

const sequelize = new Sequelize({
  dialect: 'postgres',
  host: config.database.host,
  port: config.database.port,
  database: config.database.name,
  username: config.database.user,
  password: config.database.password,
  logging: config.app.env === 'development' ? (msg) => logger.debug(msg) : false,
  pool: {
    min: config.database.pool.min,
    max: config.database.pool.max,
    acquire: 30000,
    idle: 10000,
  },
  define: {
    timestamps: true,
    underscored: true,
    freezeTableName: true,
  },
  models: [__dirname + '/../models/**/*.model.ts'],
});

export const connectDatabase = async (): Promise<void> => {
  try {
    await sequelize.authenticate();
    logger.info('✅ Database connection established successfully');

    if (config.app.env === 'development') {
      await sequelize.sync({ alter: false });
      logger.info('✅ Database models synchronized');
    }
  } catch (error) {
    logger.error('❌ Unable to connect to the database:', error);
    throw error;
  }
};

export const closeDatabase = async (): Promise<void> => {
  try {
    await sequelize.close();
    logger.info('✅ Database connection closed');
  } catch (error) {
    logger.error('❌ Error closing database connection:', error);
    throw error;
  }
};

export default sequelize;

