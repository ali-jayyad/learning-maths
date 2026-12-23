import { resolveAppUrl } from '../utils/assetUrl';
import type { AnimalId } from './catalog';

export interface FriendStoryFrame {
  id: string;
  image: string;
  alt: string;
  caption: string;
  focalPosition?: string;
  zoomScale?: number;
}

export interface FriendStory {
  id: string;
  animalId: AnimalId;
  slot: 1 | 2;
  title: string;
  themeLabel: string;
  voiceDirection: string;
  file: string;
  text: string;
  speechRate: number;
  speechPitch: number;
  frames: readonly FriendStoryFrame[];
}

export const STORY_ART = {
  // Pip Story 1: The Tiny Clover Bridge (4 distinct scenes)
  pip1S1: resolveAppUrl('src/assets/images/story_pip_1_s1_1798015999769.jpg'),
  pip1S2: resolveAppUrl('src/assets/images/pip_clover_story_1797941118735.jpg'),
  pip1S3: resolveAppUrl('src/assets/images/story_pip_1_s3_1798016001462.jpg'),
  pip1S4: resolveAppUrl('src/assets/images/pip_ribbon_ants_1797942256037.jpg'),

  // Pip Story 2: Pip's Carrot Surprise (4 distinct scenes)
  pip2S1: resolveAppUrl('src/assets/images/story_pip_2_s1_1798016000743.jpg'),
  pip2S2: resolveAppUrl('src/assets/images/story_pip_2_s2_1798016001293.jpg'),
  pip2S3: resolveAppUrl('src/assets/images/pip_carrots_story_1797941121133.jpg'),
  pip2S4: resolveAppUrl('src/assets/images/story_pip_2_s4_1798016001017.jpg'),

  // Barnaby Story 1: Barnaby and the Stuck Honey Jar (4 distinct scenes)
  barnaby1S1: resolveAppUrl('src/assets/images/story_barnaby_1_s1_1798016023854.jpg'),
  barnaby1S2: resolveAppUrl('src/assets/images/barnaby_helps_pip_1797942257568.jpg'),
  barnaby1S3: resolveAppUrl('src/assets/images/story_barnaby_1_s3_1798016024325.jpg'),
  barnaby1S4: resolveAppUrl('src/assets/images/barnaby_friends_story_1797941122199.jpg'),

  // Barnaby Story 2: Five Slow Steps Home (4 distinct scenes)
  barnaby2S1: resolveAppUrl('src/assets/images/story_barnaby_2_s1_1798016024202.jpg'),
  barnaby2S2: resolveAppUrl('src/assets/images/barnaby_duckling_story_1797941123595.jpg'),
  barnaby2S3: resolveAppUrl('src/assets/images/story_barnaby_2_s3_1798016023963.jpg'),
  barnaby2S4: resolveAppUrl('src/assets/images/story_barnaby_2_s4_1798016024253.jpg'),

  // Milo Story 1: Milo's Pebble Bridge (4 distinct scenes)
  milo1S1: resolveAppUrl('src/assets/images/story_milo_1_s1_1798016046871.jpg'),
  milo1S2: resolveAppUrl('src/assets/images/story_milo_1_s2_1798016047785.jpg'),
  milo1S3: resolveAppUrl('src/assets/images/milo_brook_story_1797941124172.jpg'),
  milo1S4: resolveAppUrl('src/assets/images/story_milo_1_s4_1798016045937.jpg'),

  // Milo Story 2: The Fresh Berry Basket (4 distinct scenes)
  milo2S1: resolveAppUrl('src/assets/images/story_milo_2_s1_1798016046719.jpg'),
  milo2S2: resolveAppUrl('src/assets/images/story_milo_2_s2_1798016046054.jpg'),
  milo2S3: resolveAppUrl('src/assets/images/milo_berry_basket_1797942254388.jpg'),
  milo2S4: resolveAppUrl('src/assets/images/story_milo_2_s4_1798016067990.jpg'),

  // Oliver Story 1: Oliver's Starry Lantern (4 distinct scenes)
  oliver1S1: resolveAppUrl('src/assets/images/story_oliver_1_s1_1798016068893.jpg'),
  oliver1S2: resolveAppUrl('src/assets/images/story_oliver_1_s2_1798016068930.jpg'),
  oliver1S3: resolveAppUrl('src/assets/images/oliver_lantern_story_1797941124412.jpg'),
  oliver1S4: resolveAppUrl('src/assets/images/story_oliver_1_s4_1798016069130.jpg'),

  // Oliver Story 2: The Owl Who Listened (4 distinct scenes)
  oliver2S1: resolveAppUrl('src/assets/images/story_oliver_2_s1_1798016068742.jpg'),
  oliver2S2: resolveAppUrl('src/assets/images/oliver_morning_listen_1797942255009.jpg'),
  oliver2S3: resolveAppUrl('src/assets/images/oliver_hill_walk_1797942254604.jpg'),
  oliver2S4: resolveAppUrl('src/assets/images/oliver_meadow_harmony_1797942254498.jpg'),
} as const;

