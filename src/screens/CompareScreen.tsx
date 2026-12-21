import React, { useEffect, useRef, useState } from 'react';
import { Lightbulb, Volume2 } from 'lucide-react';
import { ANIMALS, PRAISE_PHRASES, RETRY_PHRASES } from '../game/catalog';
import {
  ActivityDifficulty,
  CompareRound,
  generateCompareRound,
  numberWord,
  pickOne,
  pluralizeItem,
  ROUND_LENGTH,
  ROUND_TROPHY_BONUS,
} from '../game/mathLogic';
import { CollectibleItemSvg, StarIcon } from '../components/StorybookArt';
import { AnimalCompanion, CompanionMood } from '../components/AnimalCompanion';
import { RoundProgressBar } from '../components/RoundProgressBar';
import { RoundCelebration } from '../components/RoundCelebration';
import {
  playBasketDropSfx,
  playGentleRetrySfx,
  playSuccessChimeSfx,
  speakFeedback,
  speakGameIntro,
  speakText,
} from '../utils/audio';

interface CompareScreenProps {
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

export function CompareScreen({
  initialDifficulty,
  voiceEnabled,
  soundEnabled,
  onChangeDifficulty,
  onRoundComplete,
  onGentleRetry,
  onGoHub,
}: CompareScreenProps) {
  const [difficulty, setDifficulty] = useState<ActivityDifficulty>(initialDifficulty);
  const [round, setRound] = useState<CompareRound>(() =>
    generateCompareRound(initialDifficulty)
  );
  const [step, setStep] = useState(1);
  const [completed, setCompleted] = useState(0);
  const [status, setStatus] = useState<'playing' | 'success' | 'retry'>('playing');
  const [feedback, setFeedback] = useState('');
  const [mood, setMood] = useState<CompanionMood>('idle');
  const [leftTapped, setLeftTapped] = useState<number[]>([]);
  const [rightTapped, setRightTapped] = useState<number[]>([]);
  const [wrongSide, setWrongSide] = useState<'left' | 'right' | null>(null);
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
      speakGameIntro('compare', round.prompt, voiceEnabled);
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
    setRound(generateCompareRound(diff));
    setStatus('playing');
    setFeedback('');
    setMood('idle');
    setLeftTapped([]);
    setRightTapped([]);
    setWrongSide(null);
  };

  const advanceQuestion = () => {
    if (completed >= ROUND_LENGTH) {
      setShowFinale(true);
      return;
    }
    const prevKey = `${round.leftCount}v${round.rightCount}`;
    setStep((s) => s + 1);
    setRound(generateCompareRound(difficulty, prevKey));
    setStatus('playing');
    setFeedback('');
    setMood('idle');
    setLeftTapped([]);
    setRightTapped([]);
    setWrongSide(null);
  };

  const handleTapTreat = (
    e: React.MouseEvent,
    side: 'left' | 'right',
    idx: number
  ) => {
    e.stopPropagation();
    const list = side === 'left' ? leftTapped : rightTapped;
    const setter = side === 'left' ? setLeftTapped : setRightTapped;
    if (list.includes(idx)) return;
    const next = [...list, idx];
    setter(next);
    playBasketDropSfx(soundEnabled, next.length);
    speakText(numberWord(next.length), voiceEnabled, { rate: 1.0 });
  };

  const handlePickSide = (side: 'left' | 'right') => {
    if (status === 'success') return;
    if (side === round.answerSide) {
      playSuccessChimeSfx(soundEnabled);
      const praise = pickOne(PRAISE_PHRASES);
      setStatus('success');
      setMood('happy');
      setWrongSide(null);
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
      const levelMsg = out.leveledUp ? ' Level Up! Now comparing up to 10!' : '';
      if (out.leveledUp) setDifficulty(out.newDifficulty);
      const compareLine =
        round.mode === 'more'
          ? `${Math.max(round.leftCount, round.rightCount)} is more than ${Math.min(round.leftCount, round.rightCount)}!`
          : `${Math.min(round.leftCount, round.rightCount)} is fewer than ${Math.max(round.leftCount, round.rightCount)}!`;
      const spoke = speakFeedback('praise', voiceEnabled, {
        alsoLevelUp: out.leveledUp,
        thenClipId: isLast ? 'milestone_trophy' : undefined,
      });
      setFeedback(`${spoke} ${compareLine}${levelMsg}`);
      if (isLast) {
        window.setTimeout(() => setShowFinale(true), 900);
      }
    } else {
      playGentleRetrySfx(soundEnabled);
      onGentleRetry();
      setStatus('retry');
      setMood('encourage');
      setWrongSide(side);
      setFeedback(round.hint);
      speakFeedback('retry', voiceEnabled, { thenText: round.hint });
    }
  };

  const handleHint = () => {
    setMood('hint');
    setFeedback(round.hint);
    speakText(round.hint, true);
  };

