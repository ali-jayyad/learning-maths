import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addCustomSticker,
  buildAnswerChoices,
  createInitialProgress,
  deleteCustomSticker,
  generateAdditionRound,
  generateCompareRound,
  generateCountingRound,
  generateFingerQuizRound,
  generateOrderRound,
  generateParentGate,
  generatePatternRound,
  generateShapeRound,
  generateSubtractionRound,
  movePlacedSticker,
  nextStickerToUnlock,
  numberWord,
  parseStoredProgress,
  recordCorrectAnswer,
  recordGentleRetry,
  toggleStickerPlacement,
} from './mathLogic';
import {
  ACTIVITY_VOICE_GUIDE_IDS,
  buildMissingVoicesMarkdown,
  BUNDLED_VOICE_IDS,
  FEEDBACK_CLIP_POOLS,
  findPresavedVoiceClip,
  getMissingVoiceSpecs,
  getVoiceClipById,
  normalizeVoiceLookupKey,
  pickFeedbackClip,
  VOICE_CLIPS,
} from './voiceClips';
import {
  NEXT_REMINDER_INTERVAL_MS,
  shouldScheduleNextReminder,
} from '../hooks/useNextPromptReminder';

function seededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

test('buildAnswerChoices always includes exact answer and unique values within bounds', () => {
  const rng = seededRng(42);
  for (let i = 0; i < 40; i++) {
    const answer = i % 10;
    const choices = buildAnswerChoices(answer, 0, 10, 3, rng);
    assert.equal(choices.length, 3);
    assert.equal(new Set(choices).size, 3);
    assert.ok(choices.includes(answer));
    assert.ok(choices.every((c) => c >= 0 && c <= 10));
  }
});

test('generateCountingRound stays inside target bounds and provides extra pool items', () => {
  const rng = seededRng(11);
  for (let i = 0; i < 30; i++) {
    const easy = generateCountingRound('easy', undefined, rng);
    assert.ok(easy.target >= 1 && easy.target <= 6);
    assert.ok(easy.poolCount >= easy.target);
    assert.ok(easy.poolCount <= 10);

    const medium = generateCountingRound('medium', easy.target, rng);
    assert.ok(medium.target >= 1 && medium.target <= 10);
    assert.ok(medium.poolCount >= medium.target);
  }
});

test('generateAdditionRound produces valid sums and matching choices', () => {
  const rng = seededRng(7);
  for (let i = 0; i < 30; i++) {
    const easy = generateAdditionRound('easy', undefined, rng);
    assert.equal(easy.a + easy.b, easy.answer);
    assert.ok(easy.answer <= 6);
    assert.ok(easy.choices.includes(easy.answer));

    const medium = generateAdditionRound('medium', `${easy.a}+${easy.b}`, rng);
    assert.equal(medium.a + medium.b, medium.answer);
    assert.ok(medium.answer <= 10);
    assert.ok(medium.choices.includes(medium.answer));
  }
});

test('generateSubtractionRound never produces negative answers', () => {
  const rng = seededRng(99);
  for (let i = 0; i < 30; i++) {
    const round = generateSubtractionRound('medium', undefined, rng);
    assert.equal(round.a - round.b, round.answer);
    assert.ok(round.answer >= 1);
    assert.ok(round.b < round.a);
    assert.ok(round.choices.includes(round.answer));
  }
});

test('generateFingerQuizRound targets 1..10 with answer in choices', () => {
  const rng = seededRng(123);
  const round = generateFingerQuizRound(5, rng);
  assert.ok(round.target >= 1 && round.target <= 10);
  assert.equal(round.choices.length, 3);
  assert.ok(round.choices.includes(round.target));
});

test('generateCompareRound never produces ties and picks accurate answerSide', () => {
  const rng = seededRng(21);
  for (let i = 0; i < 30; i++) {
    const round = generateCompareRound(i % 2 === 0 ? 'easy' : 'medium', undefined, rng);
    assert.notEqual(round.leftCount, round.rightCount);
    const expected =
      round.mode === 'more'
        ? round.leftCount > round.rightCount
          ? 'left'
          : 'right'
        : round.leftCount < round.rightCount
          ? 'left'
          : 'right';
    assert.equal(round.answerSide, expected);
    assert.ok(round.hint.length > 0);
  }
});

test('generatePatternRound produces unique choices including exact next item', () => {
  const rng = seededRng(33);
  for (let i = 0; i < 20; i++) {
    const r = generatePatternRound(i % 2 === 0 ? 'easy' : 'medium', undefined, rng);
    assert.equal(r.sequence.length, 5);
    assert.equal(r.choices.length, 3);
    assert.equal(new Set(r.choices).size, 3);
    assert.ok(r.choices.includes(r.answer));
  }
});

test('generateShapeRound produces distinct shape choices including target', () => {
  const rng = seededRng(55);
  for (let i = 0; i < 20; i++) {
    const easy = generateShapeRound('easy', undefined, rng);
    assert.equal(easy.choices.length, 3);
    assert.ok(easy.choices.includes(easy.target));
    const med = generateShapeRound('medium', easy.target, rng);
    assert.equal(med.choices.length, 4);
    assert.ok(med.choices.includes(med.target));
  }
});

test('generateOrderRound returns sorted targets and shuffled unique stones', () => {
  const rng = seededRng(77);
  for (let i = 0; i < 25; i++) {
    const r = generateOrderRound(i % 2 === 0 ? 'easy' : 'medium', undefined, rng);
    assert.equal(r.numbers.length, r.shuffled.length);
    for (let k = 1; k < r.numbers.length; k++) {
      assert.ok(r.numbers[k] > r.numbers[k - 1]);
    }
    assert.deepEqual([...r.shuffled].sort((a, b) => a - b), r.numbers);
  }
});

test('generateParentGate produces solvable three-number addition challenge with answer in choices', () => {
  const rng = seededRng(88);
  const gate = generateParentGate(rng);
  assert.ok(gate.c >= 3 && gate.c <= 9);
  assert.equal(gate.a + gate.b + gate.c, gate.answer);
  assert.ok(gate.choices.includes(gate.answer));
  assert.equal(new Set(gate.choices).size, 4);
});

test('reward progression unlocks stickers and badges on thresholds', () => {
  let state = createInitialProgress();
  assert.deepEqual(state.unlockedStickerIds, ['st-apple']);

  const r1 = recordCorrectAnswer(state, 'counting', 1);
  state = r1.progress;
  assert.equal(state.stars, 1);
  assert.ok(r1.newStickerIds.includes('st-sun'));

  const r2 = recordCorrectAnswer(state, 'counting', 1);
  const r3 = recordCorrectAnswer(r2.progress, 'counting', 1);
  state = r3.progress;
  assert.equal(state.stars, 3);
  assert.equal(state.completedByActivity.counting, 3);
  assert.ok(r3.newBadgeIds.includes('bd-counter'));
  assert.ok(r3.newStickerIds.includes('st-carrot'));

  state = recordGentleRetry(state);
  assert.equal(state.currentStreak, 0);
  assert.equal(state.bestStreak, 3);
});

