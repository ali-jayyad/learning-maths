import {
  ActivityId,
  BADGES,
  CustomStickerItem,
  EXTRA_STICKERS,
  ItemKind,
  MAX_CUSTOM_STICKERS,
  NUMBER_WORDS,
  ShapeKind,
  SHAPES_CATALOG,
  STICKERS,
  ThemeId,
  VoiceStyle,
} from './catalog';

export const ROUND_LENGTH = 5;
export const ROUND_TROPHY_BONUS = 2;
export const LEVEL_UP_STREAK = 3;
export const LEVEL_DOWN_RETRIES = 2;

export type ActivityDifficulty = 'easy' | 'medium';

export interface TracingRound {
  target: number; // 1..10
  prompt: string;
  hint: string;
}

export interface ClockChoice {
  hour: number;
  minute: number;
  label: string;
  spoken: string;
}

export interface ClockRound {
  hour: number; // 1..12
  minute: number; // 0 | 15 | 30 | 45
  choices: ClockChoice[];
  prompt: string;
  hint: string;
}

export interface CompareRound {
  mode: 'more' | 'fewer';
  leftCount: number;
  rightCount: number;
  leftItem: ItemKind;
  rightItem: ItemKind;
  answerSide: 'left' | 'right';
  prompt: string;
  hint: string;
}

export interface PatternRound {
  sequence: ItemKind[]; // shown sequence before '?'
  answer: ItemKind;
  choices: ItemKind[];
  ruleName: 'AB' | 'AAB' | 'ABB' | 'ABC';
  prompt: string;
  hint: string;
}

export interface ShapeRound {
  target: ShapeKind;
  targetName: string;
  choices: ShapeKind[];
  askByTrait: boolean;
  prompt: string;
  hint: string;
}

export interface OrderRound {
  numbers: number[]; // sorted ascending target
  shuffled: number[]; // shuffled starting stones
  prompt: string;
  hint: string;
}

export interface ParentGateChallenge {
  a: number;
  b: number;
  c: number;
  answer: number;
  choices: number[];
}

export interface CountingRound {
  target: number;
  poolCount: number;
  item: ItemKind;
  prompt: string;
}

export interface FingerQuizRound {
  target: number;
  choices: number[];
  prompt: string;
}

export interface MathEquationRound {
  operation: 'add' | 'sub';
  a: number;
  b: number;
  answer: number;
  item: ItemKind;
  choices: number[];
  story: string;
}

export interface PlacedSticker {
  id: string;
  x: number; // percentage 8..92
  y: number; // percentage 14..86
  rotation: number;
  scale: number;
}

export interface PlayerProgress {
  stars: number;
  bestStreak: number;
  currentStreak: number;
  completedByActivity: Record<ActivityId, number>;
  activityDifficulty: Record<ActivityId, ActivityDifficulty>;
  activityStreak: Record<ActivityId, number>;
  activityRetryStreak: Record<ActivityId, number>;
  unlockedStickerIds: string[];
  unlockedBadgeIds: string[];
  placedStickers: PlacedSticker[];
  customStickers: CustomStickerItem[];
  voiceEnabled: boolean;
  soundEnabled: boolean;
  musicEnabled: boolean;
  voiceStyle: VoiceStyle;
  theme: ThemeId;
}

export const PROGRESS_STORAGE_KEY = 'sunny_paws_math_progress_v1';

const ALL_ITEMS: ItemKind[] = [
  'apple',
  'carrot',
  'berry',
  'acorn',
  'starCookie',
  'daisy',
];

export type RngFn = () => number;

export function randomInt(
  min: number,
  max: number,
  rng: RngFn = Math.random
): number {
  const lo = Math.ceil(min);
  const hi = Math.floor(max);
  return Math.floor(rng() * (hi - lo + 1)) + lo;
}

export function pickOne<T>(arr: readonly T[], rng: RngFn = Math.random): T {
  return arr[Math.floor(rng() * arr.length) % arr.length];
}

export function shuffle<T>(arr: readonly T[], rng: RngFn = Math.random): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function buildAnswerChoices(
  answer: number,
  minVal: number,
  maxVal: number,
  count = 3,
  rng: RngFn = Math.random
): number[] {
  const set = new Set<number>([answer]);
  const offsets = shuffle([-2, -1, 1, 2, -3, 3], rng);
  for (const offset of offsets) {
    if (set.size >= count) break;
    const candidate = answer + offset;
    if (candidate >= minVal && candidate <= maxVal) {
      set.add(candidate);
    }
  }
  let fallback = minVal;
  while (set.size < count && fallback <= maxVal) {
    set.add(fallback);
    fallback += 1;
  }
  return shuffle(Array.from(set), rng);
}

