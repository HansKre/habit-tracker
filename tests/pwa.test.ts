import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { API_CACHE_NAME, classifyRequest, getObsoleteCacheNames, isSwMessage } from '@shared/pwa';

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
});
