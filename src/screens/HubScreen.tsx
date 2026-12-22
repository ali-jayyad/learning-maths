import React, { useEffect, useState } from 'react';
import { Award, Volume2 } from 'lucide-react';
import { ActivityId, AnimalId, ANIMALS, STICKERS, ThemeId, THEMES } from '../game/catalog';
import { nextStickerToUnlock, PlayerProgress } from '../game/mathLogic';
import { StarIcon, StickerIconSvg } from '../components/StorybookArt';
import { playAnimalBouncySfx } from '../utils/audio';

const HUB_FRIENDS: ReadonlyArray<{
  id: AnimalId;
  cheers: readonly string[];
  cardBg: string;
  borderHex: string;
  shadowHex: string;
}> = [
  {
    id: 'pip',
    cheers: ['Boing! Hop!', 'Yay! Hi pal!'],
    cardBg: '#FFF4E6',
    borderHex: '#FDBA74',
    shadowHex: '#EA580C',
  },
  {
    id: 'barnaby',
    cheers: ['Bear hug!', 'High five!'],
    cardBg: '#EBF8FF',
    borderHex: '#7DD3FC',
    shadowHex: '#0284C7',
  },
  {
    id: 'milo',
    cheers: ['Yippee!', 'Zoom, zoom!'],
    cardBg: '#ECFDF5',
    borderHex: '#6EE7B7',
    shadowHex: '#059669',
  },
  {
    id: 'oliver',
    cheers: ['Hoo-hoo!', 'Flap, flap!'],
    cardBg: '#F5F3FF',
    borderHex: '#C4B5FD',
    shadowHex: '#7C3AED',
  },
];

interface HubScreenProps {
  activeName: string;
  theme: ThemeId;
  progress: PlayerProgress;
  onSelectActivity: (activity: ActivityId) => void;
  onOpenStickers: () => void;
  onSpeakWelcome: () => void;
}

interface GameCardSpec {
  id: ActivityId;
  title: string;
  subtitle: string;
  animalId: keyof typeof ANIMALS;
  cardBg: string;
  border: string;
  shadow: string;
  btnBg: string;
  btnShadow: string;
  symbol: string;
}

const MATH_CARDS: GameCardSpec[] = [
  {
    id: 'counting',
    title: 'Basket Count',
    subtitle: 'Drag treats into the basket',
    animalId: 'pip',
    cardBg: '#FFF4E6',
    border: '#FDBA74',
    shadow: '#EA580C',
    btnBg: '#F97316',
    btnShadow: '#C2410C',
    symbol: '1 2 3',
  },
  {
    id: 'fingers',
    title: 'Finger Fun',
    subtitle: 'Count together on hands',
    animalId: 'barnaby',
    cardBg: '#EBF8FF',
    border: '#7DD3FC',
    shadow: '#0284C7',
    btnBg: '#0EA5E9',
    btnShadow: '#0369A1',
    symbol: '1–10',
  },
  {
    id: 'addition',
    title: 'Add Together',
    subtitle: 'Put two groups together',
    animalId: 'milo',
    cardBg: '#ECFDF5',
    border: '#6EE7B7',
    shadow: '#059669',
    btnBg: '#10B981',
    btnShadow: '#047857',
    symbol: '2 + 3',
  },
  {
    id: 'subtraction',
    title: 'Take Away',
    subtitle: 'Count how many are left',
    animalId: 'oliver',
    cardBg: '#F5F3FF',
    border: '#C4B5FD',
    shadow: '#7C3AED',
    btnBg: '#8B5CF6',
    btnShadow: '#6D28D9',
    symbol: '5 − 2',
  },
];

const EXPLORE_CARDS: GameCardSpec[] = [
  {
    id: 'compare',
    title: 'More or Fewer',
    subtitle: 'Compare two treat plates',
    animalId: 'pip',
    cardBg: '#FFF1F2',
    border: '#FDA4AF',
    shadow: '#E11D48',
    btnBg: '#E11D48',
    btnShadow: '#9F1239',
    symbol: '> <',
  },
  {
    id: 'patterns',
    title: 'Patterns',
    subtitle: 'Find what comes next',
    animalId: 'milo',
    cardBg: '#FFFBEB',
    border: '#FCD34D',
    shadow: '#D97706',
    btnBg: '#D97706',
    btnShadow: '#92400E',
    symbol: 'A B A',
  },
  {
    id: 'shapes',
    title: 'Shape Match',
    subtitle: 'Spot smiling shapes',
    animalId: 'oliver',
    cardBg: '#F0FDFA',
    border: '#5EEAD4',
    shadow: '#0D9488',
    btnBg: '#0D9488',
    btnShadow: '#115E59',
    symbol: '● ▲ ★',
  },
  {
    id: 'order',
    title: 'Number Order',
    subtitle: 'Build a number bridge',
    animalId: 'barnaby',
    cardBg: '#EEF2FF',
    border: '#A5B4FC',
    shadow: '#4F46E5',
    btnBg: '#4F46E5',
    btnShadow: '#3730A3',
    symbol: '1→4',
  },
];