test('nextStickerToUnlock returns upcoming sticker based on stars', () => {
  const nextAt0 = nextStickerToUnlock(0);
  assert.equal(nextAt0?.id, 'st-sun');
  assert.equal(nextStickerToUnlock(100), null);
});

test('sticker placement toggles and clamps coordinates', () => {
  let state = createInitialProgress();
  state = toggleStickerPlacement(state, 'st-sun'); // locked, should ignore
  assert.equal(state.placedStickers.length, 1);

  state = movePlacedSticker(state, 'st-apple', -20, 250);
  assert.equal(state.placedStickers[0].x, 8);
  assert.equal(state.placedStickers[0].y, 86);

  state = toggleStickerPlacement(state, 'st-apple');
  assert.equal(state.placedStickers.length, 0);
});

test('parseStoredProgress handles invalid JSON safely and migrates old saves cleanly', () => {
  const bad = parseStoredProgress('{broken');
  assert.equal(bad.stars, 0);
  assert.ok(bad.unlockedStickerIds.includes('st-apple'));

  const valid = parseStoredProgress(
    JSON.stringify({
      stars: 10,
      bestStreak: 5,
      completedByActivity: { counting: 3, fingers: 2, addition: 1, subtraction: 0 },
      voiceEnabled: false,
      soundEnabled: true,
    })
  );
  assert.equal(valid.stars, 10);
  assert.equal(valid.voiceEnabled, false);
  assert.equal(valid.musicEnabled, true);
  assert.equal(valid.voiceStyle, 'sunny');
  assert.equal(valid.completedByActivity.compare, 0);
  assert.equal(valid.completedByActivity.patterns, 0);
  assert.equal(valid.completedByActivity.shapes, 0);
  assert.equal(valid.completedByActivity.order, 0);
  assert.ok(valid.unlockedBadgeIds.includes('bd-counter'));
  assert.ok(valid.unlockedBadgeIds.includes('bd-star10'));
  assert.ok(valid.unlockedBadgeIds.includes('bd-streak'));
  assert.equal(numberWord(7), 'seven');

  const withAudioPrefs = parseStoredProgress(
    JSON.stringify({
      stars: 2,
      musicEnabled: false,
      voiceStyle: 'playful',
    })
  );
  assert.equal(withAudioPrefs.musicEnabled, false);
  assert.equal(withAudioPrefs.voiceStyle, 'playful');
});

import {
  buildClockHint,
  estimateClockHintDurationMs,
  estimateHintDurationMs,
  formatClockDigital,
  formatClockSpeech,
  generateClockRound,
  generateTracingRound,
  getClockHintActiveHand,
  getHintPhaseByWeights,
  getHintPhaseIndex,
} from './mathLogic';
import {
  computeTraceCoverage,
  flattenStrokePoints,
  NUMBER_TRACE_PATHS,
} from './tracingPaths';
import {
  addKidProfile,
  deleteKidProfile,
  getActiveProfile,
  parseProfilesStore,
  switchKidProfile,
  updateKidProfileMeta,
} from './profiles';

test('adaptive leveling auto-upgrades after 3 clean wins and steps down softly after 2 retries', () => {
  let s = createInitialProgress();
  assert.equal(s.activityDifficulty.addition, 'easy');

  const r1 = recordCorrectAnswer(s, 'addition', 1);
  const r2 = recordCorrectAnswer(r1.progress, 'addition', 1);
  assert.equal(r2.leveledUp, false);
  assert.equal(r2.newDifficulty, 'easy');

  const r3 = recordCorrectAnswer(r2.progress, 'addition', 1);
  assert.equal(r3.leveledUp, true);
  assert.equal(r3.newDifficulty, 'medium');
  assert.equal(r3.progress.activityDifficulty.addition, 'medium');

  const fail1 = recordGentleRetry(r3.progress, 'addition');
  assert.equal(fail1.activityDifficulty.addition, 'medium');
  const fail2 = recordGentleRetry(fail1, 'addition');
  assert.equal(fail2.activityDifficulty.addition, 'easy');
});

test('clock helpers format speech/digital labels and generate valid distinct choices', () => {
  assert.equal(formatClockDigital(3, 0), '3:00');
  assert.equal(formatClockSpeech(3, 0), "3 o'clock");
  assert.equal(formatClockSpeech(6, 30), 'half past 6');
  assert.equal(formatClockSpeech(2, 15), 'quarter past 2');
  assert.equal(formatClockSpeech(4, 45), 'quarter to 5');

  const rng = seededRng(101);
  for (let i = 0; i < 20; i++) {
    const easy = generateClockRound('easy', undefined, rng);
    assert.equal(easy.minute, 0);
    assert.equal(easy.choices.length, 3);
    assert.ok(easy.choices.some((c) => c.hour === easy.hour && c.minute === easy.minute));

    const med = generateClockRound('medium', `${easy.hour}:${easy.minute}`, rng);
    assert.equal(med.choices.length, 3);
    assert.equal(new Set(med.choices.map((c) => c.label)).size, 3);
    assert.ok(med.choices.some((c) => c.hour === med.hour && c.minute === med.minute));
  }

  // Clock hints & active hand synchronization phases
  assert.ok(buildClockHint(3, 0).includes('long minute hand points up to 12'));
  assert.ok(buildClockHint(6, 30).includes('long hand points straight down to 6'));
  assert.ok(buildClockHint(2, 15).includes('short hour hand near 2'));
  assert.ok(buildClockHint(4, 45).includes('long minute hand at 9'));

  // For :00 and :30, minute hand is mentioned first, then hour hand, then both
  assert.equal(getClockHintActiveHand(0, 0.1, false), null);
  assert.equal(getClockHintActiveHand(0, 0.1, true), 'minute');
  assert.equal(getClockHintActiveHand(0, 0.55, true), 'hour');
  assert.equal(getClockHintActiveHand(0, 0.88, true), 'both');
  assert.equal(getClockHintActiveHand(30, 0.2, true), 'minute');
  assert.equal(getClockHintActiveHand(30, 0.6, true), 'hour');
  assert.equal(getClockHintActiveHand(30, 1.0, true), null);

  // For :15 and :45, hour hand is mentioned first, then minute hand, then both
  assert.equal(getClockHintActiveHand(15, 0.15, true), 'hour');
  assert.equal(getClockHintActiveHand(15, 0.55, true), 'minute');
  assert.equal(getClockHintActiveHand(45, 0.85, true), 'both');

  assert.ok(estimateClockHintDurationMs(buildClockHint(3, 0)) >= 6800);
  assert.ok(estimateClockHintDurationMs(buildClockHint(4, 45)) <= 9600);
});

