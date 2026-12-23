import { useEffect } from 'react';
import { isVoiceCurrentlyPlaying, speakSequence } from '../utils/audio';

export const NEXT_REMINDER_INTERVAL_MS = 7000;

export function shouldScheduleNextReminder(options: {
  active: boolean;
  voiceEnabled: boolean;
}): boolean {
  return Boolean(options.active && options.voiceEnabled);
}

interface UseNextPromptReminderOptions {
  active: boolean;
  voiceEnabled: boolean;
  clipId?: string;
  fallbackText?: string;
  intervalMs?: number;
}

/**
 * Repeats a gentle spoken reminder every 7 seconds while the Next button is bouncing
 * so young players know they can tap Next to advance cleanly.
 */
export function useNextPromptReminder({
  active,
  voiceEnabled,
  clipId = 'ui_next_reminder',
  fallbackText = 'Tap Next to keep playing!',
  intervalMs = NEXT_REMINDER_INTERVAL_MS,
}: UseNextPromptReminderOptions): void {
  useEffect(() => {
    if (!shouldScheduleNextReminder({ active, voiceEnabled })) return;
    if (typeof window === 'undefined') return;

    const timer = window.setInterval(() => {
      if (isVoiceCurrentlyPlaying()) return;
      speakSequence([{ clipId, fallbackText }], true, { interrupt: false });
    }, intervalMs);

    return () => {
      window.clearInterval(timer);
    };
  }, [active, voiceEnabled, clipId, fallbackText, intervalMs]);
}
