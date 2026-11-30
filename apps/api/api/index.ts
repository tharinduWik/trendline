import type { IncomingMessage, ServerResponse } from 'node:http';
import { connectDatabase } from '@trendline/database';
import { createApp } from '../src/app.js';

const app = createApp();
let connection: Promise<unknown> | undefined;

export default async function handler(request: IncomingMessage, response: ServerResponse) {
  try {
    connection ??= connectDatabase({ role: 'api', maxPoolSize: 5 });
    await connection;
    app(request, response);
  } catch {
    connection = undefined;
    response.statusCode = 503;
    response.setHeader('Content-Type', 'application/json');
    response.setHeader('Cache-Control', 'private, no-store');
    response.end(
      JSON.stringify({ error: { code: 'DATABASE_UNAVAILABLE', message: 'Service unavailable.' } }),
    );
  }
}
