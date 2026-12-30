import {
  type ActivityId,
  EXTRA_STICKERS,
  ITEM_LABELS,
  type ItemKind,
  NUMBER_WORDS,
  SHAPES_CATALOG,
  STICKERS,
  type VoiceStyle,
} from './catalog';
import { getAllFriendStories } from './friendStories';
import { NUMBER_TRACE_PATHS } from './tracingPaths';

export interface VoiceClipEntry {
  id: string;
  text: string;
  voiceStyle: VoiceStyle;
  file: string; // root-relative URL served from /public
  /** If true, this clip is safe as a warm fallback across voice presets when live TTS is unavailable. */
  sharedFallback?: boolean;
}

export type VoiceClipCategory =
  | 'Numbers'
  | 'Game Guides'
  | 'Feedback & Transitions'
  | 'UI & Sticker Book'
  | 'Friend Stories'
  | 'Basket Count'
  | 'Finger Fun'
  | 'More or Fewer'
  | 'Add Together'
  | 'Take Away'
  | 'Patterns'
  | 'Shape Match'
  | 'Number Order'
  | 'Number Trace'
  | 'Sunny Clock'
  | 'Voice Samples';

export interface MissingVoiceSpec {
  id: string;
  filename: string;
  text: string;
  voiceStyle: VoiceStyle;
  category: VoiceClipCategory;
}

const ALL_ITEM_KINDS: ItemKind[] = [
  'apple',
  'carrot',
  'berry',
  'acorn',
  'starCookie',
  'daisy',
];

function formatClockSpeechText(hour: number, minute: number): string {
  const h = ((hour - 1 + 12) % 12) + 1;
  const nextH = (h % 12) + 1;
  if (minute === 0) return `${h} o'clock`;
  if (minute === 30) return `half past ${h}`;
  if (minute === 15) return `quarter past ${h}`;
  return `quarter to ${nextH}`;
}

function buildBasketCountClips(): VoiceClipEntry[] {
  const out: VoiceClipEntry[] = [];
  for (let count = 1; count <= 10; count++) {
    for (const item of ALL_ITEM_KINDS) {
      const label = count === 1 ? ITEM_LABELS[item].singular : ITEM_LABELS[item].plural;
      const id = `count_${count}_${item}`;
      out.push({
        id,
        text: `Put ${count} ${label} in the basket!`,
        voiceStyle: 'sunny',
        file: `/audio/voices/${id}.mp3`,
        sharedFallback: true,
      });
    }
  }
  return out;
}

function buildFingerClips(): VoiceClipEntry[] {
  const out: VoiceClipEntry[] = [
    {
      id: 'finger_explore_prompt',
      text: 'Tap any finger or pick a number to count with Barnaby!',
      voiceStyle: 'sunny',
      file: '/audio/voices/finger_explore_prompt.mp3',
      sharedFallback: true,
    },
    {
      id: 'finger_quiz_prompt',
      text: 'How many fingers are up?',
      voiceStyle: 'sunny',
      file: '/audio/voices/finger_quiz_prompt.mp3',
      sharedFallback: true,
    },
    {
      id: 'finger_zero_up',
      text: 'Zero fingers up!',
      voiceStyle: 'sunny',
      file: '/audio/voices/finger_zero_up.mp3',
      sharedFallback: true,
    },
    {
      id: 'finger_retry_hint',
      text: 'Count the numbered fingers together!',
      voiceStyle: 'sunny',
      file: '/audio/voices/finger_retry_hint.mp3',
      sharedFallback: true,
    },
  ];
  for (let n = 0; n <= 10; n++) {
    const id = `finger_up_${n}`;
    out.push({
      id,
      text: n === 1 ? 'One finger is up!' : `${NUMBER_WORDS[n]} fingers are up!`,
      voiceStyle: 'sunny',
      file: `/audio/voices/${id}.mp3`,
      sharedFallback: true,
    });
  }
  for (let n = 1; n <= 10; n++) {
    const id = `finger_hint_${n}`;
    out.push({
      id,
      text: `Count the yellow numbers above each raised finger from 1 up to ${n}!`,
      voiceStyle: 'sunny',
      file: `/audio/voices/${id}.mp3`,
      sharedFallback: true,
    });
  }
  return out;
}

