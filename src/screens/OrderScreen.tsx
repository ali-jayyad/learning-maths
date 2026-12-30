import React, { useEffect, useRef, useState } from 'react';
import { Lightbulb, RotateCcw, Volume2 } from 'lucide-react';
import { ANIMALS, PRAISE_PHRASES, RETRY_PHRASES } from '../game/catalog';
import {
  ActivityDifficulty,
  generateOrderRound,
  numberWord,
  OrderRound,
  pickOne,
  ROUND_LENGTH,
  ROUND_TROPHY_BONUS,
} from '../game/mathLogic';
import { useVoiceHintSync } from '../hooks/useVoiceHintSync';
import { StarIcon } from '../components/StorybookArt';
import { AnimalCompanion, CompanionMood } from '../components/AnimalCompanion';
import { RoundProgressBar } from '../components/RoundProgressBar';
import { RoundCelebration } from '../components/RoundCelebration';
import { GameAudioControls, GameLayoutShell } from '../components/GameLayoutShell';
import { AnimatedNextButton } from '../components/AnimatedNextButton';
import {
  areAllClipsSaved,
  playBasketDropSfx,
  playGentleRetrySfx,
  playPopSfx,
  playSuccessChimeSfx,
  speakFeedback,
  speakGameIntro,
  speakText,
} from '../utils/audio';

interface OrderScreenProps {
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
  onGentleRetry: () => void;
  onGoHub: () => void;
}

