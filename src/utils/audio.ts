// Synthesized kid-friendly Web Audio sound effects + natural friendly Gemini TTS narration
// with iOS-resilient Web Audio MP3 decoding, background music ducking, and Web Speech fallback.

import { setMusicDucked } from './music';
import { resolveAppUrl } from './assetUrl';
import type { ActivityId, AnimalId } from '../game/catalog';
import type { FriendStory } from '../game/friendStories';
import {
  ACTIVITY_VOICE_GUIDE_IDS,
  FeedbackKind,
  findPresavedVoiceClip,
  getVoiceClipById,
  pickFeedbackClip,
  VOICE_CLIPS,
} from '../game/voiceClips';

export type VoiceStyle = 'sunny' | 'playful' | 'cozy';

// Seed synchronously with all catalog IDs so offline & first-tap game prompts never
// wait on or lose clips to a slow/cached manifest.json fetch.
const savedVoiceIds = new Set<string>(VOICE_CLIPS.map((clip) => clip.id));
let manifestLoaded = false;
let manifestTotalCount = VOICE_CLIPS.length;
let manifestRefreshTimer: number | null = null;
let manifestListenersAttached = false;
// On GitHub Pages (static host), /api/* endpoints do not exist; detect once and stay 100% static.
let backendApiAvailable: boolean | null = null;

export function getSavedVoiceIdsSnapshot(): string[] {
  return Array.from(savedVoiceIds).sort();
}

export function isBackendVoiceApiAvailable(): boolean {
  return backendApiAvailable !== false;
}

/** Returns true only when every referenced clip ID exists on disk so stitched sequences never mix two voices. */
export function areAllClipsSaved(items: ReadonlyArray<{ clipId: string }>): boolean {
  if (items.length === 0) return false;
  return items.every((item) => savedVoiceIds.has(item.clipId));
}

let reconciledStaticManifest = false;

function applyManifestIds(
  data: { savedIds?: unknown; totalCount?: unknown } | null,
  authoritativeStatic = false
): void {
  if (!data) return;
  if (typeof data.totalCount === 'number' && data.totalCount > 0) {
    manifestTotalCount = Math.max(VOICE_CLIPS.length, data.totalCount);
  }
  if (Array.isArray(data.savedIds)) {
    const validIds = data.savedIds.filter((id): id is string => typeof id === 'string');
    if (authoritativeStatic && !reconciledStaticManifest && validIds.length > 0) {
      reconciledStaticManifest = true;
      savedVoiceIds.clear();
    }
    for (const id of validIds) {
      savedVoiceIds.add(id);
    }
  }
  // Stop polling cleanly once every pre-saved clip is accounted for
  if (savedVoiceIds.size >= manifestTotalCount && manifestRefreshTimer !== null && typeof window !== 'undefined') {
    window.clearInterval(manifestRefreshTimer);
    manifestRefreshTimer = null;
  }
}

export async function refreshSavedVoiceManifest(): Promise<void> {
  if (typeof window === 'undefined') return;
  // 1. Always try static manifest.json first (works cleanly on GitHub Pages & offline)
  try {
    const staticRes = await fetch(resolveAppUrl('audio/voices/manifest.json'));
    if (staticRes.ok) {
      const ct = staticRes.headers.get('content-type') || '';
      if (ct.includes('json')) {
        applyManifestIds(
          (await staticRes.json()) as { savedIds?: unknown; totalCount?: unknown },
          true
        );
      }
    }
  } catch {
    // Non-fatal offline
  }

  // 2. If a backend server is present, also check live /api/voices/manifest for newly downloaded clips
  if (backendApiAvailable === false) return;
  try {
    const apiRes = await fetch('/api/voices/manifest');
    const ct = apiRes.headers.get('content-type') || '';
    if (apiRes.ok && ct.includes('json')) {
      backendApiAvailable = true;
      applyManifestIds((await apiRes.json()) as { savedIds?: unknown; totalCount?: unknown }, false);
    } else if (apiRes.status === 404 || apiRes.status === 405 || !ct.includes('json')) {
      backendApiAvailable = false;
    }
  } catch {
    // Leave unchanged if transiently offline
  }
}

export function loadSavedVoiceManifest(): void {
  if (typeof window === 'undefined' || manifestLoaded) return;
  manifestLoaded = true;
  void refreshSavedVoiceManifest().finally(() => {
    scheduleVoicePreload();
  });

  if (!manifestListenersAttached) {
    manifestListenersAttached = true;
    manifestRefreshTimer = window.setInterval(() => {
      if (savedVoiceIds.size >= manifestTotalCount) {
        if (manifestRefreshTimer !== null) {
          window.clearInterval(manifestRefreshTimer);
          manifestRefreshTimer = null;
        }
        return;
      }
      if (document.visibilityState === 'visible') {
        void refreshSavedVoiceManifest();
      }
    }, 120_000);

    window.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && savedVoiceIds.size < manifestTotalCount) {
        void refreshSavedVoiceManifest();
      }
    });
  }
}

export interface VoiceSyncStatusResponse {
  status: 'idle' | 'syncing' | 'waiting_quota' | 'complete' | 'unconfigured' | 'error';
  autoEnabled: boolean;
  savedCount: number;
  totalCount: number;
  savedIds: string[];
  missingIds: string[];
  nextCheckAt: number | null;
  lastCheckedAt: number | null;
  lastSavedId: string | null;
  lastError: string | null;
}

export async function fetchVoiceSyncStatus(): Promise<VoiceSyncStatusResponse | null> {
  if (typeof window === 'undefined' || backendApiAvailable === false) return null;
  try {
    const res = await fetch('/api/voices/status');
    const ct = res.headers.get('content-type') || '';
    if (!res.ok || !ct.includes('json')) {
      if (res.status === 404 || res.status === 405 || !ct.includes('json')) {
        backendApiAvailable = false;
      }
      return null;
    }
    backendApiAvailable = true;
    const data = (await res.json()) as VoiceSyncStatusResponse;
    applyManifestIds(data);
    return data;
  } catch {
    return null;
  }
}

export async function triggerVoiceSyncNow(): Promise<VoiceSyncStatusResponse | null> {
  if (typeof window === 'undefined' || backendApiAvailable === false) return null;
  try {
    const res = await fetch('/api/voices/sync', { method: 'POST' });
    const ct = res.headers.get('content-type') || '';
    if (!res.ok || !ct.includes('json')) return null;
    const data = (await res.json()) as VoiceSyncStatusResponse;
    applyManifestIds(data);
    return data;
  } catch {
    return null;
  }
}

