import { ASSETS } from '../game/catalog';
import { STORY_ART } from '../game/friendStories';
import { getVoiceClipById, VOICE_CLIPS } from '../game/voiceClips';
import { msUntilNextQuotaReset } from '../game/voiceSyncLogic';
import { resolveAppUrl } from './assetUrl';

export const OFFLINE_CACHE_NAME = 'sunny-paws-offline-v1';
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

async function checkShellCached(cache: Cache): Promise<boolean> {
  const rootUrl = resolveAppUrl('');
  const indexUrl = resolveAppUrl('index.html');
  const checks = [rootUrl, indexUrl];
  for (const url of checks) {
    const hit =
      (await cache.match(url, { ignoreSearch: true })) ??
      (await caches.match(url, { ignoreSearch: true }));
    if (hit) return true;
  }
  return false;
}

export async function inspectOfflineStatus(
  hostedVoiceIds: readonly string[]
): Promise<OfflineSnapshot> {
  const entries = buildOfflineFileList(hostedVoiceIds);
  const swState = await getSwState();
  const baseArtworkTotal = entries.filter((e) => e.category === 'artwork').length;
  const baseVoicesTotal = entries.filter((e) => e.category === 'voice').length;
  const baseIconsTotal = entries.filter((e) => e.category === 'icon').length;

  if (typeof window === 'undefined' || !('caches' in window)) {
    return {
      supported: false,
      swState,
      shellReady: false,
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
    const cache = await caches.open(OFFLINE_CACHE_NAME);
    shellReady = await checkShellCached(cache);

    const matches = await Promise.all(
      entries.map(async (entry) => {
        const res =
          (await cache.match(entry.url, { ignoreSearch: true })) ??
          (await caches.match(entry.url, { ignoreSearch: true }));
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
        return { entry, size, hit: true };
      })
    );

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

async function cacheGoogleFonts(cache: Cache): Promise<void> {
  try {
    const cssRes = await fetch(GOOGLE_FONTS_URL, { cache: 'reload' });
    if (!cssRes.ok) return;
    await cache.put(GOOGLE_FONTS_URL, cssRes.clone());
    const cssText = await cssRes.text();
    const fontUrlMatches = cssText.match(/https:\/\/fonts\.gstatic\.com\/[^)"']+/g) ?? [];
    const uniqueFonts = Array.from(new Set(fontUrlMatches));
    await Promise.all(
      uniqueFonts.map(async (fontUrl) => {
        try {
          const res = await fetch(fontUrl, { cache: 'force-cache' });
          if (res.ok) await cache.put(fontUrl, res.clone());
        } catch {
          // Non-fatal
        }
      })
    );
  } catch {
    // Non-fatal when offline or blocked
  }
}

export async function downloadAllOfflineContent(
  hostedVoiceIds: readonly string[],
  onProgress?: (done: number, total: number, label: string) => void
): Promise<{ snapshot: OfflineSnapshot; downloaded: number; failed: number }> {
  const entries = buildOfflineFileList(hostedVoiceIds);
  if (typeof window === 'undefined' || !('caches' in window)) {
    return {
      snapshot: await inspectOfflineStatus(hostedVoiceIds),
      downloaded: 0,
      failed: entries.length,
    };
  }

  const cache = await caches.open(OFFLINE_CACHE_NAME);
  let downloaded = 0;
  let failed = 0;

  const entryUrlSet = new Set(entries.map((e) => e.url));
  const shellUrls = collectActiveRuntimeShellUrls(entryUrlSet);
  const totalWork = entries.length + shellUrls.length + 1;

  // Download entries in small parallel batches for snappy progress & reliability on iOS
  const BATCH_SIZE = 4;
  let doneCount = 0;
  for (let i = 0; i < entries.length; i += BATCH_SIZE) {
    const batch = entries.slice(i, i + BATCH_SIZE);
    onProgress?.(doneCount, totalWork, batch[0].label);
    await Promise.all(
      batch.map(async (entry) => {
        try {
          const response = await fetch(entry.url, { cache: 'reload' });
          if (response.ok) {
            await cache.put(new Request(entry.url), response.clone());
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
          if (res.ok) {
            await cache.put(new Request(shellUrl), res.clone());
            if (shellUrl === indexUrl || shellUrl === rootUrl) {
              // Ensure both '/' and 'index.html' serve the cached HTML shell offline on iPhone Home Screen
              await cache.put(new Request(rootUrl), res.clone());
              await cache.put(new Request(indexUrl), res.clone());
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
  await cacheGoogleFonts(cache);

  setLastOfflineSyncAt(Date.now());
  onProgress?.(totalWork, totalWork, 'All done!');
  const snapshot = await inspectOfflineStatus(hostedVoiceIds);
  return { snapshot, downloaded, failed };
}

let artworkPreloaded = false;

/** Quietly warm all character & story watercolor images in browser cache so switching screens feels instant on slow internet. */
export function preloadCoreArtwork(): void {
  if (typeof window === 'undefined' || artworkPreloaded) return;
  artworkPreloaded = true;

  const urls = Array.from(
    new Set([
      ...Object.values(ASSETS),
      ...Object.values(STORY_ART),
    ])
  );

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
        window.setTimeout(loadNextBatch, 250);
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
      await caches.delete(OFFLINE_CACHE_NAME);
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
