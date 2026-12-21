import React, { useEffect, useRef, useState } from 'react';
import { Check, Lightbulb, RefreshCw, Sparkles, Volume2 } from 'lucide-react';
import { ANIMALS, PRAISE_PHRASES, RETRY_PHRASES } from '../game/catalog';
import {
  ActivityDifficulty,
  CountingRound,
  generateCountingRound,
  numberWord,
  pickOne,
  pluralizeItem,
  ROUND_LENGTH,
  ROUND_TROPHY_BONUS,
} from '../game/mathLogic';
import {
  CollectibleItemSvg,
  StarIcon,
  WovenBasketSvg,
} from '../components/StorybookArt';
import { AnimalCompanion, CompanionMood } from '../components/AnimalCompanion';
import { RoundProgressBar } from '../components/RoundProgressBar';
import { RoundCelebration } from '../components/RoundCelebration';
import {
  playBasketDropSfx,
  playGentleRetrySfx,
  playPopSfx,
  playSuccessChimeSfx,
  speakFeedback,
  speakGameIntro,
  speakText,
} from '../utils/audio';

interface CountingBasketScreenProps {
  initialDifficulty: ActivityDifficulty;
  voiceEnabled: boolean;
  soundEnabled: boolean;
  onChangeDifficulty: (diff: ActivityDifficulty) => void;
  onRoundComplete: (stars: number) => {
    newStickerIds: string[];
    newBadgeIds: string[];
    leveledUp: boolean;
    newDifficulty: ActivityDifficulty;
  };
  onGoHub: () => void;
}

interface PoolToken {
  id: number;
  inBasket: boolean;
}