export function OrderScreen({
  initialDifficulty,
  voiceEnabled,
  soundEnabled,
  audioControls,
  showControls,
  onToggleControls,
  onChangeDifficulty,
  onRoundComplete,
  onGentleRetry,
  onGoHub,
}: OrderScreenProps) {
  const [difficulty, setDifficulty] = useState<ActivityDifficulty>(initialDifficulty);
  const [round, setRound] = useState<OrderRound>(() =>
    generateOrderRound(initialDifficulty)
  );
  const [placed, setPlaced] = useState<number[]>([]);
  const [step, setStep] = useState(1);
  const [completed, setCompleted] = useState(0);
  const [status, setStatus] = useState<'playing' | 'success' | 'retry'>('playing');
  const [feedback, setFeedback] = useState('');
  const [mood, setMood] = useState<CompanionMood>('idle');
  const [wrongNum, setWrongNum] = useState<number | null>(null);
  const [showFinale, setShowFinale] = useState(false);
  const [earnedStickers, setEarnedStickers] = useState<string[]>([]);
  const [earnedBadges, setEarnedBadges] = useState<string[]>([]);
  const hintSync = useVoiceHintSync();
  const nextExpected = round.numbers[placed.length] ?? null;
  const isHintingNext =
    hintSync.isActive && status !== 'success' && nextExpected !== null;

  const hasIntroRef = useRef(false);

  useEffect(() => {
    setDifficulty(initialDifficulty);
  }, [initialDifficulty]);

  useEffect(() => {
    hintSync.clearHint();
    if (!hasIntroRef.current) {
      hasIntroRef.current = true;
      speakGameIntro('order', round.prompt, voiceEnabled);
    } else {
      speakFeedback('next', voiceEnabled, { thenText: round.prompt });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round]);

  const startFreshSeries = (diff = difficulty) => {
    hintSync.clearHint();
    setDifficulty(diff);
    onChangeDifficulty(diff);
    setStep(1);
    setCompleted(0);
    setEarnedStickers([]);
    setEarnedBadges([]);
    setShowFinale(false);
    setRound(generateOrderRound(diff));
    setPlaced([]);
    setStatus('playing');
    setFeedback('');
    setMood('idle');
    setWrongNum(null);
  };

  const advanceQuestion = () => {
    hintSync.clearHint();
    if (completed >= ROUND_LENGTH) {
      setShowFinale(true);
      return;
    }
    const prevKey = round.numbers.join(',');
    setStep((s) => s + 1);
    setRound(generateOrderRound(difficulty, prevKey));
    setPlaced([]);
    setStatus('playing');
    setFeedback('');
    setMood('idle');
    setWrongNum(null);
  };

  const handleTapStone = (num: number) => {
    if (status === 'success' || placed.includes(num)) return;
    const expected = round.numbers[placed.length];

    if (num === expected) {
      hintSync.clearHint();
      const nextPlaced = [...placed, num];
      setPlaced(nextPlaced);
      setWrongNum(null);
      setStatus('playing');
      playBasketDropSfx(soundEnabled, nextPlaced.length + 1);
      speakText(numberWord(num), voiceEnabled, { rate: 1.0 });

      if (nextPlaced.length === round.numbers.length) {
        playSuccessChimeSfx(soundEnabled);
        const praise = pickOne(PRAISE_PHRASES);
        setStatus('success');
        setMood('happy');
        const nextDone = completed + 1;
        setCompleted(nextDone);
        const isLast = nextDone >= ROUND_LENGTH;
        const out = onRoundComplete(isLast ? 1 + ROUND_TROPHY_BONUS : 1);
        if (out.newStickerIds.length) {
          setEarnedStickers((p) => Array.from(new Set([...p, ...out.newStickerIds])));
        }
        if (out.newBadgeIds.length) {
          setEarnedBadges((p) => Array.from(new Set([...p, ...out.newBadgeIds])));
        }
        if (out.leveledUp) setDifficulty(out.newDifficulty);
        const levelMsg = out.leveledUp ? ' Level Up! Now building 4-stone bridges!' : '';
        const seq = round.numbers.join(', ');
        const spoke = speakFeedback('praise', voiceEnabled, {
          alsoLevelUp: out.leveledUp,
          thenClipId: isLast ? 'milestone_trophy' : undefined,
        });
        setFeedback(`${spoke} ${seq}!${levelMsg}`);
        if (isLast) {
          window.setTimeout(() => setShowFinale(true), 900);
        }
      }
    } else {
      playGentleRetrySfx(soundEnabled);
      onGentleRetry();
      setStatus('retry');
      setMood('encourage');
      setWrongNum(num);
      const hint = `Look for the smallest number left: ${expected}!`;
      setFeedback('');
      hintSync.playRetryWithHint(hint, voiceEnabled);
    }
  };

  const handleHint = () => {
    if (status === 'success') return;
    const expected = round.numbers[placed.length];
    const hint = `Next smallest number is ${expected}!`;
    setMood('hint');
    setFeedback(hint);
    const hintClipId = `order_hint_${expected}`;
    const retryClipId = `order_retry_${expected}`;
    if (!areAllClipsSaved([{ clipId: hintClipId }]) && areAllClipsSaved([{ clipId: retryClipId }])) {
      hintSync.playHintSequence([{ clipId: retryClipId, fallbackText: hint }], hint);
      return;
    }
    hintSync.playHint(hint);
  };

  const bottomControls = (
    <>
      <div className="flex items-center gap-1 bg-[#EEF2FF] p-1 rounded-xl border border-[#C7D2FE]">
        <button
          type="button"
          onClick={() => startFreshSeries('easy')}
          className={`px-2.5 sm:px-3 py-1 rounded-lg font-display font-bold text-xs sm:text-sm cursor-pointer whitespace-nowrap ${
            difficulty === 'easy'
              ? 'bg-[#4F46E5] text-white'
              : 'text-[#3730A3]'
          }`}
        >
          3 Stones
        </button>
        <button
          type="button"
          onClick={() => startFreshSeries('medium')}
          className={`px-2.5 sm:px-3 py-1 rounded-lg font-display font-bold text-xs sm:text-sm cursor-pointer whitespace-nowrap ${
            difficulty === 'medium'
              ? 'bg-[#4F46E5] text-white'
              : 'text-[#3730A3]'
          }`}
        >
          4 Stones
        </button>
      </div>

      {placed.length > 0 && status !== 'success' && (
        <button
          type="button"
          onClick={() => {
            hintSync.clearHint();
            playPopSfx(soundEnabled, -1);
            setPlaced([]);
            setWrongNum(null);
          }}
          className="toy-btn flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-xl bg-[#FFFDF8] text-[#6B5038] font-display font-bold text-xs sm:text-sm border-2 border-[#E2D3BC] cursor-pointer whitespace-nowrap"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Start Over</span>
        </button>
      )}
    </>
  );

  return (
    <>
      <GameLayoutShell
        bottomControls={bottomControls}
        audioControls={audioControls}
        showControls={showControls}
        onToggleControls={onToggleControls}
      >
        <section className="rounded-[28px] bg-[#FFFDF8] border-3 border-[#A5B4FC] shadow-[0_8px_0_#4F46E522,0_14px_24px_rgba(74,48,24,0.08)] p-3 sm:p-6 flex flex-col gap-3.5 sm:gap-5">
          {/* Compact Top Play Header */}
          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-1.5 sm:gap-3">
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
              <AnimalCompanion
                animal={ANIMALS.barnaby}
                mood={mood}
                bgColor="#EEF2FF"
                borderColor="#A5B4FC"
                size="sm"
              />
              <h1 className="font-display font-bold text-lg sm:text-3xl text-[#3A2514] leading-tight">
                Tap smallest to biggest!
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

          {/* Visible Action Toolbar */}
          <div className="flex flex-wrap items-center gap-2 -mt-1">
            <button
              type="button"
              onClick={handleHint}
              disabled={status === 'success'}
              data-testid="order-hint-btn"
              className={`toy-btn flex items-center gap-1.5 px-3.5 py-1.5 rounded-2xl font-display font-bold text-xs sm:text-sm border-2 whitespace-nowrap ${
                status === 'success'
                  ? 'bg-[#F5F5F4] text-[#A8A29E] border-[#E7E5E4] opacity-60 cursor-not-allowed'
                  : 'bg-[#FEF3C7] text-[#92400E] border-[#FBBF24] shadow-[0_3px_0_#F59E0B] cursor-pointer'
              }`}
            >
              <Lightbulb className="w-4 h-4 shrink-0" strokeWidth={2.5} />
              <span>Hint</span>
            </button>
            <button
              type="button"
              onClick={() => speakText(round.prompt, true)}
              data-testid="order-listen-btn"
              className="toy-btn flex items-center gap-1.5 px-3.5 py-1.5 rounded-2xl bg-[#E0F2FE] text-[#0369A1] font-display font-bold text-xs sm:text-sm border-2 border-[#7DD3FC] shadow-[0_3px_0_#38BDF8] cursor-pointer whitespace-nowrap"
            >
              <Volume2 className="w-4 h-4 shrink-0" strokeWidth={2.5} />
              <span>Listen</span>
            </button>
          </div>

          {/* Stepping Stone Bridge Slots */}
          <div className="rounded-2xl sm:rounded-3xl bg-gradient-to-b from-[#E0F2FE] to-[#BAE6FD] border-3 border-[#7DD3FC] p-3.5 sm:p-6 flex flex-wrap items-center justify-center gap-2.5 sm:gap-5">
            {round.numbers.map((_, idx) => {
              const val = placed[idx];
              const isTargetSlot = isHintingNext && idx === placed.length;
              return (
                <div
                  key={idx}
                  data-testid={`order-slot-${idx}`}
                  data-hint-highlighted={isTargetSlot ? 'true' : 'false'}
                  className={`w-16 h-16 sm:w-22 sm:h-22 rounded-full border-4 flex items-center justify-center transition-all ${
                    val !== undefined
                      ? 'bg-[#DCFCE7] border-[#22C55E] shadow-[0_5px_0_#15803D] anim-pop-in'
                      : isTargetSlot
                        ? 'bg-[#FEF3C7] border-dashed border-[#D97706] ring-4 ring-[#FDE047] anim-hint-bounce'
                        : 'bg-white/75 border-dashed border-[#0284C7]'
                  }`}
                >
                  {val !== undefined ? (
                    <span className="font-display font-bold text-3xl sm:text-4xl text-[#14532D] tabular-nums">
                      {val}
                    </span>
                  ) : (
                    <span className="font-display font-bold text-base sm:text-xl text-[#0369A1]/50">
                      {['1st', '2nd', '3rd', '4th'][idx] ?? `${idx + 1}th`}
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {/* Shuffled Stones Tray (hidden on win so only completed bridge + Next remain) */}
          <div className="flex flex-col items-center gap-3">
            {status !== 'success' && (
              <div
                data-testid="order-stones-tray"
                className="flex flex-wrap items-center justify-center gap-3 sm:gap-5"
              >
                {round.shuffled.map((num) => {
                  const used = placed.includes(num);
                  const isWrong = wrongNum === num;
                  const isHintStone = isHintingNext && num === nextExpected;
                  return (
                    <button
                      key={num}
                      type="button"
                      disabled={used}
                      onClick={() => handleTapStone(num)}
                      data-testid={`order-stone-${num}`}
                      data-hint-highlighted={isHintStone ? 'true' : 'false'}
                      aria-label={`Number stone ${num}`}
                      className={`toy-btn w-18 h-18 sm:w-24 sm:h-24 rounded-3xl font-display font-bold text-3xl sm:text-4xl tabular-nums border-4 cursor-pointer transition-all ${
                        used
                          ? 'bg-[#E5E7EB] text-[#9CA3AF] border-[#D1D5DB] opacity-35 scale-90 cursor-default'
                          : isHintStone
                            ? 'bg-[#F59E0B] text-white border-white shadow-[0_6px_0_#B45309] ring-4 ring-[#FDE047] anim-hint-bounce'
                            : isWrong
                              ? 'bg-[#FEF3C7] text-[#92400E] border-[#FBBF24] shadow-[0_5px_0_#D97706] anim-wiggle'
                              : 'bg-[#4F46E5] text-white border-white shadow-[0_6px_0_#3730A3]'
                      }`}
                    >
                      {num}
                    </button>
                  );
                })}
              </div>
            )}

            {status !== 'success' && feedback && (
              <div
                className="rounded-2xl px-4 py-2 font-display font-bold text-sm sm:text-lg border-2 text-center anim-pop-in bg-[#FEF3C7] border-[#FBBF24] text-[#78350F]"
              >
                {feedback}
              </div>
            )}

            {status === 'success' && completed < ROUND_LENGTH && (
              <AnimatedNextButton
                label="Next Puzzle!"
                onClick={advanceQuestion}
                voiceEnabled={voiceEnabled}
                variant="emerald"
              />
            )}
          </div>
        </section>
      </GameLayoutShell>

      {showFinale && (
        <RoundCelebration
          animal={ANIMALS.barnaby}
          gameTitle="Number Order"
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
