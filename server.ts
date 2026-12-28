import 'dotenv/config';
import express from 'express';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { execFile } from 'child_process';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { buildMissingVoicesMarkdown, findPresavedVoiceClip, VOICE_CLIPS } from './src/game/voiceClips.ts';
import {
  buildVoiceSyncSummary,
  computeNextQuotaCheckDelayMs,
  getPrioritizedMissingClips,
  type VoiceSyncState,
  type VoiceSyncStatus,
} from './src/game/voiceSyncLogic.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';
const PUBLIC_VOICES_DIR = path.resolve(__dirname, 'public', 'audio', 'voices');

try {
  fs.mkdirSync(PUBLIC_VOICES_DIR, { recursive: true });
} catch {
  // Ignore if read-only
}

const VALID_VOICE_CLIP_IDS = new Set(VOICE_CLIPS.map((c) => c.id));

function getSavedVoiceIds(): string[] {
  try {
    return fs
      .readdirSync(PUBLIC_VOICES_DIR)
      .filter((f) => f.endsWith('.mp3') && !f.startsWith('.'))
      .map((f) => f.slice(0, -4))
      .filter((id) => VALID_VOICE_CLIP_IDS.has(id));
  } catch {
    return [];
  }
}

function writeStaticVoiceManifest(): void {
  try {
    const files = fs
      .readdirSync(PUBLIC_VOICES_DIR)
      .filter((f) => f.endsWith('.mp3') && !f.startsWith('.'))
      .sort();
    const savedIds = files
      .map((f) => f.slice(0, -4))
      .filter((id) => VALID_VOICE_CLIP_IDS.has(id));
    const totalBytes = files.reduce((sum, f) => {
      try {
        return sum + fs.statSync(path.join(PUBLIC_VOICES_DIR, f)).size;
      } catch {
        return sum;
      }
    }, 0);
    fs.writeFileSync(
      path.join(PUBLIC_VOICES_DIR, 'manifest.json'),
      JSON.stringify(
        {
          generatedAt: new Date().toISOString(),
          savedIds,
          totalCount: VOICE_CLIPS.length,
          totalBytes,
        },
        null,
        2
      ) + '\n'
    );
    fs.writeFileSync(
      path.resolve(__dirname, 'MISSING_VOICES.md'),
      buildMissingVoicesMarkdown(new Set(savedIds))
    );
  } catch {
    // Ignore read-only static host
  }
}

function saveStaticVoiceMp3Async(clipId: string, wavBuffer: Buffer): Promise<boolean> {
  if (!VALID_VOICE_CLIP_IDS.has(clipId)) return Promise.resolve(false);
  const outMp3 = path.join(PUBLIC_VOICES_DIR, `${clipId}.mp3`);
  try {
    if (fs.existsSync(outMp3) && fs.statSync(outMp3).size > 1000) {
      return Promise.resolve(true);
    }
  } catch {
    // Continue and write fresh copy
  }
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const tmpWav = path.join(PUBLIC_VOICES_DIR, `.tmp-${clipId}-${suffix}.wav`);
  const tmpMp3 = path.join(PUBLIC_VOICES_DIR, `.tmp-${clipId}-${suffix}.mp3`);

  return new Promise((resolve) => {
    try {
      fs.writeFileSync(tmpWav, wavBuffer);
    } catch {
      resolve(false);
      return;
    }

    execFile(
      'ffmpeg',
      ['-y', '-loglevel', 'error', '-i', tmpWav, '-ar', '24000', '-ac', '1', '-b:a', '56k', tmpMp3],
      (err) => {
        let saved = false;
        try {
          if (!err && fs.existsSync(tmpMp3) && fs.statSync(tmpMp3).size > 500) {
            fs.renameSync(tmpMp3, outMp3);
            writeStaticVoiceManifest();
            saved = true;
          }
        } catch {
          saved = false;
        } finally {
          try {
            fs.rmSync(tmpWav, { force: true });
          } catch {
            // Ignore
          }
          try {
            fs.rmSync(tmpMp3, { force: true });
          } catch {
            // Ignore
          }
        }
        resolve(saved);
      }
    );
  });
}

