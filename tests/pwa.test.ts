import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  API_CACHE_NAME,
  classifyRequest,
  fetchWithTimeout,
  getObsoleteCacheNames,
  isSwClientMessage,
  isSwMessage,
  selectFallbackDaysFeedUrl,
} from '@shared/pwa';
import {
  CALENDAR_KEY,
  DAYS_FEED_KEY,
  getQueryKeyForApiUrl,
  HABITS_LIST_KEY,
  queryKeys,
} from '@/lib/query-keys';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.resolve(__dirname, '../src/client/public');

describe('PWA request classification', () => {
  const origin = 'https://habits.example.com';

  it('classifies same-origin SPA navigations as navigation', () => {
    expect(classifyRequest(new URL(`${origin}/`), origin, 'GET', 'navigate')).toBe('navigation');
    expect(classifyRequest(new URL(`${origin}/history`), origin, 'GET', 'navigate')).toBe(
      'navigation',
    );
    expect(classifyRequest(new URL(`${origin}/settings`), origin, 'GET', 'navigate')).toBe(
      'navigation',
    );
  });

  it('always bypasses OAuth and logout endpoints regardless of request mode', () => {
    expect(classifyRequest(new URL(`${origin}/api/auth/google`), origin, 'GET', 'navigate')).toBe(
      'bypass',
    );
    expect(classifyRequest(new URL(`${origin}/api/auth/google`), origin, 'GET', 'cors')).toBe(
      'bypass',
    );
    expect(
      classifyRequest(
        new URL(`${origin}/api/auth/google/callback?code=abc&state=xyz`),
        origin,
        'GET',
        'navigate',
      ),
    ).toBe('bypass');
    expect(
      classifyRequest(new URL(`${origin}/api/auth/logout`), origin, 'POST', 'same-origin'),
    ).toBe('bypass');
    expect(classifyRequest(new URL(`${origin}/api/auth/logout`), origin, 'GET', 'cors')).toBe(
      'bypass',
    );
  });

  it('classifies read-only auth/me and habits GET requests as api-read', () => {
    expect(classifyRequest(new URL(`${origin}/api/auth/me`), origin, 'GET', 'cors')).toBe(
      'api-read',
    );
    expect(classifyRequest(new URL(`${origin}/api/habits`), origin, 'GET', 'cors')).toBe(
      'api-read',
    );
    expect(
      classifyRequest(new URL(`${origin}/api/habits/today?date=2026-12-18`), origin, 'GET', 'cors'),
    ).toBe('api-read');
    expect(classifyRequest(new URL(`${origin}/api/habits/days`), origin, 'GET', 'cors')).toBe(
      'api-read',
    );
    expect(
      classifyRequest(new URL(`${origin}/api/habits/calendar?year=2026`), origin, 'GET', 'cors'),
    ).toBe('api-read');
  });

  it('bypasses API mutations and unknown API routes', () => {
    expect(classifyRequest(new URL(`${origin}/api/habits`), origin, 'POST', 'cors')).toBe('bypass');
    expect(classifyRequest(new URL(`${origin}/api/habits/123`), origin, 'PATCH', 'cors')).toBe(
      'bypass',
    );
    expect(
      classifyRequest(new URL(`${origin}/api/habits/123/entries`), origin, 'DELETE', 'cors'),
    ).toBe('bypass');
    expect(classifyRequest(new URL(`${origin}/api/other`), origin, 'GET', 'cors')).toBe('bypass');
  });

  it('bypasses external origins and /sw.js', () => {
    expect(
      classifyRequest(
        new URL('https://accounts.google.com/o/oauth2/v2/auth'),
        origin,
        'GET',
        'navigate',
      ),
    ).toBe('bypass');
    expect(
      classifyRequest(
        new URL('https://lh3.googleusercontent.com/a/avatar.png'),
        origin,
        'GET',
        'no-cors',
      ),
    ).toBe('bypass');
    expect(classifyRequest(new URL(`${origin}/sw.js`), origin, 'GET', 'same-origin')).toBe(
      'bypass',
    );
  });

  it('classifies hashed assets as static-immutable and icons/manifest/favicon as static-revalidate', () => {
    expect(
      classifyRequest(new URL(`${origin}/assets/index-abc123.js`), origin, 'GET', 'cors'),
    ).toBe('static-immutable');
    expect(classifyRequest(new URL(`${origin}/icons/icon-192.png`), origin, 'GET', 'no-cors')).toBe(
      'static-revalidate',
    );
    expect(classifyRequest(new URL(`${origin}/manifest.webmanifest`), origin, 'GET', 'cors')).toBe(
      'static-revalidate',
    );
    expect(classifyRequest(new URL(`${origin}/favicon.svg`), origin, 'GET', 'no-cors')).toBe(
      'static-revalidate',
    );
  });
});

