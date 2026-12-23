import React from 'react';
import { Home, RotateCcw, Sparkles, Trophy } from 'lucide-react';
import { AnimalCharacter, BADGES, STICKERS } from '../game/catalog';
import { ROUND_TROPHY_BONUS } from '../game/mathLogic';
import { StarIcon, StickerIconSvg } from './StorybookArt';

interface RoundCelebrationProps {
  animal: AnimalCharacter;
  gameTitle: string;
  roundStarsEarned: number;
  unlockedStickerIds: string[];
  unlockedBadgeIds: string[];
  onPlayAgain: () => void;
  onGoHub: () => void;
}

export function RoundCelebration({
  animal,
  gameTitle,
  roundStarsEarned,
  unlockedStickerIds,
  unlockedBadgeIds,
  onPlayAgain,
  onGoHub,
}: RoundCelebrationProps) {
  const newStickers = STICKERS.filter((s) => unlockedStickerIds.includes(s.id));
  const newBadges = BADGES.filter((b) => unlockedBadgeIds.includes(b.id));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#3A2514]/45"
      role="dialog"
      aria-modal="true"
      aria-label="Round complete celebration"
      data-testid="round-celebration"
    >
      <div className="w-full max-w-lg rounded-[36px] bg-[#FFFDF8] border-4 border-[#FBBF24] shadow-[0_12px_0_#D97706,0_24px_48px_rgba(58,37,20,0.3)] p-6 sm:p-8 text-center anim-pop-in">
        {/* Trophy + Cheering Animal */}
        <div className="flex items-center justify-center gap-4 mb-4">
          <div className="w-20 h-20 rounded-full bg-[#FEF3C7] border-4 border-[#FBBF24] overflow-hidden anim-float-slow">
            <img
              src={animal.image}
              alt={animal.name}
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain mix-blend-multiply"
            />
          </div>
          <div className="w-24 h-24 rounded-3xl bg-gradient-to-b from-[#FDE047] to-[#F59E0B] border-4 border-white shadow-[0_6px_0_#B45309] flex items-center justify-center anim-bounce-once">
            <Trophy className="w-14 h-14 text-white drop-shadow" strokeWidth={2.5} />
          </div>
        </div>

        <h2 className="font-display font-bold text-3xl sm:text-4xl text-[#3A2514]">
          Hooray! Trophy Time!
        </h2>
        <p className="text-[#6B5038] font-bold text-base sm:text-lg mt-1">
          You finished all 5 {gameTitle} puzzles with {animal.name}!
        </p>

        {/* Stars Earned Summary */}
        <div className="mt-5 rounded-3xl bg-[#FFF7DF] border-2 border-[#FCD34D] p-4 flex items-center justify-center gap-4">
          <div className="flex items-center gap-2">
            <StarIcon className="w-9 h-9" />
            <span className="font-display font-bold text-3xl text-[#92400E] tabular-nums">
              +{roundStarsEarned + ROUND_TROPHY_BONUS}
            </span>
          </div>
          <div className="text-left text-sm font-bold text-[#785A3A]">
            <div>{roundStarsEarned} puzzle stars</div>
            <div className="text-[#D97706]">+{ROUND_TROPHY_BONUS} trophy bonus!</div>
          </div>
        </div>

        {/* New Stickers / Badges */}
        {(newStickers.length > 0 || newBadges.length > 0) && (
          <div className="mt-4 rounded-2xl bg-[#FDF2F8] border-2 border-[#F9A8D4] p-3">
            <div className="flex items-center justify-center gap-1.5 text-sm font-display font-bold text-[#BE185D] mb-2">
              <Sparkles className="w-4 h-4" />
              <span>New Rewards Unlocked!</span>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3">
              {newStickers.map((st) => (
                <div
                  key={st.id}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-white border-2 border-[#F9A8D4]"
                >
                  <StickerIconSvg icon={st.icon} className="w-7 h-7" />
                  <span className="font-display font-bold text-sm text-[#3A2514]">
                    {st.name}
                  </span>
                </div>
              ))}
              {newBadges.map((bd) => (
                <div
                  key={bd.id}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-white border-2"
                  style={{ borderColor: bd.colorHex }}
                >
                  <Trophy className="w-5 h-5" style={{ color: bd.colorHex }} />
                  <span className="font-display font-bold text-sm text-[#3A2514]">
                    {bd.name}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            type="button"
            onClick={onPlayAgain}
            className="toy-btn w-full sm:w-auto flex items-center justify-center gap-2 px-7 py-4 rounded-3xl bg-[#10B981] text-white font-display font-bold text-xl border-4 border-white shadow-[0_6px_0_#047857] cursor-pointer"
          >
            <RotateCcw className="w-6 h-6" strokeWidth={2.8} />
            <span>Play Again!</span>
          </button>

          <button
            type="button"
            onClick={onGoHub}
            className="toy-btn anim-next-bounce w-full sm:w-auto flex items-center justify-center gap-2 px-7 py-4 rounded-3xl bg-[#F97316] text-white font-display font-bold text-xl border-4 border-white shadow-[0_6px_0_#C2410C] ring-4 ring-[#FDBA74]/70 cursor-pointer"
          >
            <Home className="w-6 h-6" strokeWidth={2.8} />
            <span>Pick a Game</span>
          </button>
        </div>
      </div>
    </div>
  );
}