export async function setVoiceAutoSyncEnabled(
  enabled: boolean
): Promise<VoiceSyncStatusResponse | null> {
  if (typeof window === 'undefined' || backendApiAvailable === false) return null;
  try {
    const res = await fetch('/api/voices/auto', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ enabled }),
    });
    const ct = res.headers.get('content-type') || '';
    if (!res.ok || !ct.includes('json')) return null;
    const data = (await res.json()) as VoiceSyncStatusResponse;
    applyManifestIds(data);
    return data;
  } catch {
    return null;
  }
}

if (typeof window !== 'undefined') {
  loadSavedVoiceManifest();
}

let sharedAudioCtx: AudioContext | null = null;
let audioUnlockedFromGesture = false;
let htmlAudioUnlockedFromGesture = false;
// Tiny valid 1-sample silent WAV data URI for unlocking HTMLAudioElement on strict iOS Safari PWAs
const SILENT_WAV_DATA_URI =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

function isContextBlockedState(ctx: AudioContext): boolean {
  const st = ctx.state as string;
  return st === 'suspended' || st === 'interrupted';
}

function configurePlaybackAudioSession(): void {
  if (typeof navigator === 'undefined') return;
  const nav = navigator as Navigator & {
    audioSession?: { type: string };
  };
  try {
    if (nav.audioSession && nav.audioSession.type !== 'playback') {
      nav.audioSession.type = 'playback';
    }
  } catch {
    // Ignore unsupported audioSession configurations
  }
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!sharedAudioCtx) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      sharedAudioCtx = new AudioCtx();
    } catch {
      return null;
    }
  }
  if (isContextBlockedState(sharedAudioCtx)) {
    sharedAudioCtx.resume().catch(() => {
      // Ignore autoplay lock until user interacts
    });
  }
  return sharedAudioCtx;
}

/**
 * Resume Web Audio smoothly when returning to foreground without falsely marking
 * the session gesture-unlocked (iOS often requires a fresh tap after interruption).
 */
export function resumeVoiceAudioOnVisibility(): void {
  if (typeof window === 'undefined') return;
  configurePlaybackAudioSession();
  if (!sharedAudioCtx) return;
  if (isContextBlockedState(sharedAudioCtx)) {
    audioUnlockedFromGesture = false;
    sharedAudioCtx.resume().catch(() => {});
  }
}

function flushPendingGestureCue(): void {
  if (!pendingGestureCue || pendingGestureCue.seq !== speakSeq) return;
  const cue = pendingGestureCue;
  pendingGestureCue = null;
  speakSequence(cue.items, true, { ...cue.options, interrupt: false });
}

/**
 * Unlock Web Audio & playback session synchronously on a trusted user gesture so iOS Safari
 * Home Screen PWAs can play async useEffect intros & stitched voice hints reliably.
 */
export function unlockVoiceAudio(): void {
  if (typeof window === 'undefined') return;
  configurePlaybackAudioSession();
  const ctx = getAudioContext();
  if (ctx) {
    const playSilentSample = () => {
      try {
        const silent = ctx.createBuffer(1, 1, 22050);
        const src = ctx.createBufferSource();
        src.buffer = silent;
        src.connect(ctx.destination);
        src.start(0);
        if ((ctx.state as string) === 'running') {
          audioUnlockedFromGesture = true;
          flushPendingGestureCue();
        }
      } catch {
        // Ignore if context is not ready yet
      }
    };
    if (isContextBlockedState(ctx)) {
      audioUnlockedFromGesture = false;
      ctx
        .resume()
        .then(() => {
          if ((ctx.state as string) === 'running') {
            playSilentSample();
          }
        })
        .catch(() => {});
    } else if (!audioUnlockedFromGesture) {
      playSilentSample();
    } else {
      flushPendingGestureCue();
    }
  }
  if (!activeAudioEl) {
    activeAudioEl = new Audio();
    activeAudioEl.preload = 'auto';
    activeAudioEl.setAttribute('playsinline', 'true');
  }
  if (!htmlAudioUnlockedFromGesture && activeAudioEl.paused && !activeAudioEl.src) {
    try {
      const el = activeAudioEl;
      el.src = SILENT_WAV_DATA_URI;
      el.volume = 0;
      const p = el.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          htmlAudioUnlockedFromGesture = true;
          if (!el.src || el.src === SILENT_WAV_DATA_URI) {
            el.pause();
            el.removeAttribute('src');
            el.volume = 1;
          }
        }).catch(() => {
          if (!el.src || el.src === SILENT_WAV_DATA_URI) {
            el.removeAttribute('src');
            el.volume = 1;
          }
        });
      }
    } catch {
      // Non-fatal
    }
  }
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType,
  gainPeak: number,
  delay = 0,
  endFreq?: number
) {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (endFreq !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(40, endFreq),
      now + duration
    );
  }
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playPopSfx(enabled: boolean, pitchOffset = 0) {
  if (!enabled) return;
  const base = 420 + pitchOffset * 38;
  playTone(base, 0.12, 'sine', 0.14, 0, base * 1.45);
}

export function playTapSfx(enabled: boolean) {
  if (!enabled) return;
  playTone(540, 0.08, 'triangle', 0.09, 0, 680);
}

export function playBasketDropSfx(enabled: boolean, count: number) {
  if (!enabled) return;
  const scale = [261.6, 293.7, 329.6, 349.2, 392.0, 440.0, 493.9, 523.3, 587.3, 659.3];
  const note = scale[Math.max(0, Math.min(scale.length - 1, count - 1))];
  playTone(note, 0.2, 'triangle', 0.16, 0, note * 1.02);
  playTone(note * 2, 0.14, 'sine', 0.05, 0.02);
}

export function playFingerSfx(enabled: boolean, fingerNumber: number) {
  if (!enabled) return;
  const scale = [293.7, 329.6, 369.9, 392.0, 440.0, 493.9, 554.4, 587.3, 659.3, 740.0];
  const note = scale[Math.max(0, Math.min(scale.length - 1, fingerNumber - 1))];
  playTone(note, 0.18, 'sine', 0.13, 0, note * 1.06);
}