test('generic voice hint duration and phase helpers map progress cleanly across all games', () => {
  assert.ok(estimateHintDurationMs('Hi!') >= 2600);
  assert.ok(estimateHintDurationMs('A'.repeat(400)) <= 9600);

  assert.equal(getHintPhaseIndex(0.1, 3, false), null);
  assert.equal(getHintPhaseIndex(-0.1, 3, true), null);
  assert.equal(getHintPhaseIndex(1, 3, true), null);
  assert.equal(getHintPhaseIndex(0, 3, true), 0);
  assert.equal(getHintPhaseIndex(0.5, 3, true), 1);
  assert.equal(getHintPhaseIndex(0.95, 3, true), 2);
  assert.equal(getHintPhaseIndex(0.5, 0, true), null);

  assert.equal(getHintPhaseByWeights(0.2, [0.3, 0.34, 0.36], true), 0);
  assert.equal(getHintPhaseByWeights(0.5, [0.3, 0.34, 0.36], true), 1);
  assert.equal(getHintPhaseByWeights(0.9, [0.3, 0.34, 0.36], true), 2);
  assert.equal(getHintPhaseByWeights(0.5, [1, 2, 1], false), null);
  assert.equal(getHintPhaseByWeights(0.5, [], true), null);
});

test('number tracing paths exist for 1..10 and compute accurate coverage', () => {
  for (let d = 1; d <= 10; d++) {
    const def = NUMBER_TRACE_PATHS[d];
    assert.ok(def, `missing trace path for ${d}`);
    const pts = flattenStrokePoints(def);
    assert.ok(pts.length >= 10);
    assert.equal(computeTraceCoverage(pts, []), 0);
    assert.equal(computeTraceCoverage(pts, pts), 1);
  }
  const rng = seededRng(202);
  const easyRound = generateTracingRound('easy', undefined, rng);
  assert.ok(easyRound.target >= 1 && easyRound.target <= 5);
  const medRound = generateTracingRound('medium', easyRound.target, rng);
  assert.ok(medRound.target >= 1 && medRound.target <= 10);
});

test('multi-child profiles support migration, adding, switching, renaming, and safe deletion', () => {
  const migrated = parseProfilesStore(
    null,
    JSON.stringify({ stars: 8, voiceEnabled: true, soundEnabled: true })
  );
  assert.equal(migrated.profiles.length, 1);
  assert.equal(getActiveProfile(migrated).progress.stars, 8);

  const added = addKidProfile(migrated, 'Maya', 'milo');
  assert.ok(added.created);
  assert.equal(added.store.profiles.length, 2);
  assert.equal(getActiveProfile(added.store).name, 'Maya');
  assert.equal(getActiveProfile(added.store).progress.stars, 0);

  const switched = switchKidProfile(added.store, migrated.profiles[0].id);
  assert.equal(getActiveProfile(switched).progress.stars, 8);

  const renamed = updateKidProfileMeta(switched, added.created!.id, 'Maya Rose', 'oliver');
  assert.equal(renamed.profiles[1].name, 'Maya Rose');
  assert.equal(renamed.profiles[1].avatar, 'oliver');

  const deleted = deleteKidProfile(renamed, added.created!.id);
  assert.equal(deleted.profiles.length, 1);
  // Never delete the last profile
  const kept = deleteKidProfile(deleted, deleted.profiles[0].id);
  assert.equal(kept.profiles.length, 1);
});

test('voiceClips covers all 10 game guides, feedback pools, samples, and voiceEnabled defaults true', () => {
  const initial = createInitialProgress();
  assert.equal(initial.voiceEnabled, true);

  // All 10 activities have a valid how-to-play voice guide clip
  const guideIds = Object.values(ACTIVITY_VOICE_GUIDE_IDS);
  assert.equal(guideIds.length, 10);
  for (const id of guideIds) {
    const clip = getVoiceClipById(id);
    assert.ok(clip, `missing guide clip ${id}`);
    assert.equal(clip.file, `/audio/voices/${id}.mp3`);
  }

  // All feedback pools resolve to real entries and avoid immediate repeats
  for (const kind of Object.keys(FEEDBACK_CLIP_POOLS) as Array<keyof typeof FEEDBACK_CLIP_POOLS>) {
    const first = pickFeedbackClip(kind);
    const second = pickFeedbackClip(kind);
    assert.ok(first.text.length > 0);
    if (FEEDBACK_CLIP_POOLS[kind].length > 1) {
      assert.notEqual(first.id, second.id);
    }
  }

  // Exact lookup matches voice presets and ignores punctuation/case
  const sunny = findPresavedVoiceClip('yay hi friend ready to count and smile together', 'sunny');
  assert.equal(sunny?.id, 'sample_sunny');
  const playful = findPresavedVoiceClip('Woohoo! Let us hop, count, and earn shiny stars!', 'playful');
  assert.equal(playful?.id, 'sample_playful');
  assert.equal(new Set(VOICE_CLIPS.map((c) => c.id)).size, VOICE_CLIPS.length);
});

test('theme defaults to boy, migrates safely, and persists separately per kid profile', () => {
  const initial = createInitialProgress();
  assert.equal(initial.theme, 'boy');

  const migratedInvalid = parseStoredProgress(JSON.stringify({ theme: 'neon' }));
  assert.equal(migratedInvalid.theme, 'boy');

  const migratedGirl = parseStoredProgress(JSON.stringify({ theme: 'girl' }));
  assert.equal(migratedGirl.theme, 'girl');

  const store = parseProfilesStore(null, JSON.stringify({ stars: 2, theme: 'boy' }));
  assert.equal(getActiveProfile(store).progress.theme, 'boy');

  const withSister = addKidProfile(store, 'Lina', 'pip', 'girl');
  assert.ok(withSister.created);
  assert.equal(getActiveProfile(withSister.store).progress.theme, 'girl');

  const backToFirst = switchKidProfile(withSister.store, store.profiles[0].id);
  assert.equal(getActiveProfile(backToFirst).progress.theme, 'boy');

  const roundTrip = parseProfilesStore(JSON.stringify(backToFirst), null);
  assert.equal(roundTrip.profiles[0].progress.theme, 'boy');
  assert.equal(roundTrip.profiles[1].progress.theme, 'girl');
});

import {
  buildVoiceSyncSummary,
  computeNextQuotaCheckDelayMs,
  formatNextCheckLabel,
  getPrioritizedMissingClips,
  msUntilNextQuotaReset,
} from './voiceSyncLogic';