function buildCompareClips(): VoiceClipEntry[] {
  return [
    {
      id: 'prompt_compare_more',
      text: 'Which plate has MORE treats?',
      voiceStyle: 'sunny',
      file: '/audio/voices/prompt_compare_more.mp3',
      sharedFallback: true,
    },
    {
      id: 'prompt_compare_fewer',
      text: 'Which plate has FEWER treats?',
      voiceStyle: 'sunny',
      file: '/audio/voices/prompt_compare_fewer.mp3',
      sharedFallback: true,
    },
  ];
}

function buildPatternClips(): VoiceClipEntry[] {
  return [
    {
      id: 'prompt_patterns',
      text: 'What comes next in the pattern?',
      voiceStyle: 'sunny',
      file: '/audio/voices/prompt_patterns.mp3',
      sharedFallback: true,
    },
    ...ALL_ITEM_KINDS.map((kind) => {
      const id = `item_${kind}`;
      return {
        id,
        text: ITEM_LABELS[kind].singular,
        voiceStyle: 'sunny' as VoiceStyle,
        file: `/audio/voices/${id}.mp3`,
        sharedFallback: true,
      };
    }),
    ...ALL_ITEM_KINDS.map((kind) => {
      const id = `items_${kind}`;
      return {
        id,
        text: ITEM_LABELS[kind].plural,
        voiceStyle: 'sunny' as VoiceStyle,
        file: `/audio/voices/${id}.mp3`,
        sharedFallback: true,
      };
    }),
  ];
}

/** Short reusable phrase building blocks stitched around numbers and item names for offline dynamic hints. */
function buildHintStitchClips(): VoiceClipEntry[] {
  const entries: Array<[string, string]> = [
    // Patterns (2)
    ['hint_pattern_intro', 'Say it with me:'],
    ['hint_pattern_outro', 'what comes next?'],
    // More or Fewer (4)
    ['hint_compare_left', 'Count the left plate:'],
    ['hint_compare_right', 'Now count the right plate:'],
    ['hint_compare_tap_more', 'Tap the plate with more!'],
    ['hint_compare_tap_fewer', 'Tap the plate with fewer!'],
    // Add Together (3)
    ['hint_add_first', 'Count the first group:'],
    ['hint_add_then', 'Now count'],
    ['hint_add_more_fingers', 'more on your fingers!'],
    // Take Away (3)
    ['hint_sub_start', 'Start with'],
    ['hint_sub_faded_out', 'are faded out.'],
    ['hint_sub_count_left', 'Count the bright ones left!'],
    // Basket Count (7)
    ['hint_basket_have', 'You have'],
    ['hint_basket_inside', 'inside the basket.'],
    ['hint_basket_add', 'Add'],
    ['hint_basket_to_reach', 'more to reach'],
    ['hint_basket_take_out', 'Tap'],
    ['hint_basket_take_out_end', 'to take them out!'],
    ['hint_basket_tap_check', 'Now tap the green Check Basket button!'],
  ];

  return entries.map(([id, text]) => ({
    id,
    text,
    voiceStyle: 'sunny' as VoiceStyle,
    file: `/audio/voices/${id}.mp3`,
    sharedFallback: true,
  }));
}

function buildShapeClips(): VoiceClipEntry[] {
  const out: VoiceClipEntry[] = [];
  for (const s of SHAPES_CATALOG) {
    out.push(
      {
        id: `shape_find_${s.kind}`,
        text: `Find the ${s.name}!`,
        voiceStyle: 'sunny',
        file: `/audio/voices/shape_find_${s.kind}.mp3`,
        sharedFallback: true,
      },
      {
        id: `shape_trait_${s.kind}`,
        text: `Which shape is this? ${s.sidesHint}`,
        voiceStyle: 'sunny',
        file: `/audio/voices/shape_trait_${s.kind}.mp3`,
        sharedFallback: true,
      },
      {
        id: `shape_hint_${s.kind}`,
        text: `Look closely! ${s.sidesHint} That is the ${s.name}.`,
        voiceStyle: 'sunny',
        file: `/audio/voices/shape_hint_${s.kind}.mp3`,
        sharedFallback: true,
      },
      {
        id: `shape_wrong_${s.kind}`,
        text: `That is ${s.name === 'Oval' ? 'an' : 'a'} ${s.name}.`,
        voiceStyle: 'sunny',
        file: `/audio/voices/shape_wrong_${s.kind}.mp3`,
        sharedFallback: true,
      }
    );
  }
  return out;
}