function trySaveStaticVoiceMp3(clipId: string, wavBuffer: Buffer): void {
  void saveStaticVoiceMp3Async(clipId, wavBuffer);
}

// Dedicated module-scope audio client on v1beta (required for Gemini 3.8 TTS).
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
    timeout: 15000,
  },
});

// Prefer the flagship expressive TTS model; fall back to flash-lite only when available.
const TTS_MODELS = ['gemini-3.8-flash-tts', 'gemini-3.8-flash-lite-tts'] as const;
type TtsModel = (typeof TTS_MODELS)[number];

type VoicePresetKey = 'sunny' | 'playful' | 'cozy';

const VOICE_PRESETS: Record<
  VoicePresetKey,
  { voice: string; style: string }
> = {
  sunny: {
    voice: 'Zephyr',
    style:
      'A cheerful, warm children’s storybook host speaking gently to a five-year-old child. Natural smiling tone, bright expressive melody, clear friendly enunciation, relaxed playful pace with natural breathing pauses.',
  },
  playful: {
    voice: 'Puck',
    style:
      'A fun, upbeat, animated older friend playing a joyful counting game with a five-year-old child. Lively warm energy, natural smiling cadence, delighted expressive tone, clear friendly pronunciation.',
  },
  cozy: {
    voice: 'Kore',
    style:
      'A kind, comforting preschool teacher reading a favorite picture book to a five-year-old child. Soft warmth, gentle joyful expression, crystal-clear natural speech, calm encouraging rhythm.',
  },
};

const MAX_TEXT_LENGTH = 360;
const MAX_CACHE_ENTRIES = 320;
const DISK_CACHE_DIR = path.resolve(__dirname, '.tts-cache');
const ttsCache = new Map<string, Buffer>();
const inflightSynthesis = new Map<string, Promise<{ wav: Buffer; model: TtsModel }>>();
const modelCooldownUntil = new Map<TtsModel, number>();

try {
  fs.mkdirSync(DISK_CACHE_DIR, { recursive: true });
} catch {
  // Ignore if filesystem is read-only; memory cache still works.
}

function getDiskCachePath(key: string): string {
  const hash = crypto.createHash('sha256').update(key).digest('hex').slice(0, 32);
  return path.join(DISK_CACHE_DIR, `${hash}.wav`);
}

function getCachedAudio(key: string): Buffer | null {
  const existing = ttsCache.get(key);
  if (existing) {
    ttsCache.delete(key);
    ttsCache.set(key, existing);
    return existing;
  }
  try {
    const filePath = getDiskCachePath(key);
    if (fs.existsSync(filePath)) {
      const diskBuf = fs.readFileSync(filePath);
      if (diskBuf.byteLength >= 64) {
        setMemoryCache(key, diskBuf);
        return diskBuf;
      }
    }
  } catch {
    // Ignore disk cache read errors
  }
  return null;
}

function setMemoryCache(key: string, wav: Buffer): void {
  if (ttsCache.has(key)) {
    ttsCache.delete(key);
  } else if (ttsCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = ttsCache.keys().next().value;
    if (oldestKey) ttsCache.delete(oldestKey);
  }
  ttsCache.set(key, wav);
}

function setCachedAudio(key: string, wav: Buffer): void {
  setMemoryCache(key, wav);
  try {
    fs.writeFileSync(getDiskCachePath(key), wav);
  } catch {
    // Ignore disk cache write errors
  }
}

function normalizeTextForTts(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/[−–]/g, ' minus ')
    .replace(/\+/g, ' plus ')
    .replace(/=/g, ' equals ')
    .replace(/×/g, ' times ')
    .replace(/(\d)\s+x\s+(\d)/gi, '$1 times $2')
    .replace(/[★☆●▲◆♥✎🎵🔊]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return null;
  return cleaned.slice(0, MAX_TEXT_LENGTH);
}

