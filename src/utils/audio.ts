// Synthesized kid-friendly Web Audio sound effects + natural friendly Gemini TTS narration
// with instant client-side caching, background music ducking, and Web Speech fallback.

import { setMusicDucked } from './music';
import { resolveAppUrl } from './assetUrl';
import type { ActivityId, AnimalId } from '../game/catalog';
import type { FriendStory } from '../game/friendStories';
import {
  ACTIVITY_VOICE_GUIDE_IDS,
  BUNDLED_VOICE_ID_SET,
  BUNDLED_VOICE_IDS,
  FeedbackKind,
  findPresavedVoiceClip,
  getVoiceClipById,
  pickFeedbackClip,
  VOICE_CLIPS,
} from '../game/voiceClips';

export type VoiceStyle = 'sunny' | 'playful' | 'cozy';

// Initialize with bundled MP3 IDs; additional hosted recordings are merged dynamically via manifest.json.
const savedVoiceIds = new Set<string>(BUNDLED_VOICE_IDS);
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

function applyManifestIds(
  data: { savedIds?: unknown; totalCount?: unknown } | null,
  replaceExisting = false
): void {
  if (!data) return;
  if (typeof data.totalCount === 'number' && data.totalCount > 0) {
    manifestTotalCount = data.totalCount;
  }
  if (Array.isArray(data.savedIds)) {
    if (replaceExisting && data.savedIds.length > 0) {
      savedVoiceIds.clear();
    }
    for (const id of data.savedIds) {
      if (typeof id === 'string') savedVoiceIds.add(id);
    }
  }
  // Stop polling cleanly once every pre-saved clip is downloaded offline!
  if (savedVoiceIds.size >= manifestTotalCount && manifestRefreshTimer !== null && typeof window !== 'undefined') {
    window.clearInterval(manifestRefreshTimer);
    manifestRefreshTimer = null;
  }
}

export async function refreshSavedVoiceManifest(): Promise<void> {
  if (typeof window === 'undefined') return;
  // 1. Always try static manifest.json first (works cleanly on GitHub Pages & offline!)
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
      applyManifestIds((await apiRes.json()) as { savedIds?: unknown; totalCount?: unknown });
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
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {
      // Ignore autoplay lock until user interacts
    });
  }
  return sharedAudioCtx;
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

