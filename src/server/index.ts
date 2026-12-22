import { Hono } from 'hono';
import { secureHeaders } from 'hono/secure-headers';
import { createDb } from './db';
import { csrfProtection } from './middleware/csrf';
import { authRoutes } from './routes/auth';
import { habitRoutes } from './routes/habits';
import type { AppEnv } from './types';

export function createApp() {
  const app = new Hono<AppEnv>();

  app.use(
    '/api/*',
    secureHeaders({
      contentSecurityPolicy: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] },
      xFrameOptions: 'DENY',
      referrerPolicy: 'strict-origin-when-cross-origin',
      strictTransportSecurity: 'max-age=31536000; includeSubDomains',
      permissionsPolicy: { camera: [], microphone: [], geolocation: [] },
    }),
  );

  app.use('/api/*', async (c, next) => {
    await next();
    c.header('Cache-Control', 'no-store, private');
  });

  app.use('/api/*', async (c, next) => {
    c.set('db', createDb(c.env.DB));
    c.set('user', null);
    c.set('sessionId', null);
    await next();
  });

  app.use('/api/*', csrfProtection);

  const apiRoutes = app
    .basePath('/api')
    .route('/auth', authRoutes)
    .route('/habits', habitRoutes);

  app.notFound(async (c) => {
    if (c.req.path.startsWith('/api/')) {
      return c.json({ error: 'Endpunkt nicht gefunden.' }, 404);
    }
    if (c.env.ASSETS) {
      return c.env.ASSETS.fetch(c.req.raw);
    }
    return c.text('Not Found', 404);
  });

  app.onError((err, c) => {
    // Log only name + first line: Drizzle puts SQL params (PII) on later lines.
    const summary = err.message.split('\n')[0]?.slice(0, 120) ?? '';
    console.error(`Unhandled API error: ${err.name}: ${summary}`);
    return c.json(
      { error: 'Es ist ein unerwarteter Fehler aufgetreten. Bitte versuche es erneut.' },
      500,
    );
  });

  return { app, apiRoutes };
}

export const { app, apiRoutes } = createApp();

export type AppType = typeof apiRoutes;
export default app;
