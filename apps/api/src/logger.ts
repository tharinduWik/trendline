import pino, { type LoggerOptions } from 'pino';
import { getServerEnv } from '@trendline/config/server';

const env = getServerEnv();

export const loggerOptions: LoggerOptions = {
  level: env.APP_ENV === 'production' ? 'info' : 'debug',
  redact: {
    paths: [
      'req.headers.cookie',
      'req.headers.authorization',
      'req.headers["x-api-key"]',
      'res.headers["set-cookie"]',
      '*.password',
      '*.passwordHash',
      '*.tokenHash',
      '*.apiKey',
      '*.secret',
    ],
    remove: true,
  },
  timestamp: pino.stdTimeFunctions.isoTime,
};

export const logger = pino(loggerOptions);
