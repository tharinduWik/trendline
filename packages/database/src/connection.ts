import mongoose from 'mongoose';
import { getServerEnv } from '@trendline/config/server';

export interface DatabaseConnectionOptions {
  uri?: string;
  database?: string;
  maxPoolSize?: number;
  role?: 'api' | 'worker' | 'test';
}

let isConnecting = false;

export async function connectDatabase(
  options: DatabaseConnectionOptions = {},
): Promise<typeof mongoose> {
  const env = getServerEnv();
  const uri = options.uri || env.MONGODB_URI;
  const dbName = options.database || env.MONGODB_DATABASE || 'media_db';

  if (!uri) {
    throw new Error('[Database Error] MONGODB_URI is not configured.');
  }

  // If already connected, reuse connection
  if (mongoose.connection.readyState === 1) {
    return mongoose;
  }

  if (isConnecting) {
    // Wait for in-flight connection
    await new Promise<void>((resolve, reject) => {
      const checkInterval = setInterval(() => {
        if (mongoose.connection.readyState === 1) {
          clearInterval(checkInterval);
          resolve();
        } else if (mongoose.connection.readyState === 0) {
          clearInterval(checkInterval);
          reject(new Error('[Database Error] Connection attempt failed.'));
        }
      }, 50);
    });
    return mongoose;
  }

  isConnecting = true;

  // Conservative pooling for Atlas M0 Free Tier
  const poolSize =
    options.maxPoolSize || (options.role === 'worker' ? 5 : options.role === 'test' ? 2 : 10);

  try {
    await mongoose.connect(uri, {
      dbName,
      maxPoolSize: poolSize,
      minPoolSize: 1,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 30000,
      connectTimeoutMS: 10000,
      heartbeatFrequencyMS: 10000,
      autoIndex: env.APP_ENV !== 'production', // disable auto-indexing in prod
    });

    return mongoose;
  } catch (error) {
    throw new Error(
      `[Database Error] Failed to connect to MongoDB (${dbName}): ${error instanceof Error ? error.message : String(error)}`,
    );
  } finally {
    isConnecting = false;
  }
}

export async function disconnectDatabase(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

export function getDatabaseConnectionState(): {
  readyState: number;
  status: 'disconnected' | 'connected' | 'connecting' | 'disconnecting' | 'unknown';
} {
  const state = mongoose.connection.readyState;
  const states: Record<number, 'disconnected' | 'connected' | 'connecting' | 'disconnecting'> = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  return {
    readyState: state,
    status: states[state] || 'unknown',
  };
}