export function playGentleRetrySfx(enabled: boolean) {
  if (!enabled) return;
  playTone(300, 0.16, 'sine', 0.09, 0, 240);
  playTone(260, 0.2, 'sine', 0.07, 0.12, 220);
}

export function playSuccessChimeSfx(enabled: boolean) {
  if (!enabled) return;
  playTone(523.25, 0.22, 'triangle', 0.15, 0); // C5
  playTone(659.25, 0.24, 'triangle', 0.15, 0.11); // E5
  playTone(783.99, 0.28, 'triangle', 0.16, 0.22); // G5
  playTone(1046.5, 0.42, 'sine', 0.14, 0.34); // C6
}

export function playStickerUnlockSfx(enabled: boolean) {
  if (!enabled) return;
  const notes = [587.33, 739.99, 880, 1174.66];
  notes.forEach((n, i) => {
    playTone(n, 0.32, 'triangle', 0.13, i * 0.09);
  });
}

export function playAnimalBouncySfx(enabled: AnimalId | boolean, animalId?: AnimalId) {
  // Support existing signature playAnimalBouncySfx(enabled: boolean, animalId: AnimalId)
  if (typeof enabled !== 'boolean' || !enabled || !animalId) return;
  switch (animalId) {
    case 'pip': {
      // Springy bunny double-boing
      playTone(340, 0.14, 'sine', 0.17, 0, 720);
      playTone(490, 0.15, 'triangle', 0.13, 0.08, 940);
      playTone(980, 0.12, 'sine', 0.09, 0.17, 1180);
      break;
    }
    case 'barnaby': {
      // Warm cozy bear bass-marimba bounce
      playTone(196, 0.17, 'sine', 0.2, 0, 310);
      playTone(293.66, 0.16, 'triangle', 0.14, 0.06, 392);
      playTone(392, 0.19, 'sine', 0.11, 0.13, 523.25);
      break;
    }
    case 'milo': {
      // Zippy playful fox yip-boing arpeggio
      playTone(440, 0.11, 'triangle', 0.15, 0, 660);
      playTone(587.33, 0.12, 'sine', 0.14, 0.07, 880);
      playTone(783.99, 0.15, 'triangle', 0.12, 0.14, 1046.5);
      break;
    }
    case 'oliver': {
      // Bouncy owl whistle hoot-boing
      playTone(622.25, 0.13, 'sine', 0.15, 0, 740);
      playTone(523.25, 0.18, 'sine', 0.16, 0.1, 880);
      playTone(1046.5, 0.14, 'triangle', 0.08, 0.2, 1174.66);
      break;
    }
  }
}

// ---------------------------------------------------------------------------
// Friendly, natural kid-oriented voice narration
// Order of preference:
//   1. Pre-saved static MP3 (/audio/voices/<id>.mp3) via Web Audio API (or direct URL)
//   2. Client blob cache (already fetched this session)
//   3. Live /api/tts (persistent server disk cache + Gemini 3.8 Flash TTS)
//   4. Tuned browser SpeechSynthesis fallback (ONLY for genuinely unrecorded dynamic lines)
// ---------------------------------------------------------------------------

let currentVoiceStyle: VoiceStyle = 'sunny';
let speakSeq = 0;
let activeAudioEl: HTMLAudioElement | null = null;
let activeBufferSource: AudioBufferSourceNode | null = null;
let activeBufferStopCleanup: (() => void) | null = null;
let activeAbort: AbortController | null = null;
let fallbackSpeechTimer: number | null = null;
let activeStorySeq: number | null = null;
let pendingGestureCue: {
  seq: number;
  items: Array<string | { clipId: string; fallbackText?: string }>;
  options?: {
    voiceStyle?: VoiceStyle;
    onItemStart?: (index: number) => void;
    onItemProgress?: (index: number, fraction: number) => void;
    onDone?: (outcome: 'played' | 'blocked' | 'failed') => void;
  };
} | null = null;
const storyProgressListeners = new Set<(fraction: number) => void>();

export function subscribeStoryProgress(
  listener: (fraction: number) => void
): () => void {
  storyProgressListeners.add(listener);
  return () => {
    storyProgressListeners.delete(listener);
  };
}

function emitStoryProgress(fraction: number) {
  const clamped = Math.max(0, Math.min(1, fraction));
  storyProgressListeners.forEach((fn) => {
    try {
      fn(clamped);
    } catch {
      // Ignore listener error
    }
  });
}

const MAX_CLIENT_AUDIO_CACHE = 40;
const MAX_DECODED_BUFFERS = 24;
const MAX_CACHED_BUFFER_DURATION_SEC = 6;
const audioUrlCache = new Map<string, string>();
const decodedAudioBuffers = new Map<string, AudioBuffer>();
const warmedStaticUrls = new Set<string>();
const inflightFetches = new Map<string, Promise<string | null>>();
let preloadPromise: Promise<number> | null = null;

export function getPreloadedVoiceCount(): number {
  return warmedStaticUrls.size;
}

function saveDecodedBuffer(url: string, buffer: AudioBuffer): void {
  // Never pin long 30-60s stories (~15-23 MB PCM) in heap; only cache short clips <=6s
  if (buffer.duration > MAX_CACHED_BUFFER_DURATION_SEC) {
    return;
  }
  if (decodedAudioBuffers.has(url)) {
    decodedAudioBuffers.delete(url);
  } else if (decodedAudioBuffers.size >= MAX_DECODED_BUFFERS) {
    const oldest = decodedAudioBuffers.keys().next().value;
    if (oldest) decodedAudioBuffers.delete(oldest);
  }
  decodedAudioBuffers.set(url, buffer);
}

/** Warm key voice MP3 files into Cache Storage / HTTP cache without allocating fragile blob URLs or PCM buffers. */
export function preloadVoiceClips(): Promise<number> {
  if (typeof window === 'undefined') return Promise.resolve(0);
  const coreClips = VOICE_CLIPS.filter((clip) => savedVoiceIds.has(clip.id)).slice(0, 24);
  if (warmedStaticUrls.size >= coreClips.length) {
    return Promise.resolve(warmedStaticUrls.size);
  }
  if (preloadPromise) return preloadPromise;

  preloadPromise = (async () => {
    const urlsToFetch = coreClips
      .map((clip) => resolveAppUrl(clip.file))
      .filter((url) => !warmedStaticUrls.has(url));

    const BATCH_SIZE = 4;
    for (let i = 0; i < urlsToFetch.length; i += BATCH_SIZE) {
      const batch = urlsToFetch.slice(i, i + BATCH_SIZE);
      await Promise.all(batch.map((url) => preloadSingleStaticUrl(url)));
    }
    return warmedStaticUrls.size;
  })().finally(() => {
    preloadPromise = null;
  });

  return preloadPromise;
}