function buildOrderClips(): VoiceClipEntry[] {
  const out: VoiceClipEntry[] = [
    {
      id: 'prompt_order',
      text: 'Tap the numbers from smallest to biggest!',
      voiceStyle: 'sunny',
      file: '/audio/voices/prompt_order.mp3',
      sharedFallback: true,
    },
  ];
  for (let n = 1; n <= 10; n++) {
    out.push({
      id: `order_retry_${n}`,
      text: `Look for the smallest number left: ${n}!`,
      voiceStyle: 'sunny',
      file: `/audio/voices/order_retry_${n}.mp3`,
      sharedFallback: true,
    });
  }
  for (let n = 1; n <= 10; n++) {
    out.push({
      id: `order_hint_${n}`,
      text: `Next smallest number is ${n}!`,
      voiceStyle: 'sunny',
      file: `/audio/voices/order_hint_${n}.mp3`,
      sharedFallback: true,
    });
  }
  return out;
}

function buildTracingClips(): VoiceClipEntry[] {
  const out: VoiceClipEntry[] = [];
  for (let d = 1; d <= 10; d++) {
    out.push({
      id: `trace_prompt_${d}`,
      text: `Trace the number ${d}!`,
      voiceStyle: 'sunny',
      file: `/audio/voices/trace_prompt_${d}.mp3`,
      sharedFallback: true,
    });
  }
  for (let d = 1; d <= 10; d++) {
    const def = NUMBER_TRACE_PATHS[d];
    out.push({
      id: `trace_hint_${d}`,
      text: def.hint,
      voiceStyle: 'sunny',
      file: `/audio/voices/trace_hint_${d}.mp3`,
      sharedFallback: true,
    });
  }
  return out;
}

function buildClockClips(): VoiceClipEntry[] {
  const out: VoiceClipEntry[] = [
    {
      id: 'prompt_clock',
      text: 'What time does the Sunny Clock show?',
      voiceStyle: 'sunny',
      file: '/audio/voices/prompt_clock.mp3',
      sharedFallback: true,
    },
    {
      id: 'clock_explore_intro',
      text: 'Play with the Sunny Clock!',
      voiceStyle: 'sunny',
      file: '/audio/voices/clock_explore_intro.mp3',
      sharedFallback: true,
    },
  ];

  const minutes = [0, 15, 30, 45] as const;
  for (let h = 1; h <= 12; h++) {
    for (const m of minutes) {
      const mm = String(m).padStart(2, '0');
      const spoken = formatClockSpeechText(h, m);
      const timeId = `clock_time_${h}_${mm}`;
      out.push({
        id: timeId,
        text: `It is ${spoken}!`,
        voiceStyle: 'sunny',
        file: `/audio/voices/${timeId}.mp3`,
        sharedFallback: true,
      });
    }
  }

  for (let h = 1; h <= 12; h++) {
    for (const m of minutes) {
      const mm = String(m).padStart(2, '0');
      const spoken = formatClockSpeechText(h, m);
      const hintId = `clock_hint_${h}_${mm}`;
      const hintText =
        m === 0
          ? `The long minute hand points up to 12, and the short hour hand points to ${h}. That means ${spoken}!`
          : m === 30
            ? `The long hand points straight down to 6, and the short hand is past ${h}. That means ${spoken}!`
            : `Look at the short hour hand near ${h} and the long minute hand at ${m === 15 ? 3 : 9}. That is ${spoken}!`;
      out.push({
        id: hintId,
        text: hintText,
        voiceStyle: 'sunny',
        file: `/audio/voices/${hintId}.mp3`,
        sharedFallback: true,
      });
    }
  }
  return out;
}

function buildStickerNameClips(): VoiceClipEntry[] {
  const builtIn: VoiceClipEntry[] = STICKERS.map((s) => {
    const id = `sticker_${s.id.replace(/-/g, '_')}`;
    return {
      id,
      text: s.name,
      voiceStyle: 'sunny',
      file: `/audio/voices/${id}.mp3`,
      sharedFallback: true,
    };
  });
  const extras: VoiceClipEntry[] = EXTRA_STICKERS.map((s) => {
    const id = `sticker_${s.id.replace(/-/g, '_')}`;
    return {
      id,
      text: s.name,
      voiceStyle: 'sunny',
      file: `/audio/voices/${id}.mp3`,
      sharedFallback: true,
    };
  });
  return [...builtIn, ...extras];
}