export function numberWord(n: number): string {
  return NUMBER_WORDS[n] ?? String(n);
}

export function pluralizeItem(item: ItemKind, count: number): string {
  if (count === 1) {
    return item === 'starCookie'
      ? 'cookie'
      : item === 'daisy'
        ? 'flower'
        : item;
  }
  switch (item) {
    case 'berry':
      return 'berries';
    case 'starCookie':
      return 'cookies';
    case 'daisy':
      return 'flowers';
    default:
      return `${item}s`;
  }
}

export function generateCountingRound(
  difficulty: 'easy' | 'medium' = 'easy',
  previousTarget?: number,
  rng: RngFn = Math.random
): CountingRound {
  const maxTarget = difficulty === 'easy' ? 6 : 10;
  let target = randomInt(1, maxTarget, rng);
  if (previousTarget !== undefined && maxTarget > 1) {
    let tries = 0;
    while (target === previousTarget && tries < 6) {
      target = randomInt(1, maxTarget, rng);
      tries += 1;
    }
  }
  const extra = randomInt(2, 4, rng);
  const poolCount = Math.min(10, target + extra);
  const item = pickOne(ALL_ITEMS, rng);
  const label = pluralizeItem(item, target);
  return {
    target,
    poolCount,
    item,
    prompt: `Put ${target} ${label} in the basket!`,
  };
}

export function generateFingerQuizRound(
  previousTarget?: number,
  rng: RngFn = Math.random
): FingerQuizRound {
  let target = randomInt(1, 10, rng);
  if (previousTarget !== undefined) {
    let tries = 0;
    while (target === previousTarget && tries < 6) {
      target = randomInt(1, 10, rng);
      tries += 1;
    }
  }
  const choices = buildAnswerChoices(target, 1, 10, 3, rng);
  return {
    target,
    choices,
    prompt: `How many fingers are up?`,
  };
}

export function generateAdditionRound(
  difficulty: 'easy' | 'medium' = 'easy',
  previousKey?: string,
  rng: RngFn = Math.random
): MathEquationRound {
  const maxSum = difficulty === 'easy' ? 6 : 10;
  let a = randomInt(1, maxSum - 1, rng);
  let b = randomInt(1, maxSum - a, rng);
  if (previousKey) {
    let tries = 0;
    while (`${a}+${b}` === previousKey && tries < 8) {
      a = randomInt(1, maxSum - 1, rng);
      b = randomInt(1, maxSum - a, rng);
      tries += 1;
    }
  }
  const answer = a + b;
  const item = pickOne(ALL_ITEMS, rng);
  const choices = buildAnswerChoices(answer, 1, 10, 3, rng);
  const wordA = pluralizeItem(item, a);
  const wordB = pluralizeItem(item, b);
  return {
    operation: 'add',
    a,
    b,
    answer,
    item,
    choices,
    story: `Milo found ${a} ${wordA} and Pip brought ${b} ${wordB}. How many altogether?`,
  };
}

export function generateSubtractionRound(
  difficulty: 'easy' | 'medium' = 'easy',
  previousKey?: string,
  rng: RngFn = Math.random
): MathEquationRound {
  const maxStart = difficulty === 'easy' ? 6 : 10;
  let a = randomInt(2, maxStart, rng);
  let b = randomInt(1, a - 1, rng);
  if (previousKey) {
    let tries = 0;
    while (`${a}-${b}` === previousKey && tries < 8) {
      a = randomInt(2, maxStart, rng);
      b = randomInt(1, a - 1, rng);
      tries += 1;
    }
  }
  const answer = a - b;
  const item = pickOne(ALL_ITEMS, rng);
  const choices = buildAnswerChoices(answer, 0, maxStart - 1, 3, rng);
  const wordA = pluralizeItem(item, a);
  return {
    operation: 'sub',
    a,
    b,
    answer,
    item,
    choices,
    story: `Oliver had ${a} ${wordA}. ${b} flew away! How many are left?`,
  };
}