test('voiceSyncLogic prioritizes core feedback/guides, computes quota reset waits, and detects completion', () => {
  const missing = getPrioritizedMissingClips(['num_0', 'num_1', 'num_2', 'num_3', 'sample_sunny']);
  assert.ok(!missing.some((c) => c.id === 'num_0'));
  assert.ok(!missing.some((c) => c.id === 'sample_sunny'));
  assert.equal(missing[0].id, 'praise_1');
  assert.ok(
    missing.findIndex((c) => c.id === 'guide_counting') <
      missing.findIndex((c) => c.id === 'sample_playful')
  );

  const resetWait = msUntilNextQuotaReset(Date.parse('2026-12-21T07:50:00Z')); // 23:50 PST
  assert.ok(resetWait > 60_000 && resetWait <= 24 * 60 * 60 * 1000 + 180_000);

  const dailyDelay = computeNextQuotaCheckDelayMs({ isDailyLimit: true });
  assert.ok(dailyDelay >= 30_000 && dailyDelay <= 30 * 60 * 1000);

  const headerDelay = computeNextQuotaCheckDelayMs({ retryAfterSec: 120, isDailyLimit: false });
  assert.equal(headerDelay, 120_000);

  const tinyHeaderDelay = computeNextQuotaCheckDelayMs({ retryAfterSec: 3, isDailyLimit: false });
  assert.equal(tinyHeaderDelay, 30_000);

  const now = 1_000_000;
  assert.equal(formatNextCheckLabel(now + 10_000, now), 'in a few seconds');
  assert.equal(formatNextCheckLabel(now + 180_000, now), 'in 3 min');

  const allIds = VOICE_CLIPS.map((c) => c.id);
  const doneState = buildVoiceSyncSummary(allIds, {
    status: 'waiting_quota',
    nextCheckAt: now + 60_000,
    lastError: 'Old limit',
  });
  assert.equal(doneState.status, 'complete');
  assert.equal(doneState.savedCount, VOICE_CLIPS.length);
  assert.equal(doneState.nextCheckAt, null);
  assert.equal(doneState.lastError, null);
});

import { resolveAppUrl } from '../utils/assetUrl';
import { buildOfflineFileList, formatBytes } from '../utils/offlineManager';

test('offlineManager builds complete artwork (including story art), icon, and hosted voice file list and formats bytes', () => {
  const list = buildOfflineFileList(['num_0', 'num_1', 'unknown_fake_id']);
  assert.equal(list.filter((e) => e.category === 'artwork').length, 38);
  assert.equal(list.filter((e) => e.category === 'icon').length, 5);
  assert.equal(list.filter((e) => e.category === 'voice').length, 2);
  assert.ok(list.every((e) => e.url.length > 0));
  assert.equal(resolveAppUrl('/audio/voices/num_0.mp3').endsWith('audio/voices/num_0.mp3'), true);
  assert.equal(formatBytes(0), '0 KB');
  assert.equal(formatBytes(1536), '2 KB');
  assert.equal(formatBytes(2 * 1024 * 1024), '2.0 MB');
});

import {
  computeCoverCrop,
  detectDeviceFormat,
  getStickerCanvasPlacement,
  resolvePersonMaskSelection,
  resolveWallpaperSpec,
} from './stickerBookLogic';

test('stickerBookLogic resolves phone, tablet, pc, and auto device screen formats accurately', () => {
  assert.equal(detectDeviceFormat(390, 844), 'phone');
  assert.equal(detectDeviceFormat(820, 1180), 'tablet');
  assert.equal(detectDeviceFormat(1440, 900), 'pc');

  const phoneSpec = resolveWallpaperSpec('phone', 1440, 900);
  assert.equal(phoneSpec.width, 1080);
  assert.equal(phoneSpec.height, 1920);
  assert.equal(phoneSpec.ratioLabel, '9:16');

  const autoMobile = resolveWallpaperSpec('auto', 390, 844);
  assert.equal(autoMobile.deviceType, 'phone');
  assert.equal(autoMobile.height, 1920);
  assert.ok(autoMobile.width < autoMobile.height);

  const autoDesktop = resolveWallpaperSpec('auto', 1920, 1080);
  assert.equal(autoDesktop.deviceType, 'pc');
  assert.equal(autoDesktop.width, 1920);
  assert.equal(autoDesktop.height, 1080);

  // Cover crop avoids stretching landscape source on portrait phone
  const portraitCrop = computeCoverCrop(1600, 900, 1080, 1920);
  assert.equal(portraitCrop.sh, 900);
  assert.ok(portraitCrop.sw < 1600 && portraitCrop.sx > 0);

  const spot = getStickerCanvasPlacement(50, 50, 1080, 1920, 1);
  assert.equal(spot.cx, 540);
  assert.equal(spot.cy, 960);
  assert.ok(spot.diameter >= 110);
});

test('custom selfie stickers add, place, toggle, delete, and survive storage serialization', () => {
  const base = createInitialProgress();
  const sampleDataUrl = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAAB';
  const added = addCustomSticker(base, {
    id: 'custom-selfie-1',
    name: '  Sunny Me!  ',
    dataUrl: sampleDataUrl,
    createdAt: 123456,
  });

  assert.equal(added.customStickers.length, 1);
  assert.equal(added.customStickers[0].name, 'Sunny Me!');
  assert.ok(added.placedStickers.some((p) => p.id === 'custom-selfie-1'));

  // Toggling removes from meadow while keeping custom sticker in tray
  const toggledOff = toggleStickerPlacement(added, 'custom-selfie-1');
  assert.equal(toggledOff.customStickers.length, 1);
  assert.ok(!toggledOff.placedStickers.some((p) => p.id === 'custom-selfie-1'));

  const reparsed = parseStoredProgress(JSON.stringify(added));
  assert.equal(reparsed.customStickers.length, 1);
  assert.equal(reparsed.customStickers[0].id, 'custom-selfie-1');

  const deleted = deleteCustomSticker(added, 'custom-selfie-1');
  assert.equal(deleted.customStickers.length, 0);
  assert.ok(!deleted.placedStickers.some((p) => p.id === 'custom-selfie-1'));

  assert.deepEqual(resolvePersonMaskSelection([], 1), { maskIndex: 0, invert: false });
  assert.deepEqual(resolvePersonMaskSelection(['person'], 1), { maskIndex: 0, invert: false });
  assert.deepEqual(resolvePersonMaskSelection(['background'], 1), { maskIndex: 0, invert: true });
  assert.deepEqual(resolvePersonMaskSelection(['background', 'person'], 2), {
    maskIndex: 1,
    invert: false,
  });
  assert.deepEqual(resolvePersonMaskSelection(['person', 'background'], 2), {
    maskIndex: 0,
    invert: false,
  });
});

import { EXTRA_STICKERS } from './catalog';

