import { runDatabaseSmokeTest } from '@trendline/database';
import { runR2SmokeTest } from '@trendline/domain';
import { getServerEnv } from '@trendline/config/server';

async function main() {
  console.log('===============================================================');
  console.log(' Trendline — Opt-In Cloud Connectivity Smoke Test (Phase 01)');
  console.log('===============================================================\n');

  const env = getServerEnv();

  // 1. MongoDB Atlas Connectivity Check
  console.log('--- 1. MongoDB Atlas Connectivity ---');
  if (!env.MONGODB_URI) {
    console.log('[STATUS: UNCONFIGURED] MONGODB_URI is not set in .env.');
    console.log('To run Atlas connectivity test:');
    console.log('1. Copy .env.example to .env');
    console.log(
      '2. Set MONGODB_URI=mongodb+srv://<user>:<password>@media-cluster.xxxx.mongodb.net/media_db\n',
    );
  } else {
    console.log('Testing connection to MongoDB Atlas...');
    const dbResult = await runDatabaseSmokeTest();
    if (dbResult.success) {
      console.log(`[STATUS: PASSED] ${dbResult.message}`);
      console.log(`- Database: ${dbResult.databaseName}`);
      console.log(`- Ping Latency: ${dbResult.pingLatencyMs}ms\n`);
    } else {
      console.log(`[STATUS: FAILED] ${dbResult.message}\n`);
    }
  }

  // 2. Cloudflare R2 Connectivity Check
  console.log('--- 2. Cloudflare R2 Image Storage ---');
  if (!env.R2_ACCESS_KEY_ID || !env.R2_SECRET_ACCESS_KEY) {
    console.log('[STATUS: UNCONFIGURED] R2 credentials are not set in .env.');
    console.log('To run R2 connectivity test:');
    console.log('1. Set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, and R2_SECRET_ACCESS_KEY in .env\n');
  } else {
    console.log('Testing Cloudflare R2 operations (upload, metadata, presign, copy, delete)...');
    const r2Result = await runR2SmokeTest();
    if (r2Result.success) {
      console.log(`[STATUS: PASSED] ${r2Result.message}`);
      console.log(`- Verified: ${JSON.stringify(r2Result.details)}\n`);
    } else {
      console.log(`[STATUS: FAILED] ${r2Result.message}\n`);
    }
  }

  console.log('Smoke test execution finished.');
}

main().catch(err => {
  console.error('Smoke test runner failed:', err);
  process.exit(1);
});