const inflightPreloadUrls = new Map<string, Promise<boolean>>();
const VOICE_CACHE_NAMES = ['sunny-paws-voices-cache', 'sunny-paws-offline-v1'] as const;

async function matchVoiceFromCacheStorage(url: string): Promise<ArrayBuffer | null> {
  if (typeof window === 'undefined' || !('caches' in window)) return null;
  const candidates = [url];
  try {
    const abs = new URL(url, window.location.href).href;
    if (abs !== url) candidates.push(abs);
  } catch {
    // Ignore malformed URL
  }
  const validateAndRead = async (res: Response | undefined): Promise<ArrayBuffer | null> => {
    if (!res || res.status !== 200) return null;
    const ct = (res.headers.get('content-type') || '').toLowerCase();
    if (ct.includes('text/html')) return null;
    try {
      const buf = await res.clone().arrayBuffer();
      return buf.byteLength >= 128 ? buf : null;
    } catch {
      return null;
    }
  };
  for (const name of VOICE_CACHE_NAMES) {
    try {
      const cache = await caches.open(name);
      for (const candidate of candidates) {
        const hit = await cache.match(candidate, { ignoreSearch: true });
        const buf = await validateAndRead(hit);
        if (buf) return buf;
      }
    } catch {
      // Try next cache
    }
  }
  try {
    for (const candidate of candidates) {
      const anyHit = await caches.match(candidate, { ignoreSearch: true });
      const buf = await validateAndRead(anyHit);
      if (buf) return buf;
    }
  } catch {
    // Ignore global cache error
  }
  return null;
}

async function fetchVoiceArrayBuffer(
  url: string,
  forceReload = false
): Promise<ArrayBuffer | null> {
  if (!forceReload) {
    const cachedBuf = await matchVoiceFromCacheStorage(url);
    if (cachedBuf) return cachedBuf;
  }
  try {
    const res = await fetch(url, { cache: forceReload ? 'reload' : 'force-cache' });
    if (res.status !== 200) return null;
    const ct = (res.headers.get('content-type') || '').toLowerCase();
    if (ct.includes('text/html')) return null;
    const arr = await res.arrayBuffer();
    return arr.byteLength >= 128 ? arr : null;
  } catch {
    return null;
  }
}

function preloadSingleStaticUrl(url: string): Promise<boolean> {
  if (warmedStaticUrls.has(url)) return Promise.resolve(true);
  const existing = inflightPreloadUrls.get(url);
  if (existing) return existing;
  const task = (async () => {
    try {
      const buf = await fetchVoiceArrayBuffer(url, false);
      if (!buf) return false;
      warmedStaticUrls.add(url);
      return true;
    } catch {
      return false;
    } finally {
      inflightPreloadUrls.delete(url);
    }
  })();
  inflightPreloadUrls.set(url, task);
  return task;
}

/**
 * Lazily warm a targeted set of saved clip IDs (e.g., numbers, item names, and hint bridge phrases)
 * into Cache Storage / AudioBuffers when entering a game with stitched dynamic hints.
 */
export async function preloadVoiceClipsByIds(ids: readonly string[]): Promise<number> {
  if (typeof window === 'undefined') return 0;
  const urlsToFetch = Array.from(new Set(ids))
    .filter((id) => savedVoiceIds.has(id))
    .map((id) => getVoiceClipById(id))
    .filter((clip): clip is NonNullable<typeof clip> => Boolean(clip))
    .map((clip) => resolveAppUrl(clip.file))
    .filter((url) => !warmedStaticUrls.has(url));

  const BATCH_SIZE = 6;
  let loaded = 0;
  for (let i = 0; i < urlsToFetch.length; i += BATCH_SIZE) {
    const batch = urlsToFetch.slice(i, i + BATCH_SIZE);
    const results = await Promise.all(batch.map((url) => preloadSingleStaticUrl(url)));
    loaded += results.filter(Boolean).length;
  }
  return loaded;
}

function scheduleVoicePreload(): void {
  if (typeof window === 'undefined') return;
  const start = () => {
    void preloadVoiceClips();
  };
  const win = window as Window & {
    requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
  };
  if (typeof win.requestIdleCallback === 'function') {
    win.requestIdleCallback(start, { timeout: 600 });
  } else {
    window.setTimeout(start, 80);
  }
}

export function setVoiceStyle(style: VoiceStyle) {
  currentVoiceStyle = style;
}

export function getVoiceStyle(): VoiceStyle {
  return currentVoiceStyle;
}

function getCacheUrl(key: string): string | null {
  const existing = audioUrlCache.get(key);
  if (!existing) return null;
  audioUrlCache.delete(key);
  audioUrlCache.set(key, existing);
  return existing;
}

function saveCacheUrl(key: string, url: string) {
  if (audioUrlCache.has(key)) {
    audioUrlCache.delete(key);
  } else if (audioUrlCache.size >= MAX_CLIENT_AUDIO_CACHE) {
    const oldestKey = audioUrlCache.keys().next().value;
    if (oldestKey) {
      const oldUrl = audioUrlCache.get(oldestKey);
      if (oldUrl) URL.revokeObjectURL(oldUrl);
      audioUrlCache.delete(oldestKey);
    }
  }
  audioUrlCache.set(key, url);
}

// Natural Web Speech fallback when offline or if TTS quota is temporarily paused
let cachedFallbackVoice: SpeechSynthesisVoice | null = null;
let serverTtsPausedUntil = 0;

function pickFriendlyFallbackVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return null;
  }
  if (cachedFallbackVoice) return cachedFallbackVoice;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;

  const scoreVoice = (v: SpeechSynthesisVoice): number => {
    const name = v.name.toLowerCase();
    const lang = v.lang.toLowerCase();
    if (!lang.startsWith('en')) return -100;
    let score = 0;
    if (lang === 'en-us' || lang === 'en-gb') score += 8;
    if (name.includes('natural')) score += 40;
    if (name.includes('neural')) score += 38;
    if (name.includes('online')) score += 20;
    if (name.includes('enhanced') || name.includes('premium')) score += 30;
    if (name.includes('aria') || name.includes('jenny') || name.includes('ava')) score += 25;
    if (name.includes('samantha') || name.includes('allison') || name.includes('zoe')) score += 22;
    if (name.includes('google us english') || name.includes('google uk english female')) score += 18;
    if (name.includes('karen') || name.includes('moira') || name.includes('tessa')) score += 14;
    if (name.includes('compact') || name.includes('espeak') || name.includes('festival')) score -= 40;
    return score;
  };

  const ranked = [...voices].sort((a, b) => scoreVoice(b) - scoreVoice(a));
  cachedFallbackVoice = ranked[0] ?? voices[0];
  return cachedFallbackVoice;
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  window.speechSynthesis.onvoiceschanged = () => {
    cachedFallbackVoice = null;
  };
}

function speakWithWebSpeechFallback(
  text: string,
  seq: number,
  options?: {
    rate?: number;
    pitch?: number;
    onProgress?: (fraction: number) => void;
  }
): Promise<'played' | 'failed'> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setMusicDucked(false);
      resolve('failed');
      return;
    }
    if (seq !== speakSeq) {
      resolve('played');
      return;
    }
    let settled = false;
    let safetyTimer: number | null = null;
    const speakStartMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    let sawBoundary = false;
    const finish = (outcome: 'played' | 'failed' = 'played') => {
      if (settled) return;
      settled = true;
      if (safetyTimer !== null) {
        window.clearTimeout(safetyTimer);
        safetyTimer = null;
      }
      if (seq === speakSeq) {
        if (outcome === 'played') {
          options?.onProgress?.(1);
        }
        setMusicDucked(false);
      }
      resolve(outcome);
    };
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      const voice = pickFriendlyFallbackVoice();
      if (voice) utterance.voice = voice;
      utterance.lang = voice?.lang || 'en-US';
      utterance.rate = options?.rate ?? 0.96;
      utterance.pitch = options?.pitch ?? 1.03;
      utterance.volume = 0.98;
      utterance.onstart = () => {
        if (seq === speakSeq) {
          setMusicDucked(true);
        }
      };
      utterance.onboundary = (ev) => {
        sawBoundary = true;
        if (seq === speakSeq && text.length > 0 && typeof ev.charIndex === 'number' && ev.charIndex > 0) {
          options?.onProgress?.(Math.min(0.95, Math.max(0.03, ev.charIndex / text.length)));
        }
      };
      utterance.onend = () => {
        const elapsed = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - speakStartMs;
        const droppedSilently = !sawBoundary && text.trim().length > 10 && elapsed < 250;
        finish(droppedSilently ? 'failed' : 'played');
      };
      utterance.onerror = () => finish('failed');
      // Guard against browser SpeechSynthesis engines that drop onend/onerror silently
      const maxDurationMs = Math.max(2500, Math.min(12000, text.length * 95));
      safetyTimer = window.setTimeout(() => finish('played'), maxDurationMs);
      setMusicDucked(true);
      window.speechSynthesis.speak(utterance);
    } catch {
      finish('failed');
    }
  });
}

function stopActiveAudioPlayback(): void {
  if (activeBufferStopCleanup) {
    try {
      activeBufferStopCleanup();
    } catch {
      // Ignore
    }
    activeBufferStopCleanup = null;
  }
  if (activeBufferSource) {
    try {
      activeBufferSource.onended = null;
      activeBufferSource.stop();
      activeBufferSource.disconnect();
      activeBufferSource.buffer = null;
    } catch {
      // Ignore
    }
    activeBufferSource = null;
  }
  if (activeAudioEl) {
    try {
      activeAudioEl.onended = null;
      activeAudioEl.onerror = null;
      activeAudioEl.ontimeupdate = null;
      activeAudioEl.pause();
      activeAudioEl.currentTime = 0;
    } catch {
      // Ignore
    }
  }
}

export function stopSpeaking() {
  speakSeq += 1;
  pendingGestureCue = null;
  if (activeAbort) {
    activeAbort.abort();
    activeAbort = null;
  }
  if (fallbackSpeechTimer !== null && typeof window !== 'undefined') {
    window.clearTimeout(fallbackSpeechTimer);
    fallbackSpeechTimer = null;
  }
  stopActiveAudioPlayback();
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore
    }
  }
  setMusicDucked(false);
}

export function isVoiceCurrentlyPlaying(): boolean {
  if (typeof window === 'undefined') return false;
  if (activeBufferSource !== null) return true;
  if (activeAudioEl && !activeAudioEl.paused && !activeAudioEl.ended) {
    return true;
  }
  if ('speechSynthesis' in window && window.speechSynthesis.speaking) {
    return true;
  }
  return false;
}

async function fetchTtsAudioUrl(
  text: string,
  style: VoiceStyle,
  signal: AbortSignal
): Promise<string | null> {
  const key = `v2::${style}::${text.toLowerCase()}`;
  const cached = getCacheUrl(key);
  if (cached) return cached;

  if (
    Date.now() < serverTtsPausedUntil ||
    backendApiAvailable === false ||
    (typeof navigator !== 'undefined' && navigator.onLine === false)
  ) {
    return null;
  }

  const existingPromise = inflightFetches.get(key);
  if (existingPromise) return existingPromise;

  const promise = (async () => {
    try {
      const response = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, voice: style }),
        signal,
      });
      if (response.status === 429) {
        const retryHeader = Number(response.headers.get('Retry-After'));
        const pauseMs =
          Number.isFinite(retryHeader) && retryHeader > 0
            ? Math.min(retryHeader * 1000, 90_000)
            : 60_000;
        serverTtsPausedUntil = Date.now() + pauseMs;
        return null;
      }
      if (!response.ok) return null;
      const blob = await response.blob();
      if (blob.size < 64) return null;
      const url = URL.createObjectURL(blob);
      saveCacheUrl(key, url);
      return url;
    } catch {
      return null;
    } finally {
      inflightFetches.delete(key);
    }
  })();

  inflightFetches.set(key, promise);
  return promise;
}

async function fetchAndDecodeBuffer(
  url: string,
  ctx: AudioContext,
  forceReload = false
): Promise<AudioBuffer | null> {
  if (!forceReload) {
    const existing = decodedAudioBuffers.get(url);
    if (existing) {
      // Refresh LRU position
      saveDecodedBuffer(url, existing);
      return existing;
    }
  }
  try {
    const arr = await fetchVoiceArrayBuffer(url, forceReload);
    if (!arr) return null;
    const decoded = await ctx.decodeAudioData(arr.slice(0));
    warmedStaticUrls.add(url);
    saveDecodedBuffer(url, decoded);
    return decoded;
  } catch {
    return null;
  }
}

