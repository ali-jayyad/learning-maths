import { VOICE_CLIPS, type VoiceClipEntry } from './voiceClips.ts';

export type VoiceSyncStatus =
  | 'idle'
  | 'syncing'
  | 'waiting_quota'
  | 'complete'
  | 'unconfigured'
  | 'error';

export interface VoiceSyncState {
  status: VoiceSyncStatus;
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

const HIGH_PRIORITY_PREFIXES = [
  'guide_',
  'praise_',
  'retry_',
  'next_',
  'milestone_',
  'num_',
  'ui_',
  'sample_',
];

const CURATED_FIRST_IDS = [
  'praise_1',
  'praise_2',
  'retry_1',
  'retry_2',
  'next_1',
  'milestone_trophy',
  'milestone_level_up',
  'guide_counting',
  'guide_addition',
  'guide_subtraction',
  'guide_fingers',
  'guide_compare',
  'guide_patterns',
  'guide_shapes',
  'guide_order',
  'guide_tracing',
  'guide_clock',
];

function clipPriorityScore(clip: VoiceClipEntry): number {
  const curatedIdx = CURATED_FIRST_IDS.indexOf(clip.id);
  if (curatedIdx !== -1) return curatedIdx;
  const prefixIdx = HIGH_PRIORITY_PREFIXES.findIndex((p) => clip.id.startsWith(p));
  return 100 + (prefixIdx === -1 ? 99 : prefixIdx * 10);
}

/** Return missing voice clips ordered so the most helpful kid guides & feedback save first. */
export function getPrioritizedMissingClips(savedIds: Iterable<string>): VoiceClipEntry[] {
  const savedSet = new Set(savedIds);
  const missing = VOICE_CLIPS.filter((c) => !savedSet.has(c.id));
  return missing.sort((a, b) => {
    const diff = clipPriorityScore(a) - clipPriorityScore(b);
    if (diff !== 0) return diff;
    return a.id.localeCompare(b.id);
  });
}

/** Compute milliseconds until the next midnight in America/Los_Angeles (when Gemini daily quotas reset). */
export function msUntilNextQuotaReset(nowMs: number = Date.now()): number {
  const fallbackMs = 30 * 60 * 1000;
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Los_Angeles',
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }).formatToParts(new Date(nowMs));
    const hour = Number(parts.find((p) => p.type === 'hour')?.value ?? NaN);
    const minute = Number(parts.find((p) => p.type === 'minute')?.value ?? NaN);
    const second = Number(parts.find((p) => p.type === 'second')?.value ?? NaN);
    if (!Number.isFinite(hour) || !Number.isFinite(minute) || !Number.isFinite(second)) {
      return fallbackMs;
    }
    const normalizedHour = hour === 24 ? 0 : hour;
    const elapsedSec = normalizedHour * 3600 + minute * 60 + second;
    const remainingSec = Math.max(60, 86400 - elapsedSec);
    // Add 2 minutes buffer past midnight so the reset has propagated cleanly
    return (remainingSec + 120) * 1000;
  } catch {
    return fallbackMs;
  }
}

/**
 * Determine how long to wait before the next automatic quota probe.
 * Uses Retry-After if provided; for daily limits checks at most every 30 minutes
 * (or right after midnight Pacific if sooner) so resets are caught automatically.
 */
export function computeNextQuotaCheckDelayMs(options: {
  retryAfterSec?: number | null;
  isDailyLimit: boolean;
  nowMs?: number;
}): number {
  const nowMs = options.nowMs ?? Date.now();
  const MAX_RETRY_CAP_MS = 30 * 60 * 1000; // Check at least every 30 min so upgraded keys/resets catch fast
  const MIN_RETRY_MS = 30 * 1000;

  if (
    typeof options.retryAfterSec === 'number' &&
    Number.isFinite(options.retryAfterSec) &&
    options.retryAfterSec > 0
  ) {
    return Math.max(MIN_RETRY_MS, Math.min(options.retryAfterSec * 1000, MAX_RETRY_CAP_MS));
  }

  if (options.isDailyLimit) {
    const untilReset = msUntilNextQuotaReset(nowMs);
    return Math.max(MIN_RETRY_MS, Math.min(untilReset, MAX_RETRY_CAP_MS));
  }

  return 60 * 1000;
}

/** Format a friendly countdown label for the Grown-Up Corner. */
export function formatNextCheckLabel(
  nextCheckAt: number | null,
  nowMs: number = Date.now()
): string {
  if (!nextCheckAt) return 'shortly';
  const diffSec = Math.ceil((nextCheckAt - nowMs) / 1000);
  if (diffSec <= 20) return 'in a few seconds';
  if (diffSec < 60) return `in ${diffSec}s`;
  const mins = Math.ceil(diffSec / 60);
  if (mins === 1) return 'in 1 min';
  if (mins < 60) return `in ${mins} min`;
  const hrs = Math.round(mins / 60);
  return hrs === 1 ? 'in ~1 hour' : `in ~${hrs} hours`;
}

export function buildVoiceSyncSummary(
  savedIds: readonly string[],
  partial: Partial<Omit<VoiceSyncState, 'savedCount' | 'totalCount' | 'savedIds' | 'missingIds'>>
): VoiceSyncState {
  const validIds = new Set(VOICE_CLIPS.map((c) => c.id));
  const cleanSaved = Array.from(new Set(savedIds)).filter((id) => validIds.has(id)).sort();
  const missing = getPrioritizedMissingClips(cleanSaved).map((c) => c.id);
  const autoEnabled = partial.autoEnabled ?? true;

  let status: VoiceSyncStatus = partial.status ?? 'idle';
  if (missing.length === 0) {
    status = 'complete';
  } else if (status === 'complete') {
    status = 'idle';
  }

  return {
    status,
    autoEnabled,
    savedCount: cleanSaved.length,
    totalCount: VOICE_CLIPS.length,
    savedIds: cleanSaved,
    missingIds: missing,
    nextCheckAt: missing.length === 0 ? null : (partial.nextCheckAt ?? null),
    lastCheckedAt: partial.lastCheckedAt ?? null,
    lastSavedId: partial.lastSavedId ?? null,
    lastError: missing.length === 0 ? null : (partial.lastError ?? null),
  };
}
