# Database Operations Guide — Trendline (Phase 03)

This guide documents operational CLI scripts and database lifecycle procedures for Trendline developers and DevOps engineers.

---

## 1. Running Database Synchronization & Seeding

### Initialize Database Indexes and Reference Data

To synchronize all collection schemas, build optimized indexes, and seed reference data (categories, subscription tiers, default system and automation settings):

```bash
npm run db:init
```

### Idempotent Reference Data Seed

To re-seed or verify standard reference data without dropping existing collections:

```bash
npm run db:seed
```

What is seeded idempotently:

1. **6 Standard Entertainment Categories**: Celebrity News, Pop Culture, Movies & TV, Music, Style & Beauty, Awards & Events.
2. **3 Subscription Plans**: Free Reader, Plus Monthly (\$4.99), Plus Annual (\$49.90).
3. **Singleton System Settings**: Brand metadata, editorial contacts, and social links.
4. **Singleton Automation Settings**: Conservative defaults (`enabled: false`, caps).
5. **Initial Monthly AI Budget**: \$100.00 micro-USD ceiling with atomic reservations.

---

## 2. Bootstrapping Super Administrator

To provision the initial `super_admin` account or promote an existing user:

```bash
npm run bootstrap:admin
```

The script can be run interactively or configured via environment variables:

```bash
ADMIN_EMAIL="admin@trendline.news" ADMIN_NAME="Lead Admin" ADMIN_PASSWORD="SuperSecretPassword123!" npm run bootstrap:admin
```

### Safety & Idempotency Rules:

- If the target email already has an active `super_admin` role, the script reports success and makes no destructive changes.
- If the target email exists as a reader or writer, it promotes them to `super_admin` and updates their credentials securely.
- Password hashing adheres strictly to Better Auth argon2id/scrypt cryptographic standards.
- Every administrative provisioning event is logged to `audit_logs` with redaction of credential inputs.