/**
 * Play static/cached audio using Web Audio AudioBufferSourceNode when the context is
 * running/resumed — completely bypassing iOS Safari Range probes, blob URL eviction, and
 * async useEffect autoplay expiration.
 */
async function playStaticViaWebAudio(
  url: string,
  seq: number,
  rate?: number,
  onProgress?: (fraction: number) => void
): Promise<'played' | 'unavailable' | 'failed'> {
  const ctx = getAudioContext();
  if (!ctx) return 'unavailable';
  configurePlaybackAudioSession();

  if (isContextBlockedState(ctx)) {
    try {
      await Promise.race([
        ctx.resume(),
        new Promise<void>((r) => window.setTimeout(r, 150)),
      ]);
    } catch {
      // Ignore
    }
    if ((ctx.state as string) !== 'running') {
      return 'unavailable';
    }
  }
  if (seq !== speakSeq) return 'played';

  let buffer = await fetchAndDecodeBuffer(url, ctx, false);
  if (!buffer && (typeof navigator === 'undefined' || navigator.onLine !== false)) {
    decodedAudioBuffers.delete(url);
    buffer = await fetchAndDecodeBuffer(url, ctx, true);
  }
  if (seq !== speakSeq) return 'played';
  if (!buffer) return 'failed';

  return new Promise((resolve) => {
    if (seq !== speakSeq) {
      resolve('played');
      return;
    }

    stopActiveAudioPlayback();
    const playbackRate = rate ? Math.max(0.84, Math.min(1.16, rate)) : 1.0;
    const source = ctx.createBufferSource();
    source.buffer = buffer!;
    source.playbackRate.value = playbackRate;
    source.connect(ctx.destination);
    activeBufferSource = source;

    const totalDurationSec = Math.max(0.05, buffer!.duration / playbackRate);
    const startedAt = ctx.currentTime;
    let settled = false;
    let ticker: number | null = null;
    let safetyTimer: number | null = null;

    const cleanup = () => {
      if (ticker !== null) {
        window.clearInterval(ticker);
        ticker = null;
      }
      if (safetyTimer !== null) {
        window.clearTimeout(safetyTimer);
        safetyTimer = null;
      }
      if (activeBufferSource === source) {
        activeBufferSource = null;
      }
      if (activeBufferStopCleanup === cancelAndResolve) {
        activeBufferStopCleanup = null;
      }
      source.onended = null;
      try {
        source.disconnect();
        source.buffer = null;
      } catch {
        // Ignore
      }
    };

    const emitFrac = () => {
      if (seq !== speakSeq || settled) return;
      const elapsed = Math.max(0, ctx.currentTime - startedAt);
      const frac = Math.max(0.01, Math.min(0.99, elapsed / totalDurationSec));
      if (seq === activeStorySeq) {
        emitStoryProgress(frac);
      }
      onProgress?.(frac);
    };

    const finishPlayed = () => {
      if (settled) return;
      settled = true;
      cleanup();
      if (seq === speakSeq) {
        if (seq === activeStorySeq) {
          emitStoryProgress(1);
          activeStorySeq = null;
        }
        onProgress?.(1);
        setMusicDucked(false);
      }
      resolve('played');
    };

    const cancelAndResolve = () => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve('played');
    };
    activeBufferStopCleanup = cancelAndResolve;

    source.onended = finishPlayed;

    try {
      setMusicDucked(true);
      source.start(0);
      onProgress?.(0.01);
      if (onProgress || seq === activeStorySeq) {
        ticker = window.setInterval(emitFrac, 55);
      }
      // Guard against iOS interrupting the AudioContext mid-utterance so sequences never hang
      const safetyMs = Math.max(1500, Math.round(totalDurationSec * 1000) + 1800);
      safetyTimer = window.setTimeout(finishPlayed, safetyMs);
    } catch {
      if (!settled) {
        settled = true;
        cleanup();
        if (seq === speakSeq) setMusicDucked(false);
        resolve('failed');
      }
    }
  });
}

function playAudioUrl(
  url: string,
  seq: number,
  rate?: number,
  onProgress?: (fraction: number) => void,
  revokeOnFinish = false
): Promise<'played' | 'blocked' | 'failed'> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || seq !== speakSeq) {
      if (revokeOnFinish) {
        try { URL.revokeObjectURL(url); } catch { /* ignore */ }
      }
      resolve('played');
      return;
    }
    configurePlaybackAudioSession();
    if (!activeAudioEl) {
      activeAudioEl = new Audio();
      activeAudioEl.preload = 'auto';
      activeAudioEl.setAttribute('playsinline', 'true');
    }
    const audio = activeAudioEl;

    let settled = false;
    let progressTicker: number | null = null;
    let safetyTimer: number | null = null;
    const stopTicker = () => {
      if (progressTicker !== null) {
        window.clearInterval(progressTicker);
        progressTicker = null;
      }
    };

    const cleanup = () => {
      stopTicker();
      if (safetyTimer !== null) {
        window.clearTimeout(safetyTimer);
        safetyTimer = null;
      }
      audio.onended = null;
      audio.onerror = null;
      audio.ontimeupdate = null;
      if (revokeOnFinish) {
        if (audio.src === url) {
          try {
            audio.pause();
            audio.removeAttribute('src');
            audio.load();
          } catch {
            /* ignore */
          }
        }
        try { URL.revokeObjectURL(url); } catch { /* ignore */ }
      }
    };

    audio.pause();
    audio.src = url;
    audio.volume = 1.0;
    audio.playbackRate = rate ? Math.max(0.84, Math.min(1.16, rate)) : 1.0;

    const emitAudioProgress = () => {
      if (seq === speakSeq && Number.isFinite(audio.duration) && audio.duration > 0) {
        const frac = audio.currentTime / audio.duration;
        if (seq === activeStorySeq) {
          emitStoryProgress(frac);
        }
        onProgress?.(Math.max(0, Math.min(1, frac)));
      }
    };

    const finish = (outcome: 'played' | 'blocked' | 'failed') => {
      if (settled) return;
      settled = true;
      cleanup();
      if (seq === speakSeq) {
        if (outcome === 'played') {
          if (seq === activeStorySeq) {
            emitStoryProgress(1);
            activeStorySeq = null;
          }
          onProgress?.(1);
        }
        setMusicDucked(false);
      }
      resolve(outcome);
    };

    audio.ontimeupdate = emitAudioProgress;
    audio.onended = () => finish('played');
    audio.onerror = () => finish('failed');

    setMusicDucked(true);
    safetyTimer = window.setTimeout(() => finish('played'), 120_000);
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => {
          if (seq === speakSeq && !settled) {
            onProgress?.(0.01);
            if (Number.isFinite(audio.duration) && audio.duration > 0 && safetyTimer !== null) {
              window.clearTimeout(safetyTimer);
              safetyTimer = window.setTimeout(
                () => finish('played'),
                Math.max(1500, Math.round(audio.duration * 1000) + 2500)
              );
            }
            if (onProgress) {
              stopTicker();
              progressTicker = window.setInterval(() => {
                if (seq !== speakSeq || audio.paused || audio.ended) {
                  stopTicker();
                  return;
                }
                emitAudioProgress();
              }, 60);
            }
          }
        })
        .catch((err: unknown) => {
          const name = err instanceof Error ? err.name : '';
          finish(name === 'NotAllowedError' || name === 'AbortError' ? 'blocked' : 'failed');
        });
    } else {
      finish('played');
    }
  });
}

