import { ITEM_LABELS, type ItemKind, NUMBER_WORDS } from './catalog';
import type { CompareRound } from './mathLogic';

export interface VoiceSequenceItem {
  clipId: string;
  fallbackText?: string;
}

const ALL_ITEMS: ItemKind[] = ['apple', 'carrot', 'berry', 'acorn', 'starCookie', 'daisy'];

export const HINT_STITCH_CLIP_IDS: string[] = [
  'hint_pattern_intro',
  'hint_pattern_outro',
  'hint_compare_left',
  'hint_compare_right',
  'hint_compare_tap_more',
  'hint_compare_tap_fewer',
  'hint_add_first',
  'hint_add_then',
  'hint_add_more_fingers',
  'hint_sub_start',
  'hint_sub_faded_out',
  'hint_sub_count_left',
  'hint_basket_have',
  'hint_basket_inside',
  'hint_basket_add',
  'hint_basket_to_reach',
  'hint_basket_take_out',
  'hint_basket_take_out_end',
  'hint_basket_tap_check',
];

/**
 * Shared compact vocabulary preloaded when entering random/state-based hint games:
 * numbers 0..10, singular/plural item nouns, and short reusable hint bridge phrases.
 */
export const HINT_VOCABULARY_CLIP_IDS: string[] = [
  ...Array.from({ length: 11 }, (_, n) => `num_${n}`),
  ...ALL_ITEMS.map((k) => `item_${k}`),
  ...ALL_ITEMS.map((k) => `items_${k}`),
  ...HINT_STITCH_CLIP_IDS,
];

function numClip(n: number): VoiceSequenceItem {
  const clamped = Math.max(0, Math.min(10, Math.round(n)));
  return {
    clipId: `num_${clamped}`,
    fallbackText: NUMBER_WORDS[clamped] ?? String(clamped),
  };
}

function itemClip(item: ItemKind, count = 1): VoiceSequenceItem {
  if (count === 1) {
    return {
      clipId: `item_${item}`,
      fallbackText: ITEM_LABELS[item].singular,
    };
  }
  return {
    clipId: `items_${item}`,
    fallbackText: ITEM_LABELS[item].plural,
  };
}

/**
 * Pattern Match:
 * [0] hint_pattern_intro -> [1..N] item_<kind> -> [N+1] hint_pattern_outro
 * Highlight index maps directly to the spoken item (0-based tile idx = itemIndex - 1).
 */
export function buildPatternHintSequence(sequence: readonly ItemKind[]): VoiceSequenceItem[] {
  return [
    { clipId: 'hint_pattern_intro', fallbackText: 'Say it with me:' },
    ...sequence.map((item) => itemClip(item, 1)),
    { clipId: 'hint_pattern_outro', fallbackText: 'what comes next?' },
  ];
}

/**
 * More or Fewer:
 * [0] hint_compare_left, [1] num_<L>, [2] item(s)_<leftItem>,
 * [3] hint_compare_right, [4] num_<R>, [5] item(s)_<rightItem>,
 * [6] hint_compare_tap_more | hint_compare_tap_fewer
 */
export function buildCompareHintSequence(round: CompareRound): VoiceSequenceItem[] {
  return [
    { clipId: 'hint_compare_left', fallbackText: 'Count the left plate:' },
    numClip(round.leftCount),
    itemClip(round.leftItem, round.leftCount),
    { clipId: 'hint_compare_right', fallbackText: 'Now count the right plate:' },
    numClip(round.rightCount),
    itemClip(round.rightItem, round.rightCount),
    round.mode === 'more'
      ? { clipId: 'hint_compare_tap_more', fallbackText: 'Tap the plate with more!' }
      : { clipId: 'hint_compare_tap_fewer', fallbackText: 'Tap the plate with fewer!' },
  ];
}

/**
 * Add Together:
 * [0] hint_add_first, [1] num_<a>, [2] hint_add_then, [3] num_<b>, [4] hint_add_more_fingers
 *
 * Take Away:
 * [0] hint_sub_start, [1] num_<a>, [2] num_<b>, [3] hint_sub_faded_out, [4] hint_sub_count_left
 */