  const renderPlate = (side: 'left' | 'right') => {
    const count = side === 'left' ? round.leftCount : round.rightCount;
    const item = side === 'left' ? round.leftItem : round.rightItem;
    const tapped = side === 'left' ? leftTapped : rightTapped;
    const isWinner = status === 'success' && round.answerSide === side;
    const isWrong = wrongSide === side;
    const borderColor = isWinner
      ? '#22C55E'
      : isWrong
        ? '#FBBF24'
        : side === 'left'
          ? '#FDA4AF'
          : '#7DD3FC';
    const bgColor = isWinner
      ? '#DCFCE7'
      : side === 'left'
        ? '#FFF1F2'
        : '#F0F9FF';

    return (
      <div
        className={`flex-1 rounded-[32px] border-4 p-5 sm:p-6 flex flex-col items-center justify-between gap-4 transition-all ${
          isWinner
            ? 'scale-[1.03] shadow-[0_8px_0_#15803D33]'
            : isWrong
              ? 'anim-wiggle'
              : 'shadow-[0_7px_0_rgba(74,48,24,0.08)]'
        }`}
        style={{ backgroundColor: bgColor, borderColor }}
      >
        <div className="min-h-[140px] flex flex-wrap items-center justify-center gap-2.5">
          {Array.from({ length: count }).map((_, idx) => {
            const ord = tapped.indexOf(idx);
            return (
              <button
                key={idx}
                type="button"
                onClick={(e) => handleTapTreat(e, side, idx)}
                aria-label={`Count ${side} ${pluralizeItem(item, 1)} ${idx + 1}`}
                className="relative w-14 h-14 sm:w-16 sm:h-16 hover:scale-110 transition-transform cursor-pointer"
              >
                <CollectibleItemSvg kind={item} className="w-full h-full" />
                {ord !== -1 && (
                  <span className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-[#FBBF24] border-2 border-white text-[#451A03] font-display font-bold text-xs flex items-center justify-center">
                    {ord + 1}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => handlePickSide(side)}
          data-testid={`compare-${side}`}
          className={`toy-btn w-full py-4 rounded-2xl font-display font-bold text-xl sm:text-2xl text-white border-4 border-white cursor-pointer ${
            isWinner
              ? 'bg-[#22C55E] shadow-[0_6px_0_#15803D]'
              : side === 'left'
                ? 'bg-[#E11D48] shadow-[0_6px_0_#9F1239]'
                : 'bg-[#0284C7] shadow-[0_6px_0_#075985]'
          }`}
        >
          {status === 'success'
            ? `${count} ${pluralizeItem(item, count)}!`
            : `This Plate!`}
        </button>
      </div>
    );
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
          <div className="flex items-center gap-1.5 bg-[#FFF1F2] p-1.5 rounded-2xl border-2 border-[#FECDD3]">
            <button
              type="button"
              onClick={() => startFreshSeries('easy')}
              className={`px-3.5 py-1.5 rounded-xl font-display font-bold text-sm cursor-pointer ${
                difficulty === 'easy'
                  ? 'bg-[#E11D48] text-white'
                  : 'text-[#9F1239]'
              }`}
            >
              1–6
            </button>
            <button
              type="button"
              onClick={() => startFreshSeries('medium')}
              className={`px-3.5 py-1.5 rounded-xl font-display font-bold text-sm cursor-pointer ${
                difficulty === 'medium'
                  ? 'bg-[#E11D48] text-white'
                  : 'text-[#9F1239]'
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
            <Volume2 className="w-5 h-5" />
            <span>Listen</span>
          </button>
        </div>
      </div>

      <section className="rounded-[32px] bg-[#FFFDF8] border-3 border-[#FDA4AF] shadow-[0_10px_0_#E11D4822,0_16px_30px_rgba(74,48,24,0.08)] p-5 sm:p-7">
        <div className="flex flex-col sm:flex-row items-center gap-4 mb-6">
          <AnimalCompanion
            animal={ANIMALS.pip}
            mood={mood}
            bgColor="#FFF1F2"
            borderColor="#FDA4AF"
          />
          <div className="flex-1 text-center sm:text-left">
            <h1 className="font-display font-bold text-3xl sm:text-4xl text-[#3A2514]">
              Which plate has{' '}
              <span
                className={`inline-block px-3 py-0.5 rounded-2xl border-2 ${
                  round.mode === 'more'
                    ? 'bg-[#DCFCE7] border-[#4ADE80] text-[#15803D]'
                    : 'bg-[#FEF3C7] border-[#FBBF24] text-[#B45309]'
                }`}
              >
                {round.mode.toUpperCase()}
              </span>
              ?
            </h1>
            <p className="text-[#6B5038] font-bold text-base mt-1">
              Tap the treats to count them, then pick the right plate!
            </p>
          </div>
        </div>

        <div className="flex flex-col md:flex-row items-stretch gap-5 mb-6">
          {renderPlate('left')}
          {renderPlate('right')}
        </div>

        <div className="flex flex-col items-center gap-4">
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
          animal={ANIMALS.pip}
          gameTitle="More or Fewer"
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
