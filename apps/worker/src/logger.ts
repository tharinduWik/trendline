import pino from 'pino';
import { getServerEnv } from '@trendline/config/server';

const env = getServerEnv();

export const logger = pino({
  level: env.APP_ENV === 'production' ? 'info' : 'debug',
  timestamp: pino.stdTimeFunctions.isoTime,
});
