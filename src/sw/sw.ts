import {
  API_CACHE_NAME,
  classifyRequest,
  getObsoleteCacheNames,
  OFFLINE_NO_CACHE_ERROR_MESSAGE,
  type SwMessage,
} from '@shared/pwa';

declare const __STATIC_CACHE_NAME__: string;
declare const __PRECACHE_URLS__: string[];

const sw = self as unknown as ServiceWorkerGlobalScope;

/** Bumped on CLEAR_USER_CACHE so in-flight API reads cannot refill a cleared cache. */
let userCacheGeneration = 0;

async function clearUserCache(): Promise<void> {
  userCacheGeneration += 1;
  await caches.delete(API_CACHE_NAME);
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
  const data = event.data as Partial<SwMessage> | undefined;
  if (!data || typeof data.type !== 'string') {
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
  try {
    return await fetch(request);
  } catch {
    const staticCache = await caches.open(__STATIC_CACHE_NAME__);
    const cachedShell = await staticCache.match('/index.html');
    if (cachedShell) {
      return toCleanResponse(cachedShell);
    }
    return new Response('Offline', {
      status: 503,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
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

async function handleRevalidateStatic(
  event: FetchEvent,
  request: Request,
): Promise<Response> {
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

async function handleApiRead(request: Request): Promise<Response> {
  const generation = userCacheGeneration;
  try {
    const response = await fetch(request);
    if (response.status === 401) {
      await clearUserCache();
      return response;
    }
    if (response.ok && generation === userCacheGeneration) {
      const cache = await caches.open(API_CACHE_NAME);
      // Re-check: a clear may have happened while the cache was opening.
      if (generation === userCacheGeneration) {
        await cache.put(request, response.clone());
      }
    }
    return response;
  } catch {
    const cache = await caches.open(API_CACHE_NAME);
    const cached = await cache.match(request);
    if (cached) {
      return cached;
    }
    return new Response(JSON.stringify({ error: OFFLINE_NO_CACHE_ERROR_MESSAGE }), {
      status: 503,
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    });
  }
}

sw.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  const strategy = classifyRequest(url, sw.location.origin, event.request.method, event.request.mode);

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
      event.respondWith(handleApiRead(event.request));
      return;
  }
});
