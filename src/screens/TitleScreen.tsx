import React, { useEffect, useState } from 'react';
import { Lock, Music, Play, Volume2 } from 'lucide-react';
import { AnimalId, ANIMALS, ASSETS, ThemeId, THEMES } from '../game/catalog';
import { FRIEND_STORIES, pickNextStoryIndex } from '../game/friendStories';
import { FriendStoryPopup } from '../components/FriendStoryPopup';
import { BrandEmblemSvg } from '../components/StorybookArt';
import { speakFriendStory, speakSequence, stopSpeaking } from '../utils/audio';

interface TitleScreenProps {
  theme: ThemeId;
  voiceEnabled: boolean;
  musicEnabled: boolean;
  onToggleMusic: () => void;
  onUnlockMusic: () => void;
  onOpenGrownUps: () => void;
  onStart: () => void;
  onSayHello: () => void;
}

export function TitleScreen({
  theme,
  voiceEnabled,
  musicEnabled,
  onToggleMusic,
  onUnlockMusic,
  onOpenGrownUps,
  onStart,
  onSayHello,
}: TitleScreenProps) {
  const activeTheme = THEMES[theme];
  const [storyCursor, setStoryCursor] = useState<Partial<Record<AnimalId, 0 | 1>>>({});
  const [activeStory, setActiveStory] = useState<{
    animalId: AnimalId;
    index: 0 | 1;
    bounceSeq: number;
  } | null>(null);

  useEffect(() => {
    speakSequence([{ clipId: 'ui_title_welcome' }], voiceEnabled, {
      retryOnGestureIfBlocked: true,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSelectFriendStory = (animalId: AnimalId) => {
    onUnlockMusic();
    const nextIdx = pickNextStoryIndex(storyCursor[animalId]);
    setStoryCursor((prev) => ({ ...prev, [animalId]: nextIdx }));
    setActiveStory((prev) => ({
      animalId,
      index: nextIdx,
      bounceSeq: (prev?.bounceSeq ?? 0) + 1,
    }));
    speakFriendStory(FRIEND_STORIES[animalId][nextIdx], true);
  };

  const handleCloseStory = () => {
    stopSpeaking();
    setActiveStory(null);
  };

  const currentStory = activeStory
    ? FRIEND_STORIES[activeStory.animalId][activeStory.index]
    : null;
  const currentAnimal = activeStory ? ANIMALS[activeStory.animalId] : null;

  return (
    <main className="relative flex-1 w-full overflow-hidden flex flex-col items-center justify-between px-4 py-5 sm:py-7">
      {/* Full-bleed sunny storybook meadow backdrop */}
      <img
        src={ASSETS.meadowBg}
        alt="Sunny storybook meadow with daisies and fluffy clouds"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover object-bottom"
      />
      {/* Gentle themed top sunlit veil so emblem reads crisply */}
      <div
        className="absolute inset-0 pointer-events-none transition-colors duration-300"
        style={{
          backgroundImage:
            'linear-gradient(180deg, var(--theme-title-veil) 0%, transparent 55%, rgba(45,80,22,0.16) 100%)',
        }}
        aria-hidden="true"
      />

      {/* Top corner parent corner & calm music controls */}
      <div className="relative z-20 w-full max-w-6xl mx-auto flex items-center justify-end gap-2 sm:gap-2.5">
        <button
          type="button"
          onClick={onOpenGrownUps}
          aria-label="Open Grown-Up Corner"
          data-testid="home-grownups-btn"
          className="toy-btn flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl bg-[#EEF2FF]/95 text-[#3730A3] font-display font-bold text-sm border-2 border-[#C7D2FE] shadow-[0_4px_0_#818CF8] cursor-pointer whitespace-nowrap"
        >
          <Lock className="w-4 h-4 sm:w-5 sm:h-5" strokeWidth={2.5} />
          <span>Grown-Ups</span>
        </button>

        <button
          type="button"
          onClick={onToggleMusic}
          aria-label={musicEnabled ? 'Turn calm music off' : 'Turn calm music on'}
          title={musicEnabled ? 'Calm Music On' : 'Calm Music Off'}
          data-testid="title-toggle-music"
          className={`toy-btn flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl border-2 font-display font-bold text-sm cursor-pointer ${
            musicEnabled
              ? 'bg-[#FEF9C3]/95 text-[#92400E] border-[#FDE047] shadow-[0_4px_0_#EAB308]'
              : 'bg-[#FFFDF8]/90 text-[#786A5A] border-[#DED3C3] shadow-[0_4px_0_#C6B9A6]'
          }`}
        >
          <Music className="w-5 h-5" strokeWidth={2.5} />
          <span className="hidden sm:inline">
            {musicEnabled ? 'Music On' : 'Music Off'}
          </span>
        </button>
      </div>

      {/* Top Center Storybook Title Lockup */}
      <div className="relative z-10 flex flex-col items-center text-center mt-2 sm:mt-3 max-w-3xl">
        <div className="flex items-center justify-center gap-3 mb-3 anim-pop-in">
          <BrandEmblemSvg className="w-14 h-14 sm:w-16 sm:h-16 drop-shadow-md" />
        </div>
        <h1
          className="font-display font-bold leading-[1.02] tracking-tight anim-pop-in transition-colors duration-300"
          style={{
            color: 'var(--theme-ink)',
            fontSize: 'clamp(2.75rem, 6.2vw, 5.2rem)',
            textShadow:
              '0 4px 0 #FFFFFF, 0 0 24px rgba(255,253,245,0.9), 0 8px 20px rgba(74,48,24,0.16)',
            textWrap: 'balance',
          }}
        >
          Sunny Paws Math
        </h1>
        <p
          className="mt-3 font-body font-extrabold text-lg sm:text-2xl max-w-xl transition-colors duration-300"
          style={{
            color: 'var(--theme-ink)',
            textShadow: '0 2px 0 rgba(255,255,255,0.92)',
          }}
        >
          Count, play, and smile with animal friends
        </p>

        {/* Primary Play CTA + Voice hello */}
        <div className="mt-7 sm:mt-8 flex flex-wrap items-center justify-center gap-4">
          <button
            type="button"
            data-start="true"
            onClick={() => {
              setActiveStory(null);
              onStart();
            }}
            style={{
              backgroundColor: activeTheme.accentHex,
              boxShadow: `0 8px 0 ${activeTheme.accentDarkHex}, 0 14px 26px ${activeTheme.accentDarkHex}55`,
            }}
            className="toy-btn flex items-center gap-3 px-10 py-5 rounded-3xl text-white font-display font-bold text-2xl sm:text-3xl border-4 border-[#FFFDF8] cursor-pointer whitespace-nowrap"
          >
            <Play className="w-8 h-8 fill-white" strokeWidth={2.5} />
            <span>Let&apos;s Play!</span>
          </button>

          <button
            type="button"
            onClick={onSayHello}
            aria-label="Say hello with voice"
            style={{
              backgroundColor: activeTheme.secondaryHex,
              boxShadow: `0 6px 0 ${activeTheme.inkHex}55, 0 12px 20px ${activeTheme.secondaryHex}44`,
            }}
            className="toy-btn flex items-center justify-center w-16 h-16 rounded-full text-white border-4 border-[#FFFFFF] cursor-pointer"
          >
            <Volume2 className="w-7 h-7" strokeWidth={2.8} />
          </button>
        </div>
      </div>

      {/* Friend Story Card Overlay with 4 swipeable watercolor storybook illustrations */}
      {currentStory && currentAnimal && activeStory && (
        <FriendStoryPopup
          story={currentStory}
          animal={currentAnimal}
          bounceSeq={activeStory.bounceSeq}
          onReplayAudio={() => speakFriendStory(currentStory, true)}
          onSwitchStory={() => handleSelectFriendStory(activeStory.animalId)}
          onClose={handleCloseStory}
        />
      )}

      {/* Cheerful animal crew resting on the meadow — tap any friend to hear their kindness stories */}
      <div className="relative z-30 pointer-events-none w-full max-w-5xl mt-4 sm:mt-4 flex flex-col items-center">
        <p
          className="mb-2 font-display font-bold text-sm sm:text-base text-center"
          style={{
            color: 'var(--theme-ink)',
          }}
        >
          Tap a friend to hear a story
        </p>
        <div className="w-full flex items-end justify-center gap-3 sm:gap-7 px-2">
          {[
            { char: ANIMALS.pip, cls: 'anim-float-slow', tilt: '-rotate-3' },
            { char: ANIMALS.barnaby, cls: 'anim-float-alt', tilt: 'rotate-2' },
            { char: ANIMALS.milo, cls: 'anim-float-slow', tilt: '-rotate-2' },
            { char: ANIMALS.oliver, cls: 'anim-float-alt', tilt: 'rotate-3' },
          ].map(({ char, cls, tilt }) => {
            const isActive = activeStory?.animalId === char.id;
            const slotShown = storyCursor[char.id] !== undefined ? storyCursor[char.id]! + 1 : null;
            return (
              <button
                key={char.id}
                type="button"
                data-testid={`title-friend-${char.id}`}
                data-story-slot={slotShown ?? 0}
                onClick={() => handleSelectFriendStory(char.id)}
                aria-label={`Hear a story from ${char.name}`}
                className="pointer-events-auto group flex flex-col items-center cursor-pointer transition-transform hover:scale-105"
              >
                <div
                  key={isActive ? activeStory?.bounceSeq : 0}
                  style={
                    isActive
                      ? {
                          borderColor: char.accentHex,
                          boxShadow: `0 0 0 4px ${char.accentHex}44, 0 10px 22px rgba(74,48,24,0.22)`,
                        }
                      : undefined
                  }
                  className={`sticker-frame rounded-full overflow-hidden w-20 h-20 sm:w-28 sm:h-28 md:w-32 md:h-32 flex items-center justify-center ${tilt} ${
                    isActive ? 'anim-bounce-once' : cls
                  }`}
                >
                  <img
                    src={char.image}
                    alt={`${char.name} the ${char.role}`}
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="w-[92%] h-[92%] object-contain"
                  />
                </div>
                <span
                  className="mt-2 px-2.5 sm:px-3 py-0.5 rounded-full font-display font-bold text-xs sm:text-base bg-[#FFFDF7]/95 shadow-sm border whitespace-nowrap"
                  style={{
                    color: isActive ? char.accentHex : 'var(--theme-ink)',
                    borderColor: isActive ? char.accentHex : activeTheme.borderHex,
                  }}
                >
                  {isActive && slotShown ? `${char.name} (${slotShown}/2)` : char.name}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </main>
  );
}
