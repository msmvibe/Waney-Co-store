declare const __APP_BUILD_ID__: string;

interface SwExtendableEvent extends Event {
  waitUntil(promise: Promise<unknown>): void;
}

interface SwFetchEvent extends Event {
  request: Request;
  respondWith(response: Promise<Response> | Response): void;
}

interface SwMessageEvent extends Event {
  data?: { type?: string } | null;
}

interface SwGlobalScope {
  location: Location;
  skipWaiting(): Promise<void>;
  clients: {
    claim(): Promise<void>;
  };
  addEventListener(type: 'install', listener: (event: SwExtendableEvent) => void): void;
  addEventListener(type: 'activate', listener: (event: SwExtendableEvent) => void): void;
  addEventListener(type: 'fetch', listener: (event: SwFetchEvent) => void): void;
  addEventListener(type: 'message', listener: (event: SwMessageEvent) => void): void;
}

const sw = self as unknown as SwGlobalScope;

const BUILD_VERSION =
  typeof __APP_BUILD_ID__ === 'string' && __APP_BUILD_ID__
    ? __APP_BUILD_ID__
    : 'dev';

const CACHE_PREFIX = 'waney-store-';
const HTML_CACHE = `${CACHE_PREFIX}html-${BUILD_VERSION}`;
const BUNDLE_CACHE = `${CACHE_PREFIX}bundles-${BUILD_VERSION}`;
const FONT_CACHE = `${CACHE_PREFIX}fonts-v1`;
const ACTIVE_CACHES = new Set([HTML_CACHE, BUNDLE_CACHE, FONT_CACHE]);

const NETWORK_BYPASS_PATHS = new Set(['/sw.js', '/version.json']);

function isGoogleFontUrl(url: URL): boolean {
  return (
    url.hostname === 'fonts.googleapis.com' ||
    url.hostname === 'fonts.gstatic.com'
  );
}

function isBundleRequest(request: Request, url: URL): boolean {
  return (
    request.destination === 'script' ||
    request.destination === 'style' ||
    /\.(?:js|mjs|css)$/i.test(url.pathname)
  );
}

function isHtmlOrNavigation(request: Request, url: URL): boolean {
  return (
    request.mode === 'navigate' ||
    request.destination === 'document' ||
    url.pathname === '/' ||
    url.pathname === '/index.html'
  );
}

async function networkFirst(
  request: Request,
  cacheName: string,
  cacheMode: RequestCache,
  fallbackUrl?: string
): Promise<Response> {
  const cache = await caches.open(cacheName);
  try {
    const freshResponse = await fetch(request, { cache: cacheMode });
    if (freshResponse && freshResponse.ok && freshResponse.type !== 'opaque') {
      await cache.put(request, freshResponse.clone());
    }
    return freshResponse;
  } catch {
    const cached = await cache.match(request);
    if (cached) return cached;
    if (fallbackUrl) {
      const fallback = await cache.match(fallbackUrl);
      if (fallback) return fallback;
    }
    throw new Error('Network unavailable and no cached response found');
  }
}

async function cacheFirst(request: Request, cacheName: string): Promise<Response> {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  if (cached) return cached;

  const response = await fetch(request);
  if (response && (response.ok || response.type === 'opaque')) {
    await cache.put(request, response.clone());
  }
  return response;
}

sw.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      try {
        const cache = await caches.open(HTML_CACHE);
        const freshIndex = await fetch('/index.html', { cache: 'no-store' });
        if (freshIndex.ok) {
          await cache.put('/index.html', freshIndex.clone());
        }
      } catch {
        // Offline during install: skip precache and still activate immediately
      }
      await sw.skipWaiting();
    })()
  );
});

sw.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const cacheNames = await caches.keys();
      await Promise.all(
        cacheNames
          .filter((name) => !ACTIVE_CACHES.has(name))
          .map((name) => caches.delete(name))
      );
      await sw.clients.claim();
    })()
  );
});

sw.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') {
    void sw.skipWaiting();
  }
});

sw.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  let url: URL;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

  // Cache-first for Google Fonts
  if (isGoogleFontUrl(url)) {
    event.respondWith(cacheFirst(request, FONT_CACHE));
    return;
  }

  // Only manage same-origin requests from here on
  if (url.origin !== sw.location.origin) return;

  // Never intercept API, Telegram Media Vault, SW script, or version manifest
  if (
    url.pathname.startsWith('/api/') ||
    NETWORK_BYPASS_PATHS.has(url.pathname)
  ) {
    return;
  }

  // Network-first for HTML & navigation requests (always fetch fresh index.html)
  if (isHtmlOrNavigation(request, url)) {
    event.respondWith(
      networkFirst(request, HTML_CACHE, 'no-store', '/index.html')
    );
    return;
  }

  // Network-first for JS/CSS bundles (offline fallback only)
  if (isBundleRequest(request, url)) {
    event.respondWith(networkFirst(request, BUNDLE_CACHE, 'no-cache'));
    return;
  }

  // Always keep manifest fresh as well
  if (url.pathname === '/manifest.json') {
    event.respondWith(networkFirst(request, HTML_CACHE, 'no-store'));
  }
});

export {};
