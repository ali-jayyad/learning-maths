// Pure in-memory PCM WAV synthesizer for Calm Meadow background music.
// Plays through a standard HTMLAudioElement (<audio loop>) so mobile devices
// (including iOS Safari with the hardware Silent switch ON) hear calm music cleanly.

export const MEADOW_CHORDS: ReadonlyArray<{
  pad: readonly number[];
  arp: readonly number[];
  melody: ReadonlyArray<{ beat: number; freq: number; dur: number }>;
}> = [
  // Measure 1: Cmaj7 (warm, sunny home chord)
  {
    pad: [130.81, 196.0, 246.94],
    arp: [261.63, 329.63, 392.0, 493.88],
    melody: [
      { beat: 0, freq: 523.25, dur: 1.5 },
      { beat: 1.5, freq: 659.25, dur: 1.0 },
      { beat: 2.5, freq: 587.33, dur: 1.5 },
    ],
  },
  // Measure 2: Fmaj7 (sweet, floating wonder)
  {
    pad: [174.61, 220.0, 261.63],
    arp: [261.63, 349.23, 440.0, 523.25],
    melody: [
      { beat: 0, freq: 659.25, dur: 1.0 },
      { beat: 1, freq: 523.25, dur: 1.0 },
      { beat: 2, freq: 440.0, dur: 2.0 },
    ],
  },
  // Measure 3: Am7 (cozy, storybook gentle)
  {
    pad: [110.0, 164.81, 196.0],
    arp: [220.0, 261.63, 329.63, 392.0],
    melody: [
      { beat: 0, freq: 493.88, dur: 1.0 },
      { beat: 1, freq: 523.25, dur: 1.5 },
      { beat: 2.5, freq: 392.0, dur: 1.5 },
    ],
  },
  // Measure 4: G6 (soft smile back home)
  {
    pad: [196.0, 246.94, 329.63],
    arp: [246.94, 293.66, 392.0, 493.88],
    melody: [
      { beat: 0, freq: 587.33, dur: 1.5 },
      { beat: 1.5, freq: 493.88, dur: 1.0 },
      { beat: 2.5, freq: 392.0, dur: 1.5 },
    ],
  },
  // Measure 5: Cmaj9 (twinkling meadow breeze)
  {
    pad: [130.81, 196.0, 293.66],
    arp: [261.63, 329.63, 392.0, 587.33],
    melody: [
      { beat: 0, freq: 659.25, dur: 1.2 },
      { beat: 1.2, freq: 783.99, dur: 1.3 },
      { beat: 2.5, freq: 659.25, dur: 1.5 },
    ],
  },
  // Measure 6: Fmaj7 (gentle tiptoe)
  {
    pad: [174.61, 220.0, 329.63],
    arp: [261.63, 349.23, 440.0, 523.25],
    melody: [
      { beat: 0, freq: 587.33, dur: 1.0 },
      { beat: 1, freq: 523.25, dur: 1.0 },
      { beat: 2, freq: 440.0, dur: 1.0 },
      { beat: 3, freq: 523.25, dur: 1.0 },
    ],
  },
  // Measure 7: Dm7 (warm afternoon sigh)
  {
    pad: [146.83, 174.61, 261.63],
    arp: [220.0, 261.63, 293.66, 349.23],
    melody: [
      { beat: 0, freq: 523.25, dur: 1.5 },
      { beat: 1.5, freq: 440.0, dur: 1.0 },
      { beat: 2.5, freq: 392.0, dur: 1.5 },
    ],
  },
  // Measure 8: Gsus4 -> resolve softly
  {
    pad: [196.0, 261.63, 293.66],
    arp: [246.94, 293.66, 392.0, 440.0],
    melody: [
      { beat: 0, freq: 440.0, dur: 1.0 },
      { beat: 1, freq: 392.0, dur: 1.5 },
      { beat: 2.5, freq: 523.25, dur: 1.5 },
    ],
  },
];

const BEAT_SECONDS = 0.92;
const MEASURE_SECONDS = BEAT_SECONDS * 4;
const SAMPLE_RATE = 22050;