export function playAnimalBouncySfx(enabled: boolean, animalId: AnimalId) {
  if (!enabled) return;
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
//   1. Pre-saved static MP3 (/audio/voices/<id>.mp3) — instant, 0 API quota
//   2. Client blob cache (already fetched this session)
//   3. Live /api/tts (persistent server disk cache + Gemini 3.8 Flash TTS)
//   4. Shared warm pre-saved MP3 fallback (Sunny voice) if offline / 429
//   5. Tuned browser SpeechSynthesis fallback (natural pitch 1.03)
// ---------------------------------------------------------------------------

let currentVoiceStyle: VoiceStyle = 'sunny';
let speakSeq = 0;
let activeAudioEl: HTMLAudioElement | null = null;
let activeAbort: AbortController | null = null;
let fallbackSpeechTimer: number | null = null;
let activeStorySeq: number | null = null;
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

const MAX_CLIENT_AUDIO_CACHE = 180;
const audioUrlCache = new Map<string, string>();
const preloadedStaticUrls = new Map<string, string>();
const inflightFetches = new Map<string, Promise<string | null>>();
let preloadPromise: Promise<number> | null = null;

export function getPreloadedVoiceCount(): number {
  return preloadedStaticUrls.size;
}

/** Preload core bundled UI/guide/feedback voice MP3 files into memory blob URLs without saturating startup bandwidth. */
export function preloadVoiceClips(): Promise<number> {
  if (typeof window === 'undefined') return Promise.resolve(0);
  const coreClips = VOICE_CLIPS.filter(
    (clip) => BUNDLED_VOICE_ID_SET.has(clip.id) && savedVoiceIds.has(clip.id)
  );
  if (preloadedStaticUrls.size >= coreClips.length) {
    return Promise.resolve(preloadedStaticUrls.size);
  }
  if (preloadPromise) return preloadPromise;

  preloadPromise = (async () => {
    const urlsToFetch = coreClips
      .map((clip) => resolveAppUrl(clip.file))
      .filter((url) => !preloadedStaticUrls.has(url));

    const BATCH_SIZE = 6;
    for (let i = 0; i < urlsToFetch.length; i += BATCH_SIZE) {
      const batch = urlsToFetch.slice(i, i + BATCH_SIZE);
      await Promise.all(
        batch.map(async (url) => {
          if (preloadedStaticUrls.has(url)) return;
          try {
            const res = await fetch(url, { cache: 'force-cache' });
            if (!res.ok) return;
            const ct = (res.headers.get('content-type') || '').toLowerCase();
            if (ct.includes('text/html')) return;
            const blob = await res.blob();
            if (blob.size < 64) return;
            const objectUrl = URL.createObjectURL(blob);
            preloadedStaticUrls.set(url, objectUrl);
          } catch {
            // Non-fatal; playback still falls back to URL or Web Speech
          }
        })
      );
    }
    return preloadedStaticUrls.size;
  })().finally(() => {
    preloadPromise = null;
  });

  return preloadPromise;
}

const inflightPreloadUrls = new Map<string, Promise<boolean>>();

function preloadSingleStaticUrl(url: string): Promise<boolean> {
  if (preloadedStaticUrls.has(url)) return Promise.resolve(true);
  const existing = inflightPreloadUrls.get(url);
  if (existing) return existing;
  const task = (async () => {
    try {
      const res = await fetch(url, { cache: 'force-cache' });
      if (!res.ok) return false;
      const ct = (res.headers.get('content-type') || '').toLowerCase();
      if (ct.includes('text/html')) return false;
      const blob = await res.blob();
      if (blob.size < 64) return false;
      if (!preloadedStaticUrls.has(url)) {
        preloadedStaticUrls.set(url, URL.createObjectURL(blob));
      }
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
 * into memory Blob URLs when entering a game with stitched dynamic hints.
 */
export async function preloadVoiceClipsByIds(ids: readonly string[]): Promise<number> {
  if (typeof window === 'undefined') return 0;
  const urlsToFetch = Array.from(new Set(ids))
    .filter((id) => savedVoiceIds.has(id))
    .map((id) => getVoiceClipById(id))
    .filter((clip): clip is NonNullable<typeof clip> => Boolean(clip))
    .map((clip) => resolveAppUrl(clip.file))
    .filter((url) => !preloadedStaticUrls.has(url));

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

export function stopSpeaking() {
  speakSeq += 1;
  if (activeAbort) {
    activeAbort.abort();
    activeAbort = null;
  }
  if (fallbackSpeechTimer !== null && typeof window !== 'undefined') {
    window.clearTimeout(fallbackSpeechTimer);
    fallbackSpeechTimer = null;
  }
  if (activeAudioEl) {
    try {
      activeAudioEl.pause();
      activeAudioEl.currentTime = 0;
    } catch {
      // Ignore
    }
  }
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

function playAudioUrl(
  url: string,
  seq: number,
  rate?: number,
  onProgress?: (fraction: number) => void
): Promise<'played' | 'blocked' | 'failed'> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || seq !== speakSeq) {
      resolve('played');
      return;
    }
    if (!activeAudioEl) {
      activeAudioEl = new Audio();
      activeAudioEl.preload = 'auto';
    }
    const audio = activeAudioEl;

    let progressTicker: number | null = null;
    const stopTicker = () => {
      if (progressTicker !== null) {
        window.clearInterval(progressTicker);
        progressTicker = null;
      }
    };

    const cleanup = () => {
      stopTicker();
      audio.onended = null;
      audio.onerror = null;
      audio.ontimeupdate = null;
    };

    const resolvedSrc = preloadedStaticUrls.get(url) ?? url;
    audio.pause();
    audio.src = resolvedSrc;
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

    audio.ontimeupdate = emitAudioProgress;
    audio.onended = () => {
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
    audio.onerror = () => {
      cleanup();
      if (seq === speakSeq) setMusicDucked(false);
      resolve('failed');
    };

    setMusicDucked(true);
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => {
          if (seq === speakSeq) {
            onProgress?.(0.01);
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
          cleanup();
          if (seq === speakSeq) setMusicDucked(false);
          const name = err instanceof Error ? err.name : '';
          resolve(name === 'NotAllowedError' ? 'blocked' : 'failed');
        });
    } else {
      resolve('played');
    }
  });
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

  // 1. Instant pre-saved & preloaded MP3 matching the active voice style
  if (exactStaticUrl) {
    const res = await playAudioUrl(exactStaticUrl, seq, options?.rate, options?.onProgress);
    if (res === 'played' || res === 'blocked' || seq !== speakSeq) return res;
  }

  // 2. Bundled preloaded friendly voice clip (plays immediately offline with zero quota wait)
  if (fallbackStaticUrl) {
    const res = await playAudioUrl(fallbackStaticUrl, seq, options?.rate, options?.onProgress);
    if (res === 'played' || res === 'blocked' || seq !== speakSeq) return res;
  }

  if (!text || seq !== speakSeq) return 'played';

  // 3. Client memory blob cache for dynamic phrases
  const key = `v2::${style}::${text.toLowerCase()}`;
  const cachedUrl = getCacheUrl(key);
  if (cachedUrl) {
    const res = await playAudioUrl(cachedUrl, seq, options?.rate, options?.onProgress);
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
    const res = await playAudioUrl(url, seq, options?.rate, options?.onProgress);
    if (res === 'played' || res === 'blocked' || seq !== speakSeq) return res;
  }

  // 5. Tuned browser SpeechSynthesis fallback (natural pitch 1.03)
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
      // Warm the next static clip while the current one plays to eliminate stitching pauses.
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
      if (lastOutcome === 'blocked') break;
    }
    if (seq === speakSeq) options?.onDone?.(lastOutcome);
  })();
}

