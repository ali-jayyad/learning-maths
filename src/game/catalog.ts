import { resolveAppUrl } from '../utils/assetUrl.ts';

export type ActivityId =
  | 'counting'
  | 'fingers'
  | 'addition'
  | 'subtraction'
  | 'compare'
  | 'patterns'
  | 'shapes'
  | 'order'
  | 'tracing'
  | 'clock';

export type ScreenId =
  | 'title'
  | 'hub'
  | 'counting'
  | 'fingers'
  | 'addition'
  | 'subtraction'
  | 'compare'
  | 'patterns'
  | 'shapes'
  | 'order'
  | 'tracing'
  | 'clock'
  | 'stickers';

export type ShapeKind =
  | 'circle'
  | 'square'
  | 'triangle'
  | 'star'
  | 'heart'
  | 'diamond'
  | 'oval'
  | 'rectangle';

export type ItemKind =
  | 'apple'
  | 'carrot'
  | 'berry'
  | 'acorn'
  | 'starCookie'
  | 'daisy';

export type AnimalId = 'pip' | 'barnaby' | 'milo' | 'oliver';

export interface AnimalCharacter {
  id: AnimalId;
  name: string;
  role: string;
  image: string;
  accentHex: string;
  softBg: string;
  greeting: string;
}

export interface StickerItem {
  id: string;
  name: string;
  icon:
    | 'apple'
    | 'carrot'
    | 'berry'
    | 'acorn'
    | 'rainbow'
    | 'butterfly'
    | 'bee'
    | 'sun'
    | 'mushroom'
    | 'balloon'
    | 'crown'
    | 'cupcake';
  unlockStars: number;
  unlockNote: string;
  bgHex: string;
  borderHex: string;
}

export interface CustomStickerItem {
  id: string;
  name: string;
  dataUrl: string;
  createdAt: number;
}

export const MAX_CUSTOM_STICKERS = 8;

export type NatureStickerIcon =
  | 'oakTree'
  | 'pineTree'
  | 'bluebird'
  | 'robin'
  | 'honeybee'
  | 'ladybug'
  | 'caterpillar'
  | 'snail'
  | 'dragonfly'
  | 'sunflower'
  | 'clover';

export type ExtraStickerItem =
  | {
      id: string;
      name: string;
      category: 'character';
      animalId: AnimalId;
      bgHex: string;
      borderHex: string;
    }
  | {
      id: string;
      name: string;
      category: 'nature';
      natureIcon: NatureStickerIcon;
      bgHex: string;
      borderHex: string;
    };

export const EXTRA_STICKERS: ExtraStickerItem[] = [
  // Game Character Friends
  {
    id: 'kit-pip',
    name: 'Pip Bunny',
    category: 'character',
    animalId: 'pip',
    bgHex: '#FFF1E2',
    borderHex: '#F97316',
  },
  {
    id: 'kit-barnaby',
    name: 'Barnaby Bear',
    category: 'character',
    animalId: 'barnaby',
    bgHex: '#E6F6FF',
    borderHex: '#0EA5E9',
  },
  {
    id: 'kit-milo',
    name: 'Milo Fox',
    category: 'character',
    animalId: 'milo',
    bgHex: '#E6FAF2',
    borderHex: '#10B981',
  },
  {
    id: 'kit-oliver',
    name: 'Oliver Owl',
    category: 'character',
    animalId: 'oliver',
    bgHex: '#F2ECFF',
    borderHex: '#8B5CF6',
  },
  // Nature Stickers: Trees, Birds, Honeybee, Bugs & Meadow Plants
  {
    id: 'kit-oak-tree',
    name: 'Oak Tree',
    category: 'nature',
    natureIcon: 'oakTree',
    bgHex: '#DCFCE7',
    borderHex: '#22C55E',
  },
  {
    id: 'kit-pine-tree',
    name: 'Pine Tree',
    category: 'nature',
    natureIcon: 'pineTree',
    bgHex: '#D1FAE5',
    borderHex: '#10B981',
  },
  {
    id: 'kit-bluebird',
    name: 'Bluebird',
    category: 'nature',
    natureIcon: 'bluebird',
    bgHex: '#E0F2FE',
    borderHex: '#38BDF8',
  },
  {
    id: 'kit-robin',
    name: 'Songbird',
    category: 'nature',
    natureIcon: 'robin',
    bgHex: '#FFEDD5',
    borderHex: '#FB923C',
  },
  {
    id: 'kit-honeybee',
    name: 'Honeybee',
    category: 'nature',
    natureIcon: 'honeybee',
    bgHex: '#FEF9C3',
    borderHex: '#EAB308',
  },
  {
    id: 'kit-ladybug',
    name: 'Ladybug',
    category: 'nature',
    natureIcon: 'ladybug',
    bgHex: '#FFE4E6',
    borderHex: '#F43F5E',
  },
  {
    id: 'kit-caterpillar',
    name: 'Wiggly Bug',
    category: 'nature',
    natureIcon: 'caterpillar',
    bgHex: '#ECFCCB',
    borderHex: '#84CC16',
  },
  {
    id: 'kit-snail',
    name: 'Garden Snail',
    category: 'nature',
    natureIcon: 'snail',
    bgHex: '#FEF3C7',
    borderHex: '#D97706',
  },
  {
    id: 'kit-dragonfly',
    name: 'Dragonfly',
    category: 'nature',
    natureIcon: 'dragonfly',
    bgHex: '#CCFBF1',
    borderHex: '#14B8A6',
  },
  {
    id: 'kit-sunflower',
    name: 'Sunflower',
    category: 'nature',
    natureIcon: 'sunflower',
    bgHex: '#FEF3C7',
    borderHex: '#F59E0B',
  },
  {
    id: 'kit-clover',
    name: 'Clover Patch',
    category: 'nature',
    natureIcon: 'clover',
    bgHex: '#DCFCE7',
    borderHex: '#16A34A',
  },
];

