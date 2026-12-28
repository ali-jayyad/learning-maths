import React, { useEffect, useRef, useState } from 'react';
import { Check, Lightbulb, RefreshCw, Volume2 } from 'lucide-react';
import { ANIMALS, PRAISE_PHRASES, RETRY_PHRASES } from '../game/catalog';
import {
  ActivityDifficulty,
  CountingRound,
  generateCountingRound,
  getHintPhaseByWeights,
  numberWord,
  pickOne,
  pluralizeItem,
  ROUND_LENGTH,
  ROUND_TROPHY_BONUS,
} from '../game/mathLogic';
import { buildBasketHintSequence, HINT_VOCABULARY_CLIP_IDS } from '../game/hintSequences';
import { useVoiceHintSync } from '../hooks/useVoiceHintSync';
import {
  CollectibleItemSvg,
  StarIcon,
  WovenBasketSvg,
} from '../components/StorybookArt';
import { AnimalCompanion, CompanionMood } from '../components/AnimalCompanion';
import { RoundProgressBar } from '../components/RoundProgressBar';
import { RoundCelebration } from '../components/RoundCelebration';
import { GameAudioControls, GameLayoutShell } from '../components/GameLayoutShell';
import { AnimatedNextButton } from '../components/AnimatedNextButton';
import {
  playBasketDropSfx,
  playGentleRetrySfx,
  playPopSfx,
  playSuccessChimeSfx,
  preloadVoiceClipsByIds,
  speakFeedback,
  speakGameIntro,
  speakText,
} from '../utils/audio';

interface CountingBasketScreenProps {
  initialDifficulty: ActivityDifficulty;
  voiceEnabled: boolean;
  soundEnabled: boolean;
  audioControls?: GameAudioControls;
  showControls?: boolean;
  onToggleControls?: () => void;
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
  audioControls,
  showControls,
  onToggleControls,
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
  const [hintMode, setHintMode] = useState<'add' | 'remove' | 'check' | null>(null);
  const hintSync = useVoiceHintSync();

  const basketRef = useRef<HTMLDivElement | null>(null);
  const hasIntroRef = useRef(false);
  const basketItems = tokens.filter((t) => t.inBasket);
  const outsideItems = tokens.filter((t) => !t.inBasket);
  const countInBasket = basketItems.length;
  const basketHintPhase =
    hintSync.activeItemIndex !== null && hintMode !== null
      ? hintMode === 'check'
        ? hintSync.activeItemIndex <= 1
          ? 0
          : 1
        : hintSync.activeItemIndex <= 2
          ? 0
          : 1
      : getHintPhaseByWeights(
          hintSync.progress ?? -1,
          hintMode === 'check' ? [0.4, 0.6] : [0.34, 0.66],
          hintSync.isActive && hintMode !== null
        );
  const activeHintTarget =
    basketHintPhase === 0
      ? 'count'
      : basketHintPhase === 1
        ? hintMode
        : 'none';

