import { ASSETS } from '../game/catalog';
import { STORY_ART } from '../game/friendStories';
import { getVoiceClipById, VOICE_CLIPS } from '../game/voiceClips';
import { msUntilNextQuotaReset } from '../game/voiceSyncLogic';
import { resolveAppUrl } from './assetUrl';

export const OFFLINE_CACHE_NAME = 'sunny-paws-offline-v1';
const SHELL_CACHE_NAME = 'sunny-paws-app-shell-v1';
const IMAGES_CACHE_NAME = 'sunny-paws-images-v1';
const VOICES_CACHE_NAME = 'sunny-paws-voices-cache';
const FONTS_CSS_CACHE_NAME = 'google-fonts-cache';
const FONTS_BIN_CACHE_NAME = 'gstatic-fonts-cache';
const LAST_SYNC_KEY = 'sunny_paws_offline_last_sync_v1';
const GOOGLE_FONTS_URL =
  'https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600;700&family=Nunito:wght@600;700;800&display=swap';

export interface OfflineCategoryStats {
  cached: number;
  total: number;
}

export interface OfflineSnapshot {
  supported: boolean;
  swState: 'active' | 'installing' | 'unsupported';
  shellReady: boolean;
  persistentStorage: boolean | null;
  artwork: OfflineCategoryStats;
  voices: OfflineCategoryStats;
  appIcons: OfflineCategoryStats;
  totalCachedFiles: number;
  totalFiles: number;
  approxBytes: number;
  lastSyncedAt: number | null;
  hostedVoiceIds: string[];
  totalCatalogVoices: number;
}

export interface OfflineFileEntry {
  url: string;
  label: string;
  category: 'artwork' | 'voice' | 'icon';
}

const ARTWORK_LABELS: Record<string, string> = {
  meadowBg: 'Meadow Backdrop',
  stickerScene: 'Sticker Album Scene',
  pip: 'Pip the Bunny',
  barnaby: 'Barnaby the Bear',
  milo: 'Milo the Fox',
  oliver: 'Oliver the Owl',
  pip1S1: 'Pip Story 1 — Tiny Ant & Puddle',
  pip1S2: 'Pip Story 1 — Clover Bridge',
  pip1S3: 'Pip Story 1 — Lost Ribbon Breeze',
  pip1S4: 'Pip Story 1 — Helpful Ants',
  pip2S1: 'Pip Story 2 — Two Meadow Carrots',
  pip2S2: 'Pip Story 2 — Shy Hungry Squirrel',
  pip2S3: 'Pip Story 2 — Sharing Carrots',
  pip2S4: 'Pip Story 2 — Planting Carrot Tops',
  barnaby1S1: 'Barnaby Story 1 — Helping Pip',
  barnaby1S2: 'Barnaby Story 1 — Brushing Knees',
  barnaby1S3: 'Barnaby Story 1 — Stuck Honey Jar',
  barnaby1S4: 'Barnaby Story 1 — Rescue Together',
  barnaby2S1: 'Barnaby Story 2 — Lost Duckling',
  barnaby2S2: 'Barnaby Story 2 — Holding Paws',
  barnaby2S3: 'Barnaby Story 2 — Five Slow Steps',
  barnaby2S4: 'Barnaby Story 2 — Safe at the Pond',
  milo1S1: 'Milo Story 1 — Splashing Pebbles',
  milo1S2: 'Milo Story 1 — Sorting Stones',
  milo1S3: 'Milo Story 1 — Building the Bridge',
  milo1S4: 'Milo Story 1 — Bridge Complete',
  milo2S1: 'Milo Story 2 — Spilled Berry Basket',
  milo2S2: 'Milo Story 2 — Telling the Truth',
  milo2S3: 'Milo Story 2 — Picking Together',
  milo2S4: 'Milo Story 2 — Twice as Many Berries',
  oliver1S1: 'Oliver Story 1 — Misty Evening Birds',
  oliver1S2: 'Oliver Story 1 — Firefly Sky',
  oliver1S3: 'Oliver Story 1 — Starry Lantern',
  oliver1S4: 'Oliver Story 1 — Cozy Oak Nest',
  oliver2S1: 'Oliver Story 2 — Fast Pip & Slow Barnaby',
  oliver2S2: 'Oliver Story 2 — Morning Listen',
  oliver2S3: 'Oliver Story 2 — Steady Hill Walk',
  oliver2S4: 'Oliver Story 2 — Meadow Harmony',
};