export function generateCompareRound(
  difficulty: 'easy' | 'medium' = 'easy',
  previousKey?: string,
  rng: RngFn = Math.random
): CompareRound {
  const maxVal = difficulty === 'easy' ? 6 : 10;
  let leftCount = randomInt(1, maxVal, rng);
  let rightCount = randomInt(1, maxVal, rng);
  let tries = 0;
  while (
    (leftCount === rightCount ||
      (previousKey && `${leftCount}v${rightCount}` === previousKey)) &&
    tries < 12
  ) {
    leftCount = randomInt(1, maxVal, rng);
    rightCount = randomInt(1, maxVal, rng);
    tries += 1;
  }
  if (leftCount === rightCount) {
    rightCount = leftCount < maxVal ? leftCount + 1 : leftCount - 1;
  }
  const mode: 'more' | 'fewer' = rng() < 0.5 ? 'more' : 'fewer';
  const leftItem = pickOne(ALL_ITEMS, rng);
  const rightItem = pickOne(
    ALL_ITEMS.filter((i) => i !== leftItem),
    rng
  );
  const answerSide: 'left' | 'right' =
    mode === 'more'
      ? leftCount > rightCount
        ? 'left'
        : 'right'
      : leftCount < rightCount
        ? 'left'
        : 'right';

  return {
    mode,
    leftCount,
    rightCount,
    leftItem,
    rightItem,
    answerSide,
    prompt:
      mode === 'more'
        ? 'Which plate has MORE treats?'
        : 'Which plate has FEWER treats?',
    hint: `Count the left plate: ${leftCount} ${pluralizeItem(leftItem, leftCount)}. Count the right plate: ${rightCount} ${pluralizeItem(rightItem, rightCount)}. Tap the plate with ${mode === 'more' ? 'more' : 'fewer'}!`,
  };
}

export function generatePatternRound(
  difficulty: 'easy' | 'medium' = 'easy',
  previousKey?: string,
  rng: RngFn = Math.random
): PatternRound {
  const rules: Array<'AB' | 'AAB' | 'ABB' | 'ABC'> =
    difficulty === 'easy' ? ['AB', 'AAB'] : ['AB', 'AAB', 'ABB', 'ABC'];
  const ruleName = pickOne(rules, rng);
  const picked = shuffle(ALL_ITEMS, rng);
  const a = picked[0];
  const b = picked[1];
  const c = picked[2];

  let full: ItemKind[] = [];
  if (ruleName === 'AB') {
    full = [a, b, a, b, a, b];
  } else if (ruleName === 'AAB') {
    full = [a, a, b, a, a, b];
  } else if (ruleName === 'ABB') {
    full = [a, b, b, a, b, b];
  } else {
    full = [a, b, c, a, b, c];
  }

  const key = `${ruleName}-${full.join(',')}`;
  if (previousKey && key === previousKey && difficulty === 'easy') {
    full = [b, a, b, a, b, a];
  }

  const sequence = full.slice(0, full.length - 1);
  const answer = full[full.length - 1];
  const poolSet = new Set<ItemKind>([answer]);
  for (const cand of shuffle(ALL_ITEMS, rng)) {
    if (poolSet.size >= 3) break;
    poolSet.add(cand);
  }
  const choices = shuffle(Array.from(poolSet), rng);
  const spoken = sequence.map((it) => pluralizeItem(it, 1)).join(', ');

  return {
    sequence,
    answer,
    choices,
    ruleName,
    prompt: 'What comes next in the pattern?',
    hint: `Say it with me: ${spoken}... what comes next?`,
  };
}

export function generateShapeRound(
  difficulty: 'easy' | 'medium' = 'easy',
  previousTarget?: ShapeKind,
  rng: RngFn = Math.random
): ShapeRound {
  const pool =
    difficulty === 'easy'
      ? SHAPES_CATALOG.slice(0, 5)
      : SHAPES_CATALOG;
  let targetDef = pickOne(pool, rng);
  let tries = 0;
  while (previousTarget && targetDef.kind === previousTarget && tries < 6) {
    targetDef = pickOne(pool, rng);
    tries += 1;
  }
  const choiceCount = difficulty === 'easy' ? 3 : 4;
  const others = shuffle(
    pool.filter((s) => s.kind !== targetDef.kind),
    rng
  ).slice(0, choiceCount - 1);
  const choices = shuffle(
    [targetDef.kind, ...others.map((o) => o.kind)],
    rng
  );
  const askByTrait = difficulty === 'medium' && rng() < 0.45;
  return {
    target: targetDef.kind,
    targetName: targetDef.name,
    choices,
    askByTrait,
    prompt: askByTrait
      ? `Which shape is this? ${targetDef.sidesHint}`
      : `Find the ${targetDef.name}!`,
    hint: `Look closely! ${targetDef.sidesHint} That is the ${targetDef.name}.`,
  };
}