test('character and nature stickers can be placed, moved, toggled, and persisted without star locks', () => {
  let state = createInitialProgress();
  assert.ok(EXTRA_STICKERS.some((s) => s.id === 'kit-pip' && s.category === 'character'));
  assert.ok(EXTRA_STICKERS.some((s) => s.id === 'kit-milo' && s.category === 'character'));
  assert.ok(EXTRA_STICKERS.some((s) => s.id === 'kit-oak-tree' && s.category === 'nature'));
  assert.ok(EXTRA_STICKERS.some((s) => s.id === 'kit-bluebird' && s.category === 'nature'));
  assert.ok(EXTRA_STICKERS.some((s) => s.id === 'kit-honeybee' && s.category === 'nature'));
  assert.ok(EXTRA_STICKERS.some((s) => s.id === 'kit-ladybug' && s.category === 'nature'));

  state = toggleStickerPlacement(state, 'kit-pip');
  state = toggleStickerPlacement(state, 'kit-milo');
  state = toggleStickerPlacement(state, 'kit-oak-tree');
  state = toggleStickerPlacement(state, 'kit-honeybee');
  state = toggleStickerPlacement(state, 'kit-ladybug');

  assert.ok(state.placedStickers.some((p) => p.id === 'kit-pip'));
  assert.ok(state.placedStickers.some((p) => p.id === 'kit-milo'));
  assert.ok(state.placedStickers.some((p) => p.id === 'kit-oak-tree'));
  assert.ok(state.placedStickers.some((p) => p.id === 'kit-honeybee'));
  assert.ok(state.placedStickers.some((p) => p.id === 'kit-ladybug'));

  state = movePlacedSticker(state, 'kit-milo', 45, 55);
  const miloPlaced = state.placedStickers.find((p) => p.id === 'kit-milo');
  assert.equal(miloPlaced?.x, 45);
  assert.equal(miloPlaced?.y, 55);

  const reparsed = parseStoredProgress(JSON.stringify(state));
  assert.ok(reparsed.placedStickers.some((p) => p.id === 'kit-oak-tree'));
  assert.ok(reparsed.placedStickers.some((p) => p.id === 'kit-milo'));

  const toggledOff = toggleStickerPlacement(reparsed, 'kit-pip');
  assert.ok(!toggledOff.placedStickers.some((p) => p.id === 'kit-pip'));
});

import {
  evaluateTraceProgress,
  getGhostAnimationCycleMs,
  resolveTracingStage,
  sampleGhostAnimation,
} from './tracingPaths';

test('tracingPaths rejects incomplete strokes, verifies all strokes/endpoints, and drives guided->independent stages', () => {
  const def1 = NUMBER_TRACE_PATHS[1];
  const partial1 = def1.strokes[0].slice(0, Math.floor(def1.strokes[0].length * 0.78));
  const partialEval1 = evaluateTraceProgress(def1, partial1);
  assert.equal(partialEval1.isComplete, false);
  assert.ok(partialEval1.displayPercent < 100);

  const fullEval1 = evaluateTraceProgress(def1, def1.strokes[0]);
  assert.equal(fullEval1.isComplete, true);
  assert.equal(fullEval1.displayPercent, 100);

  const def4 = NUMBER_TRACE_PATHS[4];
  const onlyStroke1Of4 = evaluateTraceProgress(def4, def4.strokes[0]);
  assert.equal(onlyStroke1Of4.allStrokesCovered, false);
  assert.equal(onlyStroke1Of4.isComplete, false);

  const bothStrokesOf4 = evaluateTraceProgress(def4, [...def4.strokes[0], ...def4.strokes[1]]);
  assert.equal(bothStrokesOf4.isComplete, true);

  const pts8 = NUMBER_TRACE_PATHS[8].strokes[0];
  assert.ok(pts8.some((p) => p.x < 38));
  assert.ok(pts8.some((p) => p.x > 62));

  assert.equal(resolveTracingStage({ difficulty: 'easy', mode: 'quiz', step: 1, practiceDigit: 1 }), 'guided');
  assert.equal(resolveTracingStage({ difficulty: 'easy', mode: 'quiz', step: 3, practiceDigit: 1 }), 'guided');
  assert.equal(resolveTracingStage({ difficulty: 'easy', mode: 'quiz', step: 4, practiceDigit: 1 }), 'independent');
  assert.equal(resolveTracingStage({ difficulty: 'medium', mode: 'quiz', step: 1, practiceDigit: 1 }), 'independent');
  assert.equal(resolveTracingStage({ difficulty: 'easy', mode: 'practice', step: 1, practiceDigit: 3 }), 'guided');
  assert.equal(resolveTracingStage({ difficulty: 'easy', mode: 'practice', step: 1, practiceDigit: 7 }), 'independent');
  assert.equal(
    resolveTracingStage({
      difficulty: 'easy',
      mode: 'practice',
      step: 1,
      practiceDigit: 7,
      practiceStage: 'guided',
    }),
    'guided'
  );

  // Digit 6 bottom loop curves downward around (50, 82) counterclockwise after vertical stem (32, 65)
  const pts6 = NUMBER_TRACE_PATHS[6].strokes[0];
  const stemIdx = pts6.findIndex((p) => p.x === 32 && p.y === 65);
  assert.ok(stemIdx > 0 && stemIdx + 2 < pts6.length);
  assert.ok(pts6[stemIdx + 1].y > 65, 'digit 6 loop must curve downward after (32, 65)');

  // Backwards tracing, isolated dot-tapping, and zigzags must not pass
  assert.equal(evaluateTraceProgress(def1, [...def1.strokes[0]].reverse()).isComplete, false);
  const isolatedDots2 = [
    [32, 30], [40, 22], [49, 18], [58, 22], [67, 34], [58, 46],
    [50, 58], [41, 70], [32, 82], [45, 82], [58, 82], [70, 82],
  ].map(([x, y]) => [{ x, y }]);
  assert.equal(evaluateTraceProgress(NUMBER_TRACE_PATHS[2], isolatedDots2).isComplete, false);
  const zigzag1 = [
    { x: 43, y: 18 }, { x: 57, y: 25 }, { x: 43, y: 32 }, { x: 57, y: 40 },
    { x: 43, y: 48 }, { x: 57, y: 56 }, { x: 43, y: 64 }, { x: 57, y: 72 }, { x: 50, y: 84 },
  ];
  assert.equal(evaluateTraceProgress(def1, [zigzag1]).isComplete, false);

  // Genuine slightly wobbly traces still pass cleanly across all 10 digits
  for (let d = 1; d <= 10; d++) {
    const def = NUMBER_TRACE_PATHS[d];
    const wobbly = def.strokes.map((st) =>
      st.map((p, i) => ({ x: p.x + Math.sin(i * 0.9) * 3, y: p.y + Math.cos(i * 0.9) * 2.5 }))
    );
    assert.equal(evaluateTraceProgress(def, wobbly).isComplete, true, `wobbly trace failed for ${d}`);

    // Stopping 3 points early on ANY digit 1..10 must NOT complete prematurely
    const lastIdx = def.strokes.length - 1;
    const partial = def.strokes.map((st, idx) => (idx === lastIdx ? st.slice(0, st.length - 3) : st));
    assert.equal(
      evaluateTraceProgress(def, partial).isComplete,
      false,
      `premature completion on digit ${d}`
    );

    // Skipping a visible chunk in the middle of stroke 0 must NOT pass
    const st0 = def.strokes[0];
    const mid = Math.floor(st0.length / 2);
    if (mid > 3) {
      const withGap = [st0.slice(0, mid - 3), st0.slice(mid + 3), ...def.strokes.slice(1)];
      assert.equal(
        evaluateTraceProgress(def, withGap).isComplete,
        false,
        `skipped gap falsely passed on digit ${d}`
      );
    }
  }

  // Completing an unfinished loop (8 or 10) with a follow-up finishing stroke passes cleanly
  const p8 = NUMBER_TRACE_PATHS[8].strokes[0];
  assert.equal(
    evaluateTraceProgress(NUMBER_TRACE_PATHS[8], [p8.slice(0, p8.length - 5), p8.slice(p8.length - 7)]).isComplete,
    true
  );
  const p10 = NUMBER_TRACE_PATHS[10];
  assert.equal(
    evaluateTraceProgress(p10, [p10.strokes[0], p10.strokes[1].slice(0, -4), p10.strokes[1].slice(-6)]).isComplete,
    true
  );

  const cycle4 = getGhostAnimationCycleMs(def4);
  const midStroke1 = sampleGhostAnimation(def4, 600);
  assert.equal(midStroke1.phase, 'drawing');
  assert.equal(midStroke1.activeStrokeIndex, 0);
  assert.ok(midStroke1.cursor !== null && midStroke1.activeTrail.length >= 2);

  const midStroke2 = sampleGhostAnimation(def4, 2200);
  assert.equal(midStroke2.phase, 'drawing');
  assert.equal(midStroke2.activeStrokeIndex, 1);
  assert.equal(midStroke2.completedStrokes.length, 1);
  assert.ok(cycle4 > 3000);

  // Regression: 3 straight vertical lines drawn over digit 5 MUST NOT pass!
  const def5 = NUMBER_TRACE_PATHS[5];
  const threeVerticalStripes = [
    [
      { x: 35, y: 15 },
      { x: 35, y: 80 },
    ],
    [
      { x: 50, y: 10 },
      { x: 50, y: 88 },
    ],
    [
      { x: 64, y: 16 },
      { x: 64, y: 86 },
    ],
  ];
  const stripeEval = evaluateTraceProgress(def5, threeVerticalStripes);
  assert.equal(stripeEval.isComplete, false);
  assert.ok(stripeEval.overallCoverage < 0.88 || stripeEval.isOffPath);

  const genuine5Eval = evaluateTraceProgress(def5, def5.strokes);
  assert.equal(genuine5Eval.isComplete, true);
  assert.equal(genuine5Eval.displayPercent, 100);
});