const ICON_PATHS = [
  { path: 'icon.svg', label: 'App SVG Icon' },
  { path: 'pwa-192x192.png', label: 'Home Icon 192px' },
  { path: 'pwa-512x512.png', label: 'Home Icon 512px' },
  { path: 'pwa-maskable-512x512.png', label: 'Maskable Icon' },
  { path: 'apple-touch-icon.png', label: 'iOS Touch Icon' },
];

export function buildOfflineFileList(hostedVoiceIds: readonly string[]): OfflineFileEntry[] {
  const artworkEntries: Array<[string, string]> = [
    ...(Object.entries(ASSETS) as Array<[string, string]>),
    ...(Object.entries(STORY_ART) as Array<[string, string]>),
  ];
  const seenArtUrls = new Set<string>();
  const artwork: OfflineFileEntry[] = [];
  for (const [key, url] of artworkEntries) {
    if (seenArtUrls.has(url)) continue;
    seenArtUrls.add(url);
    artwork.push({
      url,
      label: ARTWORK_LABELS[key] ?? key,
      category: 'artwork',
    });
  }

  const icons: OfflineFileEntry[] = ICON_PATHS.map((item) => ({
    url: resolveAppUrl(item.path),
    label: item.label,
    category: 'icon',
  }));

  const uniqueVoiceIds = Array.from(new Set(hostedVoiceIds)).filter(
    (id) => Boolean(getVoiceClipById(id))
  );
  const voices: OfflineFileEntry[] = uniqueVoiceIds.map((id) => {
    const clip = getVoiceClipById(id)!;
    return {
      url: resolveAppUrl(clip.file),
      label: `${clip.id} — "${clip.text.slice(0, 26)}${clip.text.length > 26 ? '…' : ''}"`,
      category: 'voice',
    };
  });

  return [...artwork, ...icons, ...voices];
}

export function formatBytes(bytes: number): string {
  if (bytes <= 0) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.round(kb)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

export function formatLocalResetClock(nowMs: number = Date.now()): string {
  const resetAt = nowMs + msUntilNextQuotaReset(nowMs);
  try {
    return new Intl.DateTimeFormat(undefined, {
      hour: 'numeric',
      minute: '2-digit',
      weekday: 'short',
    }).format(new Date(resetAt));
  } catch {
    return 'midnight Pacific';
  }
}

export function getLastOfflineSyncAt(): number | null {
  try {
    const raw = window.localStorage.getItem(LAST_SYNC_KEY);
    if (!raw) return null;
    const n = Number(raw);
    return Number.isFinite(n) && n > 0 ? n : null;
  } catch {
    return null;
  }
}

function setLastOfflineSyncAt(ts: number): void {
  try {
    window.localStorage.setItem(LAST_SYNC_KEY, String(ts));
  } catch {
    // Ignore storage errors
  }
}

/** Request durable persistent storage so iOS Safari standalone PWAs resist 7-day / pressure eviction. */
export async function requestPersistentStorage(): Promise<boolean | null> {
  if (typeof navigator === 'undefined' || !navigator.storage) return null;
  try {
    if (typeof navigator.storage.persisted === 'function') {
      const already = await navigator.storage.persisted();
      if (already) return true;
    }
    if (typeof navigator.storage.persist === 'function') {
      return await navigator.storage.persist();
    }
  } catch {
    // Ignore unsupported environments
  }
  return null;
}

/** Extract same-origin JS/CSS bundle URLs referenced by an HTML shell document. */
export function extractShellAssetUrlsFromHtml(html: string, baseUrl: string): string[] {
  const urls = new Set<string>();
  let baseOrigin = '';
  try {
    baseOrigin = new URL(baseUrl).origin;
  } catch {
    return [];
  }

  const tagRe = /<(?:script|link)\b[^>]*?\b(?:src|href)=["']([^"']+)["'][^>]*>/gi;
  let match: RegExpExecArray | null;
  while ((match = tagRe.exec(html)) !== null) {
    const tag = match[0].toLowerCase();
    const rawRef = match[1]?.trim();
    if (!rawRef) continue;
    if (tag.startsWith('<link') && !tag.includes('stylesheet') && !tag.includes('modulepreload')) {
      continue;
    }
    try {
      const resolved = new URL(rawRef, baseUrl);
      if (resolved.origin !== baseOrigin) continue;
      if (/\.(?:js|mjs|ts|tsx|css)(?:\?|$)/i.test(resolved.pathname)) {
        urls.add(resolved.href);
      }
    } catch {
      // Skip malformed URLs
    }
  }
  return Array.from(urls);
}

async function getSwState(): Promise<'active' | 'installing' | 'unsupported'> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
    return 'unsupported';
  }
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    if (reg?.active) return 'active';
    if (reg?.installing || reg?.waiting) return 'installing';
    return 'installing';
  } catch {
    return 'unsupported';
  }
}