describe('PWA cache cleanup policy', () => {
  it('removes only obsolete static caches and preserves current static and API caches', () => {
    const currentStatic = 'ht-static-new123456789';
    const obsolete = getObsoleteCacheNames(
      [
        'ht-static-old111111111',
        'ht-static-old222222222',
        currentStatic,
        API_CACHE_NAME,
        'other-cache',
      ],
      currentStatic,
    );

    expect(obsolete).toEqual(['ht-static-old111111111', 'ht-static-old222222222']);
    expect(obsolete).not.toContain(currentStatic);
    expect(obsolete).not.toContain(API_CACHE_NAME);
  });
});

describe('PWA manifest and icons', () => {
  it('contains valid manifest metadata and existing non-empty PNG icon files', () => {
    const manifestPath = path.join(publicDir, 'manifest.webmanifest');
    expect(fs.existsSync(manifestPath)).toBe(true);

    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as {
      name: string;
      short_name: string;
      start_url: string;
      display: string;
      icons: Array<{ src: string; sizes: string; type: string; purpose?: string }>;
    };

    expect(manifest.name).toBe('Habit Tracker');
    expect(manifest.short_name).toBe('Habits');
    expect(manifest.start_url).toBe('/');
    expect(manifest.display).toBe('standalone');

    expect(manifest.icons.some((icon) => icon.sizes === '192x192')).toBe(true);
    expect(manifest.icons.some((icon) => icon.sizes === '512x512')).toBe(true);
    expect(manifest.icons.some((icon) => icon.purpose === 'maskable')).toBe(true);

    const iconPaths = [...manifest.icons.map((icon) => icon.src), '/icons/apple-touch-icon.png'];

    for (const src of iconPaths) {
      const diskPath = path.join(publicDir, src.replace(/^\//, ''));
      expect(fs.existsSync(diskPath), `Missing icon file: ${diskPath}`).toBe(true);
      const buf = fs.readFileSync(diskPath);
      expect(buf.length).toBeGreaterThan(100);
      // Verify PNG magic signature: 89 50 4E 47
      expect(buf.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]))).toBe(true);
    }
  });
});

describe('service worker messages', () => {
  it('accepts only known message types', () => {
    expect(isSwMessage({ type: 'SKIP_WAITING' })).toBe(true);
    expect(isSwMessage({ type: 'CLEAR_USER_CACHE' })).toBe(true);
    expect(isSwMessage({ type: 'OTHER' })).toBe(false);
    expect(isSwMessage(null)).toBe(false);
    expect(isSwMessage('SKIP_WAITING')).toBe(false);
  });

  it('validates SW-to-client messages', () => {
    expect(
      isSwClientMessage({ type: 'API_CACHE_UPDATED', url: 'https://example.com/api/auth/me' }),
    ).toBe(true);
    expect(isSwClientMessage({ type: 'AUTH_INVALIDATED' })).toBe(true);
    expect(isSwClientMessage({ type: 'API_CACHE_UPDATED' })).toBe(false);
    expect(isSwClientMessage({ type: 'API_CACHE_UPDATED', url: '' })).toBe(false);
    expect(isSwClientMessage({ type: 'OTHER' })).toBe(false);
    expect(isSwClientMessage(null)).toBe(false);
    expect(isSwClientMessage('AUTH_INVALIDATED')).toBe(false);
  });
});

