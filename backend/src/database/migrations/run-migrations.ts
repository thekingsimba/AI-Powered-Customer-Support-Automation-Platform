/**
 * Migration Runner
 * Executes all database migrations in order
 */

import sequelize from '../../config/database';
import logger from '../../utils/logger';
import * as migration001 from './001-create-users-table';
import * as migration002 from './002-create-tickets-table';
import * as migration003 from './003-create-messages-table';
import * as migration004 from './004-create-knowledge-base-table';
import * as migration005 from './005-create-analytics-table';

const migrations = [
  { name: '001-create-users-table', ...migration001 },
  { name: '002-create-tickets-table', ...migration002 },
  { name: '003-create-messages-table', ...migration003 },
  { name: '004-create-knowledge-base-table', ...migration004 },
  { name: '005-create-analytics-table', ...migration005 },
];

async function runMigrations(): Promise<void> {
  try {
    logger.info('🔄 Starting database migrations...');

    await sequelize.authenticate();
    logger.info('✅ Database connection established');

    for (const migration of migrations) {
      logger.info(`Running migration: ${migration.name}`);
      await migration.up(sequelize.getQueryInterface());
      logger.info(`✅ Migration completed: ${migration.name}`);
    }

    logger.info('🎉 All migrations completed successfully');
    process.exit(0);
  } catch (error) {
    logger.error('❌ Migration failed:', error);
    process.exit(1);
  }
}

// Run migrations if this file is executed directly
if (require.main === module) {
  runMigrations();
}

export { runMigrations };