export function generateOrderRound(
  difficulty: 'easy' | 'medium' = 'easy',
  previousKey?: string,
  rng: RngFn = Math.random
): OrderRound {
  const count = difficulty === 'easy' ? 3 : 4;
  const maxStart = difficulty === 'easy' ? 6 - count + 1 : 10 - count + 1;
  let start = randomInt(1, Math.max(1, maxStart), rng);
  let numbers: number[] = [];

  if (difficulty === 'medium' && rng() < 0.4) {
    // Pick 4 distinct sorted numbers from 1..10
    numbers = shuffle(
      Array.from({ length: 10 }, (_, i) => i + 1),
      rng
    )
      .slice(0, count)
      .sort((x, y) => x - y);
  } else {
    numbers = Array.from({ length: count }, (_, i) => start + i);
  }

  const key = numbers.join(',');
  if (previousKey && key === previousKey) {
    start = start < maxStart ? start + 1 : Math.max(1, start - 1);
    numbers = Array.from({ length: count }, (_, i) => start + i);
  }

  let shuffled = shuffle(numbers, rng);
  let guard = 0;
  while (shuffled.every((v, idx) => v === numbers[idx]) && guard < 8) {
    shuffled = shuffle(numbers, rng);
    guard += 1;
  }

  return {
    numbers,
    shuffled,
    prompt: 'Tap the numbers from smallest to biggest!',
    hint: `Start with the smallest number, ${numbers[0]}, and count up!`,
  };
}

export function generateParentGate(rng: RngFn = Math.random): ParentGateChallenge {
  const a = randomInt(6, 12, rng);
  const b = randomInt(4, 9, rng);
  const c = randomInt(3, 9, rng);
  const answer = a + b + c;
  const choices = buildAnswerChoices(answer, answer - 6, answer + 6, 4, rng);
  return { a, b, c, answer, choices };
}

export function formatClockDigital(hour: number, minute: number): string {
  const h = ((Math.floor(hour) - 1 + 12) % 12) + 1;
  const m = String(Math.max(0, Math.min(59, Math.floor(minute)))).padStart(2, '0');
  return `${h}:${m}`;
}

export function formatClockSpeech(hour: number, minute: number): string {
  const h = ((Math.floor(hour) - 1 + 12) % 12) + 1;
  const nextH = (h % 12) + 1;
  if (minute === 0) return `${h} o'clock`;
  if (minute === 30) return `half past ${h}`;
  if (minute === 15) return `quarter past ${h}`;
  if (minute === 45) return `quarter to ${nextH}`;
  return `${h} ${minute}`;
}

export function generateTracingRound(
  difficulty: ActivityDifficulty = 'easy',
  previousTarget?: number,
  rng: RngFn = Math.random
): TracingRound {
  const maxDigit = difficulty === 'easy' ? 5 : 10;
  let target = randomInt(1, maxDigit, rng);
  let tries = 0;
  while (previousTarget !== undefined && target === previousTarget && tries < 8) {
    target = randomInt(1, maxDigit, rng);
    tries += 1;
  }
  return {
    target,
    prompt: `Trace the number ${target}!`,
    hint: `Start at the glowing star and follow the dots to draw ${target}!`,
  };
}

export function buildClockHint(hour: number, minute: number): string {
  const h = ((Math.floor(hour) - 1 + 12) % 12) + 1;
  const m = Math.max(0, Math.min(59, Math.floor(minute)));
  const spoken = formatClockSpeech(h, m);
  if (m === 0) {
    return `The long minute hand points up to 12, and the short hour hand points to ${h}. That means ${spoken}!`;
  }
  if (m === 30) {
    return `The long hand points straight down to 6, and the short hand is past ${h}. That means ${spoken}!`;
  }
  if (m === 15 || m === 45) {
    return `Look at the short hour hand near ${h} and the long minute hand at ${m === 15 ? 3 : 9}. That is ${spoken}!`;
  }
  return `Look at the short hour hand near ${h} and the long minute hand at ${m} minutes. That means ${spoken}!`;
}

