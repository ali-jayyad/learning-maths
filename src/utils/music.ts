// Calm, gentle meadow music box & warm pad background music
// Uses a looping synthesized WAV played via HTMLAudioElement so mobile devices
// (including iOS Safari with the hardware Silent/Mute switch ON) hear music reliably,
// just like the pre-recorded voice clips.

import { buildMeadowMusicWavBytes } from './musicWav';

const NORMAL_VOLUME = 0.75;
const DUCKED_VOLUME = 0.24;

function configureMobileAudioSession() {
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

class CalmMeadowMusic {
  private audio: HTMLAudioElement | null = null;
  private blobUrl: string | null = null;
  private fadeTimer: number | null = null;
  private enabled = true;
  private ducked = false;
  private hasGesture = false;

  private releaseResources(): void {
    if (this.audio) {
      try {
        this.audio.pause();
        this.audio.removeAttribute('src');
        this.audio.load();
      } catch {
        // Ignore
      }
      this.audio = null;
    }
    if (this.blobUrl) {
      try {
        URL.revokeObjectURL(this.blobUrl);
      } catch {
        // Ignore
      }
      this.blobUrl = null;
    }
  }

  private ensureAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined') return null;
    if (!this.blobUrl) {
      try {
        const wavBytes = buildMeadowMusicWavBytes();
        const blob = new Blob([wavBytes.buffer as ArrayBuffer], { type: 'audio/wav' });
        this.blobUrl = URL.createObjectURL(blob);
      } catch {
        return null;
      }
    }
    if (!this.audio) {
      const el = new Audio();
      el.loop = true;
      el.preload = 'auto';
      el.setAttribute('playsinline', 'true');
      el.src = this.blobUrl;
      el.volume = this.targetVolume();
      this.audio = el;
    }
    return this.audio;
  }

  public prewarm() {
    if (typeof window === 'undefined') return;
    this.ensureAudio();
  }

  private targetVolume(): number {
    if (!this.enabled) return 0;
    return this.ducked ? DUCKED_VOLUME : NORMAL_VOLUME;
  }

  private applyVolumeSmooth(durationMs = 240) {
    if (!this.audio || typeof window === 'undefined') return;
    const goal = this.targetVolume();
    if (this.fadeTimer !== null) {
      window.clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }
    const el = this.audio;
    const startVol = el.volume;
    if (Math.abs(goal - startVol) < 0.02 || durationMs <= 0) {
      try {
        el.volume = goal;
      } catch {
        // iOS Safari keeps HTMLAudioElement.volume read-only
      }
      return;
    }
    const steps = 6;
    const stepMs = Math.max(20, Math.round(durationMs / steps));
    let step = 0;
    this.fadeTimer = window.setInterval(() => {
      step += 1;
      const t = Math.min(1, step / steps);
      try {
        el.volume = Math.max(0, Math.min(1, startVol + (goal - startVol) * t));
      } catch {
        // Ignore read-only volume on iOS Safari
      }
      if (step >= steps && this.fadeTimer !== null) {
        window.clearInterval(this.fadeTimer);
        this.fadeTimer = null;
      }
    }, stepMs);
  }

  private startPlayback(): boolean {
    if (!this.enabled) return false;
    configureMobileAudioSession();
    const el = this.ensureAudio();
    if (!el) return false;

    try {
      el.volume = this.targetVolume();
    } catch {
      // Ignore read-only volume on iOS Safari
    }

    if (!el.paused) {
      this.applyVolumeSmooth(180);
      return true;
    }

    try {
      const playPromise = el.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise.catch(() => {
          // Autoplay blocked until a valid user interaction (click/touchend/keydown)
        });
      }
      return !el.paused;
    } catch {
      return false;
    }
  }

  public tryAutoStart(): boolean {
    if (!this.enabled) return false;
    const el = this.ensureAudio();
    if (!el) return false;
    const userActivation =
      typeof navigator !== 'undefined'
        ? (
            navigator as Navigator & {
              userActivation?: { hasBeenActive?: boolean };
            }
          ).userActivation
        : undefined;

    if (userActivation?.hasBeenActive) {
      this.hasGesture = true;
      return this.startPlayback();
    }

    // Even before userActivation is reported, prewarm the audio buffer cleanly.
    // On browsers/PWAs allowing ungesture autoplay, attempt play() quietly.
    try {
      configureMobileAudioSession();
      el.volume = this.targetVolume();
      const p = el.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          this.hasGesture = true;
        }).catch(() => {
          // Expected on strict mobile/desktop autoplay policy until first tap
        });
      }
      return !el.paused;
    } catch {
      return false;
    }
  }

  public setEnabled(enabled: boolean) {
    this.enabled = enabled;
    if (!enabled) {
      if (this.fadeTimer !== null && typeof window !== 'undefined') {
        window.clearInterval(this.fadeTimer);
        this.fadeTimer = null;
      }
      this.releaseResources();
      return;
    }
    if (this.hasGesture) {
      this.startPlayback();
    }
  }

  public unlockFromUserGesture() {
    this.hasGesture = true;
    if (!this.enabled) return;
    this.startPlayback();
  }

  public setDucked(ducked: boolean) {
    if (this.ducked === ducked) return;
    this.ducked = ducked;
    this.applyVolumeSmooth(ducked ? 120 : 320);
  }

  public isRunning(): boolean {
    return this.enabled && Boolean(this.audio && !this.audio.paused);
  }

  public pauseForHiddenTab() {
    if (this.audio && !this.audio.paused) {
      this.audio.pause();
    }
  }

  public getDebugState() {
    return {
      enabled: this.enabled,
      started: Boolean(this.audio),
      hasGesture: this.hasGesture,
      ducked: this.ducked,
      paused: this.audio?.paused ?? true,
      volume: this.audio?.volume ?? this.targetVolume(),
    };
  }

  public stop() {
    if (this.fadeTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }
    if (this.audio) {
      this.audio.pause();
      this.audio.currentTime = 0;
    }
  }
}

const meadowMusic = new CalmMeadowMusic();

export function prewarmMusic() {
  meadowMusic.prewarm();
}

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

export function pauseMusicForBackground() {
  meadowMusic.pauseForHiddenTab();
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
