import { clientsClaim } from 'workbox-core';
import { cleanupOutdatedCaches, matchPrecache, precacheAndRoute } from 'workbox-precaching';
import { createPartialResponse } from 'workbox-range-requests';
import { registerRoute } from 'workbox-routing';

export const OFFLINE_CACHE_NAME = 'sunny-paws-offline-v1';
const SHELL_CACHE_NAME = 'sunny-paws-app-shell-v1';
const IMAGES_CACHE_NAME = 'sunny-paws-images-v1';
const VOICES_CACHE_NAME = 'sunny-paws-voices-cache';
const ML_CACHE_NAME = 'sunny-paws-selfie-ml-cache';
const FONTS_CSS_CACHE_NAME = 'google-fonts-cache';
const FONTS_BIN_CACHE_NAME = 'gstatic-fonts-cache';

interface SwGlobal {
  __WB_MANIFEST: Array<{ url: string; revision: string | null }>;
  registration: ServiceWorkerRegistration;
  location: Location;
  skipWaiting: () => Promise<void>;
  addEventListener: (
    type: string,
    listener: (event: unknown) => void
  ) => void;
}

const swSelf = self as unknown as SwGlobal;

cleanupOutdatedCaches();
precacheAndRoute((self as unknown as SwGlobal).__WB_MANIFEST ?? []);
void swSelf.skipWaiting();
clientsClaim();

swSelf.addEventListener('message', (event: unknown) => {
  const data = (event as { data?: { type?: string } }).data;
  if (data?.type === 'SKIP_WAITING') {
    void swSelf.skipWaiting();
  }
});

function getScopeUrls(): { rootUrl: string; indexUrl: string } {
  const rootUrl = swSelf.registration?.scope || `${swSelf.location.origin}/`;
  const indexUrl = new URL('index.html', rootUrl).href;
  return { rootUrl, indexUrl };
}

async function matchAcrossCaches(
  request: Request,
  preferredCaches: readonly string[]
): Promise<Response | undefined> {
  // 1. Check Workbox precache (handles prod hashed + additionalManifestEntries)
  try {
    const pre = await matchPrecache(request.url);
    if (pre) return pre;
  } catch {
    // Ignore when no precache match
  }

  // 2. Check preferred runtime cache(s) + Sunny Paws manual offline download cache
  for (const name of [...preferredCaches, OFFLINE_CACHE_NAME]) {
    try {
      const cache = await caches.open(name);
      const hit =
        (await cache.match(request, { ignoreSearch: false })) ??
        (await cache.match(request, { ignoreSearch: true })) ??
        (await cache.match(request.url, { ignoreSearch: true }));
      if (hit) return hit;
    } catch {
      // Continue searching other caches
    }
  }

  // 3. Last resort: global caches.match ignoring query strings
  try {
    const anyHit = await caches.match(request, { ignoreSearch: true });
    if (anyHit) return anyHit;
  } catch {
    // Ignore
  }
  return undefined;
}

type CacheExpectKind = 'html' | 'audio' | 'image' | 'json' | 'asset' | 'any';

function isResponseCacheableForKind(response: Response, kind: CacheExpectKind): boolean {
  if (!response) return false;
  if (response.type === 'opaque') return kind !== 'html';
  if (!response.ok) return false;
  const ct = (response.headers.get('content-type') || '').toLowerCase();
  if (kind === 'html') return !ct || ct.includes('text/html');
  if (kind === 'audio') return !ct.includes('text/html') && (!ct || ct.includes('audio') || ct.includes('octet-stream'));
  if (kind === 'image') return !ct.includes('text/html') && (!ct || ct.includes('image') || ct.includes('svg'));
  if (kind === 'json') return !ct.includes('text/html') && (!ct || ct.includes('json') || ct.includes('manifest'));
  if (kind === 'asset') return !ct.includes('text/html');
  return true;
}

async function safeCachePut(
  cacheName: string,
  request: Request | string,
  response: Response,
  kind: CacheExpectKind = 'any'
): Promise<void> {
  if (!isResponseCacheableForKind(response, kind)) return;
  try {
    const cache = await caches.open(cacheName);
    await cache.put(request, response.clone());
  } catch {
    // Ignore quota or transient storage errors
  }
}