export type ClockHintHand = 'hour' | 'minute' | 'both' | null;

export function getClockHintActiveHand(
  minute: number,
  progress: number,
  isActive: boolean
): ClockHintHand {
  if (!isActive || !Number.isFinite(progress) || progress < 0 || progress >= 1) {
    return null;
  }
  const m = ((Math.floor(minute) % 60) + 60) % 60;
  if (m === 0) {
    if (progress < 0.4) return 'minute';
    if (progress < 0.77) return 'hour';
    return 'both';
  }
  if (m === 30) {
    if (progress < 0.43) return 'minute';
    if (progress < 0.76) return 'hour';
    return 'both';
  }
  if (progress < 0.39) return 'hour';
  if (progress < 0.73) return 'minute';
  return 'both';
}

export function estimateClockHintDurationMs(hintText: string): number {
  return Math.max(6800, Math.min(9600, Math.round(hintText.length * 88)));
}

export function estimateHintDurationMs(hintText: string): number {
  const len = Math.max(12, hintText.trim().length);
  return Math.max(2600, Math.min(9600, Math.round(len * 84)));
}

export function getHintPhaseIndex(
  progress: number,
  phaseCount: number,
  isActive: boolean
): number | null {
  if (!isActive || phaseCount <= 0 || !Number.isFinite(progress) || progress < 0 || progress >= 1) {
    return null;
  }
  return Math.min(phaseCount - 1, Math.floor(progress * phaseCount));
}

export function getHintPhaseByWeights(
  progress: number,
  weights: readonly number[],
  isActive: boolean
): number | null {
  if (!isActive || weights.length === 0 || !Number.isFinite(progress) || progress < 0 || progress >= 1) {
    return null;
  }
  const total = weights.reduce((acc, w) => acc + Math.max(0, w), 0);
  if (total <= 0) return null;
  const target = progress * total;
  let running = 0;
  for (let i = 0; i < weights.length; i++) {
    running += Math.max(0, weights[i]);
    if (target < running) return i;
  }
  return weights.length - 1;
}

export function generateClockRound(
  difficulty: ActivityDifficulty = 'easy',
  previousKey?: string,
  rng: RngFn = Math.random
): ClockRound {
  const minutePool =
    difficulty === 'easy' ? [0] : [0, 30, 30, 15, 45];
  let hour = randomInt(1, 12, rng);
  let minute = pickOne(minutePool, rng);
  let tries = 0;
  while (previousKey && `${hour}:${minute}` === previousKey && tries < 10) {
    hour = randomInt(1, 12, rng);
    minute = pickOne(minutePool, rng);
    tries += 1;
  }

  const targetChoice: ClockChoice = {
    hour,
    minute,
    label: formatClockDigital(hour, minute),
    spoken: formatClockSpeech(hour, minute),
  };

  const map = new Map<string, ClockChoice>([[targetChoice.label, targetChoice]]);
  let guard = 0;
  while (map.size < 3 && guard < 40) {
    guard += 1;
    const altHour = randomInt(1, 12, rng);
    const altMin =
      difficulty === 'easy'
        ? 0
        : rng() < 0.5
          ? minute === 0
            ? 30
            : 0
          : pickOne([0, 30, 15, 45], rng);
    const label = formatClockDigital(altHour, altMin);
    if (!map.has(label)) {
      map.set(label, {
        hour: altHour,
        minute: altMin,
        label,
        spoken: formatClockSpeech(altHour, altMin),
      });
    }
  }

  const choices = shuffle(Array.from(map.values()), rng);
  const hint = buildClockHint(hour, minute);

  return {
    hour,
    minute,
    choices,
    prompt: 'What time does the Sunny Clock show?',
    hint,
  };
}

function emptyActivityNumberRecord(): Record<ActivityId, number> {
  return {
    counting: 0,
    fingers: 0,
    addition: 0,
    subtraction: 0,
    compare: 0,
    patterns: 0,
    shapes: 0,
    order: 0,
    tracing: 0,
    clock: 0,
  };
}

function defaultActivityDifficultyRecord(): Record<ActivityId, ActivityDifficulty> {
  return {
    counting: 'easy',
    fingers: 'easy',
    addition: 'easy',
    subtraction: 'easy',
    compare: 'easy',
    patterns: 'easy',
    shapes: 'easy',
    order: 'easy',
    tracing: 'easy',
    clock: 'easy',
  };
}

