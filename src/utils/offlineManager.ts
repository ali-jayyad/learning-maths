import { ASSETS } from '../game/catalog';
import { getVoiceClipById, VOICE_CLIPS } from '../game/voiceClips';
import { msUntilNextQuotaReset } from '../game/voiceSyncLogic';
import { resolveAppUrl } from './assetUrl';

export const OFFLINE_CACHE_NAME = 'sunny-paws-offline-v1';
const LAST_SYNC_KEY = 'sunny_paws_offline_last_sync_v1';

export interface OfflineCategoryStats {
  cached: number;
  total: number;
}

export interface OfflineSnapshot {
  supported: boolean;
  swState: 'active' | 'installing' | 'unsupported';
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
};

const ICON_PATHS = [
  { path: 'icon.svg', label: 'App SVG Icon' },
  { path: 'pwa-192x192.png', label: 'Home Icon 192px' },
  { path: 'pwa-512x512.png', label: 'Home Icon 512px' },
  { path: 'pwa-maskable-512x512.png', label: 'Maskable Icon' },
  { path: 'apple-touch-icon.png', label: 'iOS Touch Icon' },
];

export function buildOfflineFileList(hostedVoiceIds: readonly string[]): OfflineFileEntry[] {
  const artwork: OfflineFileEntry[] = (Object.entries(ASSETS) as Array<[string, string]>).map(
    ([key, url]) => ({
      url,
      label: ARTWORK_LABELS[key] ?? key,
      category: 'artwork',
    })
  );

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

  try {
    const cache = await caches.open(OFFLINE_CACHE_NAME);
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

  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i];
    onProgress?.(i, entries.length, entry.label);
    try {
      const response = await fetch(entry.url, { cache: 'reload' });
      if (response.ok) {
        await cache.put(entry.url, response.clone());
        downloaded += 1;
      } else {
        failed += 1;
      }
    } catch {
      failed += 1;
    }
  }

  // Also cache root HTML shell, static voice manifest, and on-device selfie sticker ML assets
  const shellUrls = [
    resolveAppUrl('index.html'),
    resolveAppUrl('audio/voices/manifest.json'),
    resolveAppUrl('mediapipe/selfie_segmenter.tflite'),
    resolveAppUrl('mediapipe/wasm/vision_wasm_internal.js'),
    resolveAppUrl('mediapipe/wasm/vision_wasm_internal.wasm'),
  ];
  for (const shellUrl of shellUrls) {
    try {
      const res = await fetch(shellUrl, { cache: 'reload' });
      if (res.ok) await cache.put(shellUrl, res.clone());
    } catch {
      // Non-fatal
    }
  }

  setLastOfflineSyncAt(Date.now());
  onProgress?.(entries.length, entries.length, 'All done!');
  const snapshot = await inspectOfflineStatus(hostedVoiceIds);
  return { snapshot, downloaded, failed };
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