const HANDS_ON_CARDS: GameCardSpec[] = [
  {
    id: 'tracing',
    title: 'Number Trace',
    subtitle: 'Trace dotted numbers 1 to 10',
    animalId: 'pip',
    cardBg: '#FDF2F8',
    border: '#F9A8D4',
    shadow: '#DB2777',
    btnBg: '#DB2777',
    btnShadow: '#9D174D',
    symbol: '1–10 ✎',
  },
  {
    id: 'clock',
    title: 'Sunny Clock',
    subtitle: 'Learn to read a talking clock',
    animalId: 'oliver',
    cardBg: '#FFF7ED',
    border: '#FDBA74',
    shadow: '#EA580C',
    btnBg: '#EA580C',
    btnShadow: '#9A3412',
    symbol: '3:00',
  },
];

function ActivityCard({
  card,
  solved,
  isLevel2,
  onSelect,
}: {
  card: GameCardSpec;
  solved: number;
  isLevel2: boolean;
  onSelect: () => void;
}) {
  const animal = ANIMALS[card.animalId];
  return (
    <button
      type="button"
      onClick={onSelect}
      style={{
        backgroundColor: card.cardBg,
        borderColor: card.border,
        boxShadow: `0 7px 0 ${card.shadow}33, 0 12px 20px rgba(74,48,24,0.08)`,
      }}
      className="toy-card group rounded-[26px] border-3 p-4 flex flex-col items-center text-center cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#F59E0B]"
    >
      <div className="relative w-28 h-28 sm:w-32 sm:h-32 flex items-center justify-center mb-2">
        <div
          className="absolute inset-1.5 rounded-full bg-[#FFFDF7]/90 border-4 border-white shadow-sm"
          aria-hidden="true"
        />
        <img
          src={animal.image}
          alt={animal.name}
          referrerPolicy="no-referrer"
          className="relative z-10 w-[86%] h-[86%] object-contain rounded-full group-hover:scale-105 transition-transform mix-blend-multiply"
        />
        <span
          className="absolute -bottom-1 right-0 z-20 px-2.5 py-0.5 rounded-xl font-display font-bold text-xs sm:text-sm text-white shadow-sm"
          style={{ backgroundColor: card.btnBg }}
        >
          {card.symbol}
        </span>
      </div>

      <h3 className="font-display font-bold text-xl text-[#3A2514] leading-tight">
        {card.title}
      </h3>
      <p className="text-[#6B5038] font-bold text-xs sm:text-sm mt-1 mb-3">
        {card.subtitle}
      </p>

      <div className="w-full mt-auto flex flex-col gap-2">
        <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-[#7A5B3E] tabular-nums">
          <StarIcon className="w-3.5 h-3.5" />
          <span>{solved} played</span>
          {isLevel2 && (
            <span className="px-1.5 py-0.5 rounded-md bg-[#DCFCE7] text-[#15803D] font-display text-[10px]">
              Lv 2
            </span>
          )}
        </div>
        <span
          className="w-full py-2.5 rounded-2xl font-display font-bold text-base text-white block"
          style={{
            backgroundColor: card.btnBg,
            boxShadow: `0 4px 0 ${card.btnShadow}`,
          }}
        >
          Play!
        </span>
      </div>
    </button>
  );
}

export function HubScreen({
  activeName,
  theme,
  progress,
  onSelectActivity,
  onOpenStickers,
  onSpeakWelcome,
}: HubScreenProps) {
  const activeTheme = THEMES[theme];
  const nextSticker = nextStickerToUnlock(progress.stars);
  const progressPct = nextSticker
    ? Math.min(100, Math.round((progress.stars / nextSticker.unlockStars) * 100))
    : 100;

  const [bounceCounts, setBounceCounts] = useState<Record<AnimalId, number>>({
    pip: 0,
    barnaby: 0,
    milo: 0,
    oliver: 0,
  });
  const [activeCheer, setActiveCheer] = useState<{
    id: AnimalId;
    text: string;
    seq: number;
  } | null>(null);

  useEffect(() => {
    if (!activeCheer) return;
    const timer = window.setTimeout(() => setActiveCheer(null), 1600);
    return () => window.clearTimeout(timer);
  }, [activeCheer]);

  const handleTapFriend = (friend: (typeof HUB_FRIENDS)[number]) => {
    const nextCount = bounceCounts[friend.id] + 1;
    setBounceCounts((prev) => ({ ...prev, [friend.id]: nextCount }));
    const cheer = friend.cheers[(nextCount - 1) % friend.cheers.length];
    setActiveCheer({ id: friend.id, text: cheer, seq: nextCount });
    playAnimalBouncySfx(progress.soundEnabled, friend.id);
  };

  return (
    <main className="w-full max-w-6xl mx-auto px-4 sm:px-6 pb-10 pt-2">
      {/* Greeting */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
        <div>
          <h1
            className="font-display font-bold text-3xl sm:text-4xl tracking-tight transition-colors duration-300"
            style={{ color: 'var(--theme-ink)' }}
          >
            Hi, {activeName}! Pick a Game!
          </h1>
          <p
            className="font-bold text-sm sm:text-base mt-0.5 transition-colors duration-300"
            style={{ color: 'var(--theme-muted)' }}
          >
            Play 5 quick puzzles to win a shiny trophy and level up gently!
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          <button
            type="button"
            onClick={onSpeakWelcome}
            style={{
              color: activeTheme.accentDarkHex,
              borderColor: activeTheme.borderHex,
              boxShadow: `0 5px 0 ${activeTheme.borderHex}`,
            }}
            className="toy-btn flex items-center gap-2 px-4 sm:px-5 py-2 rounded-2xl bg-[#FFFDF8] font-display font-semibold text-sm sm:text-base border-2 cursor-pointer whitespace-nowrap"
          >
            <Volume2 className="w-5 h-5" strokeWidth={2.8} />
            <span>Listen</span>
          </button>
        </div>
      </div>

      {/* Interactive Animal Friends Row */}
      <section className="mb-6" aria-label="Tap your animal friends">
        <div className="flex items-center justify-between mb-2.5">
          <h2
            className="font-display font-bold text-base sm:text-lg transition-colors duration-300"
            style={{ color: 'var(--theme-muted)' }}
          >
            Tap a Friend to Bounce &amp; Say Hi!
          </h2>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
          {HUB_FRIENDS.map((friend) => {
            const animal = ANIMALS[friend.id];
            const taps = bounceCounts[friend.id];
            const cheerShown = activeCheer?.id === friend.id ? activeCheer.text : null;
            return (
              <button
                key={friend.id}
                type="button"
                data-testid={`hub-friend-${friend.id}`}
                data-bounce-count={taps}
                onClick={() => handleTapFriend(friend)}
                aria-label={`Bounce ${animal.name} the ${animal.role}`}
                style={{
                  backgroundColor: friend.cardBg,
                  borderColor: friend.borderHex,
                  boxShadow: `0 5px 0 ${friend.shadowHex}33, 0 8px 16px rgba(74,48,24,0.06)`,
                }}
                className="toy-btn relative rounded-3xl border-2 px-3 py-2.5 flex items-center gap-3 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#F59E0B]"
              >
                <div
                  key={taps}
                  className={`relative w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-[#FFFDF8] border-3 border-white shadow-sm flex items-center justify-center shrink-0 ${
                    taps > 0 ? 'anim-bounce-once' : ''
                  }`}
                >
                  <img
                    src={animal.image}
                    alt={animal.name}
                    referrerPolicy="no-referrer"
                    className="w-[88%] h-[88%] object-contain rounded-full mix-blend-multiply"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-display font-bold text-base sm:text-lg text-[#3A2514] leading-tight">
                    {animal.name}
                  </p>
                  <p
                    className="text-xs font-extrabold leading-tight mt-0.5"
                    style={{ color: cheerShown ? friend.shadowHex : '#7A5B3E' }}
                  >
                    {cheerShown ?? 'Say hi!'}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Section 1: Hands-On & Time (NEW featured skills) */}
      <section className="mb-6">
        <h2
          className="font-display font-bold text-lg mb-3 transition-colors duration-300"
          style={{ color: 'var(--theme-muted)' }}
        >
          Hands-On &amp; Time
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
          {HANDS_ON_CARDS.map((card) => (
            <ActivityCard
              key={card.id}
              card={card}
              solved={progress.completedByActivity[card.id] ?? 0}
              isLevel2={progress.activityDifficulty[card.id] === 'medium'}
              onSelect={() => onSelectActivity(card.id)}
            />
          ))}
        </div>
      </section>

      {/* Section 2: Numbers & Math */}
      <section className="mb-6">
        <h2
          className="font-display font-bold text-lg mb-3 transition-colors duration-300"
          style={{ color: 'var(--theme-muted)' }}
        >
          Numbers &amp; Math
        </h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {MATH_CARDS.map((card) => (
            <ActivityCard
              key={card.id}
              card={card}
              solved={progress.completedByActivity[card.id] ?? 0}
              isLevel2={progress.activityDifficulty[card.id] === 'medium'}
              onSelect={() => onSelectActivity(card.id)}
            />
          ))}
        </div>
      </section>

      {/* Section 3: More Early Math Adventures */}
      <section className="mb-7">
        <h2
          className="font-display font-bold text-lg mb-3 transition-colors duration-300"
          style={{ color: 'var(--theme-muted)' }}
        >
          Compare, Patterns &amp; Shapes
        </h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {EXPLORE_CARDS.map((card) => (
            <ActivityCard
              key={card.id}
              card={card}
              solved={progress.completedByActivity[card.id] ?? 0}
              isLevel2={progress.activityDifficulty[card.id] === 'medium'}
              onSelect={() => onSelectActivity(card.id)}
            />
          ))}
        </div>
      </section>

      {/* Sticker Book Progress Banner */}
      <button
        type="button"
        onClick={onOpenStickers}
        style={{
          borderColor: 'var(--theme-banner-border)',
          boxShadow: `0 7px 0 var(--theme-banner-shadow), 0 12px 22px rgba(22,50,79,0.08)`,
        }}
        className="toy-card w-full rounded-[28px] bg-[#FFFDF8] border-3 p-5 flex flex-col sm:flex-row items-center gap-4 text-left cursor-pointer"
      >
        <div
          className="w-14 h-14 rounded-2xl border-2 flex items-center justify-center shrink-0"
          style={{
            backgroundColor: activeTheme.softBg,
            borderColor: activeTheme.borderHex,
          }}
        >
          {nextSticker ? (
            <StickerIconSvg icon={nextSticker.icon} className="w-11 h-11" />
          ) : (
            <Award
              className="w-8 h-8"
              style={{ color: activeTheme.accentHex }}
              strokeWidth={2.5}
            />
          )}
        </div>

        <div className="flex-1 w-full">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
            <h3
              className="font-display font-bold text-xl"
              style={{ color: 'var(--theme-ink)' }}
            >
              My Sticker Book ({progress.unlockedStickerIds.length}/{STICKERS.length})
            </h3>
            <span
              className="font-display font-bold text-sm tabular-nums"
              style={{ color: activeTheme.accentDarkHex }}
            >
              {nextSticker
                ? (() => {
                    const left = nextSticker.unlockStars - progress.stars;
                    return `${left} more ${left === 1 ? 'star' : 'stars'} for ${nextSticker.name}!`;
                  })()
                : 'You unlocked every sticker!'}
            </span>
          </div>
          <div
            className="w-full h-3.5 rounded-full overflow-hidden border"
            style={{
              backgroundColor: 'var(--theme-track-bg)',
              borderColor: 'var(--theme-track-border)',
            }}
          >
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${progressPct}%`,
                backgroundImage:
                  'linear-gradient(90deg, var(--theme-banner-from), var(--theme-banner-to))',
              }}
            />
          </div>
        </div>

        <span
          className="shrink-0 px-5 py-2.5 rounded-2xl text-white font-display font-bold text-base whitespace-nowrap"
          style={{
            backgroundColor: activeTheme.accentHex,
            boxShadow: `0 4px 0 ${activeTheme.accentDarkHex}`,
          }}
        >
          Open Album
        </span>
      </button>
    </main>
  );
}