export interface BadgeItem {
  id: string;
  name: string;
  description: string;
  kind: ActivityId | 'total' | 'streak';
  goal: number;
  colorHex: string;
  accentHex: string;
}

export const ASSETS = {
  meadowBg: resolveAppUrl('src/assets/images/meadow_hero_bg_1797839078484.jpg'),
  stickerScene: resolveAppUrl('src/assets/images/sticker_album_scene_1797839082029.jpg'),
  pip: resolveAppUrl('src/assets/images/char_pip_bunny_1797839079992.jpg'),
  barnaby: resolveAppUrl('src/assets/images/char_barnaby_bear_1797839080286.jpg'),
  milo: resolveAppUrl('src/assets/images/char_milo_fox_1797839082330.jpg'),
  oliver: resolveAppUrl('src/assets/images/char_oliver_owl_1797839081002.jpg'),
} as const;

export const ANIMALS: Record<AnimalId, AnimalCharacter> = {
  pip: {
    id: 'pip',
    name: 'Pip',
    role: 'Counting Bunny',
    image: ASSETS.pip,
    accentHex: '#F97316',
    softBg: '#FFF1E2',
    greeting: 'Hop hop! Let us fill the basket together!',
  },
  barnaby: {
    id: 'barnaby',
    name: 'Barnaby',
    role: 'Finger Bear',
    image: ASSETS.barnaby,
    accentHex: '#0EA5E9',
    softBg: '#E6F6FF',
    greeting: 'Put your paws up! Let us count on our fingers!',
  },
  milo: {
    id: 'milo',
    name: 'Milo',
    role: 'Adding Fox',
    image: ASSETS.milo,
    accentHex: '#10B981',
    softBg: '#E6FAF2',
    greeting: 'Let us put treats together and see how many!',
  },
  oliver: {
    id: 'oliver',
    name: 'Oliver',
    role: 'Subtracting Owl',
    image: ASSETS.oliver,
    accentHex: '#8B5CF6',
    softBg: '#F2ECFF',
    greeting: 'Hoo hoo! Let us count how many are left!',
  },
};

export const ITEM_LABELS: Record<
  ItemKind,
  { singular: string; plural: string; colorHex: string }
> = {
  apple: { singular: 'apple', plural: 'apples', colorHex: '#EF4444' },
  carrot: { singular: 'carrot', plural: 'carrots', colorHex: '#F97316' },
  berry: { singular: 'berry', plural: 'berries', colorHex: '#6366F1' },
  acorn: { singular: 'acorn', plural: 'acorns', colorHex: '#B45309' },
  starCookie: {
    singular: 'cookie',
    plural: 'cookies',
    colorHex: '#D97706',
  },
  daisy: { singular: 'flower', plural: 'flowers', colorHex: '#EC4899' },
};

