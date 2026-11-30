import { logger } from './logger.js';
import { getServerEnv } from '@trendline/config/server';
import { connectDatabase, disconnectDatabase } from '@trendline/database';
import { initAgenda, stopAgenda } from './agenda.js';

async function startWorker() {
  const env = getServerEnv();
  logger.info({ env: env.APP_ENV }, 'Starting Trendline Background Worker...');

  // Connect to database if URI provided
  if (env.MONGODB_URI) {
    try {
      logger.info('Worker connecting to MongoDB Atlas...');
      await connectDatabase({ role: 'worker' });
      logger.info('Worker connected to MongoDB Atlas.');

      // Initialize Agenda if automation is enabled
      await initAgenda();
    } catch (err) {
      logger.error({ err }, 'Worker database connection failed.');
    }
  } else {
    logger.info('MONGODB_URI not configured. Worker running in idle standby mode.');
  }

  logger.info('Trendline Worker process initialized and waiting for tasks.');

  // Graceful shutdown handling
  const shutdown = async (signal: string) => {
    logger.info(`Received ${signal}. Shutting down worker gracefully...`);
    await stopAgenda().catch(() => {});
    await disconnectDatabase().catch(() => {});
    logger.info('Worker cleanly shutdown. Exiting.');
    process.exit(0);
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

startWorker().catch(err => {
  logger.fatal({ err }, 'Fatal error during worker startup.');
  process.exit(1);
});
