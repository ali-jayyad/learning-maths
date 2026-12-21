import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { VOICE_CLIPS } from '../src/game/voiceClips.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'public', 'audio', 'voices');
const DISK_CACHE_DIR = path.join(ROOT, '.tts-cache');
const TMP_DIR = path.join(ROOT, '.tts-tmp');

fs.mkdirSync(OUT_DIR, { recursive: true });
fs.mkdirSync(TMP_DIR, { recursive: true });

const VOICE_PRESETS = {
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

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: { 'User-Agent': 'aistudio-build' },
    timeout: 20000,
  },
});

function getCachePath(voiceStyle, text) {
  const key = `v2::${voiceStyle}::${text.trim().toLowerCase()}`;
  const hash = crypto.createHash('sha256').update(key).digest('hex').slice(0, 32);
  return path.join(DISK_CACHE_DIR, `${hash}.wav`);
}

function convertWavToMp3(wavPath, mp3Path) {
  execFileSync('ffmpeg', [
    '-y',
    '-loglevel',
    'error',
    '-i',
    wavPath,
    '-ar',
    '24000',
    '-ac',
    '1',
    '-b:a',
    '56k',
    mp3Path,
  ]);
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function generateOne(clip) {
  const mp3Path = path.join(OUT_DIR, `${clip.id}.mp3`);
  if (fs.existsSync(mp3Path) && fs.statSync(mp3Path).size > 1000) {
    return { status: 'skipped', id: clip.id, bytes: fs.statSync(mp3Path).size };
  }

  // Reuse existing .tts-cache WAV if already generated
  const cachedWav = getCachePath(clip.voiceStyle, clip.text);
  if (fs.existsSync(cachedWav) && fs.statSync(cachedWav).size > 100) {
    convertWavToMp3(cachedWav, mp3Path);
    return { status: 'cached', id: clip.id, bytes: fs.statSync(mp3Path).size };
  }

  const preset = VOICE_PRESETS[clip.voiceStyle];
  const interaction = await ai.interactions.create({
    model: 'gemini-3.8-flash-tts',
    input: [
      {
        type: 'text',
        text: clip.text,
        annotations: [{ type: 'speech_metadata', style: preset.style }],
      },
    ],
    response_format: { type: 'audio' },
    generation_config: {
      speech_config: [{ language: 'en-US', voice: preset.voice }],
    },
    store: false,
  });

  const audio = interaction.output_audio;
  if (!audio?.data) {
    throw new Error(`No audio returned for ${clip.id}`);
  }
  const wavBuf = Buffer.from(audio.data, 'base64');
  const tmpWav = path.join(TMP_DIR, `${clip.id}.wav`);
  fs.writeFileSync(tmpWav, wavBuf);
  convertWavToMp3(tmpWav, mp3Path);
  fs.rmSync(tmpWav, { force: true });

  return { status: 'generated', id: clip.id, bytes: fs.statSync(mp3Path).size };
}

async function main() {
  if (!process.env.GEMINI_API_KEY) {
    console.error('GEMINI_API_KEY is missing.');
    process.exit(1);
  }

  const limitArg = process.argv.find((a) => a.startsWith('--limit='));
  const maxNew = limitArg ? Number(limitArg.split('=')[1]) : Infinity;

  let generated = 0;
  let cached = 0;
  let skipped = 0;
  let failed = 0;
  let totalBytes = 0;

  for (const clip of VOICE_CLIPS) {
    if (generated >= maxNew) {
      break;
    }
    try {
      const res = await generateOne(clip);
      totalBytes += res.bytes;
      if (res.status === 'generated') {
        generated += 1;
        console.log(`[GEN] ${clip.id} (${Math.round(res.bytes / 1024)}KB)`);
        await sleep(350);
      } else if (res.status === 'cached') {
        cached += 1;
        console.log(`[CACHE] ${clip.id} (${Math.round(res.bytes / 1024)}KB)`);
      } else {
        skipped += 1;
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`[FAIL] ${clip.id}: ${msg.slice(0, 180)}`);
      failed += 1;
      if (msg.includes('429') || msg.toLowerCase().includes('rate limit')) {
        console.error('Stopping early due to rate limit.');
        break;
      }
    }
  }

  fs.rmSync(TMP_DIR, { recursive: true, force: true });
  console.log(
    `Done: generated=${generated}, cached=${cached}, skipped=${skipped}, failed=${failed}, total=${Math.round(totalBytes / 1024)}KB`
  );
}

main();
