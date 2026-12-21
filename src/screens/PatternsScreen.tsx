import React, { useEffect, useRef, useState } from 'react';
import { Lightbulb, Volume2 } from 'lucide-react';
import { ANIMALS, PRAISE_PHRASES, RETRY_PHRASES } from '../game/catalog';
import {
  ActivityDifficulty,
  generatePatternRound,
  PatternRound,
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
  playGentleRetrySfx,
  playPopSfx,
  playSuccessChimeSfx,
  speakFeedback,
  speakGameIntro,
  speakText,
} from '../utils/audio';

interface PatternsScreenProps {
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

export function PatternsScreen({
  initialDifficulty,
  voiceEnabled,
  soundEnabled,
  onChangeDifficulty,
  onRoundComplete,
  onGentleRetry,
  onGoHub,
}: PatternsScreenProps) {
  const [difficulty, setDifficulty] = useState<ActivityDifficulty>(initialDifficulty);
  const [round, setRound] = useState<PatternRound>(() =>
    generatePatternRound(initialDifficulty)
  );
  const [step, setStep] = useState(1);
  const [completed, setCompleted] = useState(0);
  const [status, setStatus] = useState<'playing' | 'success' | 'retry'>('playing');
  const [feedback, setFeedback] = useState('');
  const [mood, setMood] = useState<CompanionMood>('idle');
  const [wrongChoice, setWrongChoice] = useState<string | null>(null);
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
      speakGameIntro('patterns', round.prompt, voiceEnabled);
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
    setRound(generatePatternRound(diff));
    setStatus('playing');
    setFeedback('');
    setMood('idle');
    setWrongChoice(null);
  };

  const advanceQuestion = () => {
    if (completed >= ROUND_LENGTH) {
      setShowFinale(true);
      return;
    }
    const prevKey = `${round.ruleName}-${round.sequence.join(',')}`;
    setStep((s) => s + 1);
    setRound(generatePatternRound(difficulty, prevKey));
    setStatus('playing');
    setFeedback('');
    setMood('idle');
    setWrongChoice(null);
  };

  const handlePick = (item: PatternRound['answer']) => {
    if (status === 'success') return;
    if (item === round.answer) {
      playSuccessChimeSfx(soundEnabled);
      const praise = pickOne(PRAISE_PHRASES);
      setStatus('success');
      setMood('happy');
      setWrongChoice(null);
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
      const levelMsg = out.leveledUp ? ' Level Up! Tricky patterns unlocked!' : '';
      const spoke = speakFeedback('praise', voiceEnabled, {
        alsoLevelUp: out.leveledUp,
        thenClipId: isLast ? 'milestone_trophy' : undefined,
      });
      setFeedback(`${spoke} Next is a ${pluralizeItem(item, 1)}!${levelMsg}`);
      if (isLast) {
        window.setTimeout(() => setShowFinale(true), 900);
      }
    } else {
      playGentleRetrySfx(soundEnabled);
      onGentleRetry();
      setStatus('retry');
      setMood('encourage');
      setWrongChoice(item);
      setFeedback(round.hint);
      speakFeedback('retry', voiceEnabled, { thenText: round.hint });
    }
  };

