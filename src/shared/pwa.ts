export const STATIC_CACHE_PREFIX = 'ht-static-';
export const API_CACHE_NAME = 'ht-api-v1';

export const NAVIGATION_NETWORK_TIMEOUT_MS = 3_000;
export const API_NETWORK_TIMEOUT_MS = 4_000;
export const RECENTLY_REVALIDATED_TTL_MS = 2_000;

export const FROM_CACHE_HEADER = 'X-From-Cache';
export const FROM_CACHE_HEADER_VALUE = '1';

export const OFFLINE_NO_CACHE_ERROR_MESSAGE =
  'Du bist aktuell offline und für diese Ansicht liegen keine gespeicherten Daten vor.';
export const OFFLINE_MUTATION_ERROR_MESSAGE =
  'Du bist aktuell offline. Änderungen sind erst wieder mit Internetverbindung möglich.';

export const THEME_STORAGE_KEY = 'habit-tracker-theme';
export const THEME_COLOR_LIGHT = '#f8fafc';
export const THEME_COLOR_DARK = '#080e17';

export type SwMessage = { type: 'SKIP_WAITING' } | { type: 'CLEAR_USER_CACHE' };

const SW_MESSAGE_TYPES: ReadonlyArray<SwMessage['type']> = ['SKIP_WAITING', 'CLEAR_USER_CACHE'];

export function isSwMessage(value: unknown): value is SwMessage {
  if (typeof value !== 'object' || value === null || !('type' in value)) {
    return false;
  }
  const { type } = value;
  return SW_MESSAGE_TYPES.some((known) => known === type);
}

export type SwClientMessage =
  | { type: 'API_CACHE_UPDATED'; url: string }
  | { type: 'AUTH_INVALIDATED' };

export function isSwClientMessage(value: unknown): value is SwClientMessage {
  if (typeof value !== 'object' || value === null || !('type' in value)) {
    return false;
  }
  const record = value as Record<string, unknown>;
  if (record.type === 'AUTH_INVALIDATED') {
    return true;
  }
  return (
    record.type === 'API_CACHE_UPDATED' && typeof record.url === 'string' && record.url.length > 0
  );
}

export type FetchWithTimeoutResult =
  | { timedOut: false; response: Response }
  | { timedOut: true; networkPromise: Promise<Response> };

export async function raceWithTimeout(
  networkPromise: Promise<Response>,
  timeoutMs: number,
): Promise<FetchWithTimeoutResult> {
  let timerId: ReturnType<typeof setTimeout> | undefined;

  const timeoutPromise = new Promise<FetchWithTimeoutResult>((resolve) => {
    timerId = setTimeout(() => resolve({ timedOut: true, networkPromise }), timeoutMs);
  });

  try {
    return await Promise.race([
      networkPromise.then((response): FetchWithTimeoutResult => ({ timedOut: false, response })),
      timeoutPromise,
    ]);
  } finally {
    if (timerId !== undefined) {
      clearTimeout(timerId);
    }
  }
}

export function fetchWithTimeout(
  request: Request | URL | string,
  timeoutMs: number,
  fetchFn: (input: Request | URL | string) => Promise<Response> = fetch,
): Promise<FetchWithTimeoutResult> {
  return raceWithTimeout(fetchFn(request), timeoutMs);
}

const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Selects the newest cached `/api/habits/days` entry strictly older than `requestUrl`'s cursor
 * so a new day without network still renders the most recent cached feed instead of 503.
 */
export function selectFallbackDaysFeedUrl(
  requestUrl: URL,
  cachedUrls: readonly string[],
): string | null {
  if (requestUrl.pathname !== '/api/habits/days') {
    return null;
  }

  const requestedCursor = requestUrl.searchParams.get('cursor');
  if (!requestedCursor || !DATE_KEY_PATTERN.test(requestedCursor)) {
    return null;
  }

  const requestedMinDate = requestUrl.searchParams.get('minDate');
  const requestedLimit = requestUrl.searchParams.get('limit');

  let bestUrl: string | null = null;
  let bestCursor: string | null = null;
  let bestMatchesLimit = false;

  for (const rawUrl of cachedUrls) {
    let cachedUrl: URL;
    try {
      cachedUrl = new URL(rawUrl);
    } catch {
      continue;
    }

    if (
      cachedUrl.origin !== requestUrl.origin ||
      cachedUrl.pathname !== '/api/habits/days' ||
      cachedUrl.searchParams.get('minDate') !== requestedMinDate
    ) {
      continue;
    }

    const cachedCursor = cachedUrl.searchParams.get('cursor');
    if (!cachedCursor || !DATE_KEY_PATTERN.test(cachedCursor)) {
      continue;
    }

    const matchesLimit = cachedUrl.searchParams.get('limit') === requestedLimit;
    if (
      bestCursor === null ||
      cachedCursor > bestCursor ||
      (cachedCursor === bestCursor && matchesLimit && !bestMatchesLimit)
    ) {
      bestUrl = rawUrl;
      bestCursor = cachedCursor;
      bestMatchesLimit = matchesLimit;
    }
  }

  if (bestCursor !== null && requestedCursor > bestCursor) {
    return bestUrl;
  }

  return null;
}

export type RequestCacheStrategy =
  'bypass' | 'navigation' | 'static-immutable' | 'static-revalidate' | 'api-read';

export function classifyRequest(
  url: URL,
  selfOrigin: string,
  method: string,
  mode: string,
): RequestCacheStrategy {
  if (url.origin !== selfOrigin) {
    return 'bypass';
  }

  if (method.toUpperCase() !== 'GET') {
    return 'bypass';
  }

  if (url.pathname === '/sw.js') {
    return 'bypass';
  }

  if (
    url.pathname === '/api/auth/google' ||
    url.pathname.startsWith('/api/auth/google/') ||
    url.pathname === '/api/auth/logout'
  ) {
    return 'bypass';
  }

  if (
    url.pathname === '/api/auth/me' ||
    url.pathname === '/api/habits' ||
    url.pathname.startsWith('/api/habits/')
  ) {
    return 'api-read';
  }

  if (url.pathname.startsWith('/api/')) {
    return 'bypass';
  }

  if (mode === 'navigate') {
    return 'navigation';
  }

  if (url.pathname.startsWith('/assets/')) {
    return 'static-immutable';
  }

  if (
    url.pathname.startsWith('/icons/') ||
    url.pathname === '/manifest.webmanifest' ||
    url.pathname === '/favicon.svg' ||
    url.pathname === '/theme-init.js'
  ) {
    return 'static-revalidate';
  }

  return 'bypass';
}

export function getObsoleteCacheNames(
  cacheNames: readonly string[],
  currentStaticCache: string,
): string[] {
  return cacheNames.filter(
    (name) => name.startsWith(STATIC_CACHE_PREFIX) && name !== currentStaticCache,
  );
}
