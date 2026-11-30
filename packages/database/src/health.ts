import mongoose from 'mongoose';
import { getServerEnv } from '@trendline/config/server';

export interface DatabaseHealthStatus {
  status: 'connected' | 'disconnected' | 'unconfigured';
  databaseName?: string;
  latencyMs?: number;
  error?: string;
}

export async function checkDatabaseHealth(): Promise<DatabaseHealthStatus> {
  const env = getServerEnv();

  if (!env.MONGODB_URI) {
    return { status: 'unconfigured' };
  }

  if (mongoose.connection.readyState !== 1) {
    return { status: 'disconnected', error: 'Database connection is not open' };
  }

  try {
    const start = Date.now();
    if (mongoose.connection.db) {
      await mongoose.connection.db.admin().ping();
    }
    const latencyMs = Date.now() - start;

    return {
      status: 'connected',
      databaseName: mongoose.connection.name,
      latencyMs,
    };
  } catch (err) {
    return {
      status: 'disconnected',
      error: err instanceof Error ? err.message : 'Ping failed',
    };
  }
}