import fs from 'node:fs';
import path from 'node:path';

test('all 65 bundled voice MP3 files exist, full 371-clip catalog has unique keys, and missing voice specs report exact filenames', () => {
  const voicesDir = path.resolve(process.cwd(), 'public', 'audio', 'voices');
  const manifestPath = path.join(voicesDir, 'manifest.json');
  assert.ok(fs.existsSync(manifestPath), 'manifest.json missing');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as {
    savedIds: string[];
    totalCount: number;
  };
  assert.equal(VOICE_CLIPS.length, 371);
  assert.equal(manifest.totalCount, VOICE_CLIPS.length);
  assert.ok(manifest.savedIds.length >= BUNDLED_VOICE_IDS.length);

  for (const id of BUNDLED_VOICE_IDS) {
    const filePath = path.join(voicesDir, `${id}.mp3`);
    assert.ok(fs.existsSync(filePath), `missing bundled MP3 file for ${id}`);
    assert.ok(fs.statSync(filePath).size > 1000, `empty bundled MP3 file for ${id}`);
    assert.ok(manifest.savedIds.includes(id), `manifest missing bundled clip ${id}`);
  }

  const seenStylesAndTexts = new Set<string>();
  for (const clip of VOICE_CLIPS) {
    assert.equal(clip.file, `/audio/voices/${clip.id}.mp3`);
    const key = `${clip.voiceStyle}::${normalizeVoiceLookupKey(clip.text)}`;
    assert.ok(!seenStylesAndTexts.has(key), `duplicate lookup key for ${clip.id}: ${key}`);
    seenStylesAndTexts.add(key);
  }

  const nextReminderClip = getVoiceClipById('ui_next_reminder');
  assert.ok(nextReminderClip);
  assert.equal(nextReminderClip.file, '/audio/voices/ui_next_reminder.mp3');

  const missing = getMissingVoiceSpecs(new Set(BUNDLED_VOICE_IDS));
  assert.equal(BUNDLED_VOICE_IDS.length + missing.length, VOICE_CLIPS.length);
  assert.ok(missing.every((m) => m.filename === `${m.id}.mp3` && m.text.length > 0));
  assert.ok(missing.some((m) => m.filename === 'ui_next_reminder.mp3'));

  const markdownWithMissing = buildMissingVoicesMarkdown(new Set(BUNDLED_VOICE_IDS));
  assert.ok(markdownWithMissing.includes('`ui_next_reminder.mp3`'));
  assert.ok(markdownWithMissing.includes('Remaining Missing Clips**: 306'));

  const markdownWithoutNext = buildMissingVoicesMarkdown(new Set([...BUNDLED_VOICE_IDS, 'ui_next_reminder']));
  assert.ok(!markdownWithoutNext.includes('`ui_next_reminder.mp3`'));

  assert.equal(NEXT_REMINDER_INTERVAL_MS, 7000);
  assert.equal(shouldScheduleNextReminder({ active: true, voiceEnabled: true }), true);
  assert.equal(shouldScheduleNextReminder({ active: true, voiceEnabled: false }), false);
  assert.equal(shouldScheduleNextReminder({ active: false, voiceEnabled: true }), false);

  assert.ok(findPresavedVoiceClip('It is quarter past 3!', 'sunny', true)?.id === 'clock_time_3_15');
  assert.ok(findPresavedVoiceClip('Put 4 berries in the basket!', 'sunny', true)?.id === 'count_4_berry');
});

import { playAnimalBouncySfx } from '../utils/audio';
import { buildMeadowMusicWavBytes } from '../utils/musicWav';