export function CountingBasketScreen({
  initialDifficulty,
  voiceEnabled,
  soundEnabled,
  onChangeDifficulty,
  onRoundComplete,
  onGoHub,
}: CountingBasketScreenProps) {
  const [difficulty, setDifficulty] = useState<ActivityDifficulty>(initialDifficulty);
  const [round, setRound] = useState<CountingRound>(() =>
    generateCountingRound(initialDifficulty)
  );
  const [tokens, setTokens] = useState<PoolToken[]>(() =>
    Array.from({ length: round.poolCount }, (_, i) => ({
      id: i,
      inBasket: false,
    }))
  );
  const [step, setStep] = useState(1);
  const [completed, setCompleted] = useState(0);
  const [status, setStatus] = useState<'playing' | 'success' | 'retry'>('playing');
  const [mood, setMood] = useState<CompanionMood>('idle');
  const [feedbackMsg, setFeedbackMsg] = useState<string>('');
  const [isOverBasket, setIsOverBasket] = useState(false);
  const [dragging, setDragging] = useState<{
    id: number;
    x: number;
    y: number;
  } | null>(null);
  const [basketBounce, setBasketBounce] = useState(0);
  const [rewardNote, setRewardNote] = useState<string>('');
  const [showFinale, setShowFinale] = useState(false);
  const [earnedStickers, setEarnedStickers] = useState<string[]>([]);
  const [earnedBadges, setEarnedBadges] = useState<string[]>([]);

  const basketRef = useRef<HTMLDivElement | null>(null);
  const hasIntroRef = useRef(false);
  const basketItems = tokens.filter((t) => t.inBasket);
  const outsideItems = tokens.filter((t) => !t.inBasket);
  const countInBasket = basketItems.length;

  useEffect(() => {
    setDifficulty(initialDifficulty);
  }, [initialDifficulty]);

  useEffect(() => {
    if (!hasIntroRef.current) {
      hasIntroRef.current = true;
      speakGameIntro('counting', round.prompt, voiceEnabled);
    } else {
      speakFeedback('next', voiceEnabled, { thenText: round.prompt });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round]);

  const startFreshSeries = (nextDiff = difficulty) => {
    const next = generateCountingRound(nextDiff);
    setDifficulty(nextDiff);
    onChangeDifficulty(nextDiff);
    setStep(1);
    setCompleted(0);
    setEarnedStickers([]);
    setEarnedBadges([]);
    setShowFinale(false);
    setRound(next);
    setTokens(
      Array.from({ length: next.poolCount }, (_, i) => ({
        id: i,
        inBasket: false,
      }))
    );
    setStatus('playing');
    setMood('idle');
    setFeedbackMsg('');
    setRewardNote('');
    setDragging(null);
    setIsOverBasket(false);
  };

  const startNextRound = () => {
    if (completed >= ROUND_LENGTH) {
      setShowFinale(true);
      return;
    }
    const next = generateCountingRound(difficulty, round.target);
    setStep((s) => s + 1);
    setRound(next);
    setTokens(
      Array.from({ length: next.poolCount }, (_, i) => ({
        id: i,
        inBasket: false,
      }))
    );
    setStatus('playing');
    setMood('idle');
    setFeedbackMsg('');
    setRewardNote('');
    setDragging(null);
    setIsOverBasket(false);
  };

  const toggleTokenInBasket = (id: number, forceIn?: boolean) => {
    if (status === 'success') return;
    setTokens((prev) => {
      const targetToken = prev.find((t) => t.id === id);
      if (!targetToken) return prev;
      const nextIn = forceIn !== undefined ? forceIn : !targetToken.inBasket;
      if (targetToken.inBasket === nextIn) return prev;

      const updated = prev.map((t) =>
        t.id === id ? { ...t, inBasket: nextIn } : t
      );
      const newCount = updated.filter((t) => t.inBasket).length;
      if (nextIn) {
        playBasketDropSfx(soundEnabled, newCount);
        speakText(numberWord(newCount), voiceEnabled, { rate: 1.0 });
        setBasketBounce((b) => b + 1);
      } else {
        playPopSfx(soundEnabled, -1);
      }
      if (status === 'retry') {
        setStatus('playing');
        setMood('idle');
        setFeedbackMsg('');
      }
      return updated;
    });
  };

  const handlePointerDownItem = (
    e: React.PointerEvent<HTMLButtonElement>,
    token: PoolToken
  ) => {
    if (status === 'success') return;
    const startX = e.clientX;
    const startY = e.clientY;
    let moved = false;

    const handleMove = (ev: PointerEvent) => {
      const dist = Math.hypot(ev.clientX - startX, ev.clientY - startY);
      if (dist > 8) {
        moved = true;
        setDragging({ id: token.id, x: ev.clientX, y: ev.clientY });
        const rect = basketRef.current?.getBoundingClientRect();
        if (rect) {
          const inside =
            ev.clientX >= rect.left - 24 &&
            ev.clientX <= rect.right + 24 &&
            ev.clientY >= rect.top - 24 &&
            ev.clientY <= rect.bottom + 24;
          setIsOverBasket(inside);
        }
      }
    };

    const handleUp = (ev: PointerEvent) => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      setDragging(null);

      if (moved) {
        const rect = basketRef.current?.getBoundingClientRect();
        if (rect) {
          const inside =
            ev.clientX >= rect.left - 24 &&
            ev.clientX <= rect.right + 24 &&
            ev.clientY >= rect.top - 24 &&
            ev.clientY <= rect.bottom + 24;
          toggleTokenInBasket(token.id, inside);
        }
      } else {
        toggleTokenInBasket(token.id);
      }
      setIsOverBasket(false);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
  };

  const buildStepHint = () => {
    const diff = round.target - countInBasket;
    if (diff === 0) {
      return `You have ${round.target}! Now tap the green Check Basket button!`;
    }
    if (diff > 0) {
      return `You have ${countInBasket} inside. Add ${diff} more ${pluralizeItem(round.item, diff)} to reach ${round.target}!`;
    }
    const takeOut = Math.abs(diff);
    return `You have ${countInBasket} inside. Tap ${takeOut} ${pluralizeItem(round.item, takeOut)} in the basket to take them out!`;
  };

  const handleHint = () => {
    const hint = buildStepHint();
    setMood('hint');
    setFeedbackMsg(hint);
    speakText(hint, true);
  };

  const handleCheckBasket = () => {
    if (status === 'success') {
      startNextRound();
      return;
    }

    if (countInBasket === round.target) {
      playSuccessChimeSfx(soundEnabled);
      const praise = pickOne(PRAISE_PHRASES);
      setStatus('success');
      setMood('happy');
      const nextDone = completed + 1;
      setCompleted(nextDone);
      const isLast = nextDone >= ROUND_LENGTH;
      setFeedbackMsg(
        `${praise} You counted ${round.target} ${pluralizeItem(round.item, round.target)}!`
      );
      const outcome = onRoundComplete(isLast ? 1 + ROUND_TROPHY_BONUS : 1);
      if (outcome.newStickerIds.length) {
        setEarnedStickers((p) => Array.from(new Set([...p, ...outcome.newStickerIds])));
        setRewardNote('New sticker unlocked!');
      }
      if (outcome.newBadgeIds.length) {
        setEarnedBadges((p) => Array.from(new Set([...p, ...outcome.newBadgeIds])));
        setRewardNote('New badge unlocked!');
      }
      if (outcome.leveledUp) {
        setDifficulty(outcome.newDifficulty);
        setRewardNote('Level Up! Now counting 1 to 10!');
      }
      const spoke = speakFeedback('praise', voiceEnabled, {
        alsoLevelUp: outcome.leveledUp,
        thenClipId: isLast ? 'milestone_trophy' : undefined,
      });
      setFeedbackMsg(
        `${spoke} You counted ${round.target} ${pluralizeItem(round.item, round.target)}!`
      );
      if (isLast) {
        window.setTimeout(() => setShowFinale(true), 900);
      }
    } else {
      playGentleRetrySfx(soundEnabled);
      setStatus('retry');
      setMood('encourage');
      const hint = buildStepHint();
      setFeedbackMsg(hint);
      speakFeedback('retry', voiceEnabled, { thenText: hint });
    }
  };

  const handleEmptyBasket = () => {
    if (status === 'success') return;
    playPopSfx(soundEnabled, -2);
    setTokens((prev) => prev.map((t) => ({ ...t, inBasket: false })));
    setStatus('playing');
    setMood('idle');
    setFeedbackMsg('');
  };

  const animal = ANIMALS.pip;
  const itemLabel = pluralizeItem(round.item, round.target);

  return (
    <main className="w-full max-w-5xl mx-auto px-4 sm:px-6 pb-10 pt-2">
      {/* Top round progress, level toggle, Hint & Hear Prompt */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex flex-wrap items-center gap-3">
          <RoundProgressBar
            currentStep={step}
            totalSteps={ROUND_LENGTH}
            completedCount={completed}
          />
          <div className="flex items-center gap-1.5 bg-[#FFF4E6] p-1.5 rounded-2xl border-2 border-[#FED7AA]">
            <button
              type="button"
              onClick={() => startFreshSeries('easy')}
              className={`px-3.5 py-1.5 rounded-xl font-display font-bold text-sm cursor-pointer transition-colors ${
                difficulty === 'easy'
                  ? 'bg-[#F97316] text-white shadow-sm'
                  : 'text-[#9A3412] hover:bg-[#FFEDD5]'
              }`}
            >
              1–6
            </button>
            <button
              type="button"
              onClick={() => startFreshSeries('medium')}
              className={`px-3.5 py-1.5 rounded-xl font-display font-bold text-sm cursor-pointer transition-colors ${
                difficulty === 'medium'
                  ? 'bg-[#F97316] text-white shadow-sm'
                  : 'text-[#9A3412] hover:bg-[#FFEDD5]'
              }`}
            >
              1–10
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleHint}
            className="toy-btn flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-[#FEF3C7] text-[#92400E] font-display font-bold text-sm sm:text-base border-2 border-[#FBBF24] shadow-[0_4px_0_#D97706] cursor-pointer"
          >
            <Lightbulb className="w-5 h-5" />
            <span>Hint</span>
          </button>
          <button
            type="button"
            onClick={() => speakText(round.prompt, true)}
            className="toy-btn flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-[#E0F2FE] text-[#0369A1] font-display font-bold text-sm sm:text-base border-2 border-[#7DD3FC] shadow-[0_4px_0_#38BDF8] cursor-pointer"
          >
            <Volume2 className="w-5 h-5" strokeWidth={2.8} />
            <span>Hear Prompt</span>
          </button>
        </div>
      </div>

      {/* Main Play Stage */}
      <section className="rounded-[32px] bg-[#FFFDF8] border-3 border-[#FDBA74] shadow-[0_10px_0_#EA580C22,0_16px_30px_rgba(74,48,24,0.08)] p-5 sm:p-7">
        <div className="flex flex-col sm:flex-row items-center gap-4 mb-6">
          <AnimalCompanion
            animal={animal}
            mood={mood}
            bgColor="#FFF4E6"
            borderColor="#FDBA74"
          />

          <div className="flex-1 text-center sm:text-left">
            <h1 className="font-display font-bold text-3xl sm:text-4xl text-[#3A2514] leading-tight">
              Put{' '}
              <span
                className="inline-block px-3 py-0.5 rounded-2xl bg-[#FEF3C7] text-[#C2410C] border-2 border-[#FCD34D] tabular-nums"
                data-testid="counting-target"
              >
                {round.target}
              </span>{' '}
              {itemLabel} in the basket!
            </h1>
            <p className="text-[#6B5038] font-bold text-base sm:text-lg mt-1.5">
              Drag each {pluralizeItem(round.item, 1)} into the basket — or just tap it!
            </p>
          </div>
        </div>

        {/* Outside items tray */}
        <div className="rounded-3xl bg-[#FFF6E8] border-2 border-dashed border-[#FDBA74] p-4 sm:p-5 min-h-[120px] flex flex-wrap items-center justify-center gap-3 sm:gap-4 mb-6">
          {outsideItems.length === 0 ? (
            <p className="font-display font-semibold text-lg text-[#9A7B5C]">
              All treats are in the basket!
            </p>
          ) : (
            outsideItems.map((token) => (
              <button
                key={token.id}
                type="button"
                onPointerDown={(e) => handlePointerDownItem(e, token)}
                aria-label={`Add ${pluralizeItem(round.item, 1)} ${token.id + 1} to basket`}
                className={`toy-btn w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-white border-2 border-[#FDE68A] shadow-[0_5px_0_#E5C69A] flex items-center justify-center cursor-grab active:cursor-grabbing touch-none ${
                  dragging?.id === token.id ? 'opacity-35 scale-90' : ''
                }`}
              >
                <CollectibleItemSvg
                  kind={round.item}
                  className="w-12 h-12 sm:w-14 sm:h-14 pointer-events-none"
                />
              </button>
            ))
          )}
        </div>

        {/* Basket Drop Zone */}
        <div className="flex flex-col md:flex-row items-center justify-center gap-6 md:gap-10">
          <div
            ref={basketRef}
            data-testid="basket-zone"
            className={`relative rounded-[32px] p-4 transition-transform duration-200 flex flex-col items-center ${
              isOverBasket
                ? 'scale-105 bg-[#FEF3C7] ring-4 ring-[#F59E0B]'
                : 'bg-[#FFF6E8]/70 border-2 border-[#FDE68A]/70'
            } ${basketBounce > 0 ? 'anim-bounce-once' : ''}`}
            key={`basket-${basketBounce}`}
          >
            <div className="relative z-10 min-h-[76px] w-[260px] sm:w-[320px] flex flex-wrap items-end justify-center gap-1.5 -mb-10 px-4">
              {basketItems.map((token, idx) => (
                <button
                  key={token.id}
                  type="button"
                  onPointerDown={(e) => handlePointerDownItem(e, token)}
                  aria-label={`Remove ${pluralizeItem(round.item, 1)} ${idx + 1} from basket`}
                  className="relative w-12 h-12 sm:w-14 sm:h-14 hover:scale-110 transition-transform cursor-pointer touch-none anim-pop-in"
                >
                  <CollectibleItemSvg
                    kind={round.item}
                    className="w-full h-full pointer-events-none"
                  />
                  <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-[#FBBF24] border-2 border-white text-[#451A03] font-display font-bold text-xs flex items-center justify-center tabular-nums">
                    {idx + 1}
                  </span>
                </button>
              ))}
            </div>

            <WovenBasketSvg
              highlight={isOverBasket || status === 'success'}
              className="w-64 sm:w-80 h-44 sm:h-48"
            />

            <div
              className="absolute bottom-7 px-5 py-1.5 rounded-2xl bg-[#FFFDF8] border-3 border-[#78350F] shadow-sm flex items-center gap-2"
              data-testid="basket-count"
            >
              <span className="font-display font-bold text-3xl text-[#92400E] tabular-nums">
                {countInBasket}
              </span>
              <span className="font-display font-semibold text-base text-[#78350F]">
                / {round.target}
              </span>
            </div>
          </div>

          <div className="flex flex-col items-center sm:items-stretch gap-3.5 w-full max-w-[260px]">
            {feedbackMsg && (
              <div
                className={`rounded-2xl p-4 text-center font-display font-bold text-base sm:text-lg border-2 anim-pop-in ${
                  status === 'success'
                    ? 'bg-[#DCFCE7] border-[#4ADE80] text-[#14532D]'
                    : 'bg-[#FEF3C7] border-[#FBBF24] text-[#78350F]'
                }`}
              >
                {feedbackMsg}
                {rewardNote && (
                  <div className="mt-1 flex items-center justify-center gap-1.5 text-sm text-[#BE185D]">
                    <Sparkles className="w-4 h-4" />
                    <span>{rewardNote}</span>
                  </div>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={handleCheckBasket}
              className={`toy-btn w-full flex items-center justify-center gap-2 px-6 py-4 rounded-3xl font-display font-bold text-2xl text-white border-4 border-white cursor-pointer ${
                status === 'success'
                  ? 'bg-[#10B981] shadow-[0_7px_0_#047857]'
                  : countInBasket === round.target
                    ? 'bg-[#22C55E] shadow-[0_7px_0_#15803D]'
                    : 'bg-[#F97316] shadow-[0_7px_0_#C2410C]'
              }`}
            >
              {status === 'success' ? (
                <>
                  <StarIcon className="w-7 h-7" />
                  <span>{completed >= ROUND_LENGTH ? 'See Trophy!' : 'Next One!'}</span>
                </>
              ) : (
                <>
                  <Check className="w-7 h-7" strokeWidth={3.5} />
                  <span>Check Basket</span>
                </>
              )}
            </button>

            {status !== 'success' && countInBasket > 0 && (
              <button
                type="button"
                onClick={handleEmptyBasket}
                className="toy-btn w-full flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-[#FFFDF8] text-[#785A3A] font-display font-bold text-base border-2 border-[#E2D3BC] shadow-[0_4px_0_#CEBA9B] cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" strokeWidth={2.8} />
                <span>Start Empty</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {dragging && (
        <div
          className="fixed z-50 pointer-events-none -translate-x-1/2 -translate-y-1/2 scale-125 drop-shadow-xl"
          style={{ left: dragging.x, top: dragging.y }}
        >
          <CollectibleItemSvg kind={round.item} className="w-20 h-20" />
        </div>
      )}

      {showFinale && (
        <RoundCelebration
          animal={animal}
          gameTitle="Basket Count"
          roundStarsEarned={ROUND_LENGTH}
          unlockedStickerIds={earnedStickers}
          unlockedBadgeIds={earnedBadges}
          onPlayAgain={() => startFreshSeries()}
          onGoHub={onGoHub}
        />
      )}
    </main>
  );
}
