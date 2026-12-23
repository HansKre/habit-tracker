import {
  API_CACHE_NAME,
  API_NETWORK_TIMEOUT_MS,
  classifyRequest,
  fetchWithTimeout,
  FROM_CACHE_HEADER,
  FROM_CACHE_HEADER_VALUE,
  getObsoleteCacheNames,
  isSwMessage,
  NAVIGATION_NETWORK_TIMEOUT_MS,
  OFFLINE_NO_CACHE_ERROR_MESSAGE,
  raceWithTimeout,
  RECENTLY_REVALIDATED_TTL_MS,
  selectFallbackDaysFeedUrl,
  type SwClientMessage,
} from '@shared/pwa';

declare const __STATIC_CACHE_NAME__: string;
declare const __PRECACHE_URLS__: string[];

declare const self: ServiceWorkerGlobalScope;
const sw = self;

/** Bumped on CLEAR_USER_CACHE so in-flight API reads cannot refill a cleared cache. */
let userCacheGeneration = 0;

type RevalidatedEntry = {
  timestamp: number;
  generation: number;
};

/** Short-lived record so a client refetch triggered by API_CACHE_UPDATED avoids another slow hit. */
const recentlyRevalidated = new Map<string, RevalidatedEntry>();

async function clearUserCache(): Promise<void> {
  userCacheGeneration += 1;
  recentlyRevalidated.clear();
  await caches.delete(API_CACHE_NAME);
}

function withFromCacheHeader(response: Response): Response {
  const headers = new Headers(response.headers);
  headers.set(FROM_CACHE_HEADER, FROM_CACHE_HEADER_VALUE);
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

async function broadcastToClients(message: SwClientMessage): Promise<void> {
  const clients = await sw.clients.matchAll({ type: 'window', includeUncontrolled: false });
  for (const client of clients) {
    client.postMessage(message);
  }
}

async function findCachedApiResponse(
  cache: Cache,
  request: Request,
): Promise<Response | undefined> {
  const exact = await cache.match(request);
  if (exact) {
    return exact;
  }

  const requestUrl = new URL(request.url);
  if (requestUrl.pathname !== '/api/habits/days') {
    return undefined;
  }

  const keys = await cache.keys();
  const fallbackUrl = selectFallbackDaysFeedUrl(
    requestUrl,
    keys.map((req) => req.url),
  );
  return fallbackUrl ? cache.match(fallbackUrl) : undefined;
}

async function processNetworkApiResponse(
  request: Request,
  response: Response,
  generation: number,
  notifyOnUpdate: boolean,
): Promise<Response> {
  if (response.status === 401) {
    await clearUserCache();
    if (notifyOnUpdate) {
      await broadcastToClients({ type: 'AUTH_INVALIDATED' });
    }
    return response;
  }

  if (response.ok && generation === userCacheGeneration) {
    const cache = await caches.open(API_CACHE_NAME);
    // Re-check: a clear may have happened while the cache was opening.
    if (generation === userCacheGeneration) {
      await cache.put(request, response.clone());
      if (notifyOnUpdate) {
        recentlyRevalidated.set(request.url, { timestamp: Date.now(), generation });
        await broadcastToClients({ type: 'API_CACHE_UPDATED', url: request.url });
      }
    }
  }

  return response;
}

function toCleanResponse(response: Response): Response {
  if (!response.redirected) {
    return response;
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: response.headers,
  });
}

sw.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(__STATIC_CACHE_NAME__);
      await Promise.all(
        __PRECACHE_URLS__.map(async (url) => {
          const response = await fetch(new Request(url, { cache: 'reload' }));
          if (!response.ok) {
            throw new Error(`Precache failed for ${url}: ${response.status}`);
          }
          await cache.put(url, toCleanResponse(response));
        }),
      );
    })(),
  );
});

sw.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      const obsolete = getObsoleteCacheNames(keys, __STATIC_CACHE_NAME__);
      await Promise.all(obsolete.map((key) => caches.delete(key)));
      await sw.clients.claim();
    })(),
  );
});