export function buildMathHintSequence(
  operation: 'add' | 'sub',
  a: number,
  b: number
): VoiceSequenceItem[] {
  if (operation === 'add') {
    return [
      { clipId: 'hint_add_first', fallbackText: 'Count the first group:' },
      numClip(a),
      { clipId: 'hint_add_then', fallbackText: 'Now count' },
      numClip(b),
      { clipId: 'hint_add_more_fingers', fallbackText: 'more on your fingers!' },
    ];
  }
  return [
    { clipId: 'hint_sub_start', fallbackText: 'Start with' },
    numClip(a),
    numClip(b),
    { clipId: 'hint_sub_faded_out', fallbackText: 'are faded out.' },
    { clipId: 'hint_sub_count_left', fallbackText: 'Count the bright ones left!' },
  ];
}

/**
 * Stitched pre-saved voice narration for Add Together & Take Away puzzle stories
 * so every puzzle round speaks with the app voice offline without Web Speech fallback.
 */
export function buildMathStorySequence(
  operation: 'add' | 'sub',
  a: number,
  b: number,
  item: ItemKind
): VoiceSequenceItem[] {
  if (operation === 'add') {
    return [
      { clipId: 'hint_add_first', fallbackText: 'Count the first group:' },
      numClip(a),
      itemClip(item, a),
      { clipId: 'hint_add_then', fallbackText: 'Now count' },
      numClip(b),
      itemClip(item, b),
      { clipId: 'hint_add_more_fingers', fallbackText: 'more on your fingers!' },
    ];
  }
  return [
    { clipId: 'hint_sub_start', fallbackText: 'Start with' },
    numClip(a),
    itemClip(item, a),
    numClip(b),
    { clipId: 'hint_sub_faded_out', fallbackText: 'are faded out.' },
    { clipId: 'hint_sub_count_left', fallbackText: 'Count the bright ones left!' },
  ];
}

/**
 * Basket Count (state-based on current items inside the basket):
 * - check (diff === 0): [0] have, [1] target, [2] tap_check
 * - add (diff > 0): [0] have, [1] count, [2] inside, [3] add, [4] diff, [5] item(s), [6] to_reach, [7] target
 * - remove (diff < 0): [0] have, [1] count, [2] inside, [3] tap, [4] takeOut, [5] item(s), [6] take_out_end
 */
export function buildBasketHintSequence(
  countInBasket: number,
  target: number,
  item: ItemKind
): { mode: 'add' | 'remove' | 'check'; items: VoiceSequenceItem[] } {
  const diff = target - countInBasket;
  if (diff === 0) {
    return {
      mode: 'check',
      items: [
        { clipId: 'hint_basket_have', fallbackText: 'You have' },
        numClip(target),
        { clipId: 'hint_basket_tap_check', fallbackText: 'Now tap the green Check Basket button!' },
      ],
    };
  }
  if (diff > 0) {
    return {
      mode: 'add',
      items: [
        { clipId: 'hint_basket_have', fallbackText: 'You have' },
        numClip(countInBasket),
        { clipId: 'hint_basket_inside', fallbackText: 'inside the basket.' },
        { clipId: 'hint_basket_add', fallbackText: 'Add' },
        numClip(diff),
        itemClip(item, diff),
        { clipId: 'hint_basket_to_reach', fallbackText: 'more to reach' },
        numClip(target),
      ],
    };
  }
  const takeOut = Math.abs(diff);
  return {
    mode: 'remove',
    items: [
      { clipId: 'hint_basket_have', fallbackText: 'You have' },
      numClip(countInBasket),
      { clipId: 'hint_basket_inside', fallbackText: 'inside the basket.' },
      { clipId: 'hint_basket_take_out', fallbackText: 'Tap' },
      numClip(takeOut),
      itemClip(item, takeOut),
      { clipId: 'hint_basket_take_out_end', fallbackText: 'to take them out!' },
    ],
  };
}
