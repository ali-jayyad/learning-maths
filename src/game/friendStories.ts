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
  pipClover: resolveAppUrl('src/assets/images/pip_clover_story_1797941118735.jpg'),
  pipRibbonAnts: resolveAppUrl('src/assets/images/pip_ribbon_ants_1797942256037.jpg'),
  pipCarrots: resolveAppUrl('src/assets/images/pip_carrots_story_1797941121133.jpg'),
  barnabyHelpsPip: resolveAppUrl('src/assets/images/barnaby_helps_pip_1797942257568.jpg'),
  barnabyFriends: resolveAppUrl('src/assets/images/barnaby_friends_story_1797941122199.jpg'),
  barnabyDuckling: resolveAppUrl('src/assets/images/barnaby_duckling_story_1797941123595.jpg'),
  miloBrook: resolveAppUrl('src/assets/images/milo_brook_story_1797941124172.jpg'),
  miloBerryBasket: resolveAppUrl('src/assets/images/milo_berry_basket_1797942254388.jpg'),
  oliverLantern: resolveAppUrl('src/assets/images/oliver_lantern_story_1797941124412.jpg'),
  oliverMorningListen: resolveAppUrl('src/assets/images/oliver_morning_listen_1797942255009.jpg'),
  oliverHillWalk: resolveAppUrl('src/assets/images/oliver_hill_walk_1797942254604.jpg'),
  oliverMeadowHarmony: resolveAppUrl('src/assets/images/oliver_meadow_harmony_1797942254498.jpg'),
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
          image: STORY_ART.pipClover,
          alt: 'Pip the bunny spotting a tiny ant carrying a heavy crumb in the sunny meadow',
          caption: 'One sunny morning in the meadow, Pip spotted a tiny ant with a heavy crumb.',
          focalPosition: '58% 58%',
          zoomScale: 1.24,
        },
        {
          id: 'pip_1_f2',
          image: STORY_ART.pipClover,
          alt: 'Pip gently placing a green clover leaf as a bridge over a puddle for the tiny ant',
          caption: 'Pip gently laid a green clover leaf across the puddle like a little bridge.',
          focalPosition: '50% 60%',
          zoomScale: 1.0,
        },
        {
          id: 'pip_1_f3',
          image: STORY_ART.pipRibbonAnts,
          alt: 'Helpful brown ants carrying Pip pink silk bow ribbon back from a blossoming bush',
          caption: "Later, Pip's ribbon blew into a bush, and the grateful ants carried it right back!",
          focalPosition: '50% 56%',
          zoomScale: 1.0,
        },
        {
          id: 'pip_1_f4',
          image: STORY_ART.pipRibbonAnts,
          alt: 'Pip beaming joyfully beside the team of friendly ants bringing back her pink bow',
          caption: 'No matter how small you are, a kind heart makes big magic!',
          focalPosition: '60% 62%',
          zoomScale: 1.22,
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
          image: STORY_ART.pipCarrots,
          alt: 'Pip the bunny smiling with a bright crunchy carrot by the meadow fence',
          caption: 'Pip discovered sweet, crunchy carrots growing in the sunny meadow.',
          focalPosition: '44% 58%',
          zoomScale: 1.18,
        },
        {
          id: 'pip_2_f2',
          image: STORY_ART.pipCarrots,
          alt: 'Pip happily sharing a crunchy carrot with little squirrel by the fence',
          caption: 'Pip spotted a hungry little squirrel by the fence and shared her extra carrot.',
          focalPosition: '56% 60%',
          zoomScale: 1.0,
        },
        {
          id: 'pip_2_f3',
          image: STORY_ART.pipCarrots,
          alt: 'Green carrot-top sprouts planted neatly in warm garden soil',
          caption: 'They laughed together and tucked the green carrot tops into the warm soil!',
          focalPosition: '24% 68%',
          zoomScale: 1.28,
        },
        {
          id: 'pip_2_f4',
          image: STORY_ART.pipCarrots,
          alt: 'Pip and squirrel laughing together warmly in the daisy-framed meadow',
          caption: 'Sharing one treat turns into two big smiles every single time!',
          focalPosition: '50% 54%',
          zoomScale: 1.0,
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
          image: STORY_ART.barnabyHelpsPip,
          alt: 'Barnaby Bear kneeling kindly to brush grass off tiny Pip knee on the sunny path',
          caption: 'Barnaby paused his nap to gently help tiny Pip dust off his knees.',
          focalPosition: '50% 56%',
          zoomScale: 1.0,
        },
        {
          id: 'barnaby_1_f2',
          image: STORY_ART.barnabyFriends,
          alt: 'A golden honey jar wedged safely beneath a mossy oak log',
          caption: "The next week, Barnaby's favorite honey jar got stuck under a narrow mossy log!",
          focalPosition: '52% 62%',
          zoomScale: 1.24,
        },
        {
          id: 'barnaby_1_f3',
          image: STORY_ART.barnabyFriends,
          alt: 'Barnaby Bear and quick little Pip rescuing the glowing golden honey jar together',
          caption: 'Small, quick Pip squeezed right in and helped Barnaby rescue the honey jar!',
          focalPosition: '50% 55%',
          zoomScale: 1.0,
        },
        {
          id: 'barnaby_1_f4',
          image: STORY_ART.oliverMeadowHarmony,
          alt: 'Barnaby Bear smiling warmly with Pip and his woodland friends in the sunny meadow',
          caption: 'Being gentle and helpful always builds the strongest friendships!',
          focalPosition: '54% 58%',
          zoomScale: 1.04,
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
          image: STORY_ART.barnabyDuckling,
          alt: 'Fluffy yellow duckling peeking cautiously beside the tall meadow grass',
          caption: 'Baby duckling felt scared when she lost her way in the tall grass.',
          focalPosition: '54% 72%',
          zoomScale: 1.32,
        },
        {
          id: 'barnaby_2_f2',
          image: STORY_ART.barnabyDuckling,
          alt: 'Barnaby Bear bending gently to hold paws with the fluffy yellow duckling',
          caption: 'Barnaby did not rush—he held out his big warm paw with a gentle smile.',
          focalPosition: '46% 64%',
          zoomScale: 1.2,
        },
        {
          id: 'barnaby_2_f3',
          image: STORY_ART.barnabyDuckling,
          alt: 'Barnaby Bear and baby duckling walking slowly along the daisy path toward the pond',
          caption: 'Together they counted five calm, slow steps along the daisy-lined path.',
          focalPosition: '50% 56%',
          zoomScale: 1.0,
        },
        {
          id: 'barnaby_2_f4',
          image: STORY_ART.barnabyDuckling,
          alt: 'Peaceful sunlit meadow pond waiting warmly ahead',
          caption: 'True strength is how kindly you help someone feel safe!',
          focalPosition: '62% 40%',
          zoomScale: 1.24,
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
          image: STORY_ART.miloBrook,
          alt: 'Sparkling woodland brook where smooth pebbles splash gently',
          caption: 'At first, splash—every pebble tumbled right into the sparkling brook!',
          focalPosition: '58% 72%',
          zoomScale: 1.28,
        },
        {
          id: 'milo_1_f2',
          image: STORY_ART.oliverMeadowHarmony,
          alt: 'Wise Oliver Owl encouraging Milo Fox with a gentle idea in the sunny meadow',
          caption: 'Oliver showed Milo how to line the stones up from smallest to biggest.',
          focalPosition: '48% 58%',
          zoomScale: 1.0,
        },
        {
          id: 'milo_1_f3',
          image: STORY_ART.miloBrook,
          alt: 'Milo Fox placing four sorted stepping pebbles across the brook',
          caption: 'On try number four, the stepping-stone bridge stood strong and steady!',
          focalPosition: '50% 56%',
          zoomScale: 1.0,
        },
        {
          id: 'milo_1_f4',
          image: STORY_ART.miloBrook,
          alt: 'Smiling Milo Fox proud of his pebble bridge in the sunny meadow',
          caption: 'Every mistake is just a clue teaching your clever brain how to grow!',
          focalPosition: '44% 46%',
          zoomScale: 1.24,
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
          image: STORY_ART.miloBerryBasket,
          alt: 'Fluttering pastel butterflies above wild red and blue berry bushes',
          caption: "While chasing butterflies, Milo bumped right into Barnaby's berry basket!",
          focalPosition: '76% 58%',
          zoomScale: 1.28,
        },
        {
          id: 'milo_2_f2',
          image: STORY_ART.miloBerryBasket,
          alt: 'Milo Fox bravely speaking honestly with Barnaby Bear by the berry basket',
          caption: "Milo listened to his heart, told the truth, and said, \"I'm sorry.\"",
          focalPosition: '42% 54%',
          zoomScale: 1.22,
        },
        {
          id: 'milo_2_f3',
          image: STORY_ART.miloBerryBasket,
          alt: 'Milo and Barnaby happily filling a woven wicker basket overflowing with fresh berries',
          caption: 'Together they picked fresh berries—twice as many as before!',
          focalPosition: '50% 56%',
          zoomScale: 1.0,
        },
        {
          id: 'milo_2_f4',
          image: STORY_ART.miloBerryBasket,
          alt: 'Milo Fox and Barnaby Bear smiling brightly together beside fluttering butterflies',
          caption: 'Telling the truth and helping fix a mess makes trust shine even brighter!',
          focalPosition: '50% 52%',
          zoomScale: 1.0,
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
          image: STORY_ART.oliverLantern,
          alt: 'Bluebirds flying through misty twilight above the meadow trees',
          caption: 'One misty evening, the meadow birds could not find their oak tree in the dark.',
          focalPosition: '76% 36%',
          zoomScale: 1.28,
        },
        {
          id: 'oliver_1_f2',
          image: STORY_ART.oliverLantern,
          alt: 'Warm golden fireflies glowing softly across the twilight sky',
          caption: 'Oliver saw tiny fireflies glowing together to light the whole evening sky.',
          focalPosition: '48% 36%',
          zoomScale: 1.22,
        },
        {
          id: 'oliver_1_f3',
          image: STORY_ART.oliverLantern,
          alt: 'Oliver Owl perched kindly with a warm golden lantern guiding bluebirds home',
          caption: 'So Oliver lit his warm lantern and hooted softly to guide them home!',
          focalPosition: '50% 52%',
          zoomScale: 1.0,
        },
        {
          id: 'oliver_1_f4',
          image: STORY_ART.oliverLantern,
          alt: 'Little bluebirds landing happily in their cozy mossy oak nest',
          caption: "Even one gentle voice can light someone's whole way!",
          focalPosition: '76% 68%',
          zoomScale: 1.28,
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
          image: STORY_ART.oliverMorningListen,
          alt: 'Oliver Owl listening peacefully at sunrise while Pip hops joyfully past morning daisies',
          caption: "One quiet morning, Oliver noticed Pip's quick hops woke the sleeping flowers!",
          focalPosition: '50% 54%',
          zoomScale: 1.0,
        },
        {
          id: 'oliver_2_f2',
          image: STORY_ART.oliverHillWalk,
          alt: 'Oliver Owl watching warmly from a branch as Barnaby Bear walks steadily with forest friends',
          caption: "Barnaby's calm, steady paws kept every little friend safe on steep hills.",
          focalPosition: '50% 54%',
          zoomScale: 1.0,
        },
        {
          id: 'oliver_2_f3',
          image: STORY_ART.oliverMorningListen,
          alt: 'Oliver Owl smiling thoughtfully on a mossy oak branch in warm golden morning light',
          caption: 'Oliver stopped, listened closely, and saw the gift inside each friend.',
          focalPosition: '30% 42%',
          zoomScale: 1.32,
        },
        {
          id: 'oliver_2_f4',
          image: STORY_ART.oliverMeadowHarmony,
          alt: 'Oliver Owl, Pip Bunny, Barnaby Bear, and Milo Fox smiling together under golden musical sunbeams',
          caption: 'Appreciating what makes each friend special lets the meadow sing in harmony!',
          focalPosition: '50% 54%',
          zoomScale: 1.0,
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