export const NUMBER_WORDS: Record<number, string> = {
  0: 'zero',
  1: 'one',
  2: 'two',
  3: 'three',
  4: 'four',
  5: 'five',
  6: 'six',
  7: 'seven',
  8: 'eight',
  9: 'nine',
  10: 'ten',
};

export const PRAISE_PHRASES = [
  'Yay! You did it!',
  'Awesome counting!',
  'Super star job!',
  'Hooray! That is right!',
  'High five, math friend!',
  'Wonderful job!',
];

export const RETRY_PHRASES = [
  'Almost! Let us count together!',
  'Good try! Give it another tap!',
  'So close! Count one by one with me.',
];

export const STICKERS: StickerItem[] = [
  {
    id: 'st-apple',
    name: 'Rosy Apple',
    icon: 'apple',
    unlockStars: 0,
    unlockNote: 'Welcome gift!',
    bgHex: '#FFE4E6',
    borderHex: '#FB7185',
  },
  {
    id: 'st-sun',
    name: 'Sunny Smile',
    icon: 'sun',
    unlockStars: 1,
    unlockNote: 'Earn 1 star',
    bgHex: '#FEF3C7',
    borderHex: '#F59E0B',
  },
  {
    id: 'st-carrot',
    name: 'Crunchy Carrot',
    icon: 'carrot',
    unlockStars: 3,
    unlockNote: 'Earn 3 stars',
    bgHex: '#FFEDD5',
    borderHex: '#F97316',
  },
  {
    id: 'st-butterfly',
    name: 'Flutter Friend',
    icon: 'butterfly',
    unlockStars: 5,
    unlockNote: 'Earn 5 stars',
    bgHex: '#E0F2FE',
    borderHex: '#38BDF8',
  },
  {
    id: 'st-berry',
    name: 'Sweet Berry',
    icon: 'berry',
    unlockStars: 8,
    unlockNote: 'Earn 8 stars',
    bgHex: '#EDE9FE',
    borderHex: '#8B5CF6',
  },
  {
    id: 'st-bee',
    name: 'Buzzy Bee',
    icon: 'bee',
    unlockStars: 11,
    unlockNote: 'Earn 11 stars',
    bgHex: '#FEF9C3',
    borderHex: '#EAB308',
  },
  {
    id: 'st-mushroom',
    name: 'Cozy Toadstool',
    icon: 'mushroom',
    unlockStars: 14,
    unlockNote: 'Earn 14 stars',
    bgHex: '#FCE7F3',
    borderHex: '#EC4899',
  },
  {
    id: 'st-acorn',
    name: 'Lucky Acorn',
    icon: 'acorn',
    unlockStars: 18,
    unlockNote: 'Earn 18 stars',
    bgHex: '#FEF3C7',
    borderHex: '#D97706',
  },
  {
    id: 'st-balloon',
    name: 'Party Balloon',
    icon: 'balloon',
    unlockStars: 22,
    unlockNote: 'Earn 22 stars',
    bgHex: '#DCFCE7',
    borderHex: '#22C55E',
  },
  {
    id: 'st-cupcake',
    name: 'Star Cupcake',
    icon: 'cupcake',
    unlockStars: 26,
    unlockNote: 'Earn 26 stars',
    bgHex: '#FFE4E6',
    borderHex: '#F43F5E',
  },
  {
    id: 'st-rainbow',
    name: 'Happy Rainbow',
    icon: 'rainbow',
    unlockStars: 30,
    unlockNote: 'Earn 30 stars',
    bgHex: '#E0E7FF',
    borderHex: '#6366F1',
  },
  {
    id: 'st-crown',
    name: 'Math Crown',
    icon: 'crown',
    unlockStars: 36,
    unlockNote: 'Earn 36 stars',
    bgHex: '#FEF3C7',
    borderHex: '#CA8A04',
  },
];