function parseVoicePreset(raw: unknown): VoicePresetKey {
  if (raw === 'playful' || raw === 'cozy' || raw === 'sunny') return raw;
  return 'sunny';
}

function isRateLimitError(err: unknown): {
  limited: boolean;
  cooldownMs: number;
  isDailyLimit: boolean;
} {
  if (!err || typeof err !== 'object') {
    return { limited: false, cooldownMs: 0, isDailyLimit: false };
  }
  const record = err as {
    status?: number;
    message?: string;
    error?: { httpMeta?: { response?: { headers?: { get?: (name: string) => string | null } } } };
  };
  const msg = String(record.message ?? '');
  const limited =
    record.status === 429 ||
    msg.includes('429') ||
    msg.toLowerCase().includes('rate limit') ||
    msg.toLowerCase().includes('quota');
  if (!limited) return { limited: false, cooldownMs: 0, isDailyLimit: false };
  const retryAfterRaw = record.error?.httpMeta?.response?.headers?.get?.('retry-after');
  const retryAfterSec = retryAfterRaw ? Number(retryAfterRaw) : NaN;
  const isDailyLimit = msg.toLowerCase().includes('per day') || msg.toLowerCase().includes('daily');
  const cooldownMs = computeNextQuotaCheckDelayMs({
    retryAfterSec: Number.isFinite(retryAfterSec) ? retryAfterSec : null,
    isDailyLimit,
  });
  return { limited: true, cooldownMs, isDailyLimit };
}

class TtsQuotaError extends Error {
  retryAfterSec: number;
  isDailyLimit: boolean;
  constructor(message: string, retryAfterSec = 60, isDailyLimit = false) {
    super(message);
    this.retryAfterSec = retryAfterSec;
    this.isDailyLimit = isDailyLimit;
  }
}

async function synthesizeWithGeminiTts(
  text: string,
  preset: { voice: string; style: string },
  models: readonly TtsModel[] = TTS_MODELS
): Promise<{ wav: Buffer; model: TtsModel }> {
  const now = Date.now();
  const candidates = models.filter((m) => (modelCooldownUntil.get(m) ?? 0) <= now);
  if (candidates.length === 0) {
    const nextReady = Math.min(...models.map((m) => modelCooldownUntil.get(m) ?? now + 60000));
    const waitSec = Math.max(15, Math.ceil((nextReady - now) / 1000));
    throw new TtsQuotaError('Voice narration quota reached temporarily.', waitSec, waitSec > 180);
  }

  let sawRateLimit = false;
  let longestCooldownMs = 60_000;
  let sawDailyLimit = false;
  let lastError: unknown = null;

  for (const model of candidates) {
    try {
      const interaction = await audioAi.interactions.create({
        model,
        input: [
          {
            type: 'text',
            text,
            annotations: [
              {
                type: 'speech_metadata',
                style: preset.style,
              },
            ],
          },
        ],
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: [
            {
              language: 'en-US',
              voice: preset.voice,
            },
          ],
        },
        store: false,
      });

      const audio = interaction.output_audio;
      if (!audio?.data) {
        throw new Error(`No audio returned from ${model}.`);
      }

      const wavBuffer = Buffer.from(audio.data, 'base64');
      if (wavBuffer.byteLength < 64) {
        throw new Error(`Invalid audio buffer from ${model}.`);
      }

      return { wav: wavBuffer, model };
    } catch (err) {
      lastError = err;
      const rl = isRateLimitError(err);
      if (rl.limited) {
        sawRateLimit = true;
        if (rl.isDailyLimit) sawDailyLimit = true;
        longestCooldownMs = Math.max(longestCooldownMs, rl.cooldownMs);
        modelCooldownUntil.set(model, Date.now() + rl.cooldownMs);
        console.warn(`TTS model ${model} rate-limited; cooling down for ${Math.round(rl.cooldownMs / 1000)}s`);
        continue;
      }
      console.error(`TTS generation failed on ${model}:`, err instanceof Error ? err.message : 'Unknown error');
    }
  }

  if (sawRateLimit) {
    throw new TtsQuotaError(
      'Voice narration quota reached temporarily.',
      Math.max(30, Math.ceil(longestCooldownMs / 1000)),
      sawDailyLimit
    );
  }
  throw lastError instanceof Error ? lastError : new Error('Could not generate friendly voice right now.');
}

