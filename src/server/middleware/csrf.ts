import { createMiddleware } from 'hono/factory';
import { resolveAppOrigin } from '../lib/origin';
import type { AppEnv } from '../types';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

export const csrfProtection = createMiddleware<AppEnv>(async (c, next) => {
  if (SAFE_METHODS.has(c.req.method.toUpperCase())) {
    await next();
    return;
  }

  const expectedOrigin = resolveAppOrigin(c.req.raw, c.env);
  const originHeader = c.req.header('Origin');
  const refererHeader = c.req.header('Referer');
  const requestedWith = c.req.header('X-Requested-With');

  let requestOrigin: string | null = null;
  if (originHeader) {
    requestOrigin = originHeader;
  } else if (refererHeader) {
    try {
      requestOrigin = new URL(refererHeader).origin;
    } catch {
      requestOrigin = null;
    }
  }

  if (!requestOrigin || requestOrigin !== expectedOrigin) {
    return c.json({ error: 'Ungültige Anfrageherkunft (CSRF-Schutz).' }, 403);
  }

  if (requestedWith !== 'fetch') {
    return c.json({ error: 'Fehlender Sicherheits-Header für diese Aktion.' }, 403);
  }

  await next();
});
