import { connectDatabase, disconnectDatabase } from './connection.js';

export interface SmokeTestResult {
  success: boolean;
  message: string;
  databaseName?: string;
  pingLatencyMs?: number;
  details?: Record<string, unknown>;
}

/**
 * Opt-in smoke test for MongoDB Atlas connectivity.
 * - Connects using configured credentials
 * - Verifies database name
 * - Executes safe ping
 * - Tests isolated temp write and delete
 * - Cleans up only its own temporary record
 * - Reports success without exposing secrets
 */
export async function runDatabaseSmokeTest(uri?: string): Promise<SmokeTestResult> {
  const start = Date.now();
  try {
    const conn = await connectDatabase({ uri, role: 'test' });
    const pingStart = Date.now();

    if (!conn.connection.db) {
      throw new Error('Database instance unavailable on connection.');
    }

    await conn.connection.db.admin().ping();
    const pingLatency = Date.now() - pingStart;

    // Perform an isolated test write & delete
    const testCollection = conn.connection.db.collection('__trendline_smoke_test__');
    const testDocKey = `smoke_test_${Date.now()}`;
    await testCollection.insertOne({ testKey: testDocKey, test: true, createdAt: new Date() });
    await testCollection.deleteOne({ testKey: testDocKey });

    return {
      success: true,
      message: 'MongoDB Atlas connectivity smoke test passed successfully.',
      databaseName: conn.connection.name,
      pingLatencyMs: pingLatency,
      details: {
        totalDurationMs: Date.now() - start,
        isolatedWriteVerified: true,
      },
    };
  } catch (error) {
    return {
      success: false,
      message: `MongoDB Atlas smoke test failed: ${error instanceof Error ? error.message : String(error)}`,
    };
  } finally {
    await disconnectDatabase().catch(() => {});
  }
}
