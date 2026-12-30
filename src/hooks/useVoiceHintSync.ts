import { useCallback, useEffect, useRef, useState } from 'react';
import type { VoiceSequenceItem } from '../game/hintSequences';
import { estimateHintDurationMs } from '../game/mathLogic';
import { areAllClipsSaved, speakFeedback, speakSequence, speakText } from '../utils/audio';
import { pickFeedbackClip } from '../game/voiceClips';

const AUDIO_STARTUP_GRACE_MS = 450;

export interface VoiceHintSyncState {
  /** True while a spoken hint (or fallback timer) is actively running */
  isActive: boolean;
  /** Monotonic normalized progress in [0, 1), or null when inactive */
  progress: number | null;
  /** Exact 0-based index into the playing clip sequence, or null when using single-clip/fallback mode */
  activeItemIndex: number | null;
  /** Cancel any active hint animation/sync immediately */
  clearHint: () => void;
  /** Speak a hint string directly and drive progress in sync with the audio */
  playHint: (hintText: string) => void;
  /** Speak a retry phrase followed by a hint string, driving progress only while the hint speaks */
  playRetryWithHint: (
    hintText: string,
    voiceEnabled: boolean,
    options?: { prefixClipId?: string }
  ) => void;
  /** Play a stitched sequence of saved clips with exact per-clip highlight sync, falling back to fallbackText if any clip is not yet recorded */
  playHintSequence: (items: VoiceSequenceItem[], fallbackText: string) => void;
  /** Speak a gentle retry phrase followed by a stitched clip sequence (or unified fallbackText if any clip is missing) */
  playRetryWithHintSequence: (
    items: VoiceSequenceItem[],
    fallbackText: string,
    voiceEnabled: boolean
  ) => void;
}

/**
 * Shared monotonic voice-synced hint progress hook, modeled on Sunny Clock's
 * proven audio progress tracker with exact clip-index sync for stitched voice sequences
 * and graceful whole-sentence fallback whenever any bridge clip is not yet recorded.
 */
export function useVoiceHintSync(): VoiceHintSyncState {
  const [progress, setProgress] = useState<number | null>(null);
  const [activeItemIndex, setActiveItemIndex] = useState<number | null>(null);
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
    setActiveItemIndex(null);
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
    (
      hintText: string,
      voiceEnabled: boolean,
      options?: { prefixClipId?: string }
    ) => {
      if (!voiceEnabled) {
        beginWindow(hintText);
        return;
      }
      clearHint();
      const pendingSession = sessionRef.current;
      const hintIndex = options?.prefixClipId ? 2 : 1;
      let handles: ReturnType<typeof beginWindow> | null = null;
      speakFeedback('retry', true, {
        prefixClipId: options?.prefixClipId,
        thenText: hintText,
        onItemStart: (index) => {
          if (sessionRef.current !== pendingSession && !handles) return;
          if (index === hintIndex) {
            handles = beginWindow(hintText);
          }
        },
        onItemProgress: (index, frac) => {
          if (index === hintIndex) {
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

  const playHintSequence = useCallback(
    (items: VoiceSequenceItem[], fallbackText: string) => {
      if (!areAllClipsSaved(items)) {
        playHint(fallbackText);
        return;
      }
      clearHint();
      const sessionId = sessionRef.current;
      setProgress(0);
      setActiveItemIndex(0);
      speakSequence(items, true, {
        onItemStart: (index) => {
          if (sessionRef.current !== sessionId) return;
          setActiveItemIndex(index);
          setProgress(index / Math.max(1, items.length));
        },
        onItemProgress: (index, frac) => {
          if (sessionRef.current !== sessionId) return;
          const total = Math.max(1, items.length);
          setProgress(Math.min(0.99, (index + frac) / total));
        },
        onDone: (outcome) => {
          if (sessionRef.current !== sessionId) return;
          if (outcome === 'blocked') {
            beginWindow(fallbackText);
          } else {
            clearHint();
          }
        },
      });
    },
    [beginWindow, clearHint, playHint]
  );

  const playRetryWithHintSequence = useCallback(
    (items: VoiceSequenceItem[], fallbackText: string, voiceEnabled: boolean) => {
      if (!voiceEnabled) {
        beginWindow(fallbackText);
        return;
      }
      if (!areAllClipsSaved(items)) {
        playRetryWithHint(fallbackText, true);
        return;
      }
      clearHint();
      const sessionId = sessionRef.current;
      const retryClip = pickFeedbackClip('retry');
      const retryCue: VoiceSequenceItem = {
        clipId: retryClip.id,
        fallbackText: retryClip.text,
      };
      const fullSequence = [retryCue, ...items];
      speakSequence(fullSequence, true, {
        onItemStart: (index) => {
          if (sessionRef.current !== sessionId) return;
          if (index >= 1) {
            const seqIdx = index - 1;
            setActiveItemIndex(seqIdx);
            setProgress(seqIdx / Math.max(1, items.length));
          }
        },
        onItemProgress: (index, frac) => {
          if (sessionRef.current !== sessionId) return;
          if (index >= 1) {
            const seqIdx = index - 1;
            const total = Math.max(1, items.length);
            setProgress(Math.min(0.99, (seqIdx + frac) / total));
          }
        },
        onDone: (outcome) => {
          if (sessionRef.current !== sessionId) return;
          if (outcome === 'blocked') {
            beginWindow(fallbackText);
          } else {
            clearHint();
          }
        },
      });
    },
    [beginWindow, clearHint, playRetryWithHint]
  );

  useEffect(() => clearHint, [clearHint]);

  return {
    isActive: progress !== null,
    progress,
    activeItemIndex,
    clearHint,
    playHint,
    playRetryWithHint,
    playHintSequence,
    playRetryWithHintSequence,
  };
}