/** IDs currently bundled inside /public/audio/voices/ out of the box (65 clips). */
export const BUNDLED_VOICE_IDS: readonly string[] = [
  'num_0', 'num_1', 'num_2', 'num_3', 'num_4', 'num_5', 'num_6', 'num_7', 'num_8', 'num_9', 'num_10',
  'guide_counting', 'guide_fingers', 'guide_addition', 'guide_subtraction', 'guide_compare',
  'guide_patterns', 'guide_shapes', 'guide_order', 'guide_tracing', 'guide_clock',
  'praise_1', 'praise_2', 'praise_3', 'praise_4', 'praise_5', 'praise_6',
  'retry_1', 'retry_2', 'retry_3', 'retry_4',
  'next_1', 'next_2', 'next_3',
  'milestone_level_up', 'milestone_trophy',
  'ui_hub_welcome', 'ui_hub_listen_games', 'ui_title_welcome', 'ui_voice_on', 'ui_sticker_welcome', 'ui_sticker_wallpaper_saved',
  'sample_sunny', 'sample_playful', 'sample_cozy',
  'story_pip_1', 'story_pip_2', 'story_barnaby_1', 'story_barnaby_2',
  'story_milo_1', 'story_milo_2', 'story_oliver_1', 'story_oliver_2',
  'clock_explore_intro',
  'clock_hint_1_00', 'clock_hint_1_15', 'clock_hint_1_30', 'clock_hint_1_45',
  'clock_hint_10_00', 'clock_hint_10_15', 'clock_hint_10_30', 'clock_hint_10_45',
  'clock_hint_11_00', 'clock_hint_11_15', 'clock_hint_11_30',
];

export const BUNDLED_VOICE_ID_SET = new Set<string>(BUNDLED_VOICE_IDS);

