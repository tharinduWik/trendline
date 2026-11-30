import { Agenda, type Job } from 'agenda';
import mongoose from 'mongoose';
import { logger } from './logger.js';
import { getServerEnv } from '@trendline/config/server';

let agendaInstance: Agenda | null = null;

export async function initAgenda(): Promise<Agenda | null> {
  const env = getServerEnv();

  if (!env.AUTOMATION_ENABLED) {
    logger.info('Background automation is disabled by configuration (AUTOMATION_ENABLED=false).');
    return null;
  }

  if (!mongoose.connection.db) {
    logger.warn('Cannot initialize Agenda: MongoDB connection is not active.');
    return null;
  }

  try {
    agendaInstance = new Agenda({
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      mongo: mongoose.connection.db as any,
      maxConcurrency: 5,
      defaultConcurrency: 2,
      defaultLockLifetime: 10 * 60 * 1000, // 10 minutes
    });

    // Development lifecycle test job
    agendaInstance.define('dev-health-pulse', async (job: Job) => {
      logger.info({ jobId: job.attrs._id }, '[Agenda] Running dev-health-pulse check...');
    });

    await agendaInstance.start();
    logger.info('Agenda background job engine initialized and started.');

    return agendaInstance;
  } catch (err) {
    logger.error({ err }, 'Failed to initialize Agenda.');
    return null;
  }
}

export async function stopAgenda(): Promise<void> {
  if (agendaInstance) {
    logger.info('Stopping Agenda job engine...');
    await agendaInstance.stop();
    agendaInstance = null;
    logger.info('Agenda stopped.');
  }
}
