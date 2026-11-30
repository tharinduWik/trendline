import { createApp } from './app.js';
import { logger } from './logger.js';
import { getServerEnv } from '@trendline/config/server';
import { connectDatabase, disconnectDatabase } from '@trendline/database';

async function startServer() {
  const env = getServerEnv();
  const app = createApp();

  // Attempt database connection if URI configured (with automatic retry if Atlas rejects initial IP)
  if (env.MONGODB_URI) {
    const tryConnect = async () => {
      try {
        logger.info('Connecting to MongoDB Atlas...');
        await connectDatabase({ role: 'api' });
        logger.info('Connected to MongoDB Atlas successfully.');
        return true;
      } catch (err) {
        logger.warn(
          { err },
          'MongoDB connection failed. Server will continue in degraded mode and retry in 15s.',
        );
        return false;
      }
    };

    const connected = await tryConnect();
    if (!connected) {
      const retryTimer = setInterval(async () => {
        const ok = await tryConnect();
        if (ok) clearInterval(retryTimer);
      }, 15000);
      retryTimer.unref();
    }
  } else {
    logger.info('MONGODB_URI not configured. Running in offline/mock development mode.');
  }

  const server = app.listen(env.API_PORT, () => {
    logger.info(
      `Trendline Express API running at http://localhost:${env.API_PORT}${env.APP_ENV === 'development' ? ' (dev)' : ''}`,
    );
  });

  // Graceful shutdown
  const shutdown = async (signal: string) => {
    logger.info(`Received ${signal}. Shutting down API gracefully...`);
    server.close(async () => {
      logger.info('HTTP server closed.');
      await disconnectDatabase().catch(() => {});
      logger.info('Database disconnected. Exiting process.');
      process.exit(0);
    });

    // Force exit if not closed within 10s
    setTimeout(() => {
      logger.error('Forced shutdown after 10s timeout.');
      process.exit(1);
    }, 10000).unref();
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

startServer().catch(err => {
  logger.fatal({ err }, 'Failed to start Trendline API server.');
  process.exit(1);
});