  useEffect(() => {
    void preloadVoiceClipsByIds(HINT_VOCABULARY_CLIP_IDS);
  }, []);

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
    hintSync.clearHint();
    setHintMode(null);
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
    hintSync.clearHint();
    setHintMode(null);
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
    hintSync.clearHint();
    setHintMode(null);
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
    if (status === 'success') return;
    const seq = buildBasketHintSequence(countInBasket, round.target, round.item);
    const hint = buildStepHint();
    setHintMode(seq.mode);
    setMood('hint');
    setFeedbackMsg(hint);
    hintSync.playHintSequence(seq.items, hint);
  };

  const handleCheckBasket = () => {
    if (status === 'success') {
      startNextRound();
      return;
    }

    if (countInBasket === round.target) {
      hintSync.clearHint();
      setHintMode(null);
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
      const seq = buildBasketHintSequence(countInBasket, round.target, round.item);
      setHintMode(seq.mode);
      const hint = buildStepHint();
      setFeedbackMsg(hint);
      hintSync.playRetryWithHintSequence(seq.items, hint, voiceEnabled);
    }
  };

  const handleEmptyBasket = () => {
    if (status === 'success') return;
    hintSync.clearHint();
    setHintMode(null);
    playPopSfx(soundEnabled, -2);
    setTokens((prev) => prev.map((t) => ({ ...t, inBasket: false })));
    setStatus('playing');
    setMood('idle');
    setFeedbackMsg('');
  };

  const animal = ANIMALS.pip;
  const itemLabel = pluralizeItem(round.item, round.target);

  const bottomControls = (
    <div className="flex items-center gap-1 bg-[#FFF4E6] p-1 rounded-xl border border-[#FED7AA]">
      <button
        type="button"
        onClick={() => startFreshSeries('easy')}
        className={`px-3 py-1.5 rounded-lg font-display font-bold text-xs sm:text-sm cursor-pointer transition-colors whitespace-nowrap ${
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
        className={`px-3 py-1.5 rounded-lg font-display font-bold text-xs sm:text-sm cursor-pointer transition-colors whitespace-nowrap ${
          difficulty === 'medium'
            ? 'bg-[#F97316] text-white shadow-sm'
            : 'text-[#9A3412] hover:bg-[#FFEDD5]'
        }`}
      >
        1–10
      </button>
    </div>
  );

  return (
    <>
      <GameLayoutShell
        bottomControls={bottomControls}
        audioControls={audioControls}
        showControls={showControls}
        onToggleControls={onToggleControls}
      >
        <section className="rounded-[28px] bg-[#FFFDF8] border-3 border-[#FDBA74] shadow-[0_8px_0_#EA580C22,0_14px_24px_rgba(74,48,24,0.08)] p-3 sm:p-5 flex flex-col gap-2.5 sm:gap-4">
          {/* Compact Top Play Header */}
          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-1.5 sm:gap-3">
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
              <AnimalCompanion
                animal={animal}
                mood={mood}
                bgColor="#FFF4E6"
                borderColor="#FDBA74"
                size="sm"
              />
              <h1 className="font-display font-bold text-lg sm:text-3xl text-[#3A2514] leading-tight">
                Put{' '}
                <span
                  className="inline-block px-2.5 py-0.5 rounded-xl bg-[#FEF3C7] text-[#C2410C] border-2 border-[#FCD34D] tabular-nums"
                  data-testid="counting-target"
                >
                  {round.target}
                </span>{' '}
                {itemLabel} in the basket!
              </h1>
            </div>
            <div className="self-end sm:self-auto shrink-0">
              <RoundProgressBar
                currentStep={step}
                totalSteps={ROUND_LENGTH}
                completedCount={completed}
                compact
              />
            </div>
          </div>

          {/* Visible Action Bar */}
          <div className="flex flex-wrap items-center gap-2 -mt-1">
            <button
              type="button"
              onClick={handleHint}
              disabled={status === 'success'}
              data-testid="counting-hint-btn"
              className={`toy-btn flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-display font-bold text-xs sm:text-sm border-2 ${
                status === 'success'
                  ? 'bg-[#F5F5F4] text-[#A8A29E] border-[#E7E5E4] opacity-60 cursor-not-allowed'
                  : 'bg-[#FEF3C7] text-[#92400E] border-[#FBBF24] cursor-pointer'
              }`}
            >
              <Lightbulb className="w-4 h-4" />
              <span>Hint</span>
            </button>
            <button
              type="button"
              onClick={() => speakText(round.prompt, true)}
              data-testid="counting-listen-btn"
              className="toy-btn flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#E0F2FE] text-[#0369A1] font-display font-bold text-xs sm:text-sm border-2 border-[#7DD3FC] cursor-pointer"
            >
              <Volume2 className="w-4 h-4" strokeWidth={2.8} />
              <span>Listen</span>
            </button>
            {status !== 'success' && countInBasket > 0 && (
              <button
                type="button"
                onClick={handleEmptyBasket}
                className="toy-btn flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FFFDF8] text-[#785A3A] font-display font-bold text-xs sm:text-sm border-2 border-[#E2D3BC] cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" strokeWidth={2.8} />
                <span>Empty</span>
              </button>
            )}
          </div>

          {/* Outside items tray (hidden after win for simplicity) */}
          {status !== 'success' && (
            <div
              data-testid="counting-outside-tray"
              data-hint-active={activeHintTarget}
              className={`rounded-2xl sm:rounded-3xl border-2 border-dashed p-2.5 sm:p-4 min-h-[76px] sm:min-h-[104px] flex flex-wrap items-center justify-center gap-2 sm:gap-3 transition-all duration-200 ${
                activeHintTarget === 'add'
                  ? 'bg-[#FEF3C7] border-[#F59E0B] ring-4 ring-[#FDE047]/60'
                  : 'bg-[#FFF6E8] border-[#FDBA74]'
              }`}
            >
              {outsideItems.length === 0 ? (
                <p className="font-display font-semibold text-sm sm:text-base text-[#9A7B5C]">
                  All treats are in the basket!
                </p>
              ) : (
                outsideItems.map((token) => (
                  <button
                    key={token.id}
                    type="button"
                    onPointerDown={(e) => handlePointerDownItem(e, token)}
                    aria-label={`Add ${pluralizeItem(round.item, 1)} ${token.id + 1} to basket`}
                    className={`toy-btn w-12 h-12 sm:w-16 sm:h-16 rounded-2xl bg-white border-2 shadow-[0_4px_0_#E5C69A] flex items-center justify-center cursor-grab active:cursor-grabbing touch-none ${
                      dragging?.id === token.id ? 'opacity-35 scale-90' : ''
                    } ${
                      activeHintTarget === 'add'
                        ? 'border-[#F59E0B] anim-hint-bounce'
                        : 'border-[#FDE68A]'
                    }`}
                  >
                    <CollectibleItemSvg
                      kind={round.item}
                      className="w-9 h-9 sm:w-12 sm:h-12 pointer-events-none"
                    />
                  </button>
                ))
              )}
            </div>
          )}

          {/* Basket Drop Zone + Action */}
          <div className="flex flex-col md:flex-row items-center justify-center gap-3 sm:gap-8">
            <div
              ref={basketRef}
              data-testid="basket-zone"
              className={`relative rounded-[28px] p-2.5 sm:p-3.5 transition-transform duration-200 flex flex-col items-center ${
                isOverBasket
                  ? 'scale-105 bg-[#FEF3C7] ring-4 ring-[#F59E0B]'
                  : 'bg-[#FFF6E8]/70 border-2 border-[#FDE68A]/70'
              } ${basketBounce > 0 ? 'anim-bounce-once' : ''}`}
              key={`basket-${basketBounce}`}
            >
              <div className="relative z-10 min-h-[54px] sm:min-h-[68px] w-[220px] sm:w-[290px] flex flex-wrap items-end justify-center gap-1 -mb-8 sm:-mb-9 px-3">
                {basketItems.map((token, idx) => (
                  <button
                    key={token.id}
                    type="button"
                    onPointerDown={(e) => handlePointerDownItem(e, token)}
                    aria-label={`Remove ${pluralizeItem(round.item, 1)} ${idx + 1} from basket`}
                    className={`relative w-10 h-10 sm:w-12 sm:h-12 hover:scale-110 transition-transform cursor-pointer touch-none ${
                      activeHintTarget === 'remove' ? 'anim-hint-bounce' : 'anim-pop-in'
                    }`}
                  >
                    <CollectibleItemSvg
                      kind={round.item}
                      className="w-full h-full pointer-events-none"
                    />
                    <span className="absolute -top-1 -right-1 w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-[#FBBF24] border border-white text-[#451A03] font-display font-bold text-[10px] sm:text-xs flex items-center justify-center tabular-nums">
                      {idx + 1}
                    </span>
                  </button>
                ))}
              </div>

              <WovenBasketSvg
                highlight={isOverBasket || status === 'success'}
                className="w-48 sm:w-68 h-32 sm:h-40"
              />

              <div
                className={`absolute bottom-4 sm:bottom-6 px-4 py-1 rounded-2xl border-3 shadow-sm flex items-center gap-1.5 transition-all ${
                  activeHintTarget === 'count'
                    ? 'bg-[#FEF3C7] border-[#F59E0B] ring-4 ring-[#FDE047]/70 anim-hint-bounce'
                    : 'bg-[#FFFDF8] border-[#78350F]'
                }`}
                data-testid="basket-count"
              >
                <span className="font-display font-bold text-2xl sm:text-3xl text-[#92400E] tabular-nums">
                  {countInBasket}
                </span>
                <span className="font-display font-semibold text-sm sm:text-base text-[#78350F]">
                  / {round.target}
                </span>
              </div>
            </div>

            <div className="flex flex-col items-center gap-2.5 w-full max-w-[260px]">
              {status !== 'success' && feedbackMsg && (
                <div
                  className="w-full rounded-2xl px-3.5 py-2.5 text-center font-display font-bold text-sm sm:text-base border-2 anim-pop-in bg-[#FEF3C7] border-[#FBBF24] text-[#78350F]"
                >
                  {feedbackMsg}
                </div>
              )}

              {status === 'success' ? (
                <AnimatedNextButton
                  label={completed >= ROUND_LENGTH ? 'See Trophy!' : 'Next One!'}
                  onClick={handleCheckBasket}
                  voiceEnabled={voiceEnabled}
                  variant={completed >= ROUND_LENGTH ? 'amber' : 'emerald'}
                  className="w-full"
                />
              ) : (
                <button
                  type="button"
                  onClick={handleCheckBasket}
                  data-testid="check-basket-btn"
                  className={`toy-btn w-full flex items-center justify-center gap-2 px-5 py-3 sm:py-3.5 rounded-3xl font-display font-bold text-xl sm:text-2xl text-white border-4 border-white cursor-pointer ${
                    countInBasket === round.target
                      ? 'bg-[#22C55E] shadow-[0_6px_0_#15803D]'
                      : 'bg-[#F97316] shadow-[0_6px_0_#C2410C]'
                  } ${
                    activeHintTarget === 'check'
                      ? 'anim-hint-bounce ring-4 ring-[#FDE047]'
                      : ''
                  }`}
                >
                  <Check className="w-6 h-6" strokeWidth={3.5} />
                  <span>Check Basket</span>
                </button>
              )}
            </div>
          </div>
        </section>
      </GameLayoutShell>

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
    </>
  );
}