export const FRIEND_STORIES: Record<AnimalId, readonly [FriendStory, FriendStory]> = {
  pip: [
    {
      id: 'story_pip_1',
      animalId: 'pip',
      slot: 1,
      title: 'The Tiny Clover Bridge',
      themeLabel: 'Kindness & Helping',
      voiceDirection: 'Bright, cheerful, bouncy bunny voice — warm smile and lively pace',
      file: '/audio/voices/story_pip_1.mp3',
      text: "Hi, I'm Pip! One sunny morning, I saw a tiny ant carrying a heavy crumb across a puddle. I gently laid a clover leaf like a little bridge so she could cross safely. Later, when my ribbon blew into a thorny bush, that little ant and all her friends carried it right back to me! No matter how small you are, a kind heart makes big magic!",
      speechRate: 0.96,
      speechPitch: 1.15,
      frames: [
        {
          id: 'pip_1_f1',
          image: STORY_ART.pip1S1,
          alt: 'Pip the bunny crouching by a sunny meadow puddle watching a tiny ant carrying a big crumb',
          caption: 'Pip spots a tiny ant carrying a heavy crumb beside a puddle.',
        },
        {
          id: 'pip_1_f2',
          image: STORY_ART.pip1S2,
          alt: 'Pip gently laying a four-leaf clover across the puddle as a little bridge for the ant',
          caption: 'Pip lays a green clover leaf across the puddle like a bridge.',
        },
        {
          id: 'pip_1_f3',
          image: STORY_ART.pip1S3,
          alt: 'A breezy gust carrying Pip pink silk bow ribbon into a blooming rose bush',
          caption: "Later, a gust of wind blows Pip's pink ribbon into a thorny bush!",
        },
        {
          id: 'pip_1_f4',
          image: STORY_ART.pip1S4,
          alt: 'Grateful ants carrying Pip pink silk bow back while Pip smiles with joy',
          caption: 'The little ant and her friends carry the ribbon right back to Pip!',
        },
      ],
    },
    {
      id: 'story_pip_2',
      animalId: 'pip',
      slot: 2,
      title: "Pip's Carrot Surprise",
      themeLabel: 'Sharing & Joy',
      voiceDirection: 'Playful, enthusiastic bunny voice — happy wonder when talking about sharing',
      file: '/audio/voices/story_pip_2.mp3',
      text: "Hop, hop, hello! Yesterday I found two sweet, crunchy carrots in the meadow. One was for me, and I could have eaten both, but I spotted little squirrel looking hungry by the fence. When I shared my extra carrot, we laughed together and planted the carrot tops in the soil! Sharing one treat turns into two big smiles every single time!",
      speechRate: 0.97,
      speechPitch: 1.16,
      frames: [
        {
          id: 'pip_2_f1',
          image: STORY_ART.pip2S1,
          alt: 'Pip the bunny happily cradling two fresh crunchy carrots by the wooden meadow fence',
          caption: 'Pip finds two sweet, crunchy carrots by the meadow fence.',
        },
        {
          id: 'pip_2_f2',
          image: STORY_ART.pip2S2,
          alt: 'Pip noticing a shy hungry little brown squirrel sitting quietly by the fence',
          caption: 'Pip spots a little squirrel looking hungry beside the fence.',
        },
        {
          id: 'pip_2_f3',
          image: STORY_ART.pip2S3,
          alt: 'Pip happily sharing a crunchy carrot with the grateful squirrel in the meadow',
          caption: 'Pip shares her extra carrot with her new woodland friend!',
        },
        {
          id: 'pip_2_f4',
          image: STORY_ART.pip2S4,
          alt: 'Pip and squirrel laughing together as they plant green carrot tops into garden soil',
          caption: 'They laugh together and plant the leafy carrot tops in the soil!',
        },
      ],
    },
  ],
  barnaby: [
    {
      id: 'story_barnaby_1',
      animalId: 'barnaby',
      slot: 1,
      title: 'Barnaby and the Stuck Honey Jar',
      themeLabel: 'Friendship & Gentle Strength',
      voiceDirection: 'Warm, deep, gentle teddy-bear voice — steady, reassuring, and kind',
      file: '/audio/voices/story_barnaby_1.mp3',
      text: "Hello, friend, I'm Barnaby Bear! Once I was too sleepy to play when tiny Pip tripped near my paws, but I paused and helped him dust off his knees. The very next week, my honey jar got stuck under a narrow log, and small quick Pip squeezed right in to rescue it! Being gentle and helpful always builds the strongest friendships!",
      speechRate: 0.89,
      speechPitch: 0.9,
      frames: [
        {
          id: 'barnaby_1_f1',
          image: STORY_ART.barnaby1S1,
          alt: 'Sleepy Barnaby Bear waking up gently as tiny Pip stumbles near his paws',
          caption: 'Sleepy Barnaby wakes up as tiny Pip trips near his paws.',
        },
        {
          id: 'barnaby_1_f2',
          image: STORY_ART.barnaby1S2,
          alt: 'Barnaby Bear kneeling kindly to brush dust off Pip knees on the sunny path',
          caption: 'Barnaby pauses and gently brushes off Pip knees.',
        },
        {
          id: 'barnaby_1_f3',
          image: STORY_ART.barnaby1S3,
          alt: 'Barnaby looking puzzled at his golden honey jar wedged deep under a narrow mossy log',
          caption: "Next week, Barnaby's honey jar gets wedged under a narrow log!",
        },
        {
          id: 'barnaby_1_f4',
          image: STORY_ART.barnaby1S4,
          alt: 'Small quick Pip rescuing the glowing golden honey jar with Barnaby Bear cheering',
          caption: 'Quick little Pip squeezes right in and rescues the honey jar!',
        },
      ],
    },
    {
      id: 'story_barnaby_2',
      animalId: 'barnaby',
      slot: 2,
      title: 'Five Slow Steps Home',
      themeLabel: 'Patience & Care',
      voiceDirection: 'Cozy, calm, loving bear voice — soft and comforting rhythm',
      file: '/audio/voices/story_barnaby_2.mp3',
      text: "Come close, little buddy! When baby duckling lost her way in the tall grass and felt scared, I didn't rush her. I held out my big warm paw, counted five slow steps together with her, and walked her all the way home to the pond. True strength isn't how loud you roar, it's how kindly you help someone feel safe!",
      speechRate: 0.88,
      speechPitch: 0.91,
      frames: [
        {
          id: 'barnaby_2_f1',
          image: STORY_ART.barnaby2S1,
          alt: 'Fluffy yellow baby duckling looking scared amidst tall waving meadow grass',
          caption: 'Baby duckling feels scared after losing her way in tall grass.',
        },
        {
          id: 'barnaby_2_f2',
          image: STORY_ART.barnaby2S2,
          alt: 'Kind Barnaby Bear gently bending down to hold paws with the worried baby duckling',
          caption: 'Barnaby holds out his big warm paw without rushing.',
        },
        {
          id: 'barnaby_2_f3',
          image: STORY_ART.barnaby2S3,
          alt: 'Barnaby Bear and baby duckling taking five calm slow steps toward the sunlit pond',
          caption: 'Together they count five calm slow steps along the path home.',
        },
        {
          id: 'barnaby_2_f4',
          image: STORY_ART.barnaby2S4,
          alt: 'Happy baby duckling snuggling mother duck in the pond while Barnaby waves',
          caption: 'Baby duckling reaches her pond home feeling safe and loved!',
        },
      ],
    },
  ],
  milo: [
    {
      id: 'story_milo_1',
      animalId: 'milo',
      slot: 1,
      title: "Milo's Pebble Bridge",
      themeLabel: 'Learning & Never Giving Up',
      voiceDirection: 'Curious, clever, friendly fox voice — expressive wonder and proud excitement',
      file: '/audio/voices/story_milo_1.mp3',
      text: "Hey there, I'm Milo Fox! When I first tried building a pebble bridge over the brook, splash, every stone tumbled right into the water! I almost gave up, until Oliver showed me how to line them up from smallest to biggest. On try number four, our bridge stood strong! Every mistake is just a clue teaching your clever brain how to grow!",
      speechRate: 0.98,
      speechPitch: 1.08,
      frames: [
        {
          id: 'milo_1_f1',
          image: STORY_ART.milo1S1,
          alt: 'Milo Fox watching surprised as round pebbles splash into the bubbling woodland brook',
          caption: 'Splash! At first every pebble tumbles into the woodland brook.',
        },
        {
          id: 'milo_1_f2',
          image: STORY_ART.milo1S2,
          alt: 'Wise Oliver Owl showing Milo Fox how to line smooth pebbles from smallest to biggest',
          caption: 'Oliver shows Milo how to line up the stones smallest to biggest.',
        },
        {
          id: 'milo_1_f3',
          image: STORY_ART.milo1S3,
          alt: 'Milo Fox carefully placing graduated stepping stones across the clear meadow brook',
          caption: 'Milo tries again carefully lining up each smooth river pebble.',
        },
        {
          id: 'milo_1_f4',
          image: STORY_ART.milo1S4,
          alt: 'Smiling Milo Fox standing proudly on his finished sturdy pebble bridge waving to Oliver',
          caption: 'Try number four stands strong across the brook!',
        },
      ],
    },
    {
      id: 'story_milo_2',
      animalId: 'milo',
      slot: 2,
      title: 'The Fresh Berry Basket',
      themeLabel: 'Honesty & Making Things Right',
      voiceDirection: 'Sincere, warm, upbeat fox voice — honest and encouraging',
      file: '/audio/voices/story_milo_2.mp3',
      text: "Yippee, glad to see you! One afternoon I accidentally knocked over Barnaby's berry basket while chasing butterflies. My paws wanted to hide behind a tree, but my heart told me to tell the truth and say I'm sorry. Together we picked fresh berries, twice as many as before! Telling the truth and helping fix a mess makes trust shine even brighter!",
      speechRate: 0.97,
      speechPitch: 1.07,
      frames: [
        {
          id: 'milo_2_f1',
          image: STORY_ART.milo2S1,
          alt: 'Milo Fox chasing fluttering butterflies and accidentally bumping Barnaby berry basket',
          caption: "Chasing butterflies, Milo bumps over Barnaby's berry basket!",
        },
        {
          id: 'milo_2_f2',
          image: STORY_ART.milo2S2,
          alt: 'Honest Milo Fox stepping from behind an oak tree to apologize sincerely to Barnaby Bear',
          caption: 'Milo bravely steps forward to tell the truth and say sorry.',
        },
        {
          id: 'milo_2_f3',
          image: STORY_ART.milo2S3,
          alt: 'Milo Fox and Barnaby Bear joyfully picking fresh berries together from meadow bushes',
          caption: 'Together they pick fresh red and blue berries from the bushes!',
        },
        {
          id: 'milo_2_f4',
          image: STORY_ART.milo2S4,
          alt: 'Milo Fox and Barnaby Bear beaming happily holding two overflowing baskets of fresh berries',
          caption: 'They fill twice as many berries together with bright trust!',
        },
      ],
    },
  ],
  oliver: [
    {
      id: 'story_oliver_1',
      animalId: 'oliver',
      slot: 1,
      title: "Oliver's Starry Lantern",
      themeLabel: 'Courage & Kindness',
      voiceDirection: 'Wise, soft, gentle owl voice — calm, melodic storybook narrator',
      file: '/audio/voices/story_oliver_1.mp3',
      text: "Hoo-hoo, welcome little star, I'm Oliver Owl! One misty evening, the meadow birds couldn't find their oak tree in the dark, and I felt too shy to speak up. Then I remembered, each tiny firefly glows a little, and together they light the whole sky! So I lit my lantern and hooted softly to guide them home. Even one gentle voice can light someone's whole way!",
      speechRate: 0.91,
      speechPitch: 0.97,
      frames: [
        {
          id: 'oliver_1_f1',
          image: STORY_ART.oliver1S1,
          alt: 'Lost bluebirds fluttering through misty evening fog while shy Oliver Owl watches from leaves',
          caption: 'In misty twilight, little bluebirds cannot find their oak tree.',
        },
        {
          id: 'oliver_1_f2',
          image: STORY_ART.oliver1S2,
          alt: 'Wide-eyed Oliver Owl inspired by a swirling ribbon of golden fireflies lighting the dusk sky',
          caption: 'Oliver sees tiny fireflies glowing together to light the sky.',
        },
        {
          id: 'oliver_1_f3',
          image: STORY_ART.oliver1S3,
          alt: 'Oliver Owl holding his warm glowing golden lantern on an oak branch guiding bluebirds home',
          caption: 'Oliver lights his lantern and hoots softly to guide them home!',
        },
        {
          id: 'oliver_1_f4',
          image: STORY_ART.oliver1S4,
          alt: 'Little bluebirds sleeping cozily in their mossy nest while Oliver watches by lantern light',
          caption: 'Cozy in their mossy oak nest, the little birds rest safely.',
        },
      ],
    },
    {
      id: 'story_oliver_2',
      animalId: 'oliver',
      slot: 2,
      title: 'The Owl Who Listened',
      themeLabel: 'Respect & Gratitude',
      voiceDirection: 'Thoughtful, warm, soothing owl voice — peaceful and wise',
      file: '/audio/voices/story_oliver_2.mp3',
      text: "Hoo-hoo, hello dear friend! At first I thought Pip hopped too fast and Barnaby walked too slow. Then one quiet morning I stopped and truly listened: Pip's quick hops woke the morning flowers, and Barnaby's steady paws kept everyone safe on steep hills. When we appreciate what makes each friend special, our whole meadow sings together in harmony!",
      speechRate: 0.9,
      speechPitch: 0.96,
      frames: [
        {
          id: 'oliver_2_f1',
          image: STORY_ART.oliver2S1,
          alt: 'Oliver Owl looking puzzled from a branch as quick Pip zooms past while slow Barnaby strolls',
          caption: 'At first Oliver wondered why Pip hopped fast and Barnaby walked slow.',
        },
        {
          id: 'oliver_2_f2',
          image: STORY_ART.oliver2S2,
          alt: 'Smiling Oliver Owl listening happily at sunrise as Pip quick hops wake morning flowers',
          caption: "Oliver listens and sees Pip's quick hops wake the morning flowers!",
        },
        {
          id: 'oliver_2_f3',
          image: STORY_ART.oliver2S3,
          alt: 'Oliver Owl watching warmly as Barnaby Bear walks steadily keeping woodland friends safe',
          caption: "Barnaby's steady paws keep everyone safe along steep meadow hills.",
        },
        {
          id: 'oliver_2_f4',
          image: STORY_ART.oliver2S4,
          alt: 'Oliver Owl, Pip Bunny, Barnaby Bear, and Milo Fox smiling together under musical sunbeams',
          caption: 'Every friend makes the whole meadow sing together in harmony!',
        },
      ],
    },
  ],
};

export function pickNextStoryIndex(lastIndex: 0 | 1 | undefined): 0 | 1 {
  if (lastIndex === undefined) return 0;
  return lastIndex === 0 ? 1 : 0;
}

export function clampStoryFrameIndex(next: number, totalFrames: number): number {
  if (totalFrames <= 0) return 0;
  return Math.max(0, Math.min(totalFrames - 1, next));
}

export function getAllFriendStories(): FriendStory[] {
  return [
    ...FRIEND_STORIES.pip,
    ...FRIEND_STORIES.barnaby,
    ...FRIEND_STORIES.milo,
    ...FRIEND_STORIES.oliver,
  ];
}