/** Play an instant appreciation, gentle correction, next-task, level-up, or trophy voice clip. */
export function speakFeedback(
  kind: FeedbackKind,
  enabled: boolean,
  options?: {
    thenText?: string;
    thenClipId?: string;
    alsoLevelUp?: boolean;
    interrupt?: boolean;
    onItemStart?: (index: number) => void;
    onItemProgress?: (index: number, fraction: number) => void;
    onDone?: (outcome: 'played' | 'blocked' | 'failed') => void;
  }
): string {
  const clip = pickFeedbackClip(kind);
  if (!enabled || typeof window === 'undefined') return clip.text;
  const items: Array<string | { clipId: string; fallbackText?: string }> = [
    { clipId: clip.id, fallbackText: clip.text },
  ];
  if (options?.alsoLevelUp) {
    items.push({ clipId: 'milestone_level_up' });
  }
  if (options?.thenClipId) {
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
  firstPrompt: string,
  enabled: boolean
) {
  if (!enabled || typeof window === 'undefined') return;
  const guideId = ACTIVITY_VOICE_GUIDE_IDS[activityId];
  speakSequence([{ clipId: guideId }, firstPrompt], true);
}

const checkedStoryBlobUrls = new Map<string, string | 'missing'>();

async function resolveRecordedStoryAudioUrl(file: string): Promise<string | null> {
  if (typeof window === 'undefined') return null;
  const url = resolveAppUrl(file);
  const preloaded = preloadedStaticUrls.get(url);
  if (preloaded) return preloaded;
  const cached = checkedStoryBlobUrls.get(url);
  if (cached === 'missing') return null;
  if (cached) return cached;

  try {
    const res = await fetch(url, { cache: 'default' });
    const ct = (res.headers.get('content-type') || '').toLowerCase();
    // Ignore Vite SPA HTML fallback when custom recording has not been placed yet
    if (!res.ok || (!ct.includes('audio') && !ct.includes('octet-stream'))) {
      checkedStoryBlobUrls.set(url, 'missing');
      return null;
    }
    const blob = await res.blob();
    if (blob.size < 256) {
      checkedStoryBlobUrls.set(url, 'missing');
      return null;
    }
    const blobUrl = URL.createObjectURL(blob);
    checkedStoryBlobUrls.set(url, blobUrl);
    return blobUrl;
  } catch {
    return null;
  }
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
      const res = await playAudioUrl(customUrl, seq);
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
      const res = await playAudioUrl(ttsUrl, seq, story.speechRate);
      if (res === 'played' || res === 'blocked' || seq !== speakSeq) return;
    }

    await speakWithWebSpeechFallback(story.text, seq, {
      rate: story.speechRate,
      pitch: story.speechPitch,
    });
  })();
}


