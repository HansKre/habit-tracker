import { and, eq, gt } from 'drizzle-orm';
import type { Context } from 'hono';
import { getCookie } from 'hono/cookie';
import { createMiddleware } from 'hono/factory';
import { sessions, users } from '../db/schema';
import { sha256Hex } from '../lib/crypto';
import type { AppEnv } from '../types';

export const SESSION_COOKIE_NAME = 'ht_session';
export const SESSION_TTL_MS = 14 * 24 * 60 * 60 * 1000; // 14 Tage

export async function resolveSessionFromCookie(c: Context<AppEnv>) {
  const rawToken = getCookie(c, SESSION_COOKIE_NAME);
  if (!rawToken) {
    return null;
  }

  const sessionId = await sha256Hex(rawToken);
  const now = Date.now();

  const rows = await c.var.db
    .select({
      sessionId: sessions.id,
      userId: users.id,
      email: users.email,
      name: users.name,
      avatarUrl: users.avatarUrl,
    })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(and(eq(sessions.id, sessionId), gt(sessions.expiresAt, now)))
    .limit(1);

  const match = rows[0];
  if (!match) {
    return null;
  }

  return {
    sessionId: match.sessionId,
    user: {
      id: match.userId,
      email: match.email,
      name: match.name,
      avatarUrl: match.avatarUrl,
    },
  };
}

export const requireAuth = createMiddleware<AppEnv>(async (c, next) => {
  const resolved = await resolveSessionFromCookie(c);
  if (!resolved) {
    return c.json({ error: 'Bitte melde dich an, um fortzufahren.' }, 401);
  }

  c.set('user', resolved.user);
  c.set('sessionId', resolved.sessionId);
  await next();
});
