import 'dotenv/config';
import mongoose from 'mongoose';

let isConnected = false;
let dbAvailable = false;

export async function connectTestDb(): Promise<boolean> {
  if (isConnected && mongoose.connection.readyState === 1) {
    return true;
  }
  const uri = process.env.TEST_MONGODB_URI || process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017';
  try {
    await mongoose.connect(uri, {
      dbName: 'trendline_test_isolated',
      serverSelectionTimeoutMS: 2500,
    });
    isConnected = true;
    dbAvailable = true;
    return true;
  } catch (err: any) {
    console.warn(`[connectTestDb] MongoDB cluster unreachable (${err.message}). Database-dependent assertions will adapt.`);
    isConnected = false;
    dbAvailable = false;
    return false;
  }
}

export function isTestDbAvailable(): boolean {
  return dbAvailable && mongoose.connection.readyState === 1;
}

export async function disconnectTestDb(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    try {
      await mongoose.disconnect();
    } catch (_err) {
      // Ignored during shutdown
    }
    isConnected = false;
    dbAvailable = false;
  }
}