test('background music defaults ON, generates valid audible WAV loop, and bouncy animal friend sfx handles all four animals safely', () => {
  const initial = createInitialProgress();
  assert.equal(initial.musicEnabled, true);
  assert.equal(initial.voiceEnabled, true);
  assert.equal(parseStoredProgress('{}').musicEnabled, true);
  assert.equal(parseStoredProgress('{}').voiceEnabled, true);

  const wav = buildMeadowMusicWavBytes();
  assert.equal(String.fromCharCode(wav[0], wav[1], wav[2], wav[3]), 'RIFF');
  assert.equal(String.fromCharCode(wav[8], wav[9], wav[10], wav[11]), 'WAVE');
  assert.ok(wav.length > 850_000);
  // Ensure audio signal has real audible amplitude (not silence)
  const view = new DataView(wav.buffer, wav.byteOffset, wav.byteLength);
  let maxSample = 0;
  for (let off = 44; off < wav.length; off += 20) {
    const sample = Math.abs(view.getInt16(off, true));
    if (sample > maxSample) maxSample = sample;
  }
  assert.ok(maxSample > 8000, `expected audible WAV amplitude, got ${maxSample}`);

  for (const id of ['pip', 'barnaby', 'milo', 'oliver'] as const) {
    playAnimalBouncySfx(true, id);
    playAnimalBouncySfx(false, id);
  }
});

import {
  clampStoryFrameIndex,
  FRIEND_STORIES,
  getAllFriendStories,
  pickNextStoryIndex,
  STORY_ART,
} from './friendStories';