type OfflineContentKind = 'html' | 'audio' | 'image' | 'json' | 'asset';

function isValidOfflineResponse(res: Response, kind: OfflineContentKind): boolean {
  if (!res || res.status !== 200) return false;
  if (res.redirected && (kind === 'html' || kind === 'json')) return false;
  const ct = (res.headers.get('content-type') || '').toLowerCase();
  if (kind === 'html') return !ct || ct.includes('text/html');
  if (kind === 'audio') return !ct.includes('text/html') && (!ct || ct.includes('audio') || ct.includes('octet-stream'));
  if (kind === 'image') return !ct.includes('text/html') && (!ct || ct.includes('image') || ct.includes('svg'));
  if (kind === 'json') return !ct.includes('text/html') && (!ct || ct.includes('json') || ct.includes('manifest'));
  return !ct.includes('text/html');
}

async function matchValidFromCaches(
  url: string,
  cacheNames: readonly string[],
  kind: OfflineContentKind
): Promise<Response | null> {
  for (const name of cacheNames) {
    try {
      const c = await caches.open(name);
      const hit = await c.match(url, { ignoreSearch: true });
      if (hit && isValidOfflineResponse(hit, kind)) {
        return hit;
      }
    } catch {
      // Try next cache
    }
  }
  try {
    const anyHit = await caches.match(url, { ignoreSearch: true });
    if (anyHit && isValidOfflineResponse(anyHit, kind)) {
      return anyHit;
    }
  } catch {
    // Ignore
  }
  return null;
}

async function checkShellCached(): Promise<boolean> {
  const rootUrl = resolveAppUrl('');
  const indexUrl = resolveAppUrl('index.html');
  const checks = [rootUrl, indexUrl];
  let htmlResponse: Response | null = null;

  for (const url of checks) {
    const hit = await matchValidFromCaches(
      url,
      [SHELL_CACHE_NAME, OFFLINE_CACHE_NAME],
      'html'
    );
    if (hit) {
      htmlResponse = hit;
      break;
    }
  }
  if (!htmlResponse) return false;

  // Verify referenced JS/CSS bundles from cached HTML actually exist in Cache Storage
  try {
    const htmlText = await htmlResponse.clone().text();
    if (!htmlText.includes('root')) return false;
    const baseHref = typeof window !== 'undefined' ? window.location.href : indexUrl;
    const bundleUrls = extractShellAssetUrlsFromHtml(htmlText, baseHref);
    if (bundleUrls.length === 0) return true;
    const hits = await Promise.all(
      bundleUrls.map(async (bundleUrl) => {
        const match = await matchValidFromCaches(
          bundleUrl,
          [SHELL_CACHE_NAME, OFFLINE_CACHE_NAME],
          'asset'
        );
        return Boolean(match);
      })
    );
    return hits.every(Boolean);
  } catch {
    return false;
  }
}

