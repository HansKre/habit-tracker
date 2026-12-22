export const STATIC_CACHE_PREFIX = 'ht-static-';
export const API_CACHE_NAME = 'ht-api-v1';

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