function addPadTone(
  buf: Float32Array,
  totalSamples: number,
  freq: number,
  startSec: number,
  durSec: number,
  peak: number
) {
  const startIdx = Math.floor(startSec * SAMPLE_RATE);
  const len = Math.floor(durSec * SAMPLE_RATE);
  const attackSamples = Math.floor(0.75 * SAMPLE_RATE);
  const releaseStart = Math.floor((durSec - 0.95) * SAMPLE_RATE);
  const releaseSamples = Math.max(1, len - releaseStart);
  const w1 = (2 * Math.PI * freq) / SAMPLE_RATE;
  const w2 = (2 * Math.PI * freq * 2) / SAMPLE_RATE;

  for (let i = 0; i < len; i++) {
    let env = 1;
    if (i < attackSamples) {
      env = i / attackSamples;
    } else if (i >= releaseStart) {
      env = Math.max(0, 1 - (i - releaseStart) / releaseSamples);
    }
    const sample =
      (Math.sin(w1 * i) * 0.78 + Math.sin(w2 * i) * 0.22) * peak * env;
    buf[(startIdx + i) % totalSamples] += sample;
  }
}

function addKalimbaTone(
  buf: Float32Array,
  totalSamples: number,
  freq: number,
  startSec: number,
  durSec: number,
  peak: number
) {
  const totalDur = Math.max(0.95, durSec * 1.25);
  const startIdx = Math.floor(startSec * SAMPLE_RATE);
  const len = Math.floor(totalDur * SAMPLE_RATE);
  const attackSamples = Math.max(1, Math.floor(0.025 * SAMPLE_RATE));
  const w1 = (2 * Math.PI * freq) / SAMPLE_RATE;
  const w2 = (2 * Math.PI * freq * 2) / SAMPLE_RATE;
  const w3 = (2 * Math.PI * freq * 3) / SAMPLE_RATE;
  const decayRate = 4.2 / len;
  const overtoneDecay = 12.0 / len;

  for (let i = 0; i < len; i++) {
    const attack = i < attackSamples ? i / attackSamples : 1;
    const env = attack * Math.exp(-decayRate * i);
    const overtoneEnv = attack * Math.exp(-overtoneDecay * i);
    const tone =
      Math.sin(w1 * i) * 0.76 * env +
      Math.sin(w2 * i) * 0.24 * env +
      Math.sin(w3 * i) * 0.08 * overtoneEnv;
    buf[(startIdx + i) % totalSamples] += tone * peak;
  }
}

/** Synthesize a seamless ~29.44s RIFF/WAVE 16-bit mono PCM buffer of the Calm Meadow music loop. */
export function buildMeadowMusicWavBytes(): Uint8Array {
  const totalSec = MEADOW_CHORDS.length * MEASURE_SECONDS;
  const totalSamples = Math.floor(totalSec * SAMPLE_RATE);
  const mix = new Float32Array(totalSamples);

  MEADOW_CHORDS.forEach((chord, mIdx) => {
    const startTime = mIdx * MEASURE_SECONDS;

    // Warm pad
    chord.pad.forEach((freq) => {
      addPadTone(mix, totalSamples, freq, startTime, MEASURE_SECONDS + 0.85, 0.14);
    });

    // Soft harp-like broken chord pulse
    chord.arp.forEach((freq, idx) => {
      const noteTime = startTime + idx * BEAT_SECONDS * 0.95 + 0.12;
      addKalimbaTone(mix, totalSamples, freq, noteTime, 1.4, 0.13);
    });

    // Gentle singing kalimba melody
    chord.melody.forEach((note) => {
      const noteTime = startTime + note.beat * BEAT_SECONDS;
      addKalimbaTone(
        mix,
        totalSamples,
        note.freq,
        noteTime,
        note.dur * BEAT_SECONDS,
        0.25
      );
    });
  });

  // Normalize cleanly so mobile speakers hear warm music clearly (~ -9 dBFS peak)
  let maxAbs = 0;
  for (let i = 0; i < totalSamples; i++) {
    const a = Math.abs(mix[i]);
    if (a > maxAbs) maxAbs = a;
  }
  const targetPeak = 0.36;
  const norm = maxAbs > 0 ? targetPeak / maxAbs : 1;

  const dataByteLen = totalSamples * 2;
  const wav = new Uint8Array(44 + dataByteLen);
  const view = new DataView(wav.buffer);

  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) {
      wav[offset + i] = s.charCodeAt(i);
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataByteLen, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, SAMPLE_RATE, true);
  view.setUint32(28, SAMPLE_RATE * 2, true); // Byte rate
  view.setUint16(32, 2, true); // Block align
  view.setUint16(34, 16, true); // Bits per sample
  writeStr(36, 'data');
  view.setUint32(40, dataByteLen, true);

  for (let i = 0; i < totalSamples; i++) {
    const clamped = Math.max(-1, Math.min(1, mix[i] * norm));
    view.setInt16(44 + i * 2, Math.round(clamped * 32767), true);
  }

  return wav;
}
