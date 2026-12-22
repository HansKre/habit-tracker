import fs from 'node:fs';
import path from 'node:path';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { THEME_COLOR_DARK, THEME_COLOR_LIGHT, THEME_STORAGE_KEY } from '@shared/pwa';
import { createApp } from '@server/index';
import { isEntryDateInRange } from '@server/lib/entry-date';
import { sessionCookieName } from '@server/lib/session-cookie';
import { getOAuthConfig } from '@server/routes/auth';
import type { EnvBindings } from '@server/types';
import { createTestEnv, csrfHeaders, seedUserSession, type TestEnv } from './helpers/test-env';

describe('security hardening', () => {
  let testEnv: TestEnv;
  let env: EnvBindings;
  let cookie = '';
  const { app } = createApp();

  beforeAll(async () => {
    testEnv = await createTestEnv();
    env = testEnv.env;
    cookie = await seedUserSession(env, 'sub-sec', 'sec@example.com', 'Sec');
  });

  afterAll(async () => {
    await testEnv.dispose();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  async function createHabit(): Promise<string> {
    const res = await app.request(
      '/api/habits',
      {
        method: 'POST',
        headers: { ...csrfHeaders, Cookie: cookie },
        body: JSON.stringify({ name: 'Bounds' }),
      },
      env,
    );
    const body = (await res.json()) as { habit: { id: string } };
    return body.habit.id;
  }

  it('sets security headers and no-store on API responses', async () => {
    const res = await app.request('/api/auth/me', { headers: { Cookie: cookie } }, env);
    expect(res.status).toBe(200);
    expect(res.headers.get('Cache-Control')).toBe('no-store, private');
    expect(res.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(res.headers.get('X-Frame-Options')).toBe('DENY');
    expect(res.headers.get('Content-Security-Policy')).toContain("frame-ancestors 'none'");
    expect(res.headers.get('Referrer-Policy')).toBe('strict-origin-when-cross-origin');

    const unauth = await app.request('/api/auth/me', {}, env);
    expect(unauth.headers.get('Cache-Control')).toBe('no-store, private');
  });

  it('rejects entry dates outside [MIN_TRACKING_DATE, today + 1]', async () => {
    const habitId = await createHabit();
    for (const date of ['2025-12-31', '9999-01-01', '0000-01-01']) {
      const res = await app.request(
        `/api/habits/${habitId}/entries`,
        {
          method: 'POST',
          headers: { ...csrfHeaders, Cookie: cookie },
          body: JSON.stringify({ date, status: 'success' }),
        },
        env,
      );
      expect(res.status).toBe(400);
    }

    const delRes = await app.request(
      `/api/habits/${habitId}/entries?date=2099-01-01`,
      { method: 'DELETE', headers: { ...csrfHeaders, Cookie: cookie } },
      env,
    );
    expect(delRes.status).toBe(400);

    const okRes = await app.request(
      `/api/habits/${habitId}/entries`,
      {
        method: 'POST',
        headers: { ...csrfHeaders, Cookie: cookie },
        body: JSON.stringify({ date: '2026-01-01', status: 'success' }),
      },
      env,
    );
    expect(okRes.status).toBe(200);
  });

  it('bounds entry dates relative to UTC today', () => {
    const now = new Date('2026-12-22T12:00:00Z');
    expect(isEntryDateInRange('2026-12-23', now)).toBe(true);
    expect(isEntryDateInRange('2026-12-24', now)).toBe(false);
    expect(isEntryDateInRange('2026-01-01', now)).toBe(true);
    expect(isEntryDateInRange('2025-12-31', now)).toBe(false);
  });

  it('sends Clear-Site-Data on logout', async () => {
    const logoutCookie = await seedUserSession(env, 'sub-logout', 'logout@example.com', 'Out');
    const res = await app.request(
      '/api/auth/logout',
      { method: 'POST', headers: { ...csrfHeaders, Cookie: logoutCookie } },
      env,
    );
    expect(res.status).toBe(200);
    expect(res.headers.get('Clear-Site-Data')).toBe('"cache"');

    const meRes = await app.request('/api/auth/me', { headers: { Cookie: logoutCookie } }, env);
    expect(meRes.status).toBe(401);
  });

  it('rejects weak SESSION_SECRET', () => {
    expect(getOAuthConfig({ ...env, SESSION_SECRET: 'short' })).toBeNull();
    expect(getOAuthConfig(env)).not.toBeNull();
  });

  it('uses __Host- prefix for secure session cookies', () => {
    expect(sessionCookieName(true)).toBe('__Host-ht_session');
    expect(sessionCookieName(false)).toBe('ht_session');
  });

  async function runOAuthCallback(userInfo: Record<string, unknown>): Promise<Response> {
    const startRes = await app.request('/api/auth/google', {}, env);
    const location = new URL(startRes.headers.get('Location') ?? '');
    const state = location.searchParams.get('state') ?? '';
    const stateCookie = (startRes.headers.get('Set-Cookie') ?? '').split(';')[0] ?? '';

    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = typeof input === 'string' ? input : input.toString();
        if (url.startsWith('https://oauth2.googleapis.com/token')) {
          return Response.json({ access_token: 'token', token_type: 'Bearer' });
        }
        return Response.json(userInfo);
      }),
    );

    return app.request(
      `/api/auth/google/callback?code=abc&state=${encodeURIComponent(state)}`,
      { headers: { Cookie: stateCookie } },
      env,
    );
  }

  it('rejects Google profiles without email_verified === true', async () => {
    const res = await runOAuthCallback({ sub: 'sub-unverified', email: 'u@example.com' });
    expect(res.status).toBe(302);
    expect(res.headers.get('Location')).toBe('/login?error=oauth_profile');
  });

  it('logs in verified Google profiles and clears site cache', async () => {
    const res = await runOAuthCallback({
      sub: 'sub-verified',
      email: 'v@example.com',
      email_verified: true,
      name: 'Verified',
    });
    expect(res.status).toBe(302);
    expect(res.headers.get('Location')).toBe('/');
    expect(res.headers.get('Clear-Site-Data')).toBe('"cache"');
    expect(res.headers.get('Set-Cookie')).toContain('ht_session=');
  });
});

describe('theme-init.js stays in sync with shared constants', () => {
  it('uses the shared storage key and theme colors', () => {
    const script = fs.readFileSync(
      path.resolve(process.cwd(), 'src/client/public/theme-init.js'),
      'utf8',
    );
    expect(script).toContain(`'${THEME_STORAGE_KEY}'`);
    expect(script).toContain(`'${THEME_COLOR_DARK}'`);
    expect(script).toContain(`'${THEME_COLOR_LIGHT}'`);
  });

  it('is referenced by index.html instead of an inline script', () => {
    const html = fs.readFileSync(path.resolve(process.cwd(), 'src/client/index.html'), 'utf8');
    expect(html).toContain('<script src="/theme-init.js"></script>');
    expect(html).not.toMatch(/<script>\s*\(/);
  });
});