export async function inspectOfflineStatus(
  hostedVoiceIds: readonly string[]
): Promise<OfflineSnapshot> {
  const entries = buildOfflineFileList(hostedVoiceIds);
  const swState = await getSwState();
  const baseArtworkTotal = entries.filter((e) => e.category === 'artwork').length;
  const baseVoicesTotal = entries.filter((e) => e.category === 'voice').length;
  const baseIconsTotal = entries.filter((e) => e.category === 'icon').length;

  let persistentStorage: boolean | null = null;
  if (typeof navigator !== 'undefined' && navigator.storage && typeof navigator.storage.persisted === 'function') {
    try {
      persistentStorage = await navigator.storage.persisted();
    } catch {
      persistentStorage = null;
    }
  }

  if (typeof window === 'undefined' || !('caches' in window)) {
    return {
      supported: false,
      swState,
      shellReady: false,
      persistentStorage,
      artwork: { cached: 0, total: baseArtworkTotal },
      voices: { cached: 0, total: baseVoicesTotal },
      appIcons: { cached: 0, total: baseIconsTotal },
      totalCachedFiles: 0,
      totalFiles: entries.length,
      approxBytes: 0,
      lastSyncedAt: getLastOfflineSyncAt(),
      hostedVoiceIds: [...hostedVoiceIds],
      totalCatalogVoices: VOICE_CLIPS.length,
    };
  }

  let artworkCached = 0;
  let voicesCached = 0;
  let iconsCached = 0;
  let approxBytes = 0;
  let shellReady = false;

  try {
    shellReady = await checkShellCached();

    const matches: Array<{ entry: OfflineFileEntry; size: number; hit: boolean }> = [];
    const INSPECT_BATCH = 24;
    for (let i = 0; i < entries.length; i += INSPECT_BATCH) {
      const batch = entries.slice(i, i + INSPECT_BATCH);
      const batchRes = await Promise.all(
        batch.map(async (entry) => {
          const kind: OfflineContentKind = entry.category === 'voice' ? 'audio' : 'image';
          const preferred =
            entry.category === 'voice'
              ? [VOICES_CACHE_NAME, OFFLINE_CACHE_NAME]
              : [IMAGES_CACHE_NAME, SHELL_CACHE_NAME, OFFLINE_CACHE_NAME];
          const res = await matchValidFromCaches(entry.url, preferred, kind);
          if (!res) return { entry, size: 0, hit: false };
          const headerLen = Number(res.headers.get('content-length') ?? 0);
          let size = Number.isFinite(headerLen) && headerLen > 0 ? headerLen : 0;
          if (size === 0) {
            try {
              const clone = res.clone();
              const buf = await clone.arrayBuffer();
              size = buf.byteLength;
            } catch {
              size = 0;
            }
          }
          return { entry, size, hit: size >= 64 || entry.category === 'icon' };
        })
      );
      matches.push(...batchRes);
    }

    for (const m of matches) {
      if (!m.hit) continue;
      approxBytes += m.size;
      if (m.entry.category === 'artwork') artworkCached += 1;
      else if (m.entry.category === 'voice') voicesCached += 1;
      else iconsCached += 1;
    }
  } catch {
    // Cache read failed gracefully
  }

  return {
    supported: true,
    swState,
    shellReady,
    persistentStorage,
    artwork: { cached: artworkCached, total: baseArtworkTotal },
    voices: { cached: voicesCached, total: baseVoicesTotal },
    appIcons: { cached: iconsCached, total: baseIconsTotal },
    totalCachedFiles: artworkCached + voicesCached + iconsCached,
    totalFiles: entries.length,
    approxBytes,
    lastSyncedAt: getLastOfflineSyncAt(),
    hostedVoiceIds: [...hostedVoiceIds],
    totalCatalogVoices: VOICE_CLIPS.length,
  };
}