async function playStaticClipUrl(
  url: string,
  seq: number,
  rate?: number,
  onProgress?: (fraction: number) => void
): Promise<'played' | 'blocked' | 'failed'> {
  const webAudioRes = await playStaticViaWebAudio(url, seq, rate, onProgress);
  if (webAudioRes === 'played' || seq !== speakSeq) return 'played';

  // If the URL is already a blob: URL (e.g., from /api/tts), play it directly
  if (url.startsWith('blob:')) {
    return await playAudioUrl(url, seq, rate, onProgress);
  }

  // Otherwise read bytes directly from CacheStorage/network into an in-memory Blob URL
  // so iOS HTMLAudioElement plays 100% offline without triggering SW Range 206 issues.
  const arr = await fetchVoiceArrayBuffer(url, false);
  if (seq !== speakSeq) return 'played';
  if (arr) {
    const blobUrl = URL.createObjectURL(new Blob([arr], { type: 'audio/mpeg' }));
    return await playAudioUrl(blobUrl, seq, rate, onProgress, true);
  }
  return await playAudioUrl(url, seq, rate, onProgress);
}

async function speakSingleItem(
  item: string | { clipId: string; fallbackText?: string },
  seq: number,
  options?: {
    rate?: number;
    pitch?: number;
    voiceStyle?: VoiceStyle;
    onProgress?: (fraction: number) => void;
  }
): Promise<'played' | 'blocked' | 'failed'> {
  if (seq !== speakSeq) return 'played';
  const style = options?.voiceStyle ?? currentVoiceStyle;

  let text = '';
  let exactStaticUrl: string | null = null;
  let fallbackStaticUrl: string | null = null;

  if (typeof item === 'string') {
    text = item.replace(/\s+/g, ' ').trim();
    if (!text) return 'played';
    const exactClip = findPresavedVoiceClip(text, style, false);
    if (exactClip && savedVoiceIds.has(exactClip.id)) {
      exactStaticUrl = resolveAppUrl(exactClip.file);
    } else {
      const sharedClip = findPresavedVoiceClip(text, style, true);
      if (sharedClip && savedVoiceIds.has(sharedClip.id)) {
        fallbackStaticUrl = resolveAppUrl(sharedClip.file);
      }
    }
  } else {
    const clip = getVoiceClipById(item.clipId);
    text = (clip?.text ?? item.fallbackText ?? '').replace(/\s+/g, ' ').trim();
    if (clip && savedVoiceIds.has(clip.id)) {
      if (clip.voiceStyle === style) {
        exactStaticUrl = resolveAppUrl(clip.file);
      } else if (clip.sharedFallback) {
        fallbackStaticUrl = resolveAppUrl(clip.file);
      }
    }
  }

  // 1. Pre-saved static MP3 matching the active voice style
  if (exactStaticUrl) {
    const res = await playStaticClipUrl(exactStaticUrl, seq, options?.rate, options?.onProgress);
    if (res === 'played' || res === 'blocked' || seq !== speakSeq) return res;
  }

  // 2. Shared pre-saved friendly voice clip (plays offline with consistent voice actor)
  if (fallbackStaticUrl) {
    const res = await playStaticClipUrl(fallbackStaticUrl, seq, options?.rate, options?.onProgress);
    if (res === 'played' || res === 'blocked' || seq !== speakSeq) return res;
  }

  if (!text || seq !== speakSeq) return 'played';

  // 3. Client memory blob cache for dynamic phrases
  const key = `v2::${style}::${text.toLowerCase()}`;
  const cachedUrl = getCacheUrl(key);
  if (cachedUrl) {
    const res = await playStaticClipUrl(cachedUrl, seq, options?.rate, options?.onProgress);
    if (res === 'played' || res === 'blocked' || seq !== speakSeq) return res;
  }

  // 4. Live /api/tts (server disk cache + Gemini 3.8 Flash TTS for dynamic phrases)
  const controller = new AbortController();
  activeAbort = controller;
  const url = await fetchTtsAudioUrl(text, style, controller.signal);
  if (activeAbort === controller) {
    activeAbort = null;
  }
  if (seq !== speakSeq) return 'played';
  if (url) {
    const res = await playStaticClipUrl(url, seq, options?.rate, options?.onProgress);
    if (res === 'played' || res === 'blocked' || seq !== speakSeq) return res;
  }

  // 5. Tuned browser SpeechSynthesis fallback (ONLY if no static MP3 could play)
  return await speakWithWebSpeechFallback(text, seq, options);
}

export function speakText(
  text: string,
  enabled: boolean,
  options?: {
    rate?: number;
    pitch?: number;
    interrupt?: boolean;
    voiceStyle?: VoiceStyle;
    onProgress?: (fraction: number) => void;
    onDone?: (outcome: 'played' | 'blocked' | 'failed') => void;
  }
) {
  if (!enabled || typeof window === 'undefined') return;
  if (options?.interrupt !== false) {
    stopSpeaking();
  }
  const seq = speakSeq;
  void speakSingleItem(text, seq, options).then((outcome) => {
    if (seq === speakSeq) options?.onDone?.(outcome);
  });
}