export const BADGES: BadgeItem[] = [
  {
    id: 'bd-counter',
    name: 'Basket Helper',
    description: 'Solve 3 Basket Count games',
    kind: 'counting',
    goal: 3,
    colorHex: '#F97316',
    accentHex: '#FED7AA',
  },
  {
    id: 'bd-fingers',
    name: 'High-Five Pro',
    description: 'Solve 3 Finger Quiz games',
    kind: 'fingers',
    goal: 3,
    colorHex: '#0EA5E9',
    accentHex: '#BAE6FD',
  },
  {
    id: 'bd-adder',
    name: 'Plus Explorer',
    description: 'Solve 3 Add Together games',
    kind: 'addition',
    goal: 3,
    colorHex: '#10B981',
    accentHex: '#A7F3D0',
  },
  {
    id: 'bd-subtractor',
    name: 'Clever Owl',
    description: 'Solve 3 Take Away games',
    kind: 'subtraction',
    goal: 3,
    colorHex: '#8B5CF6',
    accentHex: '#DDD6FE',
  },
  {
    id: 'bd-compare',
    name: 'Sharp Spotter',
    description: 'Solve 3 More or Fewer games',
    kind: 'compare',
    goal: 3,
    colorHex: '#E11D48',
    accentHex: '#FFE4E6',
  },
  {
    id: 'bd-patterns',
    name: 'Pattern Star',
    description: 'Solve 3 Animal Pattern games',
    kind: 'patterns',
    goal: 3,
    colorHex: '#D97706',
    accentHex: '#FEF3C7',
  },
  {
    id: 'bd-shapes',
    name: 'Shape Scout',
    description: 'Solve 3 Shape Match games',
    kind: 'shapes',
    goal: 3,
    colorHex: '#0D9488',
    accentHex: '#CCFBF1',
  },
  {
    id: 'bd-order',
    name: 'Bridge Builder',
    description: 'Solve 3 Number Order games',
    kind: 'order',
    goal: 3,
    colorHex: '#4F46E5',
    accentHex: '#E0E7FF',
  },
  {
    id: 'bd-tracing',
    name: 'Number Artist',
    description: 'Trace 3 shiny numbers',
    kind: 'tracing',
    goal: 3,
    colorHex: '#DB2777',
    accentHex: '#FCE7F3',
  },
  {
    id: 'bd-clock',
    name: 'Time Buddy',
    description: 'Solve 3 Sunny Clock games',
    kind: 'clock',
    goal: 3,
    colorHex: '#EA580C',
    accentHex: '#FFEDD5',
  },
  {
    id: 'bd-star10',
    name: 'Sunny Collector',
    description: 'Earn 10 shiny stars',
    kind: 'total',
    goal: 10,
    colorHex: '#F59E0B',
    accentHex: '#FDE68A',
  },
  {
    id: 'bd-streak',
    name: 'Super Streak',
    description: 'Get 5 right in a row',
    kind: 'streak',
    goal: 5,
    colorHex: '#EC4899',
    accentHex: '#FBCFE8',
  },
];

export interface ShapeDefinition {
  kind: ShapeKind;
  name: string;
  sidesHint: string;
  colorHex: string;
  strokeHex: string;
  bgHex: string;
}

export const SHAPES_CATALOG: ShapeDefinition[] = [
  {
    kind: 'circle',
    name: 'Circle',
    sidesHint: 'It is round like a ball with zero corners.',
    colorHex: '#F43F5E',
    strokeHex: '#9F1239',
    bgHex: '#FFF1F2',
  },
  {
    kind: 'square',
    name: 'Square',
    sidesHint: 'It has 4 equal sides and 4 corners.',
    colorHex: '#3B82F6',
    strokeHex: '#1E40AF',
    bgHex: '#EFF6FF',
  },
  {
    kind: 'triangle',
    name: 'Triangle',
    sidesHint: 'Count its pointy corners: 1, 2, 3!',
    colorHex: '#10B981',
    strokeHex: '#065F46',
    bgHex: '#ECFDF5',
  },
  {
    kind: 'star',
    name: 'Star',
    sidesHint: 'It sparkles with 5 pointy arms.',
    colorHex: '#F59E0B',
    strokeHex: '#B45309',
    bgHex: '#FFFBEB',
  },
  {
    kind: 'heart',
    name: 'Heart',
    sidesHint: 'It is rounded on top and pointy at the bottom.',
    colorHex: '#EC4899',
    strokeHex: '#9D174D',
    bgHex: '#FDF2F8',
  },
  {
    kind: 'diamond',
    name: 'Diamond',
    sidesHint: 'It looks like a flying kite with 4 corners.',
    colorHex: '#8B5CF6',
    strokeHex: '#5B21B6',
    bgHex: '#F5F3FF',
  },
  {
    kind: 'oval',
    name: 'Oval',
    sidesHint: 'It is stretched like a friendly egg.',
    colorHex: '#06B6D4',
    strokeHex: '#0E7490',
    bgHex: '#ECFEFF',
  },
  {
    kind: 'rectangle',
    name: 'Rectangle',
    sidesHint: 'It has 4 corners with 2 long sides and 2 short sides.',
    colorHex: '#F97316',
    strokeHex: '#9A3412',
    bgHex: '#FFF7ED',
  },
];

