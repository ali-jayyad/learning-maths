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
import { GameAudioControls, GameLayoutShell } from '../components/GameLayoutShell';
import { AnimatedNextButton } from '../components/AnimatedNextButton';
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

export function PatternsScreen({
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

  const bottomControls = (
    <>
      <div className="flex items-center gap-1 bg-[#FFFBEB] p-1 rounded-xl border border-[#FDE68A]">
        <button
          type="button"
          onClick={() => startFreshSeries('easy')}
          className={`px-2.5 sm:px-3 py-1 rounded-lg font-display font-bold text-xs sm:text-sm cursor-pointer whitespace-nowrap ${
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
          className={`px-2.5 sm:px-3 py-1 rounded-lg font-display font-bold text-xs sm:text-sm cursor-pointer whitespace-nowrap ${
            difficulty === 'medium'
              ? 'bg-[#D97706] text-white'
              : 'text-[#92400E]'
          }`}
        >
          Tricky
        </button>
      </div>

      <button
        type="button"
        onClick={handleHint}
        className="toy-btn flex items-center gap-1 px-2.5 sm:px-3.5 py-1.5 rounded-xl bg-[#FEF3C7] text-[#92400E] font-display font-bold text-xs sm:text-sm border-2 border-[#FBBF24] cursor-pointer whitespace-nowrap"
      >
        <Lightbulb className="w-4 h-4" />
        <span>Hint</span>
      </button>

      <button
        type="button"
        onClick={() => speakText(round.hint, true)}
        className="toy-btn flex items-center gap-1 px-2.5 sm:px-3.5 py-1.5 rounded-xl bg-[#E0F2FE] text-[#0369A1] font-display font-bold text-xs sm:text-sm border-2 border-[#7DD3FC] cursor-pointer whitespace-nowrap"
      >
        <Volume2 className="w-4 h-4" />
        <span>Read It</span>
      </button>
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
        <section className="rounded-[28px] bg-[#FFFDF8] border-3 border-[#FCD34D] shadow-[0_8px_0_#D9770622,0_14px_24px_rgba(74,48,24,0.08)] p-3 sm:p-6 flex flex-col gap-3.5 sm:gap-5">
          {/* Compact Top Play Header */}
          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-1.5 sm:gap-3">
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
              <AnimalCompanion
                animal={ANIMALS.milo}
                mood={mood}
                bgColor="#FFFBEB"
                borderColor="#FCD34D"
                size="sm"
              />
              <h1 className="font-display font-bold text-lg sm:text-3xl text-[#3A2514] leading-tight">
                What comes next in the pattern?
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

          {/* Pattern Sequence Row */}
          <div className="rounded-2xl sm:rounded-3xl bg-[#FFFBEB] border-2 border-[#FDE68A] p-3 sm:p-6 flex flex-wrap items-center justify-center gap-2 sm:gap-3.5">
            {round.sequence.map((item, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  playPopSfx(soundEnabled, idx % 3);
                  speakText(pluralizeItem(item, 1), voiceEnabled);
                }}
                aria-label={`Pattern item ${idx + 1}: ${pluralizeItem(item, 1)}`}
                className="toy-btn w-12 h-12 sm:w-18 sm:h-18 rounded-2xl bg-white border-2 sm:border-3 border-[#FDE68A] shadow-[0_3px_0_#E5C69A] flex items-center justify-center cursor-pointer"
              >
                <CollectibleItemSvg kind={item} className="w-9 h-9 sm:w-13 sm:h-13" />
              </button>
            ))}

            {/* Target Mystery Slot */}
            <div
              data-testid="pattern-slot"
              className={`w-13 h-13 sm:w-20 sm:h-20 rounded-2xl border-4 flex items-center justify-center transition-all ${
                status === 'success'
                  ? 'bg-[#DCFCE7] border-[#22C55E] scale-105'
                  : 'bg-[#FEF3C7] border-dashed border-[#D97706]'
              }`}
            >
              {status === 'success' ? (
                <CollectibleItemSvg
                  kind={round.answer}
                  className="w-10 h-10 sm:w-14 sm:h-14 anim-pop-in"
                />
              ) : (
                <span className="font-display font-bold text-3xl sm:text-4xl text-[#B45309]">?</span>
              )}
            </div>
          </div>

          {/* 3 Giant Item Choices */}
          <div className="flex flex-col items-center gap-3">
            <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-5">
              {round.choices.map((item) => {
                const isWinner = status === 'success' && item === round.answer;
                const isWrong = wrongChoice === item;
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => handlePick(item)}
                    aria-label={`Choose ${pluralizeItem(item, 1)}`}
                    className={`toy-btn w-24 h-24 sm:w-30 sm:h-30 rounded-3xl border-4 flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
                      isWinner
                        ? 'bg-[#DCFCE7] border-[#22C55E] shadow-[0_6px_0_#15803D] scale-105'
                        : isWrong
                          ? 'bg-[#FEF3C7] border-[#FBBF24] shadow-[0_5px_0_#D97706] anim-wiggle'
                          : 'bg-white border-[#F59E0B] shadow-[0_6px_0_#D97706]'
                    }`}
                  >
                    <CollectibleItemSvg kind={item} className="w-14 h-14 sm:w-17 sm:h-17" />
                    <span className="font-display font-bold text-xs sm:text-sm text-[#3A2514] capitalize">
                      {pluralizeItem(item, 1)}
                    </span>
                  </button>
                );
              })}
            </div>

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
          animal={ANIMALS.milo}
          gameTitle="Patterns"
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