export function createInitialProgress(): PlayerProgress {
  return {
    stars: 0,
    bestStreak: 0,
    currentStreak: 0,
    completedByActivity: emptyActivityNumberRecord(),
    activityDifficulty: defaultActivityDifficultyRecord(),
    activityStreak: emptyActivityNumberRecord(),
    activityRetryStreak: emptyActivityNumberRecord(),
    unlockedStickerIds: ['st-apple'],
    unlockedBadgeIds: [],
    placedStickers: [
      { id: 'st-apple', x: 26, y: 66, rotation: -8, scale: 1 },
    ],
    customStickers: [],
    voiceEnabled: true,
    soundEnabled: true,
    musicEnabled: true,
    voiceStyle: 'sunny',
    theme: 'boy',
  };
}

export function computeUnlockedStickers(
  stars: number,
  existing: readonly string[]
): string[] {
  const next = new Set(existing);
  for (const sticker of STICKERS) {
    if (stars >= sticker.unlockStars) {
      next.add(sticker.id);
    }
  }
  return Array.from(next);
}

export function computeUnlockedBadges(
  progress: PlayerProgress
): string[] {
  const next = new Set(progress.unlockedBadgeIds);
  for (const badge of BADGES) {
    if (badge.kind === 'total' && progress.stars >= badge.goal) {
      next.add(badge.id);
    } else if (
      badge.kind === 'streak' &&
      progress.bestStreak >= badge.goal
    ) {
      next.add(badge.id);
    } else if (
      badge.kind !== 'total' &&
      badge.kind !== 'streak' &&
      progress.completedByActivity[badge.kind] >= badge.goal
    ) {
      next.add(badge.id);
    }
  }
  return Array.from(next);
}

export interface RewardOutcome {
  progress: PlayerProgress;
  newStickerIds: string[];
  newBadgeIds: string[];
  leveledUp: boolean;
  newDifficulty: ActivityDifficulty;
}

export function setActivityDifficulty(
  current: PlayerProgress,
  activity: ActivityId,
  difficulty: ActivityDifficulty
): PlayerProgress {
  return {
    ...current,
    activityDifficulty: {
      ...current.activityDifficulty,
      [activity]: difficulty,
    },
    activityStreak: {
      ...current.activityStreak,
      [activity]: 0,
    },
    activityRetryStreak: {
      ...current.activityRetryStreak,
      [activity]: 0,
    },
  };
}

export function recordCorrectAnswer(
  current: PlayerProgress,
  activity: ActivityId,
  starsAwarded = 1
): RewardOutcome {
  const stars = current.stars + starsAwarded;
  const currentStreak = current.currentStreak + 1;
  const bestStreak = Math.max(current.bestStreak, currentStreak);
  const completedByActivity = {
    ...current.completedByActivity,
    [activity]: (current.completedByActivity[activity] ?? 0) + 1,
  };

  const prevDiff: ActivityDifficulty = current.activityDifficulty[activity] ?? 'easy';
  const nextActivityStreak = (current.activityStreak[activity] ?? 0) + 1;
  let newDifficulty: ActivityDifficulty = prevDiff;
  let leveledUp = false;
  let storedStreak = nextActivityStreak;

  if (prevDiff === 'easy' && nextActivityStreak >= LEVEL_UP_STREAK) {
    newDifficulty = 'medium';
    leveledUp = true;
    storedStreak = 0;
  }

  const unlockedStickerIds = computeUnlockedStickers(
    stars,
    current.unlockedStickerIds
  );
  const newStickerIds = unlockedStickerIds.filter(
    (id) => !current.unlockedStickerIds.includes(id)
  );

  const tentative: PlayerProgress = {
    ...current,
    stars,
    currentStreak,
    bestStreak,
    completedByActivity,
    activityDifficulty: {
      ...current.activityDifficulty,
      [activity]: newDifficulty,
    },
    activityStreak: {
      ...current.activityStreak,
      [activity]: storedStreak,
    },
    activityRetryStreak: {
      ...current.activityRetryStreak,
      [activity]: 0,
    },
    unlockedStickerIds,
  };

  const unlockedBadgeIds = computeUnlockedBadges(tentative);
  const newBadgeIds = unlockedBadgeIds.filter(
    (id) => !current.unlockedBadgeIds.includes(id)
  );

  return {
    progress: {
      ...tentative,
      unlockedBadgeIds,
    },
    newStickerIds,
    newBadgeIds,
    leveledUp,
    newDifficulty,
  };
}

