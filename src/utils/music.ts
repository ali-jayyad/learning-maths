// Calm, gentle procedural meadow music box & warm pad background music
// Designed to soothe and delight 5-year-old learners without overpowering voice narration.

const BASE_MUSIC_GAIN = 0.28;
const DUCKED_MULTIPLIER = 0.35;

// Gentle C-major / F-major / Am7 / G6 lullaby meadow progression
const CHORDS: ReadonlyArray<{
  pad: readonly number[];
  arp: readonly number[];
  melody: ReadonlyArray<{ beat: number; freq: number; dur: number }>;
}> = [
  // Measure 1: Cmaj7 (warm, sunny home chord)
  {
    pad: [130.81, 196.0, 246.94], // C3, G3, B3
    arp: [261.63, 329.63, 392.0, 493.88],
    melody: [
      { beat: 0, freq: 523.25, dur: 1.5 }, // C5
      { beat: 1.5, freq: 659.25, dur: 1.0 }, // E5
      { beat: 2.5, freq: 587.33, dur: 1.5 }, // D5
    ],
  },
  // Measure 2: Fmaj7 (sweet, floating wonder)
  {
    pad: [174.61, 220.0, 261.63], // F3, A3, C4
    arp: [261.63, 349.23, 440.0, 523.25],
    melody: [
      { beat: 0, freq: 659.25, dur: 1.0 }, // E5
      { beat: 1, freq: 523.25, dur: 1.0 }, // C5
      { beat: 2, freq: 440.0, dur: 2.0 }, // A4
    ],
  },
  // Measure 3: Am7 (cozy, storybook gentle)
  {
    pad: [110.0, 164.81, 196.0], // A2, E3, G3
    arp: [220.0, 261.63, 329.63, 392.0],
    melody: [
      { beat: 0, freq: 493.88, dur: 1.0 }, // B4
      { beat: 1, freq: 523.25, dur: 1.5 }, // C5
      { beat: 2.5, freq: 392.0, dur: 1.5 }, // G4
    ],
  },
  // Measure 4: G6 (soft smile back home)
  {
    pad: [196.0, 246.94, 329.63], // G3, B3, E4
    arp: [246.94, 293.66, 392.0, 493.88],
    melody: [
      { beat: 0, freq: 587.33, dur: 1.5 }, // D5
      { beat: 1.5, freq: 493.88, dur: 1.0 }, // B4
      { beat: 2.5, freq: 392.0, dur: 1.5 }, // G4
    ],
  },
  // Measure 5: Cmaj9 (twinkling meadow breeze)
  {
    pad: [130.81, 196.0, 293.66], // C3, G3, D4
    arp: [261.63, 329.63, 392.0, 587.33],
    melody: [
      { beat: 0, freq: 659.25, dur: 1.2 }, // E5
      { beat: 1.2, freq: 783.99, dur: 1.3 }, // G5
      { beat: 2.5, freq: 659.25, dur: 1.5 }, // E5
    ],
  },
  // Measure 6: Fmaj7 (gentle tiptoe)
  {
    pad: [174.61, 220.0, 329.63], // F3, A3, E4
    arp: [261.63, 349.23, 440.0, 523.25],
    melody: [
      { beat: 0, freq: 587.33, dur: 1.0 }, // D5
      { beat: 1, freq: 523.25, dur: 1.0 }, // C5
      { beat: 2, freq: 440.0, dur: 1.0 }, // A4
      { beat: 3, freq: 523.25, dur: 1.0 }, // C5
    ],
  },
  // Measure 7: Dm7 (warm afternoon sigh)
  {
    pad: [146.83, 174.61, 261.63], // D3, F3, C4
    arp: [220.0, 261.63, 293.66, 349.23],
    melody: [
      { beat: 0, freq: 523.25, dur: 1.5 }, // C5
      { beat: 1.5, freq: 440.0, dur: 1.0 }, // A4
      { beat: 2.5, freq: 392.0, dur: 1.5 }, // G4
    ],
  },
  // Measure 8: Gsus4 -> resolve softly
  {
    pad: [196.0, 261.63, 293.66], // G3, C4, D4
    arp: [246.94, 293.66, 392.0, 440.0],
    melody: [
      { beat: 0, freq: 440.0, dur: 1.0 }, // A4
      { beat: 1, freq: 392.0, dur: 1.5 }, // G4
      { beat: 2.5, freq: 523.25, dur: 1.5 }, // C5
    ],
  },
];