function collectActiveRuntimeShellUrls(alreadyQueued: Set<string>): string[] {
  const urls = new Set<string>([
    resolveAppUrl(''),
    resolveAppUrl('index.html'),
    resolveAppUrl('manifest.webmanifest'),
    resolveAppUrl('audio/voices/manifest.json'),
    resolveAppUrl('mediapipe/selfie_segmenter.tflite'),
    resolveAppUrl('mediapipe/wasm/vision_wasm_internal.js'),
    resolveAppUrl('mediapipe/wasm/vision_wasm_internal.wasm'),
  ]);

  if (typeof document !== 'undefined') {
    document.querySelectorAll<HTMLScriptElement>('script[src]').forEach((el) => {
      if (el.src) urls.add(el.src);
    });
    document.querySelectorAll<HTMLLinkElement>('link[href]').forEach((el) => {
      if (el.rel === 'stylesheet' || el.rel === 'manifest' || el.rel === 'modulepreload') {
        if (el.href && !el.href.includes('fonts.googleapis.com')) {
          urls.add(el.href);
        }
      }
    });
  }

  if (typeof performance !== 'undefined' && typeof performance.getEntriesByType === 'function') {
    if (typeof performance.setResourceTimingBufferSize === 'function') {
      try {
        performance.setResourceTimingBufferSize(1000);
      } catch {
        // Ignore if unsupported
      }
    }
    const origin = window.location.origin;
    const entries = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
    for (const entry of entries) {
      const u = entry.name;
      if (!u || !u.startsWith(origin)) continue;
      if (u.includes('/api/') || u.includes('/audio/voices/') || u.includes('/src/assets/images/')) {
        continue;
      }
      if (
        entry.initiatorType === 'script' ||
        entry.initiatorType === 'link' ||
        entry.initiatorType === 'css' ||
        entry.initiatorType === 'other'
      ) {
        urls.add(u);
      }
    }
  }

  return Array.from(urls).filter((u) => !alreadyQueued.has(u));
}

