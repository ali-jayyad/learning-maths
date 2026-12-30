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

// Purge any legacy/corrupted HTTP 206 partial audio entries so full 200 responses always win.
swSelf.addEventListener('activate', (event: unknown) => {
  const waitUntil = (event as { waitUntil?: (p: Promise<unknown>) => void }).waitUntil;
  if (!waitUntil) return;
  waitUntil(
    (async () => {
      for (const name of [VOICES_CACHE_NAME, OFFLINE_CACHE_NAME]) {
        try {
          const cache = await caches.open(name);
          const keys = await cache.keys();
          await Promise.all(
            keys.map(async (req) => {
              const res = await cache.match(req);
              if (res && res.type !== 'opaque' && res.status !== 200) {
                await cache.delete(req);
              }
            })
          );
        } catch {
          // Ignore cache sweep errors
        }
      }
    })()
  );
});

function getScopeUrls(): { rootUrl: string; indexUrl: string } {
  const rootUrl = swSelf.registration?.scope || `${swSelf.location.origin}/`;
  const indexUrl = new URL('index.html', rootUrl).href;
  return { rootUrl, indexUrl };
}

type CacheExpectKind = 'html' | 'audio' | 'image' | 'json' | 'asset' | 'any';

function isResponseCacheableForKind(response: Response, kind: CacheExpectKind): boolean {
  if (!response) return false;
  if (response.type === 'opaque') {
    return kind !== 'html' && kind !== 'json' && kind !== 'audio';
  }
  // Never store partial 206 responses (e.g. iOS Safari Range: bytes=0-1 probes) or error responses.
  if (response.status !== 200) return false;
  // Never overwrite cached app HTML or JSON with proxy/auth redirect responses.
  if (response.redirected && (kind === 'html' || kind === 'json')) return false;
  const ct = (response.headers.get('content-type') || '').toLowerCase();
  if (kind === 'html') return !ct || ct.includes('text/html');
  if (kind === 'audio') return !ct.includes('text/html') && (!ct || ct.includes('audio') || ct.includes('octet-stream'));
  if (kind === 'image') return !ct.includes('text/html') && (!ct || ct.includes('image') || ct.includes('svg'));
  if (kind === 'json') return !ct.includes('text/html') && (!ct || ct.includes('json') || ct.includes('manifest'));
  if (kind === 'asset') return !ct.includes('text/html');
  return true;
}

async function matchAcrossCaches(
  request: Request,
  preferredCaches: readonly string[],
  kind: CacheExpectKind = 'any'
): Promise<Response | undefined> {
  // 1. Check Workbox precache (handles prod hashed app shell)
  try {
    const pre = await matchPrecache(request.url);
    if (pre && isResponseCacheableForKind(pre, kind)) return pre;
  } catch {
    // Ignore when no precache match
  }

  // 2. Check preferred runtime cache(s) + Sunny Paws offline cache
  const uniqueCaches = Array.from(new Set([...preferredCaches, OFFLINE_CACHE_NAME]));
  for (const name of uniqueCaches) {
    try {
      const cache = await caches.open(name);
      const hit =
        (await cache.match(request, { ignoreSearch: false })) ??
        (await cache.match(request, { ignoreSearch: true })) ??
        (await cache.match(request.url, { ignoreSearch: true }));
      if (hit) {
        if (isResponseCacheableForKind(hit, kind)) {
          return hit;
        }
        // Evict corrupted/partial entry so clean caches or network can recover
        await cache.delete(request, { ignoreSearch: true }).catch(() => {});
      }
    } catch {
      // Continue searching other caches
    }
  }

  // 3. Last resort: global caches.match ignoring query strings
  try {
    const anyHit = await caches.match(request, { ignoreSearch: true });
    if (anyHit && isResponseCacheableForKind(anyHit, kind)) return anyHit;
  } catch {
    // Ignore
  }
  return undefined;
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
    const networkRes = await fetchWithTimeout(request, 2800);
    if (networkRes && isResponseCacheableForKind(networkRes, 'html')) {
      const cacheKey = new Request(indexUrl);
      await Promise.all([
        safeCachePut(SHELL_CACHE_NAME, cacheKey, networkRes, 'html'),
        safeCachePut(SHELL_CACHE_NAME, rootUrl, networkRes, 'html'),
      ]);
      return networkRes;
    }
  } catch {
    // Offline or timeout — serve cached shell below
  }

  const cachedCandidates = [
    await matchAcrossCaches(request, [SHELL_CACHE_NAME], 'html'),
    await matchAcrossCaches(new Request(indexUrl), [SHELL_CACHE_NAME], 'html'),
    await matchAcrossCaches(new Request(rootUrl), [SHELL_CACHE_NAME], 'html'),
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
  const isRange = request.headers.has('range');
  const cached = await matchAcrossCaches(request, [primaryCacheName, ...extraCaches], kind);
  if (cached) {
    if (isRange) {
      try {
        return await createPartialResponse(request, cached);
      } catch {
        return cached;
      }
    }
    return cached;
  }

  // On iOS Safari audio Range probes, fetch the full 200 MP3 cleanly so partial 206 bytes never poison the cache.
  if (isRange && kind === 'audio') {
    try {
      const fullReq = new Request(request.url, { method: 'GET', cache: 'no-store' });
      const fullRes = await fetch(fullReq);
      if (fullRes && isResponseCacheableForKind(fullRes, kind)) {
        await safeCachePut(primaryCacheName, fullReq, fullRes, kind);
        try {
          return await createPartialResponse(request, fullRes);
        } catch {
          return fullRes;
        }
      }
    } catch {
      // Fall through to normal request
    }
  }

  try {
    const netRes = await fetch(request);
    if (netRes && isResponseCacheableForKind(netRes, kind)) {
      await safeCachePut(primaryCacheName, new Request(request.url), netRes, kind);
    }
    return netRes;
  } catch (err) {
    const fallback = await matchAcrossCaches(request, [primaryCacheName, ...extraCaches], kind);
    if (fallback) return fallback;
    throw err;
  }
}

async function handleNetworkFirst(
  request: Request,
  primaryCacheName: string,
  timeoutMs = 2500,
  kind: CacheExpectKind = 'any'
): Promise<Response> {
  try {
    const netRes = await fetchWithTimeout(request, timeoutMs);
    if (netRes && isResponseCacheableForKind(netRes, kind)) {
      await safeCachePut(primaryCacheName, request, netRes, kind);
      return netRes;
    }
    const cached = await matchAcrossCaches(request, [primaryCacheName], kind);
    if (cached) return cached;
    return netRes;
  } catch (err) {
    const cached = await matchAcrossCaches(request, [primaryCacheName], kind);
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

// 2. Artwork, Story Watercolor Scenes, App Icons & Web Manifest — CacheFirst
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

// 3. Pre-saved Voice MP3s — CacheFirst with safe full-200 caching and iOS Range support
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
  ({ request }) => handleNetworkFirst(request, VOICES_CACHE_NAME, 2500, 'json')
);

// 5. On-device MediaPipe Selfie ML models (.tflite, .wasm, .js) — CacheFirst
registerRoute(
  ({ request, url }) =>
    request.method === 'GET' &&
    url.origin === swSelf.location.origin &&
    /\/mediapipe\//i.test(url.pathname),
  ({ request }) => handleCacheFirst(request, ML_CACHE_NAME, [], 'asset')
);

// 6. Google Fonts Stylesheets & Font Files — CacheFirst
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
  ({ request }) => handleNetworkFirst(request, SHELL_CACHE_NAME, 2500, 'asset')
);