const BEAT_SECONDS = 0.92; // ~65 BPM calm, peaceful storybook sway
const MEASURE_SECONDS = BEAT_SECONDS * 4;

class CalmMeadowMusic {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private filter: BiquadFilterNode | null = null;
  private schedulerTimer: number | null = null;
  private nextMeasureTime = 0;
  private measureIndex = 0;
  private enabled = true;
  private ducked = false;
  private started = false;
  private hasGesture = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        this.ctx = new AudioCtx();
        this.filter = this.ctx.createBiquadFilter();
        this.filter.type = 'lowpass';
        this.filter.frequency.value = 2100;
        this.filter.Q.value = 0.6;

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.0001;

        this.filter.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);
        this.ctx.onstatechange = () => {
          if (this.ctx?.state === 'running' && this.enabled) {
            if (!this.started) {
              this.startLoop();
              return;
            }
            if (this.nextMeasureTime < this.ctx.currentTime - 0.35) {
              this.nextMeasureTime = this.ctx.currentTime + 0.05;
            }
            this.tick();
            this.applyGainSmooth(0.18);
          }
        };
      } catch {
        return null;
      }
    }
    return this.ctx;
  }

  private targetGain(): number {
    if (!this.enabled) return 0.0001;
    return this.ducked ? BASE_MUSIC_GAIN * DUCKED_MULTIPLIER : BASE_MUSIC_GAIN;
  }

  private applyGainSmooth(timeConstant = 0.25) {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(this.targetGain(), now, timeConstant);
  }

  private schedulePad(freqs: readonly number[], startTime: number) {
    if (!this.ctx || !this.filter) return;
    const dur = MEASURE_SECONDS + 0.9;
    freqs.forEach((freq) => {
      if (!this.ctx || !this.filter) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startTime);

      g.gain.setValueAtTime(0.0001, startTime);
      g.gain.linearRampToValueAtTime(0.09, startTime + 0.9);
      g.gain.setValueAtTime(0.085, startTime + MEASURE_SECONDS - 0.5);
      g.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);

      osc.connect(g);
      g.connect(this.filter);
      osc.start(startTime);
      osc.stop(startTime + dur + 0.05);
    });
  }

  private scheduleKalimba(freq: number, startTime: number, dur: number, peak = 0.14) {
    if (!this.ctx || !this.filter) return;
    const osc = this.ctx.createOscillator();
    const overtone = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    const og = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);

    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2, startTime);

    g.gain.setValueAtTime(0.0001, startTime);
    g.gain.linearRampToValueAtTime(peak, startTime + 0.035);
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + Math.max(0.8, dur * 1.15));

    og.gain.setValueAtTime(0.0001, startTime);
    og.gain.linearRampToValueAtTime(peak * 0.16, startTime + 0.015);
    og.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.35);

    osc.connect(g);
    overtone.connect(og);
    g.connect(this.filter);
    og.connect(this.filter);

    const stopAt = startTime + Math.max(0.85, dur * 1.2) + 0.05;
    osc.start(startTime);
    overtone.start(startTime);
    osc.stop(stopAt);
    overtone.stop(stopAt);
  }

  private scheduleMeasure(startTime: number) {
    const chord = CHORDS[this.measureIndex % CHORDS.length];
    this.measureIndex += 1;

    // Warm meadow pad underneath
    this.schedulePad(chord.pad, startTime);

    // Soft harp-like broken chord pulse
    chord.arp.forEach((freq, idx) => {
      const noteTime = startTime + idx * BEAT_SECONDS * 0.95 + 0.12;
      this.scheduleKalimba(freq, noteTime, 1.4, 0.075);
    });

    // Gentle music-box melody singing on top
    chord.melody.forEach((note) => {
      const noteTime = startTime + note.beat * BEAT_SECONDS;
      this.scheduleKalimba(note.freq, noteTime, note.dur * BEAT_SECONDS, 0.145);
    });
  }

  private tick = () => {
    if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
    if (this.nextMeasureTime < this.ctx.currentTime - 0.35) {
      this.nextMeasureTime = this.ctx.currentTime + 0.05;
    }
    const lookAhead = 1.6;
    while (this.nextMeasureTime < this.ctx.currentTime + lookAhead) {
      this.scheduleMeasure(this.nextMeasureTime);
      this.nextMeasureTime += MEASURE_SECONDS;
    }
  };

  private startLoop() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (!this.started) {
      this.started = true;
      this.nextMeasureTime = ctx.currentTime + 0.05;
      if (this.schedulerTimer === null && typeof window !== 'undefined') {
        this.schedulerTimer = window.setInterval(this.tick, 600);
      }
    } else if (this.nextMeasureTime < ctx.currentTime - 0.35) {
      this.nextMeasureTime = ctx.currentTime + 0.05;
    }

    if (ctx.state === 'suspended') {
      ctx
        .resume()
        .then(() => {
          if (!this.enabled || ctx.state !== 'running') return;
          if (this.nextMeasureTime < ctx.currentTime - 0.35) {
            this.nextMeasureTime = ctx.currentTime + 0.05;
          }
          this.tick();
          this.applyGainSmooth(0.18);
        })
        .catch(() => {
          // Autoplay locked until next valid user interaction
        });
    } else {
      this.tick();
      this.applyGainSmooth(0.18);
    }
  }

  public setEnabled(enabled: boolean) {
    this.enabled = enabled;
    if (!enabled) {
      this.applyGainSmooth(0.15);
      return;
    }
    if (this.hasGesture) {
      this.startLoop();
    }
  }

  public tryAutoStart(): boolean {
    if (!this.enabled) return false;
    const ctx = this.ensureContext();
    if (!ctx) return false;
    const userActivation =
      typeof navigator !== 'undefined'
        ? (
            navigator as Navigator & {
              userActivation?: { hasBeenActive?: boolean };
            }
          ).userActivation
        : undefined;
    if (ctx.state === 'running' || userActivation?.hasBeenActive) {
      this.hasGesture = true;
      this.startLoop();
      return ctx.state === 'running';
    }
    return false;
  }

  public unlockFromUserGesture() {
    this.hasGesture = true;
    if (!this.enabled) return;
    this.startLoop();
  }

  public setDucked(ducked: boolean) {
    if (this.ducked === ducked) return;
    this.ducked = ducked;
    this.applyGainSmooth(ducked ? 0.12 : 0.35);
  }

  public isRunning(): boolean {
    return this.enabled && this.started && this.ctx?.state === 'running';
  }

  public getDebugState() {
    return {
      enabled: this.enabled,
      started: this.started,
      hasGesture: this.hasGesture,
      ducked: this.ducked,
      ctxState: this.ctx?.state ?? 'uninitialized',
      measureIndex: this.measureIndex,
      targetGain: this.targetGain(),
    };
  }

  public stop() {
    if (this.schedulerTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
    this.started = false;
    this.applyGainSmooth(0.15);
  }
}

const meadowMusic = new CalmMeadowMusic();

export function setMusicEnabled(enabled: boolean) {
  meadowMusic.setEnabled(enabled);
}

export function tryAutoStartMusic(): boolean {
  return meadowMusic.tryAutoStart();
}

export function unlockMusic() {
  meadowMusic.unlockFromUserGesture();
}

export function setMusicDucked(ducked: boolean) {
  meadowMusic.setDucked(ducked);
}

export function stopMusic() {
  meadowMusic.stop();
}

export function isMusicRunning(): boolean {
  return meadowMusic.isRunning();
}

export function getMusicDebugState() {
  return meadowMusic.getDebugState();
}