async function cacheGoogleFonts(): Promise<void> {
  try {
    const cssRes = await fetch(GOOGLE_FONTS_URL, { cache: 'reload' });
    if (!cssRes.ok) return;
    const cssCache = await caches.open(FONTS_CSS_CACHE_NAME);
    const binCache = await caches.open(FONTS_BIN_CACHE_NAME);
    await cssCache.put(GOOGLE_FONTS_URL, cssRes.clone());
    const cssText = await cssRes.text();
    const fontUrlMatches = cssText.match(/https:\/\/fonts\.gstatic\.com\/[^)"']+/g) ?? [];
    const uniqueFonts = Array.from(new Set(fontUrlMatches));
    await Promise.all(
      uniqueFonts.map(async (fontUrl) => {
        try {
          const res = await fetch(fontUrl, { cache: 'force-cache' });
          if (res.ok) await binCache.put(fontUrl, res.clone());
        } catch {
          // Non-fatal
        }
      })
    );
  } catch {
    // Non-fatal when offline or blocked
  }
}

async function purgeCorruptVoiceEntries(): Promise<void> {
  if (typeof window === 'undefined' || !('caches' in window)) return;
  for (const name of [VOICES_CACHE_NAME, OFFLINE_CACHE_NAME]) {
    try {
      const c = await caches.open(name);
      const keys = await c.keys();
      await Promise.all(
        keys.map(async (req) => {
          const res = await c.match(req);
          if (!res) return;
          if (res.type !== 'opaque' && res.status !== 200) {
            await c.delete(req);
          }
        })
      );
    } catch {
      // Ignore cleanup errors
    }
  }
}

export async function downloadAllOfflineContent(
  hostedVoiceIds: readonly string[],
  onProgress?: (done: number, total: number, label: string) => void,
  warmLazyChunks?: () => Promise<void>
): Promise<{ snapshot: OfflineSnapshot; downloaded: number; failed: number }> {
  const entries = buildOfflineFileList(hostedVoiceIds);
  if (typeof window === 'undefined' || !('caches' in window)) {
    return {
      snapshot: await inspectOfflineStatus(hostedVoiceIds),
      downloaded: 0,
      failed: entries.length,
    };
  }

  await requestPersistentStorage();
  await purgeCorruptVoiceEntries();

  if (warmLazyChunks) {
    try {
      await warmLazyChunks();
    } catch {
      // Non-fatal
    }
  }

  const voicesCache = await caches.open(VOICES_CACHE_NAME);
  const imagesCache = await caches.open(IMAGES_CACHE_NAME);
  const shellCache = await caches.open(SHELL_CACHE_NAME);
  let downloaded = 0;
  let failed = 0;

  const entryUrlSet = new Set(entries.map((e) => e.url));
  const shellUrls = collectActiveRuntimeShellUrls(entryUrlSet);
  const totalWork = entries.length + shellUrls.length + 1;

  // Save each category into its single canonical SW cache so iOS doesn't double-store ~80 MB
  const BATCH_SIZE = 4;
  let doneCount = 0;
  for (let i = 0; i < entries.length; i += BATCH_SIZE) {
    const batch = entries.slice(i, i + BATCH_SIZE);
    onProgress?.(doneCount, totalWork, batch[0].label);
    await Promise.all(
      batch.map(async (entry) => {
        try {
          const response = await fetch(entry.url, { cache: 'reload' });
          const kind: OfflineContentKind = entry.category === 'voice' ? 'audio' : 'image';
          if (isValidOfflineResponse(response, kind)) {
            const targetCache = entry.category === 'voice' ? voicesCache : imagesCache;
            await targetCache.put(new Request(entry.url), response.clone());
            downloaded += 1;
          } else {
            failed += 1;
          }
        } catch {
          failed += 1;
        } finally {
          doneCount += 1;
        }
      })
    );
  }

  // Cache app shell HTML, active JS/CSS modules, manifest & on-device Selfie ML models
  const rootUrl = resolveAppUrl('');
  const indexUrl = resolveAppUrl('index.html');
  for (let i = 0; i < shellUrls.length; i += BATCH_SIZE) {
    const batch = shellUrls.slice(i, i + BATCH_SIZE);
    onProgress?.(doneCount, totalWork, 'App Shell & Code Bundles');
    await Promise.all(
      batch.map(async (shellUrl) => {
        try {
          const res = await fetch(shellUrl, { cache: 'reload' });
          const isHtml = shellUrl === indexUrl || shellUrl === rootUrl;
          const kind: OfflineContentKind = isHtml
            ? 'html'
            : /\.(?:json|webmanifest)(?:\?|$)/i.test(shellUrl)
              ? 'json'
              : 'asset';
          if (isValidOfflineResponse(res, kind)) {
            const targetCache = shellUrl.includes('/audio/voices/') ? voicesCache : shellCache;
            await targetCache.put(new Request(shellUrl), res.clone());
            if (isHtml) {
              // Ensure both '/' and 'index.html' serve the cached HTML shell offline on iPhone Home Screen
              await shellCache.put(new Request(rootUrl), res.clone());
              await shellCache.put(new Request(indexUrl), res.clone());
              const htmlText = await res.clone().text();
              const referencedBundles = extractShellAssetUrlsFromHtml(
                htmlText,
                typeof window !== 'undefined' ? window.location.href : indexUrl
              );
              await Promise.all(
                referencedBundles.map(async (bundleUrl) => {
                  try {
                    const bRes = await fetch(bundleUrl, { cache: 'force-cache' });
                    if (isValidOfflineResponse(bRes, 'asset')) {
                      await shellCache.put(new Request(bundleUrl), bRes.clone());
                    }
                  } catch {
                    // Non-fatal
                  }
                })
              );
            }
          }
        } catch {
          // Non-fatal
        } finally {
          doneCount += 1;
        }
      })
    );
  }

  onProgress?.(doneCount, totalWork, 'Storybook Fonts');
  await cacheGoogleFonts();

  // Remove legacy duplicate combined cache once canonical caches are saved cleanly
  if (failed === 0) {
    await caches.delete(OFFLINE_CACHE_NAME).catch(() => {});
  }

  setLastOfflineSyncAt(Date.now());
  onProgress?.(totalWork, totalWork, 'All done!');
  const snapshot = await inspectOfflineStatus(hostedVoiceIds);
  return { snapshot, downloaded, failed };
}

let shellWarmStarted = false;

/**
 * Quietly persist storage, clean any partial 206 audio probes, and cache the active
 * HTML shell, manifest, and loaded JS/CSS bundles on startup for reliable Home Screen offline launches.
 */
export function warmAppShellOffline(): void {
  if (typeof window === 'undefined' || !('caches' in window) || shellWarmStarted) return;
  shellWarmStarted = true;

  const run = async () => {
    try {
      await requestPersistentStorage();
      await purgeCorruptVoiceEntries();
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return;

      const shellCache = await caches.open(SHELL_CACHE_NAME);
      const voicesCache = await caches.open(VOICES_CACHE_NAME);
      const rootUrl = resolveAppUrl('');
      const indexUrl = resolveAppUrl('index.html');
      const skipMlUrls = new Set([
        resolveAppUrl('mediapipe/selfie_segmenter.tflite'),
        resolveAppUrl('mediapipe/wasm/vision_wasm_internal.js'),
        resolveAppUrl('mediapipe/wasm/vision_wasm_internal.wasm'),
      ]);
      const urls = collectActiveRuntimeShellUrls(skipMlUrls);
      const BATCH = 6;
      for (let i = 0; i < urls.length; i += BATCH) {
        const batch = urls.slice(i, i + BATCH);
        await Promise.all(
          batch.map(async (url) => {
            try {
              const isHtml = url === indexUrl || url === rootUrl;
              const isManifest = /\/audio\/voices\/manifest\.json/i.test(url);
              const kind: OfflineContentKind = isHtml
                ? 'html'
                : /\.(?:json|webmanifest)(?:\?|$)/i.test(url)
                  ? 'json'
                  : 'asset';
              const targetCache = isManifest ? voicesCache : shellCache;
              if (!isHtml && !isManifest) {
                const existing = await targetCache.match(url, { ignoreSearch: false });
                if (existing && isValidOfflineResponse(existing, kind)) return;
              }
              const res = await fetch(url, { cache: isManifest ? 'no-cache' : 'default' });
              if (!isValidOfflineResponse(res, kind)) return;
              await targetCache.put(new Request(url), res.clone());
              if (isHtml) {
                await shellCache.put(new Request(rootUrl), res.clone());
                await shellCache.put(new Request(indexUrl), res.clone());
              }
            } catch {
              // Non-fatal
            }
          })
        );
      }

      // Ensure core hero & character images are saved cleanly for offline first-load
      const imagesCache = await caches.open(IMAGES_CACHE_NAME);
      const coreImageUrls = Array.from(new Set(Object.values(ASSETS) as string[]));
      await Promise.all(
        coreImageUrls.map(async (imgUrl) => {
          try {
            const hit = await matchValidFromCaches(imgUrl, [IMAGES_CACHE_NAME], 'image');
            if (hit) return;
            const res = await fetch(imgUrl, { cache: 'default' });
            if (isValidOfflineResponse(res, 'image')) {
              await imagesCache.put(new Request(imgUrl), res.clone());
            }
          } catch {
            // Non-fatal
          }
        })
      );
    } catch {
      // Non-fatal
    }
  };

  const win = window as Window & {
    requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
  };
  if (typeof win.requestIdleCallback === 'function') {
    win.requestIdleCallback(() => void run(), { timeout: 1200 });
  } else {
    window.setTimeout(() => void run(), 350);
  }
}

let artworkPreloaded = false;

/** Quietly warm core hero & character images in browser cache so switching main screens feels instant without downloading all 32 story frames upfront. */
export function preloadCoreArtwork(): void {
  if (typeof window === 'undefined' || artworkPreloaded) return;
  artworkPreloaded = true;

  const urls = Array.from(new Set(Object.values(ASSETS)));

  const run = () => {
    const BATCH = 3;
    let idx = 0;
    const loadNextBatch = () => {
      const slice = urls.slice(idx, idx + BATCH);
      idx += BATCH;
      for (const src of slice) {
        const img = new Image();
        img.decoding = 'async';
        img.src = src;
      }
      if (idx < urls.length) {
        window.setTimeout(loadNextBatch, 200);
      }
    };
    loadNextBatch();
  };

  const win = window as Window & {
    requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
  };
  if (typeof win.requestIdleCallback === 'function') {
    win.requestIdleCallback(run, { timeout: 900 });
  } else {
    window.setTimeout(run, 350);
  }
}

export async function clearOfflineContent(
  hostedVoiceIds: readonly string[]
): Promise<OfflineSnapshot> {
  if (typeof window !== 'undefined' && 'caches' in window) {
    try {
      await Promise.all([
        caches.delete(OFFLINE_CACHE_NAME),
        caches.delete(IMAGES_CACHE_NAME),
        caches.delete(VOICES_CACHE_NAME),
      ]);
    } catch {
      // Ignore
    }
  }
  try {
    window.localStorage.removeItem(LAST_SYNC_KEY);
  } catch {
    // Ignore
  }
  return inspectOfflineStatus(hostedVoiceIds);
}