// ---------------------------------------------------------------------------
// Automatic quota-aware voice clip downloader (persists across restarts)
// ---------------------------------------------------------------------------

interface PersistedVoiceSyncMeta {
  autoEnabled: boolean;
  status: VoiceSyncStatus;
  nextCheckAt: number | null;
  lastCheckedAt: number | null;
  lastSavedId: string | null;
  lastError: string | null;
}

const SYNC_STATE_FILE = path.join(DISK_CACHE_DIR, 'sync-state.json');
const PRIMARY_SYNC_MODEL: readonly TtsModel[] = ['gemini-3.8-flash-tts'];
const SYNC_CLIP_GAP_MS = 1500;
const MANUAL_SYNC_MIN_GAP_MS = 15_000;

let syncTimer: NodeJS.Timeout | null = null;
let syncInFlight = false;
let syncMeta: PersistedVoiceSyncMeta = loadSyncMeta();

function loadSyncMeta(): PersistedVoiceSyncMeta {
  const defaults: PersistedVoiceSyncMeta = {
    autoEnabled: true,
    status: 'idle',
    nextCheckAt: null,
    lastCheckedAt: null,
    lastSavedId: null,
    lastError: null,
  };
  try {
    if (!fs.existsSync(SYNC_STATE_FILE)) return defaults;
    const raw = JSON.parse(fs.readFileSync(SYNC_STATE_FILE, 'utf8')) as Partial<PersistedVoiceSyncMeta>;
    return {
      autoEnabled: typeof raw.autoEnabled === 'boolean' ? raw.autoEnabled : true,
      status:
        raw.status === 'waiting_quota' || raw.status === 'complete' || raw.status === 'error'
          ? raw.status
          : 'idle',
      nextCheckAt: typeof raw.nextCheckAt === 'number' && Number.isFinite(raw.nextCheckAt) ? raw.nextCheckAt : null,
      lastCheckedAt: typeof raw.lastCheckedAt === 'number' && Number.isFinite(raw.lastCheckedAt) ? raw.lastCheckedAt : null,
      lastSavedId: typeof raw.lastSavedId === 'string' ? raw.lastSavedId : null,
      lastError: typeof raw.lastError === 'string' ? raw.lastError : null,
    };
  } catch {
    return defaults;
  }
}

function saveSyncMeta(): void {
  try {
    fs.writeFileSync(SYNC_STATE_FILE, JSON.stringify(syncMeta, null, 2));
  } catch {
    // Ignore read-only cache failures
  }
}

function getCurrentVoiceSyncState(): VoiceSyncState {
  if (!process.env.GEMINI_API_KEY) {
    return buildVoiceSyncSummary(getSavedVoiceIds(), {
      ...syncMeta,
      status: 'unconfigured',
      nextCheckAt: null,
    });
  }
  return buildVoiceSyncSummary(getSavedVoiceIds(), syncMeta);
}