export const VOICE_CLIPS: VoiceClipEntry[] = [
  // Numbers 0..10 (instant counting feedback)
  { id: 'num_0', text: 'Zero', voiceStyle: 'sunny', file: '/audio/voices/num_0.mp3', sharedFallback: true },
  { id: 'num_1', text: 'One', voiceStyle: 'sunny', file: '/audio/voices/num_1.mp3', sharedFallback: true },
  { id: 'num_2', text: 'Two', voiceStyle: 'sunny', file: '/audio/voices/num_2.mp3', sharedFallback: true },
  { id: 'num_3', text: 'Three', voiceStyle: 'sunny', file: '/audio/voices/num_3.mp3', sharedFallback: true },
  { id: 'num_4', text: 'Four', voiceStyle: 'sunny', file: '/audio/voices/num_4.mp3', sharedFallback: true },
  { id: 'num_5', text: 'Five', voiceStyle: 'sunny', file: '/audio/voices/num_5.mp3', sharedFallback: true },
  { id: 'num_6', text: 'Six', voiceStyle: 'sunny', file: '/audio/voices/num_6.mp3', sharedFallback: true },
  { id: 'num_7', text: 'Seven', voiceStyle: 'sunny', file: '/audio/voices/num_7.mp3', sharedFallback: true },
  { id: 'num_8', text: 'Eight', voiceStyle: 'sunny', file: '/audio/voices/num_8.mp3', sharedFallback: true },
  { id: 'num_9', text: 'Nine', voiceStyle: 'sunny', file: '/audio/voices/num_9.mp3', sharedFallback: true },
  { id: 'num_10', text: 'Ten', voiceStyle: 'sunny', file: '/audio/voices/num_10.mp3', sharedFallback: true },

  // Spoken "How to Play" guides for all 10 games
  {
    id: 'guide_counting',
    text: 'Welcome to Basket Count! Drag the yummy treats into the basket and count along with me!',
    voiceStyle: 'sunny',
    file: '/audio/voices/guide_counting.mp3',
    sharedFallback: true,
  },
  {
    id: 'guide_fingers',
    text: 'Welcome to Finger Fun! Tap the fingers to count, or play the finger quiz with Barnaby!',
    voiceStyle: 'sunny',
    file: '/audio/voices/guide_fingers.mp3',
    sharedFallback: true,
  },
  {
    id: 'guide_addition',
    text: 'Welcome to Add Together! Count both groups of treats and tap how many there are all together!',
    voiceStyle: 'sunny',
    file: '/audio/voices/guide_addition.mp3',
    sharedFallback: true,
  },
  {
    id: 'guide_subtraction',
    text: 'Welcome to Take Away! Watch how many treats fly away, then tap how many are left!',
    voiceStyle: 'sunny',
    file: '/audio/voices/guide_subtraction.mp3',
    sharedFallback: true,
  },
  {
    id: 'guide_compare',
    text: 'Welcome to More or Fewer! Look at both plates, count the treats, and tap the right answer!',
    voiceStyle: 'sunny',
    file: '/audio/voices/guide_compare.mp3',
    sharedFallback: true,
  },
  {
    id: 'guide_patterns',
    text: 'Welcome to Patterns! Say the picture pattern out loud and tap what comes next!',
    voiceStyle: 'sunny',
    file: '/audio/voices/guide_patterns.mp3',
    sharedFallback: true,
  },
  {
    id: 'guide_shapes',
    text: 'Welcome to Shape Match! Listen carefully and tap the smiling shape that matches!',
    voiceStyle: 'sunny',
    file: '/audio/voices/guide_shapes.mp3',
    sharedFallback: true,
  },
  {
    id: 'guide_order',
    text: 'Welcome to Number Order! Tap the stones from smallest number to biggest number to build the bridge!',
    voiceStyle: 'sunny',
    file: '/audio/voices/guide_order.mp3',
    sharedFallback: true,
  },
  {
    id: 'guide_tracing',
    text: 'Welcome to Number Trace! Start at the golden star and follow the dotted line to trace the number!',
    voiceStyle: 'sunny',
    file: '/audio/voices/guide_tracing.mp3',
    sharedFallback: true,
  },
  {
    id: 'guide_clock',
    text: 'Welcome to Sunny Clock! The short orange hand is the hour, and the long teal hand is the minutes. Tap the matching time!',
    voiceStyle: 'sunny',
    file: '/audio/voices/guide_clock.mp3',
    sharedFallback: true,
  },

  // Appreciation / Praise feedback
  { id: 'praise_1', text: 'Yay! You did it!', voiceStyle: 'sunny', file: '/audio/voices/praise_1.mp3', sharedFallback: true },
  { id: 'praise_2', text: 'Awesome counting!', voiceStyle: 'sunny', file: '/audio/voices/praise_2.mp3', sharedFallback: true },
  { id: 'praise_3', text: 'Super star job!', voiceStyle: 'sunny', file: '/audio/voices/praise_3.mp3', sharedFallback: true },
  { id: 'praise_4', text: 'Hooray! That is right!', voiceStyle: 'sunny', file: '/audio/voices/praise_4.mp3', sharedFallback: true },
  { id: 'praise_5', text: 'High five, math friend!', voiceStyle: 'sunny', file: '/audio/voices/praise_5.mp3', sharedFallback: true },
  { id: 'praise_6', text: 'Wonderful job! You earned a star!', voiceStyle: 'sunny', file: '/audio/voices/praise_6.mp3', sharedFallback: true },

  // Gentle Correction / Retry feedback
  { id: 'retry_1', text: 'Almost! Let us try again together!', voiceStyle: 'sunny', file: '/audio/voices/retry_1.mp3', sharedFallback: true },
  { id: 'retry_2', text: 'Good try! Give it another tap!', voiceStyle: 'sunny', file: '/audio/voices/retry_2.mp3', sharedFallback: true },
  { id: 'retry_3', text: 'So close! Count one by one with me!', voiceStyle: 'sunny', file: '/audio/voices/retry_3.mp3', sharedFallback: true },
  { id: 'retry_4', text: 'You got this! Try one more time!', voiceStyle: 'sunny', file: '/audio/voices/retry_4.mp3', sharedFallback: true },

  // Next Task / Transition feedback
  { id: 'next_1', text: 'Here comes the next puzzle!', voiceStyle: 'sunny', file: '/audio/voices/next_1.mp3', sharedFallback: true },
  { id: 'next_2', text: 'Ready for the next one?', voiceStyle: 'sunny', file: '/audio/voices/next_2.mp3', sharedFallback: true },
  { id: 'next_3', text: 'Awesome! Let us try another fun one!', voiceStyle: 'sunny', file: '/audio/voices/next_3.mp3', sharedFallback: true },

  // Milestones & App Guidance
  { id: 'milestone_level_up', text: 'Level up! You are getting so good at this!', voiceStyle: 'sunny', file: '/audio/voices/milestone_level_up.mp3', sharedFallback: true },
  { id: 'milestone_trophy', text: 'Woohoo! You finished all five puzzles and won a shiny trophy!', voiceStyle: 'sunny', file: '/audio/voices/milestone_trophy.mp3', sharedFallback: true },
  { id: 'ui_hub_welcome', text: 'Hi friend! Pick a fun game to play!', voiceStyle: 'sunny', file: '/audio/voices/ui_hub_welcome.mp3', sharedFallback: true },
  {
    id: 'ui_hub_listen_games',
    text: 'Hi friend! Try Number Trace, Sunny Clock, Basket Count, Finger Fun, Add Together, Take Away, More or Fewer, Patterns, Shape Match, or Number Order!',
    voiceStyle: 'sunny',
    file: '/audio/voices/ui_hub_listen_games.mp3',
    sharedFallback: true,
  },
  { id: 'ui_title_welcome', text: 'Welcome to Sunny Paws Math! Tap Lets Play to start our counting adventure!', voiceStyle: 'sunny', file: '/audio/voices/ui_title_welcome.mp3', sharedFallback: true },
  { id: 'ui_voice_on', text: 'Voice guide is on!', voiceStyle: 'sunny', file: '/audio/voices/ui_voice_on.mp3', sharedFallback: true },
  {
    id: 'ui_next_reminder',
    text: 'Tap Next to keep playing!',
    voiceStyle: 'sunny',
    file: '/audio/voices/ui_next_reminder.mp3',
    sharedFallback: true,
  },
  { id: 'ui_sticker_welcome', text: 'Welcome to your sticker book! Tap a sticker to hear its name!', voiceStyle: 'sunny', file: '/audio/voices/ui_sticker_welcome.mp3', sharedFallback: true },
  {
    id: 'ui_sticker_wallpaper_saved',
    text: 'Yay! Your sunny sticker book wallpaper is saved!',
    voiceStyle: 'sunny',
    file: '/audio/voices/ui_sticker_wallpaper_saved.mp3',
    sharedFallback: true,
  },

  // Narrator voice style samples (each in its own exact voice!)
  { id: 'sample_sunny', text: 'Yay! Hi friend! Ready to count and smile together?', voiceStyle: 'sunny', file: '/audio/voices/sample_sunny.mp3', sharedFallback: false },
  { id: 'sample_playful', text: 'Woohoo! Let us hop, count, and earn shiny stars!', voiceStyle: 'playful', file: '/audio/voices/sample_playful.mp3', sharedFallback: false },
  { id: 'sample_cozy', text: 'Hello little star! Take your time and let us learn together.', voiceStyle: 'cozy', file: '/audio/voices/sample_cozy.mp3', sharedFallback: false },

  // Home screen animal friend kindness & friendship stories (8 clips)
  ...getAllFriendStories().map((story) => ({
    id: story.id,
    text: story.text,
    voiceStyle: (
      story.animalId === 'barnaby' || story.animalId === 'oliver'
        ? 'cozy'
        : story.animalId === 'pip'
          ? 'playful'
          : 'sunny'
    ) as VoiceStyle,
    file: story.file,
    sharedFallback: true,
  })),

  // Sticker Book sticker names (27 clips)
  ...buildStickerNameClips(),

  // Activity-specific prompts, hints & spoken answers
  ...buildBasketCountClips(),
  ...buildFingerClips(),
  ...buildCompareClips(),
  ...buildPatternClips(),
  ...buildShapeClips(),
  ...buildOrderClips(),
  ...buildTracingClips(),
  ...buildClockClips(),
  ...buildHintStitchClips(),
];