test('each home-screen animal friend has 2 unique kindness stories with exact filenames, watercolor scenes, and alternating slot selector', () => {
  const all = getAllFriendStories();
  assert.equal(all.length, 8);
  assert.equal(new Set(all.map((s) => s.id)).size, 8);
  assert.equal(new Set(all.map((s) => s.file)).size, 8);

  const allFrameIds = new Set<string>();
  const allFrameImages = new Set<string>();
  for (const story of all) {
    assert.equal(story.frames.length, 4, `expected 4 unique frames for ${story.id}`);
    for (const frame of story.frames) {
      assert.ok(frame.image.endsWith('.jpg'), `expected watercolor jpg for ${frame.id}`);
      assert.ok(frame.alt.length > 10, `expected descriptive alt for ${frame.id}`);
      assert.ok(frame.caption.length > 10, `expected caption for ${frame.id}`);
      assert.ok(!allFrameIds.has(frame.id), `duplicate frame id ${frame.id}`);
      assert.ok(!allFrameImages.has(frame.image), `duplicate frame image ${frame.image}`);
      allFrameIds.add(frame.id);
      allFrameImages.add(frame.image);
    }
  }
  assert.equal(allFrameImages.size, 32);

  for (const assetUrl of Object.values(STORY_ART)) {
    const relPath = assetUrl.replace(/^\.?\//, '');
    assert.ok(fs.existsSync(path.resolve(process.cwd(), relPath)), `missing story watercolor art: ${relPath}`);
  }

  assert.equal(clampStoryFrameIndex(-2, 4), 0);
  assert.equal(clampStoryFrameIndex(2, 4), 2);
  assert.equal(clampStoryFrameIndex(9, 4), 3);
  assert.equal(clampStoryFrameIndex(1, 0), 0);

  for (const id of ['pip', 'barnaby', 'milo', 'oliver'] as const) {
    const pair = FRIEND_STORIES[id];
    assert.equal(pair.length, 2);
    assert.equal(pair[0].slot, 1);
    assert.equal(pair[1].slot, 2);
    assert.equal(pair[0].file, `/audio/voices/story_${id}_1.mp3`);
    assert.equal(pair[1].file, `/audio/voices/story_${id}_2.mp3`);
    assert.ok(pair[0].text.length > 80 && pair[1].text.length > 80);
  }

  assert.equal(pickNextStoryIndex(undefined), 0);
  assert.equal(pickNextStoryIndex(0), 1);
  assert.equal(pickNextStoryIndex(1), 0);
});

import {
  buildBasketHintSequence,
  buildCompareHintSequence,
  buildMathHintSequence,
  buildMathStorySequence,
  buildPatternHintSequence,
  HINT_VOCABULARY_CLIP_IDS,
} from './hintSequences';

test('composable dynamic hint sequence builders reference valid catalog clip IDs and exact state branches', () => {
  for (const id of HINT_VOCABULARY_CLIP_IDS) {
    assert.ok(getVoiceClipById(id), `missing catalog clip ID in HINT_VOCABULARY_CLIP_IDS: ${id}`);
  }

  const patSeq = buildPatternHintSequence(['apple', 'berry', 'apple']);
  assert.deepEqual(
    patSeq.map((s) => s.clipId),
    ['hint_pattern_intro', 'item_apple', 'item_berry', 'item_apple', 'hint_pattern_outro']
  );

  const cmpMore = buildCompareHintSequence({
    mode: 'more',
    leftCount: 1,
    rightCount: 4,
    leftItem: 'apple',
    rightItem: 'berry',
    answerSide: 'right',
    prompt: '',
    hint: '',
  });
  assert.deepEqual(
    cmpMore.map((s) => s.clipId),
    [
      'hint_compare_left',
      'num_1',
      'item_apple',
      'hint_compare_right',
      'num_4',
      'items_berry',
      'hint_compare_tap_more',
    ]
  );

  const cmpFewer = buildCompareHintSequence({
    mode: 'fewer',
    leftCount: 3,
    rightCount: 1,
    leftItem: 'carrot',
    rightItem: 'acorn',
    answerSide: 'right',
    prompt: '',
    hint: '',
  });
  assert.equal(cmpFewer[cmpFewer.length - 1].clipId, 'hint_compare_tap_fewer');

  assert.deepEqual(
    buildMathHintSequence('add', 2, 3).map((s) => s.clipId),
    ['hint_add_first', 'num_2', 'hint_add_then', 'num_3', 'hint_add_more_fingers']
  );
  assert.deepEqual(
    buildMathHintSequence('sub', 5, 2).map((s) => s.clipId),
    ['hint_sub_start', 'num_5', 'num_2', 'hint_sub_faded_out', 'hint_sub_count_left']
  );

  const bCheck = buildBasketHintSequence(4, 4, 'apple');
  assert.equal(bCheck.mode, 'check');
  assert.deepEqual(bCheck.items.map((s) => s.clipId), [
    'hint_basket_have',
    'num_4',
    'hint_basket_tap_check',
  ]);

  const bAdd = buildBasketHintSequence(2, 5, 'berry');
  assert.equal(bAdd.mode, 'add');
  assert.deepEqual(bAdd.items.map((s) => s.clipId), [
    'hint_basket_have',
    'num_2',
    'hint_basket_inside',
    'hint_basket_add',
    'num_3',
    'items_berry',
    'hint_basket_to_reach',
    'num_5',
  ]);

  const bRemove = buildBasketHintSequence(6, 5, 'daisy');
  assert.equal(bRemove.mode, 'remove');
  assert.deepEqual(bRemove.items.map((s) => s.clipId), [
    'hint_basket_have',
    'num_6',
    'hint_basket_inside',
    'hint_basket_take_out',
    'num_1',
    'item_daisy',
    'hint_basket_take_out_end',
  ]);

  for (const list of [patSeq, cmpMore, cmpFewer, buildMathHintSequence('add', 1, 9), buildMathHintSequence('sub', 7, 3), bCheck.items, bAdd.items, bRemove.items]) {
    for (const entry of list) {
      assert.ok(getVoiceClipById(entry.clipId), `unknown clipId: ${entry.clipId}`);
    }
  }
});

import { extractShellAssetUrlsFromHtml } from '../utils/offlineManager';
import {
  areAllClipsSaved,
  getSavedVoiceIdsSnapshot,
  unlockVoiceAudio,
} from '../utils/audio';

test('iOS offline & voice invariants: extractShellAssetUrlsFromHtml verifies bundle scripts/styles and all 371 voice IDs start registered', () => {
  const html = `
    <!doctype html>
    <html>
      <head>
        <link rel="icon" href="/icon.svg" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fredoka" />
        <link rel="stylesheet" crossorigin href="./assets/index-abc123.css" />
        <link rel="modulepreload" href="/assets/vendor-def456.js" />
      </head>
      <body>
        <div id="root"></div>
        <script type="module" src="./assets/index-xyz789.js"></script>
      </body>
    </html>
  `;
  const extracted = extractShellAssetUrlsFromHtml(html, 'https://example.com/SunnyPaws/index.html');
  assert.deepEqual(extracted.sort(), [
    'https://example.com/SunnyPaws/assets/index-abc123.css',
    'https://example.com/SunnyPaws/assets/index-xyz789.js',
    'https://example.com/assets/vendor-def456.js',
  ]);
  assert.equal(extractShellAssetUrlsFromHtml(html, 'not-a-url').length, 0);

  // Full catalog must be registered synchronously at startup so game voices never stall or drop to Web Speech
  const snapshot = getSavedVoiceIdsSnapshot();
  assert.equal(snapshot.length, VOICE_CLIPS.length);
  assert.ok(snapshot.includes('hint_pattern_intro'));
  assert.ok(snapshot.includes('count_1_apple'));
  assert.ok(snapshot.includes('trace_prompt_8'));

  const patHint = buildPatternHintSequence(['apple', 'berry', 'apple']);
  assert.equal(areAllClipsSaved(patHint), true);
  assert.equal(areAllClipsSaved([]), false);

  // Safe in Node/SSR environments
  unlockVoiceAudio();
});

test('all wrong-answer and wrong-trace voice feedback clips exist in VOICE_CLIPS and on disk as MP3s', () => {
  const voicesDir = path.resolve(process.cwd(), 'public', 'audio', 'voices');
  const requiredIds: string[] = [
    'retry_1',
    'retry_2',
    'retry_3',
    'retry_4',
    'finger_retry_hint',
    ...['circle', 'diamond', 'heart', 'oval', 'rectangle', 'square', 'star', 'triangle'].map(
      (s) => `shape_wrong_${s}`
    ),
  ];
  for (let n = 1; n <= 10; n++) {
    requiredIds.push(`finger_hint_${n}`, `order_retry_${n}`, `trace_hint_${n}`);
  }
  for (const id of requiredIds) {
    const clip = getVoiceClipById(id);
    assert.ok(clip, `missing VOICE_CLIPS entry for ${id}`);
    const mp3Path = path.join(voicesDir, `${id}.mp3`);
    assert.ok(fs.existsSync(mp3Path), `missing MP3 file on disk: ${mp3Path}`);
    assert.ok(fs.statSync(mp3Path).size > 1000, `empty MP3 file: ${mp3Path}`);
  }
});

test('buildMathStorySequence composes valid pre-saved MP3 sequences on disk for Add Together and Take Away', () => {
  const voicesDir = path.resolve(process.cwd(), 'public', 'audio', 'voices');
  const addSeq = buildMathStorySequence('add', 1, 4, 'apple');
  assert.deepEqual(addSeq.map((s) => s.clipId), [
    'hint_add_first',
    'num_1',
    'item_apple',
    'hint_add_then',
    'num_4',
    'items_apple',
    'hint_add_more_fingers',
  ]);
  const subSeq = buildMathStorySequence('sub', 7, 3, 'berry');
  assert.deepEqual(subSeq.map((s) => s.clipId), [
    'hint_sub_start',
    'num_7',
    'items_berry',
    'num_3',
    'hint_sub_faded_out',
    'hint_sub_count_left',
  ]);
  for (const item of ['apple', 'carrot', 'berry', 'acorn', 'starCookie', 'daisy'] as const) {
    for (const seq of [
      buildMathStorySequence('add', 1, 2, item),
      buildMathStorySequence('add', 5, 4, item),
      buildMathStorySequence('sub', 6, 1, item),
    ]) {
      for (const step of seq) {
        assert.ok(getVoiceClipById(step.clipId), `unknown clipId: ${step.clipId}`);
        const mp3Path = path.join(voicesDir, `${step.clipId}.mp3`);
        assert.ok(fs.existsSync(mp3Path), `missing MP3 file for story clip: ${step.clipId}`);
      }
    }
  }
  for (const fallbackId of ['order_retry_2', 'clock_time_2_15', 'clock_time_2_30']) {
    const mp3Path = path.join(voicesDir, `${fallbackId}.mp3`);
    assert.ok(fs.existsSync(mp3Path), `missing fallback MP3: ${fallbackId}`);
    assert.ok(fs.statSync(mp3Path).size > 1000);
  }
});

test('startup voiceEnabled defaults true and all screen guide MP3 clips exist on disk', () => {
  assert.equal(createInitialProgress().voiceEnabled, true);
  assert.equal(parseStoredProgress(null).voiceEnabled, true);
  assert.equal(parseStoredProgress('{}').voiceEnabled, true);

  const voicesDir = path.resolve(process.cwd(), 'public', 'audio', 'voices');
  const screenGuideIds = [
    'ui_title_welcome',
    'ui_hub_welcome',
    'ui_hub_listen_games',
    'ui_sticker_welcome',
    ...Object.values(ACTIVITY_VOICE_GUIDE_IDS),
  ];
  for (const id of screenGuideIds) {
    assert.ok(getVoiceClipById(id), `missing catalog clip for screen guide ${id}`);
    const mp3Path = path.join(voicesDir, `${id}.mp3`);
    assert.ok(fs.existsSync(mp3Path), `missing screen guide MP3 file: ${mp3Path}`);
    assert.ok(fs.statSync(mp3Path).size > 1000, `empty screen guide MP3 file: ${mp3Path}`);
  }
});
