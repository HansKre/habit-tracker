import fs from 'node:fs';
import path from 'node:path';
import { getPlatformProxy, type PlatformProxy } from 'wrangler';
import { createDb } from '@server/db';
import { sessions, users } from '@server/db/schema';
import { generateRandomToken, sha256Hex } from '@server/lib/crypto';
import { SESSION_COOKIE_BASE_NAME, SESSION_TTL_MS } from '@server/lib/session-cookie';
import type { EnvBindings } from '@server/types';

export const TEST_ORIGIN = 'http://localhost:5173';

export const csrfHeaders = {
  Origin: TEST_ORIGIN,
  'X-Requested-With': 'fetch',
  'Content-Type': 'application/json',
};

export type TestEnv = {
  env: EnvBindings;
  dispose: () => Promise<void>;
};

async function applyMigrations(env: EnvBindings): Promise<void> {
  const drizzleDir = path.resolve(process.cwd(), 'drizzle');
  const migrationFiles = fs
    .readdirSync(drizzleDir)
    .filter((name) => name.endsWith('.sql'))
    .sort();

  for (const fileName of migrationFiles) {
    const sql = fs.readFileSync(path.join(drizzleDir, fileName), 'utf8');
    const statements = sql
      .split('--> statement-breakpoint')
      .map((s) => s.trim())
      .filter(Boolean);

    for (const stmt of statements) {
      await env.DB.prepare(stmt).run();
    }
  }
}

export async function createTestEnv(): Promise<TestEnv> {
  const proxy: PlatformProxy<EnvBindings> = await getPlatformProxy<EnvBindings>({
    configPath: 'wrangler.jsonc',
    persist: false,
    remoteBindings: false,
  });

  const env: EnvBindings = {
    ...proxy.env,
    GOOGLE_CLIENT_ID: 'test-client-id',
    GOOGLE_CLIENT_SECRET: 'test-client-secret',
    SESSION_SECRET: 'test-session-secret-at-least-32-chars-long',
    APP_URL: TEST_ORIGIN,
  };

  await applyMigrations(env);
  return { env, dispose: () => proxy.dispose() };
}

export async function seedUserSession(
  env: EnvBindings,
  googleSub: string,
  email: string,
  name: string,
): Promise<string> {
  const db = createDb(env.DB);
  const now = Date.now();
  const userId = crypto.randomUUID();
  await db.insert(users).values({
    id: userId,
    googleSub,
    email,
    name,
    avatarUrl: null,
    createdAt: now,
    updatedAt: now,
  });

  const rawToken = generateRandomToken(32);
  const sessionId = await sha256Hex(rawToken);
  await db.insert(sessions).values({
    id: sessionId,
    userId,
    expiresAt: now + SESSION_TTL_MS,
    createdAt: now,
  });

  return `${SESSION_COOKIE_BASE_NAME}=${rawToken}`;
}