  const handleHint = () => {
    setMood('hint');
    setFeedback(round.hint);
    speakText(round.hint, true);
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
          <div className="flex items-center gap-1.5 bg-[#FFFBEB] p-1.5 rounded-2xl border-2 border-[#FDE68A]">
            <button
              type="button"
              onClick={() => startFreshSeries('easy')}
              className={`px-3.5 py-1.5 rounded-xl font-display font-bold text-sm cursor-pointer ${
                difficulty === 'easy'
                  ? 'bg-[#D97706] text-white'
                  : 'text-[#92400E]'
              }`}
            >
              Easy
            </button>
            <button
              type="button"
              onClick={() => startFreshSeries('medium')}
              className={`px-3.5 py-1.5 rounded-xl font-display font-bold text-sm cursor-pointer ${
                difficulty === 'medium'
                  ? 'bg-[#D97706] text-white'
                  : 'text-[#92400E]'
              }`}
            >
              Tricky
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
            onClick={() => speakText(round.hint, true)}
            className="toy-btn flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-[#E0F2FE] text-[#0369A1] font-display font-bold text-sm sm:text-base border-2 border-[#7DD3FC] shadow-[0_4px_0_#38BDF8] cursor-pointer"
          >
            <Volume2 className="w-5 h-5" />
            <span>Read It</span>
          </button>
        </div>
      </div>

      <section className="rounded-[32px] bg-[#FFFDF8] border-3 border-[#FCD34D] shadow-[0_10px_0_#D9770622,0_16px_30px_rgba(74,48,24,0.08)] p-5 sm:p-8">
        <div className="flex flex-col sm:flex-row items-center gap-4 mb-6">
          <AnimalCompanion
            animal={ANIMALS.milo}
            mood={mood}
            bgColor="#FFFBEB"
            borderColor="#FCD34D"
          />
          <div className="flex-1 text-center sm:text-left">
            <h1 className="font-display font-bold text-3xl sm:text-4xl text-[#3A2514]">
              What comes next in the pattern?
            </h1>
            <p className="text-[#6B5038] font-bold text-base mt-1">
              Tap each picture to hear its name, then finish the row!
            </p>
          </div>
        </div>

        {/* Pattern Sequence Row */}
        <div className="rounded-3xl bg-[#FFFBEB] border-2 border-[#FDE68A] p-5 sm:p-7 mb-7 flex flex-wrap items-center justify-center gap-3 sm:gap-4">
          {round.sequence.map((item, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => {
                playPopSfx(soundEnabled, idx % 3);
                speakText(pluralizeItem(item, 1), voiceEnabled);
              }}
              aria-label={`Pattern item ${idx + 1}: ${pluralizeItem(item, 1)}`}
              className="toy-btn w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-white border-3 border-[#FDE68A] shadow-[0_4px_0_#E5C69A] flex items-center justify-center cursor-pointer"
            >
              <CollectibleItemSvg kind={item} className="w-12 h-12 sm:w-14 sm:h-14" />
            </button>
          ))}

          {/* Target Mystery Slot */}
          <div
            data-testid="pattern-slot"
            className={`w-18 h-18 sm:w-22 sm:h-22 rounded-2xl border-4 flex items-center justify-center transition-all ${
              status === 'success'
                ? 'bg-[#DCFCE7] border-[#22C55E] scale-110'
                : 'bg-[#FEF3C7] border-dashed border-[#D97706]'
            }`}
          >
            {status === 'success' ? (
              <CollectibleItemSvg
                kind={round.answer}
                className="w-14 h-14 sm:w-16 sm:h-16 anim-pop-in"
              />
            ) : (
              <span className="font-display font-bold text-4xl text-[#B45309]">?</span>
            )}
          </div>
        </div>

        {/* 3 Giant Item Choices */}
        <div className="flex flex-col items-center gap-5">
          <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6">
            {round.choices.map((item) => {
              const isWinner = status === 'success' && item === round.answer;
              const isWrong = wrongChoice === item;
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => handlePick(item)}
                  aria-label={`Choose ${pluralizeItem(item, 1)}`}
                  className={`toy-btn w-28 h-28 sm:w-32 sm:h-32 rounded-3xl border-4 flex flex-col items-center justify-center gap-1 cursor-pointer ${
                    isWinner
                      ? 'bg-[#DCFCE7] border-[#22C55E] shadow-[0_7px_0_#15803D] scale-105'
                      : isWrong
                        ? 'bg-[#FEF3C7] border-[#FBBF24] shadow-[0_6px_0_#D97706] anim-wiggle'
                        : 'bg-white border-[#F59E0B] shadow-[0_7px_0_#D97706]'
                  }`}
                >
                  <CollectibleItemSvg kind={item} className="w-16 h-16 sm:w-18 sm:h-18" />
                  <span className="font-display font-bold text-sm text-[#3A2514] capitalize">
                    {pluralizeItem(item, 1)}
                  </span>
                </button>
              );
            })}
          </div>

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
          animal={ANIMALS.milo}
          gameTitle="Patterns"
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