async function fetchWithTimeout(request: Request, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(request, { signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function handleNavigation(request: Request): Promise<Response> {
  const { rootUrl, indexUrl } = getScopeUrls();

  // In production builds, serve the Workbox-precached index.html immediately for
  // instant Home Screen launches even offline or on 1-bar mobile internet.
  const precachedShell =
    (await matchPrecache(indexUrl)) ??
    (await matchPrecache('index.html')) ??
    (await matchPrecache('./index.html'));
  if (precachedShell) {
    return precachedShell;
  }

  try {
    const networkRes = await fetchWithTimeout(request, 1400);
    if (networkRes && isResponseCacheableForKind(networkRes, 'html')) {
      await Promise.all([
        safeCachePut(SHELL_CACHE_NAME, request, networkRes, 'html'),
        safeCachePut(SHELL_CACHE_NAME, indexUrl, networkRes, 'html'),
        safeCachePut(SHELL_CACHE_NAME, rootUrl, networkRes, 'html'),
      ]);
      return networkRes;
    }
  } catch {
    // Offline or timeout — serve cached shell below
  }

  const cachedCandidates = [
    await matchAcrossCaches(request, [SHELL_CACHE_NAME]),
    await matchAcrossCaches(new Request(indexUrl), [SHELL_CACHE_NAME]),
    await matchAcrossCaches(new Request(rootUrl), [SHELL_CACHE_NAME]),
  ];

  for (const candidate of cachedCandidates) {
    if (candidate) return candidate;
  }

  return new Response(
    '<!doctype html><html><body style="font-family:sans-serif;text-align:center;padding:3rem;background:#E6F4FF;color:#16324F;"><h1>Sunny Paws Math</h1><p>Open once while connected and tap <b>Grown-Ups → Download All for Offline</b> to save the full app offline.</p></body></html>',
    {
      status: 200,
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    }
  );
}

async function handleCacheFirst(
  request: Request,
  primaryCacheName: string,
  extraCaches: readonly string[] = [],
  kind: CacheExpectKind = 'any'
): Promise<Response> {
  const cached = await matchAcrossCaches(request, [primaryCacheName, ...extraCaches]);
  if (cached) {
    if (request.headers.has('range')) {
      try {
        return await createPartialResponse(request, cached);
      } catch {
        return cached;
      }
    }
    return cached;
  }

  try {
    const netRes = await fetch(request);
    if (netRes && isResponseCacheableForKind(netRes, kind)) {
      await safeCachePut(primaryCacheName, request, netRes, kind);
    }
    return netRes;
  } catch (err) {
    const fallback = await matchAcrossCaches(request, [primaryCacheName, ...extraCaches]);
    if (fallback) return fallback;
    throw err;
  }
}

async function handleNetworkFirst(
  request: Request,
  primaryCacheName: string,
  timeoutMs = 1500,
  kind: CacheExpectKind = 'any'
): Promise<Response> {
  try {
    const netRes = await fetchWithTimeout(request, timeoutMs);
    if (netRes && isResponseCacheableForKind(netRes, kind)) {
      await safeCachePut(primaryCacheName, request, netRes, kind);
      return netRes;
    }
    const cached = await matchAcrossCaches(request, [primaryCacheName]);
    if (cached) return cached;
    return netRes;
  } catch (err) {
    const cached = await matchAcrossCaches(request, [primaryCacheName]);
    if (cached) return cached;
    throw err;
  }
}

// 1. Navigations (iPhone Home Screen standalone launches, /, ./, ?autostart=1, index.html)
registerRoute(
  ({ request, url }) =>
    request.mode === 'navigate' && !url.pathname.startsWith('/api/'),
  ({ request }) => handleNavigation(request)
);

// 2. Artwork, Story Watercolor Scenes, App Icons & Web Manifest — CacheFirst + offline download store
registerRoute(
  ({ request, url }) =>
    request.method === 'GET' &&
    url.origin === swSelf.location.origin &&
    (/\.(?:jpe?g|png|svg|webp|ico|webmanifest)$/i.test(url.pathname) ||
      url.pathname.includes('/src/assets/images/')),
  ({ request, url }) =>
    handleCacheFirst(
      request,
      IMAGES_CACHE_NAME,
      [SHELL_CACHE_NAME],
      url.pathname.endsWith('.webmanifest') ? 'json' : 'image'
    )
);

// 3. Pre-saved Voice MP3s — CacheFirst with Range-request support for iOS Safari audio
registerRoute(
  ({ request, url }) =>
    request.method === 'GET' &&
    url.origin === swSelf.location.origin &&
    /\/audio\/voices\/.*\.mp3$/i.test(url.pathname),
  ({ request }) => handleCacheFirst(request, VOICES_CACHE_NAME, [], 'audio')
);

// 4. Static Voice Manifest — NetworkFirst with offline fallback
registerRoute(
  ({ request, url }) =>
    request.method === 'GET' &&
    url.origin === swSelf.location.origin &&
    (/\/audio\/voices\/manifest\.json$/i.test(url.pathname) ||
      url.pathname === '/api/voices/manifest'),
  ({ request }) => handleNetworkFirst(request, VOICES_CACHE_NAME, 1500, 'json')
);

// 5. On-device MediaPipe Selfie ML models (.tflite, .wasm, .js) — CacheFirst
registerRoute(
  ({ request, url }) =>
    request.method === 'GET' &&
    url.origin === swSelf.location.origin &&
    /\/mediapipe\//i.test(url.pathname),
  ({ request }) => handleCacheFirst(request, ML_CACHE_NAME, [], 'asset')
);

// 6. Google Fonts Stylesheets & Font Files — CacheFirst + offline store
registerRoute(
  ({ request, url }) =>
    request.method === 'GET' && url.origin === 'https://fonts.googleapis.com',
  ({ request }) => handleCacheFirst(request, FONTS_CSS_CACHE_NAME, [], 'asset')
);

registerRoute(
  ({ request, url }) =>
    request.method === 'GET' && url.origin === 'https://fonts.gstatic.com',
  ({ request }) => handleCacheFirst(request, FONTS_BIN_CACHE_NAME, [], 'asset')
);

// 7. Production hashed bundles (/assets/*) — CacheFirst
registerRoute(
  ({ request, url }) =>
    request.method === 'GET' &&
    url.origin === swSelf.location.origin &&
    /\/assets\/.*\.(?:js|css|woff2?)$/i.test(url.pathname),
  ({ request }) => handleCacheFirst(request, SHELL_CACHE_NAME, [], 'asset')
);

// 8. Vite Dev / Unhashed App Shell Modules (/src/*, /@vite/*, /@id/*, /@react-refresh, /node_modules/*)
registerRoute(
  ({ request, url }) =>
    request.method === 'GET' &&
    url.origin === swSelf.location.origin &&
    !url.pathname.startsWith('/api/') &&
    (url.pathname.startsWith('/src/') ||
      url.pathname.startsWith('/@') ||
      url.pathname.startsWith('/node_modules/') ||
      /\.(?:js|mjs|ts|tsx|css|woff2?)$/i.test(url.pathname)),
  ({ request }) => handleNetworkFirst(request, SHELL_CACHE_NAME, 1500, 'asset')
);
