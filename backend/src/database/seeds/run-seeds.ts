/**
 * Seed Runner
 * Executes all database seeds in order
 */

import sequelize from '../../config/database';
import logger from '../../utils/logger';
import * as seed001 from './001-seed-users';
import * as seed002 from './002-seed-knowledge-base';

const seeds = [
  { name: '001-seed-users', ...seed001 },
  { name: '002-seed-knowledge-base', ...seed002 },
];

async function runSeeds(): Promise<void> {
  try {
    logger.info('🌱 Starting database seeding...');

    await sequelize.authenticate();
    logger.info('✅ Database connection established');

    for (const seed of seeds) {
      logger.info(`Running seed: ${seed.name}`);
      await seed.up(sequelize.getQueryInterface());
      logger.info(`✅ Seed completed: ${seed.name}`);
    }

    logger.info('🎉 All seeds completed successfully');
    process.exit(0);
  } catch (error) {
    logger.error('❌ Seeding failed:', error);
    process.exit(1);
  }
}

// Run seeds if this file is executed directly
if (require.main === module) {
  runSeeds();
}

export { runSeeds };

