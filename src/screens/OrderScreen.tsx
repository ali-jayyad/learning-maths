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
import { StarIcon } from '../components/StorybookArt';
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

interface OrderScreenProps {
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
  onGentleRetry: () => void;
  onGoHub: () => void;
}

export function OrderScreen({
  initialDifficulty,
  voiceEnabled,
  soundEnabled,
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

  const hasIntroRef = useRef(false);

  useEffect(() => {
    setDifficulty(initialDifficulty);
  }, [initialDifficulty]);

  useEffect(() => {
    if (!hasIntroRef.current) {
      hasIntroRef.current = true;
      speakGameIntro('order', round.prompt, voiceEnabled);
    } else {
      speakFeedback('next', voiceEnabled, { thenText: round.prompt });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round]);

  const startFreshSeries = (diff = difficulty) => {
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
      setFeedback(hint);
      speakFeedback('retry', voiceEnabled, { thenText: hint });
    }
  };

  const handleHint = () => {
    const nextExpected = round.numbers[placed.length];
    const hint = `Next smallest number is ${nextExpected}!`;
    setMood('hint');
    setFeedback(hint);
    speakText(hint, true);
  };

  return (
    <main className="w-full max-w-5xl mx-auto px-4 sm:px-6 pb-10 pt-2">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex flex-wrap items-center gap-3">
          <RoundProgressBar
            currentStep={step}
            totalSteps={ROUND_LENGTH}
            completedCount={completed}
          />
          <div className="flex items-center gap-1.5 bg-[#EEF2FF] p-1.5 rounded-2xl border-2 border-[#C7D2FE]">
            <button
              type="button"
              onClick={() => startFreshSeries('easy')}
              className={`px-3.5 py-1.5 rounded-xl font-display font-bold text-sm cursor-pointer ${
                difficulty === 'easy'
                  ? 'bg-[#4F46E5] text-white'
                  : 'text-[#3730A3]'
              }`}
            >
              3 Stones (1–6)
            </button>
            <button
              type="button"
              onClick={() => startFreshSeries('medium')}
              className={`px-3.5 py-1.5 rounded-xl font-display font-bold text-sm cursor-pointer ${
                difficulty === 'medium'
                  ? 'bg-[#4F46E5] text-white'
                  : 'text-[#3730A3]'
              }`}
            >
              4 Stones (1–10)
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
            <Volume2 className="w-5 h-5" />
            <span>Listen</span>
          </button>
        </div>
      </div>

      <section className="rounded-[32px] bg-[#FFFDF8] border-3 border-[#A5B4FC] shadow-[0_10px_0_#4F46E522,0_16px_30px_rgba(74,48,24,0.08)] p-5 sm:p-8">
        <div className="flex flex-col sm:flex-row items-center gap-4 mb-6">
          <AnimalCompanion
            animal={ANIMALS.barnaby}
            mood={mood}
            bgColor="#EEF2FF"
            borderColor="#A5B4FC"
          />
          <div className="flex-1 text-center sm:text-left">
            <h1 className="font-display font-bold text-3xl sm:text-4xl text-[#3A2514]">
              Tap the numbers from smallest to biggest!
            </h1>
            <p className="text-[#6B5038] font-bold text-base mt-1">
              Build Barnaby&apos;s stepping-stone bridge in order!
            </p>
          </div>
        </div>

        {/* Stepping Stone Bridge Slots */}
        <div className="rounded-3xl bg-gradient-to-b from-[#E0F2FE] to-[#BAE6FD] border-3 border-[#7DD3FC] p-6 mb-7 flex flex-wrap items-center justify-center gap-4 sm:gap-5">
          {round.numbers.map((_, idx) => {
            const val = placed[idx];
            return (
              <div
                key={idx}
                className={`w-22 h-22 sm:w-26 sm:h-26 rounded-full border-4 flex items-center justify-center transition-all ${
                  val !== undefined
                    ? 'bg-[#DCFCE7] border-[#22C55E] shadow-[0_6px_0_#15803D] anim-pop-in'
                    : 'bg-white/75 border-dashed border-[#0284C7]'
                }`}
              >
                {val !== undefined ? (
                  <span className="font-display font-bold text-4xl sm:text-5xl text-[#14532D] tabular-nums">
                    {val}
                  </span>
                ) : (
                  <span className="font-display font-bold text-xl text-[#0369A1]/50">
                    {['1st', '2nd', '3rd', '4th'][idx] ?? `${idx + 1}th`}
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {/* Shuffled Stones Tray */}
        <div className="flex flex-col items-center gap-5">
          <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-5">
            {round.shuffled.map((num) => {
              const used = placed.includes(num);
              const isWrong = wrongNum === num;
              return (
                <button
                  key={num}
                  type="button"
                  disabled={used}
                  onClick={() => handleTapStone(num)}
                  aria-label={`Number stone ${num}`}
                  className={`toy-btn w-24 h-24 sm:w-26 sm:h-26 rounded-3xl font-display font-bold text-4xl sm:text-5xl tabular-nums border-4 cursor-pointer transition-all ${
                    used
                      ? 'bg-[#E5E7EB] text-[#9CA3AF] border-[#D1D5DB] opacity-35 scale-90 cursor-default'
                      : isWrong
                        ? 'bg-[#FEF3C7] text-[#92400E] border-[#FBBF24] shadow-[0_6px_0_#D97706] anim-wiggle'
                        : 'bg-[#4F46E5] text-white border-white shadow-[0_7px_0_#3730A3]'
                  }`}
                >
                  {num}
                </button>
              );
            })}
          </div>

          {placed.length > 0 && status !== 'success' && (
            <button
              type="button"
              onClick={() => {
                playPopSfx(soundEnabled, -1);
                setPlaced([]);
                setWrongNum(null);
              }}
              className="toy-btn flex items-center gap-1.5 px-4 py-2 rounded-2xl bg-[#FFFDF8] text-[#6B5038] font-display font-bold text-sm border-2 border-[#E2D3BC] cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Start Over</span>
            </button>
          )}

          {feedback && (
            <div
              className={`rounded-2xl px-6 py-3 font-display font-bold text-lg sm:text-xl border-2 text-center anim-pop-in ${
                status === 'success'
                  ? 'bg-[#DCFCE7] border-[#4ADE80] text-[#14532D]'
                  : 'bg-[#FEF3C7] border-[#FBBF24] text-[#78350F]'
              }`}
            >
              {feedback}
            </div>
          )}

          {status === 'success' && completed < ROUND_LENGTH && (
            <button
              type="button"
              onClick={advanceQuestion}
              className="toy-btn flex items-center gap-2 px-8 py-4 rounded-3xl bg-[#10B981] text-white font-display font-bold text-2xl border-4 border-white shadow-[0_7px_0_#047857] cursor-pointer"
            >
              <StarIcon className="w-7 h-7" />
              <span>Next Puzzle!</span>
            </button>
          )}
        </div>
      </section>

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
    </main>
  );
}