function scheduleNextVoiceSync(delayMs: number): void {
  if (syncTimer) {
    clearTimeout(syncTimer);
    syncTimer = null;
  }
  if (!syncMeta.autoEnabled || !process.env.GEMINI_API_KEY) return;
  const missing = getPrioritizedMissingClips(getSavedVoiceIds());
  if (missing.length === 0) {
    syncMeta.status = 'complete';
    syncMeta.nextCheckAt = null;
    syncMeta.lastError = null;
    saveSyncMeta();
    return;
  }
  const safeDelay = Math.max(5_000, delayMs);
  syncMeta.nextCheckAt = Date.now() + safeDelay;
  saveSyncMeta();
  syncTimer = setTimeout(() => {
    syncTimer = null;
    void runVoiceSyncPass('auto');
  }, safeDelay);
  syncTimer.unref?.();
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

async function runVoiceSyncPass(reason: 'startup' | 'auto' | 'manual'): Promise<VoiceSyncState> {
  if (syncInFlight) return getCurrentVoiceSyncState();
  if (!process.env.GEMINI_API_KEY) {
    syncMeta.status = 'unconfigured';
    syncMeta.nextCheckAt = null;
    saveSyncMeta();
    return getCurrentVoiceSyncState();
  }
  if (reason !== 'manual' && !syncMeta.autoEnabled) {
    return getCurrentVoiceSyncState();
  }

  const now = Date.now();
  if (reason === 'manual') {
    const recentlyChecked = syncMeta.lastCheckedAt && now - syncMeta.lastCheckedAt < MANUAL_SYNC_MIN_GAP_MS;
    if (recentlyChecked) {
      return getCurrentVoiceSyncState();
    }
    // Allow an explicit parent-initiated check to probe if the quota has reset early
    modelCooldownUntil.delete('gemini-3.8-flash-tts');
  } else if (syncMeta.nextCheckAt && now < syncMeta.nextCheckAt) {
    scheduleNextVoiceSync(syncMeta.nextCheckAt - now);
    return getCurrentVoiceSyncState();
  }

  syncInFlight = true;
  if (syncTimer) {
    clearTimeout(syncTimer);
    syncTimer = null;
  }
  syncMeta.status = 'syncing';
  syncMeta.lastCheckedAt = Date.now();
  syncMeta.lastError = null;
  saveSyncMeta();

  let downloadedInPass = 0;

  try {
    const missing = getPrioritizedMissingClips(getSavedVoiceIds());
    if (missing.length === 0) {
      syncMeta.status = 'complete';
      syncMeta.nextCheckAt = null;
      syncMeta.lastError = null;
      saveSyncMeta();
      return getCurrentVoiceSyncState();
    }

    for (const clip of missing) {
      if (reason !== 'manual' && !syncMeta.autoEnabled) {
        syncMeta.status = 'idle';
        break;
      }
      const normalized = normalizeTextForTts(clip.text);
      if (!normalized) continue;
      const cacheKey = `v2::${clip.voiceStyle}::${normalized.toLowerCase()}`;
      const cachedWav = getCachedAudio(cacheKey);
      if (cachedWav) {
        const saved = await saveStaticVoiceMp3Async(clip.id, cachedWav);
        if (saved) {
          syncMeta.lastSavedId = clip.id;
          downloadedInPass += 1;
          console.log(`[VoiceSync] Converted cached WAV -> ${clip.id}.mp3`);
          saveSyncMeta();
          continue;
        }
      }

      try {
        const preset = VOICE_PRESETS[clip.voiceStyle];
        const { wav } = await synthesizeWithGeminiTts(normalized, preset, PRIMARY_SYNC_MODEL);
        setCachedAudio(cacheKey, wav);
        const saved = await saveStaticVoiceMp3Async(clip.id, wav);
        if (saved) {
          syncMeta.lastSavedId = clip.id;
          downloadedInPass += 1;
          console.log(`[VoiceSync] Downloaded ${clip.id}.mp3 (${Math.round(wav.byteLength / 1024)}KB wav)`);
          saveSyncMeta();
        }
        await sleep(SYNC_CLIP_GAP_MS);
      } catch (err) {
        if (err instanceof TtsQuotaError) {
          const waitMs = Math.max(30_000, err.retryAfterSec * 1000);
          syncMeta.status = 'waiting_quota';
          syncMeta.lastError = err.isDailyLimit
            ? 'Daily voice quota reached; waiting for reset.'
            : 'Voice quota paused briefly; waiting to resume.';
          console.log(
            `[VoiceSync] Quota reached after ${downloadedInPass} new clip(s). Next auto-check in ${Math.round(waitMs / 60000)}m.`
          );
          scheduleNextVoiceSync(waitMs);
          return getCurrentVoiceSyncState();
        }
        const message = err instanceof Error ? err.message : 'Network error';
        syncMeta.status = 'error';
        syncMeta.lastError = message.slice(0, 140);
        console.warn(`[VoiceSync] Error on ${clip.id}: ${syncMeta.lastError}`);
        scheduleNextVoiceSync(10 * 60 * 1000);
        return getCurrentVoiceSyncState();
      }
    }

    const remaining = getPrioritizedMissingClips(getSavedVoiceIds());
    if (remaining.length === 0) {
      syncMeta.status = 'complete';
      syncMeta.nextCheckAt = null;
      syncMeta.lastError = null;
      console.log('[VoiceSync] All friendly voice clips are saved offline!');
      saveSyncMeta();
    } else {
      syncMeta.status = 'idle';
      saveSyncMeta();
      if (syncMeta.autoEnabled) {
        scheduleNextVoiceSync(60_000);
      }
    }
  } finally {
    syncInFlight = false;
  }

  return getCurrentVoiceSyncState();
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '16kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/voices/manifest', (_req, res) => {
    res.setHeader('Cache-Control', 'no-cache');
    const state = getCurrentVoiceSyncState();
    res.json({
      savedIds: state.savedIds,
      totalCount: state.totalCount,
      status: state.status,
      nextCheckAt: state.nextCheckAt,
      autoEnabled: state.autoEnabled,
    });
  });

  app.get('/api/voices/status', (_req, res) => {
    res.setHeader('Cache-Control', 'no-cache');
    res.json(getCurrentVoiceSyncState());
  });

  app.post('/api/voices/sync', (_req, res) => {
    res.setHeader('Cache-Control', 'no-cache');
    if (!syncInFlight) {
      void runVoiceSyncPass('manual');
    }
    res.status(202).json(getCurrentVoiceSyncState());
  });

  app.post('/api/voices/auto', (req, res) => {
    const enabled = Boolean(req.body?.enabled);
    syncMeta.autoEnabled = enabled;
    if (!enabled) {
      if (syncTimer) {
        clearTimeout(syncTimer);
        syncTimer = null;
      }
      if (syncMeta.status === 'waiting_quota') {
        syncMeta.status = 'idle';
      }
      syncMeta.nextCheckAt = null;
      saveSyncMeta();
    } else {
      saveSyncMeta();
      const remaining = getPrioritizedMissingClips(getSavedVoiceIds());
      if (remaining.length > 0) {
        scheduleNextVoiceSync(5_000);
      }
    }
    res.setHeader('Cache-Control', 'no-cache');
    res.json(getCurrentVoiceSyncState());
  });

  app.post('/api/tts', async (req, res) => {
    const text = normalizeTextForTts(req.body?.text);
    if (!text) {
      res.status(400).json({ error: 'Please provide valid text to speak.' });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({ error: 'Voice service is not configured.' });
      return;
    }

    const presetKey = parseVoicePreset(req.body?.voice);
    const cacheKey = `v2::${presetKey}::${text.toLowerCase()}`;

    const cached = getCachedAudio(cacheKey);
    if (cached) {
      const matched = findPresavedVoiceClip(text, presetKey, false);
      if (matched) trySaveStaticVoiceMp3(matched.id, cached);
      res.setHeader('Content-Type', 'audio/wav');
      res.setHeader('Cache-Control', 'public, max-age=604800');
      res.setHeader('X-TTS-Cache', 'HIT');
      res.send(cached);
      return;
    }

    const preset = VOICE_PRESETS[presetKey];

    try {
      let pending = inflightSynthesis.get(cacheKey);
      if (!pending) {
        pending = synthesizeWithGeminiTts(text, preset);
        inflightSynthesis.set(cacheKey, pending);
        pending.finally(() => {
          inflightSynthesis.delete(cacheKey);
        }).catch(() => {});
      }

      const { wav: wavBuffer, model } = await pending;
      setCachedAudio(cacheKey, wavBuffer);

      // Automatically persist matching app phrases as permanent compact MP3 clips!
      const matched = findPresavedVoiceClip(text, presetKey, false);
      if (matched) trySaveStaticVoiceMp3(matched.id, wavBuffer);

      res.setHeader('Content-Type', 'audio/wav');
      res.setHeader('Cache-Control', 'public, max-age=604800');
      res.setHeader('X-TTS-Cache', 'MISS');
      res.setHeader('X-TTS-Model', model);
      res.send(wavBuffer);
    } catch (err) {
      if (err instanceof TtsQuotaError) {
        res.setHeader('Retry-After', String(err.retryAfterSec));
        res.status(429).json({
          error: err.message,
          retryAfterSec: err.retryAfterSec,
        });
        return;
      }
      console.error('TTS generation failed:', err instanceof Error ? err.message : 'Unknown error');
      res.status(502).json({ error: 'Could not generate friendly voice right now.' });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
    });
    // Vite 8's /@vite/client still calls transport.connect() in middlewareMode
    // even when server.hmr and server.ws are false, which fails behind the proxy.
    // Keep /@vite/client exports (updateStyle, createHotContext, injectQuery)
    // intact while disabling the WebSocket connection attempt.
    app.get('/@vite/client', async (_req, res, next) => {
      try {
        const result = await vite.transformRequest('/@vite/client');
        if (!result) {
          next();
          return;
        }
        const patched = result.code.replace(
          'transport.connect(createHMRHandler(handleMessage));',
          '/* HMR WebSocket disabled in middleware mode */ hmrClient.send = () => {};'
        );
        res.setHeader('Content-Type', 'text/javascript; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache');
        res.send(patched);
      } catch (err) {
        next(err);
      }
    });
    // Serve dynamically saved voices directly from disk before Vite middleware (watch=null disables public dir refresh)
    app.use(
      '/audio/voices',
      express.static(PUBLIC_VOICES_DIR),
      (req, res, next) => {
        if (req.path.endsWith('.mp3')) {
          res.status(404).end();
          return;
        }
        next();
      }
    );
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    const indexHtml = path.join(distDir, 'index.html');
    app.use(express.static(distDir));
    app.get('*', (req, res) => {
      const reqPath = req.path || '';
      if (
        reqPath.startsWith('/api/') ||
        /\.(?:mp3|wav|m4a|ogg|js|mjs|css|json|webmanifest|png|jpe?g|svg|webp|ico|wasm|tflite|woff2?|map)$/i.test(
          reqPath
        )
      ) {
        res.status(404).send('Not found');
        return;
      }
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build not found');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Sunny Paws Math server listening on http://localhost:${PORT}`);
    writeStaticVoiceManifest();
    // Gently check for missing pre-saved voice clips after startup (honors saved quota cooldown)
    const state = getCurrentVoiceSyncState();
    if (state.missingIds.length === 0) {
      if (syncMeta.status !== 'complete' || syncMeta.nextCheckAt !== null || syncMeta.lastError !== null) {
        syncMeta.status = 'complete';
        syncMeta.nextCheckAt = null;
        syncMeta.lastError = null;
        saveSyncMeta();
      }
      console.log(`[VoiceSync] All ${state.savedCount}/${state.totalCount} voice clips are saved and ready offline.`);
    } else if (state.autoEnabled && process.env.GEMINI_API_KEY) {
      const waitMs =
        state.nextCheckAt && state.nextCheckAt > Date.now()
          ? state.nextCheckAt - Date.now()
          : 8_000;
      if (waitMs > 8_000) {
        console.log(
          `[VoiceSync] ${state.savedCount}/${state.totalCount} saved. Waiting for quota reset (~${Math.round(waitMs / 60000)}m).`
        );
        scheduleNextVoiceSync(waitMs);
      } else {
        setTimeout(() => {
          void runVoiceSyncPass('startup');
        }, waitMs).unref?.();
      }
    }
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