export const ACTIVITY_VOICE_GUIDE_IDS: Record<ActivityId, string> = {
  counting: 'guide_counting',
  fingers: 'guide_fingers',
  addition: 'guide_addition',
  subtraction: 'guide_subtraction',
  compare: 'guide_compare',
  patterns: 'guide_patterns',
  shapes: 'guide_shapes',
  order: 'guide_order',
  tracing: 'guide_tracing',
  clock: 'guide_clock',
};

export type FeedbackKind = 'praise' | 'retry' | 'next' | 'levelUp' | 'trophy';

export const FEEDBACK_CLIP_POOLS: Record<FeedbackKind, string[]> = {
  praise: ['praise_1', 'praise_2', 'praise_3', 'praise_4', 'praise_5', 'praise_6'],
  retry: ['retry_1', 'retry_2', 'retry_3', 'retry_4'],
  next: ['next_1', 'next_2', 'next_3'],
  levelUp: ['milestone_level_up'],
  trophy: ['milestone_trophy'],
};

const clipById = new Map<string, VoiceClipEntry>();
for (const clip of VOICE_CLIPS) {
  clipById.set(clip.id, clip);
}

export function getVoiceClipById(id: string): VoiceClipEntry | undefined {
  return clipById.get(id);
}

export function normalizeVoiceLookupKey(text: string): string {
  return text
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const exactKeyMap = new Map<string, VoiceClipEntry>();
const fallbackKeyMap = new Map<string, VoiceClipEntry>();

for (const clip of VOICE_CLIPS) {
  const norm = normalizeVoiceLookupKey(clip.text);
  exactKeyMap.set(`${clip.voiceStyle}::${norm}`, clip);
  if (clip.sharedFallback) {
    fallbackKeyMap.set(norm, clip);
  }
}

/** Look up a pre-saved static MP3 clip for exact text match. */
export function findPresavedVoiceClip(
  text: string,
  style: VoiceStyle,
  allowSharedFallback = false
): VoiceClipEntry | null {
  const norm = normalizeVoiceLookupKey(text);
  if (!norm) return null;
  const exact = exactKeyMap.get(`${style}::${norm}`);
  if (exact) return exact;
  if (allowSharedFallback) {
    return fallbackKeyMap.get(norm) ?? null;
  }
  return null;
}

export function categorizeVoiceClipId(id: string): VoiceClipCategory {
  if (id.startsWith('num_')) return 'Numbers';
  if (id.startsWith('guide_')) return 'Game Guides';
  if (id.startsWith('praise_') || id.startsWith('retry_') || id.startsWith('next_') || id.startsWith('milestone_')) {
    return 'Feedback & Transitions';
  }
  if (id.startsWith('ui_') || id.startsWith('sticker_')) return 'UI & Sticker Book';
  if (id.startsWith('story_')) return 'Friend Stories';
  if (id.startsWith('count_') || id.startsWith('hint_basket_')) return 'Basket Count';
  if (id.startsWith('finger_')) return 'Finger Fun';
  if (id.startsWith('prompt_compare_') || id.startsWith('hint_compare_')) return 'More or Fewer';
  if (id.startsWith('hint_add_')) return 'Add Together';
  if (id.startsWith('hint_sub_')) return 'Take Away';
  if (id === 'prompt_patterns' || id.startsWith('item_') || id.startsWith('items_') || id.startsWith('hint_pattern_')) return 'Patterns';
  if (id.startsWith('shape_')) return 'Shape Match';
  if (id === 'prompt_order' || id.startsWith('order_')) return 'Number Order';
  if (id.startsWith('trace_')) return 'Number Trace';
  if (id === 'prompt_clock' || id.startsWith('clock_')) return 'Sunny Clock';
  return 'Voice Samples';
}

export function getMissingVoiceSpecs(savedIds: ReadonlySet<string> = BUNDLED_VOICE_ID_SET): MissingVoiceSpec[] {
  return VOICE_CLIPS.filter((clip) => !savedIds.has(clip.id)).map((clip) => ({
    id: clip.id,
    filename: `${clip.id}.mp3`,
    text: clip.text,
    voiceStyle: clip.voiceStyle,
    category: categorizeVoiceClipId(clip.id),
  }));
}

function describeVoiceClipExpression(spec: MissingVoiceSpec): string {
  if (spec.id.startsWith('hint_')) {
    if (spec.text.endsWith(':') || spec.text.endsWith('with') || spec.text.endsWith('count') || spec.text.endsWith('have') || spec.text.endsWith('reach')) {
      return 'Warm, inviting, slight open upward cadence at the end so the stitched word flows seamlessly.';
    }
    if (spec.text.endsWith('?')) {
      return 'Playful, curious rising question tone; gentle smile.';
    }
    return 'Calm, cheerful preschool narrator connecting smoothly in a stitched hint.';
  }
  if (spec.id.startsWith('clock_hint_')) {
    return 'Calm, encouraging teaching pace; gentle pause at commas/periods; warm smile on the final time.';
  }
  if (spec.id.startsWith('order_hint_') || spec.id.startsWith('order_retry_')) {
    return 'Upbeat, friendly preschool helper; crisp number pronunciation with warm smile.';
  }
  if (spec.id.startsWith('trace_')) {
    return 'Warm, steady, reassuring pace; soft clarity for young learners.';
  }
  if (spec.voiceStyle === 'playful') {
    return 'Upbeat, bouncy, playful storybook friend tone.';
  }
  if (spec.voiceStyle === 'cozy') {
    return 'Gentle, warm, calm bedtime-story pace.';
  }
  return 'Bright, warm, smiling preschool narrator at ~0.95x–1.0x speed.';
}

export function buildMissingVoicesMarkdown(savedIds: ReadonlySet<string> = BUNDLED_VOICE_ID_SET): string {
  const missing = getMissingVoiceSpecs(savedIds);
  const bundledCount = VOICE_CLIPS.length - missing.length;
  const groups = new Map<VoiceClipCategory, MissingVoiceSpec[]>();
  for (const spec of missing) {
    const arr = groups.get(spec.category) ?? [];
    arr.push(spec);
    groups.set(spec.category, arr);
  }

  const lines: string[] = [
    '# Sunny Paws Math — Missing Voice Clips Checklist',
    '',
    'Record or generate `.mp3` files for any phrases below and place them inside `public/audio/voices/` using the exact filename listed.',
    '',
    `- **Total Voice Clips in Catalog**: ${VOICE_CLIPS.length}`,
    `- **Currently Saved on Disk**: ${bundledCount}`,
    `- **Remaining Missing Clips**: ${missing.length}`,
    '',
    '## AI Voice Generator Settings & Quick Tips',
    '- **Format**: Mono MP3 (44.1 kHz or 24 kHz, 64–96 kbps) saved as `public/audio/voices/<filename>`',
    '- **Consistent Voice**: Use the same `sunny` narrator voice/seed as existing clips (Stability ~65–75%, Style ~15–25%, steady ~0.95x–1.0x pace).',
    '- **Audio Polish**: Trim leading silence to ~20–30 ms, trailing silence to ~50–80 ms, and normalize loudness to **-16 LUFS**.',
    '- **Styles**: `sunny` (bright & warm), `playful` (upbeat & bouncy), `cozy` (gentle & calm)',
    '- **Auto-Sync**: After placing the `.mp3` files into `public/audio/voices/`, restart the server or run `npm run sync:voices` so the offline manifest picks them up automatically.',
    '',
  ];

  if (groups.size === 0) {
    lines.push('All voice clips in the catalog are saved on disk — no missing clips remain!');
    lines.push('');
    return lines.join('\n');
  }

  lines.push(
    '## Category Summary',
    '',
    '| Category | Missing Clips |',
    '| :--- | ---: |'
  );

  for (const [cat, items] of groups.entries()) {
    lines.push(`| ${cat} | ${items.length} |`);
  }

  lines.push('');

  for (const [cat, items] of groups.entries()) {
    lines.push(`## ${cat} (${items.length})`);
    lines.push('');
    lines.push('| Filename | Voice Style | Exact Line to Generate | Delivery / Expression Note |');
    lines.push('| :--- | :--- | :--- | :--- |');
    for (const item of items) {
      const safeText = item.text.replace(/\|/g, '\\|');
      const note = describeVoiceClipExpression(item).replace(/\|/g, '\\|');
      lines.push(`| \`${item.filename}\` | ${item.voiceStyle} | ${safeText} | ${note} |`);
    }
    lines.push('');
  }

  return lines.join('\n');
}

const lastPickedByKind = new Map<FeedbackKind, string>();

export function pickFeedbackClip(kind: FeedbackKind): VoiceClipEntry {
  const pool = FEEDBACK_CLIP_POOLS[kind];
  const prev = lastPickedByKind.get(kind);
  const candidates = pool.length > 1 ? pool.filter((id) => id !== prev) : pool;
  const chosenId = candidates[Math.floor(Math.random() * candidates.length)];
  lastPickedByKind.set(kind, chosenId);
  return clipById.get(chosenId) ?? VOICE_CLIPS[0];
}