/** Speak a sequence of pre-saved clips and/or text phrases seamlessly back-to-back. */
export function speakSequence(
  items: Array<string | { clipId: string; fallbackText?: string }>,
  enabled: boolean,
  options?: {
    interrupt?: boolean;
    retryOnGestureIfBlocked?: boolean;
    voiceStyle?: VoiceStyle;
    onItemStart?: (index: number) => void;
    onItemProgress?: (index: number, fraction: number) => void;
    onDone?: (outcome: 'played' | 'blocked' | 'failed') => void;
  }
) {
  if (!enabled || typeof window === 'undefined' || items.length === 0) return;
  if (options?.interrupt !== false) {
    stopSpeaking();
  }
  const seq = speakSeq;
  void (async () => {
    let lastOutcome: 'played' | 'blocked' | 'failed' = 'played';
    for (let i = 0; i < items.length; i++) {
      if (seq !== speakSeq) return;
      // Warm & decode the next static clip while the current one plays to eliminate stitching pauses.
      const nextItem = items[i + 1];
      if (nextItem && typeof nextItem !== 'string' && savedVoiceIds.has(nextItem.clipId)) {
        const nextClip = getVoiceClipById(nextItem.clipId);
        if (nextClip) {
          void preloadSingleStaticUrl(resolveAppUrl(nextClip.file));
        }
      }
      options?.onItemStart?.(i);
      lastOutcome = await speakSingleItem(items[i], seq, {
        voiceStyle: options?.voiceStyle,
        onProgress: (frac) => options?.onItemProgress?.(i, frac),
      });
      if (lastOutcome === 'blocked') {
        if (options?.retryOnGestureIfBlocked && seq === speakSeq) {
          pendingGestureCue = { seq, items: items.slice(i), options };
        }
        break;
      }
    }
    if (seq === speakSeq) options?.onDone?.(lastOutcome);
  })();
}

/** Play an instant appreciation, gentle correction, next-task, level-up, or trophy voice clip. */
export function speakFeedback(
  kind: FeedbackKind,
  enabled: boolean,
  options?: {
    prefixClipId?: string;
    thenText?: string;
    thenClipId?: string;
    thenItems?: Array<string | { clipId: string; fallbackText?: string }>;
    alsoLevelUp?: boolean;
    interrupt?: boolean;
    onItemStart?: (index: number) => void;
    onItemProgress?: (index: number, fraction: number) => void;
    onDone?: (outcome: 'played' | 'blocked' | 'failed') => void;
  }
): string {
  const clip = pickFeedbackClip(kind);
  if (!enabled || typeof window === 'undefined') return clip.text;
  const items: Array<string | { clipId: string; fallbackText?: string }> = [];
  if (options?.prefixClipId) {
    items.push({ clipId: options.prefixClipId });
  }
  items.push({ clipId: clip.id, fallbackText: clip.text });
  if (options?.alsoLevelUp) {
    items.push({ clipId: 'milestone_level_up' });
  }
  if (options?.thenItems && options.thenItems.length > 0) {
    items.push(...options.thenItems);
  } else if (options?.thenClipId) {
    items.push({ clipId: options.thenClipId });
  } else if (options?.thenText) {
    items.push(options.thenText);
  }
  speakSequence(items, true, {
    interrupt: options?.interrupt,
    onItemStart: options?.onItemStart,
    onItemProgress: options?.onItemProgress,
    onDone: options?.onDone,
  });
  return clip.text;
}

/** Automatically guide the child through how to play a game, then read the first puzzle prompt. */
export function speakGameIntro(
  activityId: ActivityId,
  firstPrompt: string | Array<string | { clipId: string; fallbackText?: string }>,
  enabled: boolean
) {
  if (!enabled || typeof window === 'undefined') return;
  const guideId = ACTIVITY_VOICE_GUIDE_IDS[activityId];
  const promptItems = Array.isArray(firstPrompt) ? firstPrompt : [firstPrompt];
  speakSequence([{ clipId: guideId }, ...promptItems], true, {
    retryOnGestureIfBlocked: true,
  });
}

const checkedStoryAvailability = new Map<string, 'ok' | 'missing'>();

async function resolveRecordedStoryAudioUrl(file: string): Promise<string | null> {
  if (typeof window === 'undefined') return null;
  const url = resolveAppUrl(file);
  if (warmedStaticUrls.has(url) || decodedAudioBuffers.has(url)) return url;
  if (checkedStoryAvailability.get(url) === 'missing') return null;
  if (checkedStoryAvailability.get(url) === 'ok') return url;

  const buf = await fetchVoiceArrayBuffer(url, false);
  if (!buf) {
    checkedStoryAvailability.set(url, 'missing');
    return null;
  }
  checkedStoryAvailability.set(url, 'ok');
  warmedStaticUrls.add(url);
  return url;
}

/** Speak a Home Screen friend story: prefers custom recorded MP3 in /audio/voices/, falls back to TTS/speech in character pitch & pace. */
export function speakFriendStory(story: FriendStory, enabled = true) {
  if (!enabled || typeof window === 'undefined') return;
  stopSpeaking();
  const seq = speakSeq;
  activeStorySeq = seq;
  emitStoryProgress(0);
  void (async () => {
    const customUrl = await resolveRecordedStoryAudioUrl(story.file);
    if (seq !== speakSeq) return;
    if (customUrl) {
      const res = await playStaticClipUrl(customUrl, seq);
      if (res === 'played' || res === 'blocked' || seq !== speakSeq) return;
    }

    const style =
      story.animalId === 'barnaby' || story.animalId === 'oliver'
        ? 'cozy'
        : story.animalId === 'pip'
          ? 'playful'
          : 'sunny';

    const controller = new AbortController();
    activeAbort = controller;
    const ttsUrl = await fetchTtsAudioUrl(story.text, style, controller.signal);
    if (activeAbort === controller) {
      activeAbort = null;
    }
    if (seq !== speakSeq) return;
    if (ttsUrl) {
      const res = await playStaticClipUrl(ttsUrl, seq, story.speechRate);
      if (res === 'played' || res === 'blocked' || seq !== speakSeq) return;
    }

    await speakWithWebSpeechFallback(story.text, seq, {
      rate: story.speechRate,
      pitch: story.speechPitch,
    });
  })();
}