export function recordGentleRetry(
  current: PlayerProgress,
  activity?: ActivityId
): PlayerProgress {
  if (!activity) {
    return {
      ...current,
      currentStreak: 0,
    };
  }
  const prevDiff: ActivityDifficulty = current.activityDifficulty[activity] ?? 'easy';
  const nextRetries = (current.activityRetryStreak[activity] ?? 0) + 1;
  const shouldStepDown = prevDiff === 'medium' && nextRetries >= LEVEL_DOWN_RETRIES;
  return {
    ...current,
    currentStreak: 0,
    activityDifficulty: {
      ...current.activityDifficulty,
      [activity]: shouldStepDown ? 'easy' : prevDiff,
    },
    activityStreak: {
      ...current.activityStreak,
      [activity]: 0,
    },
    activityRetryStreak: {
      ...current.activityRetryStreak,
      [activity]: shouldStepDown ? 0 : nextRetries,
    },
  };
}

export function nextStickerToUnlock(stars: number) {
  return STICKERS.find((s) => s.unlockStars > stars) ?? null;
}

export function clampPercent(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function toggleStickerPlacement(
  current: PlayerProgress,
  stickerId: string,
  rng: RngFn = Math.random
): PlayerProgress {
  const isBuiltInUnlocked = current.unlockedStickerIds.includes(stickerId);
  const isExtraSticker = EXTRA_STICKERS.some((s) => s.id === stickerId);
  const isCustomSticker = current.customStickers.some((s) => s.id === stickerId);
  if (!isBuiltInUnlocked && !isExtraSticker && !isCustomSticker) {
    return current;
  }
  const exists = current.placedStickers.some((p) => p.id === stickerId);
  if (exists) {
    return {
      ...current,
      placedStickers: current.placedStickers.filter((p) => p.id !== stickerId),
    };
  }
  return {
    ...current,
    placedStickers: [
      ...current.placedStickers,
      {
        id: stickerId,
        x: randomInt(18, 82, rng),
        y: randomInt(26, 76, rng),
        rotation: randomInt(-14, 14, rng),
        scale: 1,
      },
    ],
  };
}

export function addCustomSticker(
  current: PlayerProgress,
  sticker: CustomStickerItem,
  rng: RngFn = Math.random
): PlayerProgress {
  const trimmedName = sticker.name.replace(/\s+/g, ' ').trim().slice(0, 18) || 'My Selfie!';
  const normalized: CustomStickerItem = {
    ...sticker,
    name: trimmedName,
  };
  const nextCustom = [
    normalized,
    ...current.customStickers.filter((s) => s.id !== normalized.id),
  ].slice(0, MAX_CUSTOM_STICKERS);

  const keptIds = new Set(nextCustom.map((s) => s.id));
  const cleanedPlaced = current.placedStickers.filter(
    (p) => !p.id.startsWith('custom-') || keptIds.has(p.id)
  );

  return {
    ...current,
    customStickers: nextCustom,
    placedStickers: [
      ...cleanedPlaced.filter((p) => p.id !== normalized.id),
      {
        id: normalized.id,
        x: randomInt(26, 74, rng),
        y: randomInt(30, 72, rng),
        rotation: randomInt(-8, 8, rng),
        scale: 1.05,
      },
    ],
  };
}

export function deleteCustomSticker(
  current: PlayerProgress,
  stickerId: string
): PlayerProgress {
  return {
    ...current,
    customStickers: current.customStickers.filter((s) => s.id !== stickerId),
    placedStickers: current.placedStickers.filter((p) => p.id !== stickerId),
  };
}

export function movePlacedSticker(
  current: PlayerProgress,
  stickerId: string,
  xPercent: number,
  yPercent: number
): PlayerProgress {
  return {
    ...current,
    placedStickers: current.placedStickers.map((p) =>
      p.id === stickerId
        ? {
            ...p,
            x: clampPercent(xPercent, 8, 92),
            y: clampPercent(yPercent, 14, 86),
          }
        : p
    ),
  };
}

export function parseStoredProgress(raw: string | null): PlayerProgress {
  const fallback = createInitialProgress();
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw) as Partial<PlayerProgress>;
    if (typeof parsed !== 'object' || parsed === null) return fallback;
    const stars =
      typeof parsed.stars === 'number' && Number.isFinite(parsed.stars) && parsed.stars >= 0
        ? Math.floor(parsed.stars)
        : 0;
    const completedByActivity: Record<ActivityId, number> = {
      counting: Number(parsed.completedByActivity?.counting) || 0,
      fingers: Number(parsed.completedByActivity?.fingers) || 0,
      addition: Number(parsed.completedByActivity?.addition) || 0,
      subtraction: Number(parsed.completedByActivity?.subtraction) || 0,
      compare: Number(parsed.completedByActivity?.compare) || 0,
      patterns: Number(parsed.completedByActivity?.patterns) || 0,
      shapes: Number(parsed.completedByActivity?.shapes) || 0,
      order: Number(parsed.completedByActivity?.order) || 0,
      tracing: Number(parsed.completedByActivity?.tracing) || 0,
      clock: Number(parsed.completedByActivity?.clock) || 0,
    };
    const activityDifficulty: Record<ActivityId, ActivityDifficulty> =
      defaultActivityDifficultyRecord();
    const activityStreak: Record<ActivityId, number> = emptyActivityNumberRecord();
    const activityRetryStreak: Record<ActivityId, number> = emptyActivityNumberRecord();
    (Object.keys(activityDifficulty) as ActivityId[]).forEach((act) => {
      const savedDiff = parsed.activityDifficulty?.[act];
      activityDifficulty[act] = savedDiff === 'medium' ? 'medium' : 'easy';
      activityStreak[act] = Math.max(0, Number(parsed.activityStreak?.[act]) || 0);
      activityRetryStreak[act] = Math.max(0, Number(parsed.activityRetryStreak?.[act]) || 0);
    });
    const unlockedStickerIds = computeUnlockedStickers(
      stars,
      Array.isArray(parsed.unlockedStickerIds)
        ? parsed.unlockedStickerIds.filter((x): x is string => typeof x === 'string')
        : ['st-apple']
    );
    const merged: PlayerProgress = {
      stars,
      bestStreak: Number(parsed.bestStreak) || 0,
      currentStreak: Number(parsed.currentStreak) || 0,
      completedByActivity,
      activityDifficulty,
      activityStreak,
      activityRetryStreak,
      unlockedStickerIds,
      unlockedBadgeIds: Array.isArray(parsed.unlockedBadgeIds)
        ? parsed.unlockedBadgeIds.filter((x): x is string => typeof x === 'string')
        : [],
      placedStickers: Array.isArray(parsed.placedStickers)
        ? parsed.placedStickers.filter(
            (p): p is PlacedSticker =>
              typeof p === 'object' &&
              p !== null &&
              typeof p.id === 'string' &&
              typeof p.x === 'number' &&
              typeof p.y === 'number'
          )
        : fallback.placedStickers,
      customStickers: Array.isArray(parsed.customStickers)
        ? parsed.customStickers
            .filter(
              (c): c is CustomStickerItem =>
                typeof c === 'object' &&
                c !== null &&
                typeof c.id === 'string' &&
                typeof c.name === 'string' &&
                typeof c.dataUrl === 'string' &&
                c.dataUrl.startsWith('data:image/')
            )
            .slice(0, MAX_CUSTOM_STICKERS)
        : [],
      voiceEnabled:
        typeof parsed.voiceEnabled === 'boolean' ? parsed.voiceEnabled : true,
      soundEnabled:
        typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
      musicEnabled:
        typeof parsed.musicEnabled === 'boolean' ? parsed.musicEnabled : true,
      voiceStyle:
        parsed.voiceStyle === 'playful' ||
        parsed.voiceStyle === 'cozy' ||
        parsed.voiceStyle === 'sunny'
          ? parsed.voiceStyle
          : 'sunny',
      theme: parsed.theme === 'girl' ? 'girl' : 'boy',
    };
    merged.unlockedBadgeIds = computeUnlockedBadges(merged);
    return merged;
  } catch {
    return fallback;
  }
}

export function loadProgress(): PlayerProgress {
  if (typeof window === 'undefined') return createInitialProgress();
  try {
    return parseStoredProgress(window.localStorage.getItem(PROGRESS_STORAGE_KEY));
  } catch {
    return createInitialProgress();
  }
}

export function saveProgress(progress: PlayerProgress): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors
  }
}
