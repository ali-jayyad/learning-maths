import { useCallback, useEffect, useRef, useState } from 'react';
import { estimateHintDurationMs } from '../game/mathLogic';
import { speakFeedback, speakText } from '../utils/audio';

const AUDIO_STARTUP_GRACE_MS = 450;

export interface VoiceHintSyncState {
  /** True while a spoken hint (or fallback timer) is actively running */
  isActive: boolean;
  /** Monotonic normalized progress in [0, 1), or null when inactive */
  progress: number | null;
  /** Cancel any active hint animation/sync immediately */
  clearHint: () => void;
  /** Speak a hint string directly and drive progress in sync with the audio */
  playHint: (hintText: string) => void;
  /** Speak a retry phrase followed by a hint string, driving progress only while the hint speaks */
  playRetryWithHint: (hintText: string, voiceEnabled: boolean) => void;
}

/**
 * Shared monotonic voice-synced hint progress hook, modeled on Sunny Clock's
 * proven audio progress tracker with a startup grace window and blocked-audio fallback.
 */
export function useVoiceHintSync(): VoiceHintSyncState {
  const [progress, setProgress] = useState<number | null>(null);
  const sessionRef = useRef(0);
  const timerRef = useRef<number | null>(null);
  const hasAudioProgressRef = useRef(false);

  const clearHint = useCallback(() => {
    sessionRef.current += 1;
    hasAudioProgressRef.current = false;
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setProgress(null);
  }, []);

  const beginWindow = useCallback(
    (hintText: string) => {
      clearHint();
      const sessionId = sessionRef.current;
      const durationMs = estimateHintDurationMs(hintText);
      const startMs = performance.now();
      let audioBlockedOrFailed = false;
      let maxAudioFrac = 0;
      let maxTimerFrac = 0;
      setProgress(0);

      timerRef.current = window.setInterval(() => {
        if (sessionRef.current !== sessionId) return;
        if (hasAudioProgressRef.current) return;
        const elapsedMs = performance.now() - startMs;
        if (!audioBlockedOrFailed && elapsedMs < AUDIO_STARTUP_GRACE_MS) {
          return;
        }
        const effectiveElapsed = audioBlockedOrFailed
          ? elapsedMs
          : elapsedMs - AUDIO_STARTUP_GRACE_MS;
        const frac = effectiveElapsed / durationMs;
        if (frac <= maxTimerFrac) return;
        maxTimerFrac = frac;
        if (maxTimerFrac >= 1) {
          clearHint();
          return;
        }
        setProgress(maxTimerFrac);
      }, 60);

      return {
        onAudioProgress: (frac: number) => {
          if (sessionRef.current !== sessionId) return;
          if (!Number.isFinite(frac)) return;
          if (frac >= 0.03) {
            hasAudioProgressRef.current = true;
          }
          if (frac <= maxAudioFrac) return;
          maxAudioFrac = frac;
          if (maxAudioFrac >= 1) {
            if (hasAudioProgressRef.current) {
              clearHint();
            } else {
              audioBlockedOrFailed = true;
            }
            return;
          }
          setProgress(maxAudioFrac);
        },
        onAudioDone: (outcome: 'played' | 'blocked' | 'failed') => {
          if (sessionRef.current !== sessionId) return;
          const elapsedMs = performance.now() - startMs;
          const suspiciousInstantFinish =
            outcome === 'played' && !hasAudioProgressRef.current && elapsedMs < 400;
          if (outcome === 'played' && !suspiciousInstantFinish) {
            clearHint();
          } else {
            audioBlockedOrFailed = true;
          }
        },
      };
    },
    [clearHint]
  );

  const playHint = useCallback(
    (hintText: string) => {
      const handles = beginWindow(hintText);
      speakText(hintText, true, {
        onProgress: handles.onAudioProgress,
        onDone: handles.onAudioDone,
      });
    },
    [beginWindow]
  );

  const playRetryWithHint = useCallback(
    (hintText: string, voiceEnabled: boolean) => {
      if (!voiceEnabled) {
        beginWindow(hintText);
        return;
      }
      clearHint();
      const pendingSession = sessionRef.current;
      let handles: ReturnType<typeof beginWindow> | null = null;
      speakFeedback('retry', true, {
        thenText: hintText,
        onItemStart: (index) => {
          if (sessionRef.current !== pendingSession && !handles) return;
          if (index === 1) {
            handles = beginWindow(hintText);
          }
        },
        onItemProgress: (index, frac) => {
          if (index === 1) {
            handles?.onAudioProgress(frac);
          }
        },
        onDone: (outcome) => {
          if (!handles && outcome === 'blocked') {
            beginWindow(hintText);
          } else {
            handles?.onAudioDone(outcome);
          }
        },
      });
    },
    [beginWindow, clearHint]
  );

  useEffect(() => clearHint, [clearHint]);

  return {
    isActive: progress !== null,
    progress,
    clearHint,
    playHint,
    playRetryWithHint,
  };
}