describe('fetchWithTimeout', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('returns the network response when it resolves before timeout and clears timers', async () => {
    vi.useFakeTimers();
    const expected = new Response('ok', { status: 200 });
    const fetchFn = vi.fn(async () => expected);

    const result = await fetchWithTimeout('https://habits.example.com/api/auth/me', 4_000, fetchFn);

    expect(result.timedOut).toBe(false);
    if (!result.timedOut) {
      expect(result.response).toBe(expected);
    }
    expect(vi.getTimerCount()).toBe(0);
  });

  it('returns timedOut with the still-pending networkPromise when timeout elapses', async () => {
    vi.useFakeTimers();
    const liveResponse = new Response('live', { status: 200 });
    let resolveNetwork: ((res: Response) => void) | undefined;
    const fetchFn = vi.fn(
      () =>
        new Promise<Response>((resolve) => {
          resolveNetwork = resolve;
        }),
    );

    const pending = fetchWithTimeout('https://habits.example.com/api/habits/days', 4_000, fetchFn);
    await vi.advanceTimersByTimeAsync(4_000);
    const result = await pending;

    expect(result.timedOut).toBe(true);
    expect(resolveNetwork).toBeDefined();
    resolveNetwork?.(liveResponse);

    if (result.timedOut) {
      await expect(result.networkPromise).resolves.toBe(liveResponse);
    }
    expect(vi.getTimerCount()).toBe(0);
  });

  it('rejects immediately when fetchFn fails before timeout (offline)', async () => {
    vi.useFakeTimers();
    const networkError = new TypeError('Failed to fetch');
    const fetchFn = vi.fn(async () => {
      throw networkError;
    });

    await expect(
      fetchWithTimeout('https://habits.example.com/api/auth/me', 4_000, fetchFn),
    ).rejects.toBe(networkError);
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe('selectFallbackDaysFeedUrl', () => {
  const origin = 'https://habits.example.com';

  it('selects the newest cached entry strictly older than the requested cursor', () => {
    const oldest = `${origin}/api/habits/days?cursor=2026-12-07&limit=14&minDate=2026-01-01`;
    const middle = `${origin}/api/habits/days?cursor=2026-12-19&limit=14&minDate=2026-01-01`;
    const newest = `${origin}/api/habits/days?cursor=2026-12-21&limit=14&minDate=2026-01-01`;
    const requestUrl = new URL(
      `${origin}/api/habits/days?cursor=2026-12-22&limit=14&minDate=2026-01-01`,
    );

    expect(selectFallbackDaysFeedUrl(requestUrl, [oldest, newest, middle])).toBe(newest);
  });

  it('returns null when requested cursor is older than or equal to the newest cached cursor', () => {
    const newest = `${origin}/api/habits/days?cursor=2026-12-21&limit=14&minDate=2026-01-01`;
    const pastJump = new URL(
      `${origin}/api/habits/days?cursor=2026-12-10&limit=14&minDate=2026-01-01`,
    );
    const sameDay = new URL(
      `${origin}/api/habits/days?cursor=2026-12-21&limit=14&minDate=2026-01-01`,
    );

    expect(selectFallbackDaysFeedUrl(pastJump, [newest])).toBeNull();
    expect(selectFallbackDaysFeedUrl(sameDay, [newest])).toBeNull();
  });

  it('ignores mismatched origin, path, or minDate and prefers matching limit on tie', () => {
    const wrongOrigin =
      'https://other.example.com/api/habits/days?cursor=2026-12-21&limit=14&minDate=2026-01-01';
    const wrongPath = `${origin}/api/habits?cursor=2026-12-21&limit=14&minDate=2026-01-01`;
    const wrongMinDate = `${origin}/api/habits/days?cursor=2026-12-21&limit=14&minDate=2025-01-01`;
    const differentLimit = `${origin}/api/habits/days?cursor=2026-12-20&limit=7&minDate=2026-01-01`;
    const matchingLimit = `${origin}/api/habits/days?cursor=2026-12-20&limit=14&minDate=2026-01-01`;

    const requestUrl = new URL(
      `${origin}/api/habits/days?cursor=2026-12-22&limit=14&minDate=2026-01-01`,
    );

    expect(
      selectFallbackDaysFeedUrl(requestUrl, [
        wrongOrigin,
        wrongPath,
        wrongMinDate,
        differentLimit,
        matchingLimit,
      ]),
    ).toBe(matchingLimit);
  });

  it('returns null when cursor is missing or invalid', () => {
    const cached = `${origin}/api/habits/days?cursor=2026-12-21&limit=14&minDate=2026-01-01`;
    expect(selectFallbackDaysFeedUrl(new URL(`${origin}/api/habits/days`), [cached])).toBeNull();
    expect(
      selectFallbackDaysFeedUrl(new URL(`${origin}/api/habits/days?cursor=invalid`), [cached]),
    ).toBeNull();
  });
});

describe('getQueryKeyForApiUrl', () => {
  it('maps API URLs to the matching TanStack Query keys', () => {
    expect(getQueryKeyForApiUrl('https://habits.example.com/api/auth/me')).toEqual(queryKeys.me);
    expect(
      getQueryKeyForApiUrl(
        'https://habits.example.com/api/habits/days?cursor=2026-12-22&limit=14',
      ),
    ).toEqual(DAYS_FEED_KEY);
    expect(
      getQueryKeyForApiUrl('https://habits.example.com/api/habits/calendar?year=2026'),
    ).toEqual(queryKeys.calendar(2026));
    expect(getQueryKeyForApiUrl('https://habits.example.com/api/habits/calendar')).toEqual(
      CALENDAR_KEY,
    );
    expect(getQueryKeyForApiUrl('https://habits.example.com/api/habits?archived=true')).toEqual(
      queryKeys.habits(true),
    );
    expect(getQueryKeyForApiUrl('https://habits.example.com/api/habits?archived=false')).toEqual(
      queryKeys.habits(false),
    );
    expect(getQueryKeyForApiUrl('https://habits.example.com/api/habits')).toEqual(HABITS_LIST_KEY);
    expect(getQueryKeyForApiUrl('https://habits.example.com/api/unknown')).toBeNull();
  });
});