export const ACTIVITY_META: Record<
  ActivityId,
  { name: string; colorHex: string; animalId: AnimalId }
> = {
  counting: { name: 'Basket Count', colorHex: '#F97316', animalId: 'pip' },
  fingers: { name: 'Finger Fun', colorHex: '#0EA5E9', animalId: 'barnaby' },
  addition: { name: 'Add Together', colorHex: '#10B981', animalId: 'milo' },
  subtraction: { name: 'Take Away', colorHex: '#8B5CF6', animalId: 'oliver' },
  compare: { name: 'More or Fewer', colorHex: '#E11D48', animalId: 'pip' },
  patterns: { name: 'Patterns', colorHex: '#D97706', animalId: 'milo' },
  shapes: { name: 'Shape Match', colorHex: '#0D9488', animalId: 'oliver' },
  order: { name: 'Number Order', colorHex: '#4F46E5', animalId: 'barnaby' },
  tracing: { name: 'Number Trace', colorHex: '#DB2777', animalId: 'pip' },
  clock: { name: 'Sunny Clock', colorHex: '#EA580C', animalId: 'oliver' },
};

export type VoiceStyle = 'sunny' | 'playful' | 'cozy';

export const VOICE_STYLES: Array<{
  id: VoiceStyle;
  label: string;
  description: string;
  sample: string;
}> = [
  {
    id: 'sunny',
    label: 'Sunny',
    description: 'Bright & bouncy',
    sample: 'Yay! Hi friend! Ready to count and smile together?',
  },
  {
    id: 'playful',
    label: 'Playful',
    description: 'Upbeat & silly',
    sample: 'Woohoo! Let us hop, count, and earn shiny stars!',
  },
  {
    id: 'cozy',
    label: 'Cozy',
    description: 'Warm & gentle',
    sample: 'Hello little star! Take your time and let us learn together.',
  },
];

export type ThemeId = 'boy' | 'girl';

export interface ThemeMeta {
  id: ThemeId;
  label: string;
  title: string;
  description: string;
  accentHex: string;
  accentDarkHex: string;
  secondaryHex: string;
  softBg: string;
  borderHex: string;
  inkHex: string;
  confetti: string[];
}

export const THEMES: Record<ThemeId, ThemeMeta> = {
  boy: {
    id: 'boy',
    label: 'Boy',
    title: 'Blue Sky',
    description: 'Sky blue, ocean teal & sunny gold',
    accentHex: '#0284C7',
    accentDarkHex: '#0369A1',
    secondaryHex: '#0D9488',
    softBg: '#E0F2FE',
    borderHex: '#7DD3FC',
    inkHex: '#16324F',
    confetti: [
      '#0284C7',
      '#38BDF8',
      '#0D9488',
      '#10B981',
      '#F59E0B',
      '#6366F1',
      '#FACC15',
    ],
  },
  girl: {
    id: 'girl',
    label: 'Girl',
    title: 'Pink Berry',
    description: 'Berry pink, lilac & buttercream gold',
    accentHex: '#DB2777',
    accentDarkHex: '#9D174D',
    secondaryHex: '#9333EA',
    softBg: '#FCE7F3',
    borderHex: '#F9A8D4',
    inkHex: '#4A1942',
    confetti: [
      '#EC4899',
      '#F472B6',
      '#A855F7',
      '#F9A8D4',
      '#FBBF24',
      '#FB7185',
      '#C084FC',
    ],
  },
};

export const THEME_LIST: ThemeMeta[] = [THEMES.boy, THEMES.girl];

