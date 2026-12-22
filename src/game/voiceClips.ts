import type { ActivityId, VoiceStyle } from './catalog';
import { getAllFriendStories } from './friendStories';

export interface VoiceClipEntry {
  id: string;
  text: string;
  voiceStyle: VoiceStyle;
  file: string; // root-relative URL served from /public
  /** If true, this clip is safe as a warm fallback across voice presets when live TTS is unavailable. */
  sharedFallback?: boolean;
}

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
  { id: 'ui_title_welcome', text: 'Welcome to Sunny Paws Math! Tap Lets Play to start our counting adventure!', voiceStyle: 'sunny', file: '/audio/voices/ui_title_welcome.mp3', sharedFallback: true },
  { id: 'ui_voice_on', text: 'Voice guide is on!', voiceStyle: 'sunny', file: '/audio/voices/ui_voice_on.mp3', sharedFallback: true },
  { id: 'ui_sticker_welcome', text: 'Welcome to your sticker book! Tap a sticker to hear its name!', voiceStyle: 'sunny', file: '/audio/voices/ui_sticker_welcome.mp3', sharedFallback: true },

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

const lastPickedByKind = new Map<FeedbackKind, string>();

export function pickFeedbackClip(kind: FeedbackKind): VoiceClipEntry {
  const pool = FEEDBACK_CLIP_POOLS[kind];
  const prev = lastPickedByKind.get(kind);
  const candidates = pool.length > 1 ? pool.filter((id) => id !== prev) : pool;
  const chosenId = candidates[Math.floor(Math.random() * candidates.length)];
  lastPickedByKind.set(kind, chosenId);
  return clipById.get(chosenId) ?? VOICE_CLIPS[0];
}
