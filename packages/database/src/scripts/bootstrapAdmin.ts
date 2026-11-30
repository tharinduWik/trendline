import readline from 'node:readline';
import mongoose from 'mongoose';
import { connectDatabase, disconnectDatabase } from '../connection.js';
import { AuditLog } from '../models/index.js';
import { hashPassword } from 'better-auth/crypto';

export interface BootstrapAdminOptions {
  email?: string;
  name?: string;
  password?: string;
  silent?: boolean;
}

function prompt(query: string, hidden = false): Promise<string> {
  if (hidden && process.stdin.isTTY) {
    return new Promise((resolve, reject) => {
      const stdin = process.stdin;
      const wasRaw = stdin.isRaw;
      let input = '';
      let settled = false;

      const cleanup = () => {
        stdin.removeListener('data', onData);
        stdin.setRawMode(Boolean(wasRaw));
        stdin.pause();
      };

      const finish = () => {
        if (settled) return;
        settled = true;
        cleanup();
        process.stdout.write('\n');
        resolve(input);
      };

      const cancel = () => {
        if (settled) return;
        settled = true;
        cleanup();
        process.stdout.write('\n');
        reject(new Error('Administrator bootstrap cancelled.'));
      };

      const onData = (chunk: Buffer | string) => {
        const text = typeof chunk === 'string' ? chunk : chunk.toString('utf8');
        for (const character of text) {
          if (character === '\r' || character === '\n' || character === '\u0004') {
            finish();
            return;
          }
          if (character === '\u0003') {
            cancel();
            return;
          }
          if (character === '\u0008' || character === '\u007f') {
            if (input.length > 0) {
              input = input.slice(0, -1);
              process.stdout.write('\b \b');
            }
            continue;
          }
          if (character >= ' ') {
            input += character;
            process.stdout.write('*');
          }
        }
      };

      process.stdout.write(query);
      stdin.setRawMode(true);
      stdin.resume();
      stdin.on('data', onData);
    });
  }

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise(resolve => {
    rl.question(query, answer => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

export async function bootstrapAdmin(options: BootstrapAdminOptions = {}): Promise<void> {
  const log = (msg: string) => {
    if (!options.silent) {
      console.log(`[BOOTSTRAP] ${msg}`);
    }
  };

  const email = (
    options.email ||
    process.env.ADMIN_EMAIL ||
    (await prompt('Enter administrator email: '))
  )
    .trim()
    .toLowerCase();

  if (!email || !email.includes('@')) {
    throw new Error('Valid administrator email is required.');
  }

  const name = (
    options.name ||
    process.env.ADMIN_NAME ||
    (await prompt('Enter administrator full name (e.g. Lead Editor): '))
  ).trim();

  if (!name) {
    throw new Error('Administrator name is required.');
  }

  let password = options.password || process.env.ADMIN_PASSWORD;
  if (!password) {
    password = await prompt('Enter administrator password (min 12 chars): ', true);
  }

  if (!password || password.length < 12) {
    throw new Error('Password must be at least 12 characters long.');
  }

  log(`Checking existing account for ${email}...`);

  // Direct collection access for Better Auth compatible tables
  const db = mongoose.connection.db;
  if (!db) {
    throw new Error('MongoDB database handle not available.');
  }

  const userCollection = db.collection('user');
  const accountCollection = db.collection('account');

  const existingUser = await userCollection.findOne({ email });

  if (existingUser) {
    const isActiveSuperAdmin =
      existingUser.role === 'super_admin' && existingUser.status === 'active';
    log(
      isActiveSuperAdmin
        ? `Refreshing credentials for existing super admin ${email}...`
        : `Promoting existing user ${email} to super_admin...`,
    );
    const now = new Date();
    await userCollection.updateOne(
      { _id: existingUser._id },
      {
        $set: {
          name,
          role: 'super_admin',
          status: 'active',
          emailVerified: true,
          updatedAt: now,
        },
      },
    );

    // Better Auth's MongoDB adapter stores referenced IDs as ObjectId by default.
    // Using a string here creates a duplicate credential that sign-in never reads.
    const hashedPassword = await hashPassword(password);
    await accountCollection.updateOne(
      { userId: existingUser._id, providerId: 'credential' },
      {
        $set: {
          password: hashedPassword,
          updatedAt: now,
        },
        $setOnInsert: {
          accountId: existingUser._id.toString(),
          createdAt: now,
        },
      },
      { upsert: true },
    );

    // Remove malformed duplicates produced by older bootstrap versions.
    await accountCollection.deleteMany({
      userId: existingUser._id.toString(),
      providerId: 'credential',
    });

    await AuditLog.create({
      action: 'role:assign',
      actorEmail: 'CLI_BOOTSTRAP',
      targetType: 'user',
      targetId: existingUser._id.toString(),
      outcome: 'success',
      changes: {
        previousRole: existingUser.role,
        newRole: 'super_admin',
        email,
        credentialsRefreshed: true,
      },
    });

    log(
      isActiveSuperAdmin
        ? `Super admin credentials refreshed successfully for ${email}.`
        : `User ${email} successfully promoted to super_admin with refreshed credentials.`,
    );
    return;
  }

  // Create new super_admin user
  log(`Creating new super_admin account for ${email}...`);
  const now = new Date();
  const userObjectId = new mongoose.Types.ObjectId();

  const newUserDoc = {
    _id: userObjectId,
    name,
    email,
    emailVerified: true,
    image: null,
    role: 'super_admin',
    status: 'active',
    createdAt: now,
    updatedAt: now,
  };

  const insertResult = await userCollection.insertOne(newUserDoc);
  const hashedPassword = await hashPassword(password);

  const newAccountDoc = {
    _id: new mongoose.Types.ObjectId(),
    userId: userObjectId,
    accountId: userObjectId.toString(),
    providerId: 'credential',
    password: hashedPassword,
    createdAt: now,
    updatedAt: now,
  };

  await accountCollection.insertOne(newAccountDoc);

  await AuditLog.create({
    action: 'role:assign',
    actorEmail: 'CLI_BOOTSTRAP',
    targetType: 'user',
    targetId: insertResult.insertedId.toString(),
    outcome: 'success',
    changes: { role: 'super_admin', email, reason: 'Initial super_admin bootstrap' },
  });

  log(`Super admin ${email} created successfully.`);
}

// CLI runner if executed directly
const isDirectlyExecuted =
  process.argv[1] &&
  (process.argv[1].endsWith('bootstrapAdmin.ts') || process.argv[1].endsWith('bootstrapAdmin.js'));

if (isDirectlyExecuted) {
  (async () => {
    try {
      console.log('[BOOTSTRAP] Connecting to database...');
      await connectDatabase();
      await bootstrapAdmin();
      console.log('[BOOTSTRAP] Completed successfully.');
      process.exit(0);
    } catch (error: unknown) {
      console.error('[BOOTSTRAP] Error:', error instanceof Error ? error.message : String(error));
      process.exit(1);
    } finally {
      await disconnectDatabase().catch(() => {});
    }
  })();
}
