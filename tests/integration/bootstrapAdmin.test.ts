import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import mongoose from 'mongoose';
import { verifyPassword } from 'better-auth/crypto';
import { auth } from '../../apps/api/src/auth.js';
import {
  bootstrapAdmin,
  connectDatabase,
  disconnectDatabase,
} from '../../packages/database/src/index.js';

describe('administrator bootstrap credential repair', () => {
  beforeAll(async () => {
    await connectDatabase({ role: 'test' });
  }, 30_000);

  afterAll(async () => {
    await disconnectDatabase();
  }, 30_000);

  it('refreshes an existing super admin ObjectId credential and removes legacy string duplicates', async () => {
    const db = mongoose.connection.db;
    if (!db) throw new Error('Test database connection is unavailable.');

    const testId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const email = `bootstrap-admin-${testId}@trendline.test`;
    const originalPassword = 'OriginalPassword123!';
    const refreshedPassword = 'RefreshedPassword456!';
    let userId: mongoose.Types.ObjectId | undefined;

    try {
      const signUpResult = await auth.api.signUpEmail({
        body: {
          email,
          name: 'Bootstrap Admin Before',
          password: originalPassword,
        },
        headers: new Headers({ origin: 'http://localhost:3000' }),
      });

      userId = new mongoose.Types.ObjectId(signUpResult.user.id);
      await db
        .collection('user')
        .updateOne({ _id: userId }, { $set: { role: 'super_admin', status: 'active' } });

      // Reproduce the malformed duplicate created by the previous string-ID bootstrap filter.
      await db.collection('account').insertOne({
        userId: userId.toString(),
        providerId: 'credential',
        password: 'not-a-valid-hash',
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      await bootstrapAdmin({
        email,
        name: 'Bootstrap Admin After',
        password: refreshedPassword,
        silent: true,
      });

      const refreshedUser = await db.collection('user').findOne({ _id: userId });
      expect(refreshedUser).toMatchObject({
        name: 'Bootstrap Admin After',
        role: 'super_admin',
        status: 'active',
        emailVerified: true,
      });

      const credential = await db.collection('account').findOne({
        userId,
        providerId: 'credential',
      });
      if (typeof credential?.password !== 'string') {
        throw new Error('Refreshed credential password hash is missing.');
      }
      await expect(
        verifyPassword({ hash: credential.password, password: refreshedPassword }),
      ).resolves.toBe(true);

      await expect(
        db.collection('account').countDocuments({
          userId: userId.toString(),
          providerId: 'credential',
        }),
      ).resolves.toBe(0);

      const signInResult = await auth.api.signInEmail({
        body: { email, password: refreshedPassword },
        headers: new Headers({ origin: 'http://localhost:3000' }),
      });
      expect(signInResult.user.email).toBe(email);
    } finally {
      if (userId) {
        const userIds = [userId, userId.toString()];
        await db.collection('session').deleteMany({ userId: { $in: userIds } });
        await db.collection('account').deleteMany({ userId: { $in: userIds } });
        await db.collection('user').deleteOne({ _id: userId });
        await db.collection('audit_logs').deleteMany({
          actorEmail: 'CLI_BOOTSTRAP',
          targetId: userId.toString(),
        });
      }
    }
  }, 30_000);
});