sw.addEventListener('message', (event) => {
  const data: unknown = event.data;
  if (!isSwMessage(data)) {
    return;
  }

  if (data.type === 'SKIP_WAITING') {
    void sw.skipWaiting();
    return;
  }

  if (data.type === 'CLEAR_USER_CACHE') {
    event.waitUntil(clearUserCache());
  }
});

async function handleNavigationRequest(request: Request): Promise<Response> {
  const staticCache = await caches.open(__STATIC_CACHE_NAME__);
  const cachedShell = await staticCache.match('/index.html');

  if (!cachedShell) {
    try {
      return await fetch(request);
    } catch {
      return new Response('Offline', {
        status: 503,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      });
    }
  }

  try {
    const result = await fetchWithTimeout(request, NAVIGATION_NETWORK_TIMEOUT_MS);
    if (!result.timedOut) {
      return result.response;
    }
    void result.networkPromise.catch(() => undefined);
    return toCleanResponse(cachedShell);
  } catch {
    return toCleanResponse(cachedShell);
  }
}

async function handleImmutableStatic(request: Request): Promise<Response> {
  const cache = await caches.open(__STATIC_CACHE_NAME__);
  const cached = await cache.match(request);
  if (cached) {
    return cached;
  }

  const response = await fetch(request);
  if (response.ok && response.type === 'basic') {
    await cache.put(request, response.clone());
  }
  return response;
}

async function handleRevalidateStatic(event: FetchEvent, request: Request): Promise<Response> {
  const cache = await caches.open(__STATIC_CACHE_NAME__);
  const cached = await cache.match(request);

  const networkPromise = fetch(request).then(async (response) => {
    if (response.ok && response.type === 'basic') {
      await cache.put(request, response.clone());
    }
    return response;
  });

  if (cached) {
    event.waitUntil(networkPromise.catch(() => undefined));
    return cached;
  }

  return networkPromise;
}

async function handleApiRead(event: FetchEvent, request: Request): Promise<Response> {
  const generation = userCacheGeneration;
  const cache = await caches.open(API_CACHE_NAME);

  const revalidated = recentlyRevalidated.get(request.url);
  if (revalidated) {
    if (
      revalidated.generation === generation &&
      Date.now() - revalidated.timestamp <= RECENTLY_REVALIDATED_TTL_MS
    ) {
      const freshCached = await cache.match(request);
      if (freshCached) {
        return freshCached;
      }
    } else {
      recentlyRevalidated.delete(request.url);
    }
  }

  const cachedPromise = findCachedApiResponse(cache, request);
  const networkPromise = fetch(request);
  // Prevent unhandled rejection if offline fetch fails before cache lookup settles.
  void networkPromise.catch(() => undefined);

  const cached = await cachedPromise;
  if (!cached) {
    try {
      const response = await networkPromise;
      return await processNetworkApiResponse(request, response, generation, false);
    } catch {
      return new Response(JSON.stringify({ error: OFFLINE_NO_CACHE_ERROR_MESSAGE }), {
        status: 503,
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
      });
    }
  }

  try {
    const result = await raceWithTimeout(networkPromise, API_NETWORK_TIMEOUT_MS);
    if (!result.timedOut) {
      return await processNetworkApiResponse(request, result.response, generation, false);
    }
    event.waitUntil(
      result.networkPromise
        .then((response) => processNetworkApiResponse(request, response, generation, true))
        .catch(() => undefined),
    );
    return withFromCacheHeader(cached);
  } catch {
    return withFromCacheHeader(cached);
  }
}

sw.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (
    url.origin === sw.location.origin &&
    url.pathname.startsWith('/api/') &&
    event.request.method.toUpperCase() !== 'GET'
  ) {
    recentlyRevalidated.clear();
  }

  const strategy = classifyRequest(
    url,
    sw.location.origin,
    event.request.method,
    event.request.mode,
  );

  switch (strategy) {
    case 'bypass':
      return;
    case 'navigation':
      event.respondWith(handleNavigationRequest(event.request));
      return;
    case 'static-immutable':
      event.respondWith(handleImmutableStatic(event.request));
      return;
    case 'static-revalidate':
      event.respondWith(handleRevalidateStatic(event, event.request));
      return;
    case 'api-read':
      event.respondWith(handleApiRead(event, event.request));
      return;
  }
});
