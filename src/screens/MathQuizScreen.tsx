import React, { useEffect, useRef, useState } from 'react';
import { Hand, Lightbulb, Sparkles, Volume2 } from 'lucide-react';
import { ANIMALS, PRAISE_PHRASES, RETRY_PHRASES } from '../game/catalog';
import {
  ActivityDifficulty,
  generateAdditionRound,
  generateSubtractionRound,
  MathEquationRound,
  numberWord,
  pickOne,
  ROUND_LENGTH,
  ROUND_TROPHY_BONUS,
} from '../game/mathLogic';
import { CollectibleItemSvg, StarIcon } from '../components/StorybookArt';
import { FingerHands } from '../components/FingerHands';
import { AnimalCompanion, CompanionMood } from '../components/AnimalCompanion';
import { RoundProgressBar } from '../components/RoundProgressBar';
import { RoundCelebration } from '../components/RoundCelebration';
import {
  playBasketDropSfx,
  playFingerSfx,
  playGentleRetrySfx,
  playPopSfx,
  playSuccessChimeSfx,
  speakFeedback,
  speakGameIntro,
  speakText,
} from '../utils/audio';

interface MathQuizScreenProps {
  operation: 'add' | 'sub';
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

export function MathQuizScreen({
  operation,
  initialDifficulty,
  voiceEnabled,
  soundEnabled,
  onChangeDifficulty,
  onRoundComplete,
  onGentleRetry,
  onGoHub,
}: MathQuizScreenProps) {
  const [difficulty, setDifficulty] = useState<ActivityDifficulty>(initialDifficulty);
  const [round, setRound] = useState<MathEquationRound>(() =>
    operation === 'add'
      ? generateAdditionRound(initialDifficulty)
      : generateSubtractionRound(initialDifficulty)
  );
  const [step, setStep] = useState(1);
  const [completed, setCompleted] = useState(0);
  const [status, setStatus] = useState<'playing' | 'success' | 'retry'>('playing');
  const [mood, setMood] = useState<CompanionMood>('idle');
  const [feedback, setFeedback] = useState('');
  const [wrongChoice, setWrongChoice] = useState<number | null>(null);
  const [showFingers, setShowFingers] = useState(false);
  const [helperFingerMask, setHelperFingerMask] = useState<boolean[]>(() =>
    Array.from({ length: 10 }, (_, i) => i < round.a)
  );
  const [tappedIndices, setTappedIndices] = useState<number[]>([]);
  const [rewardNote, setRewardNote] = useState('');
  const [showFinale, setShowFinale] = useState(false);
  const [earnedStickers, setEarnedStickers] = useState<string[]>([]);
  const [earnedBadges, setEarnedBadges] = useState<string[]>([]);

  const animal = operation === 'add' ? ANIMALS.milo : ANIMALS.oliver;
  const theme =
    operation === 'add'
      ? {
          accent: '#10B981',
          accentDark: '#047857',
          softBg: '#ECFDF5',
          border: '#6EE7B7',
          shadow: '#05966922',
          label: 'Add Together',
          symbol: '+',
        }
      : {
          accent: '#8B5CF6',
          accentDark: '#6D28D9',
          softBg: '#F5F3FF',
          border: '#C4B5FD',
          shadow: '#7C3AED22',
          label: 'Take Away',
          symbol: '−',
        };

  const startFreshSeries = (diff = difficulty, notify = true) => {
    const next =
      operation === 'add'
        ? generateAdditionRound(diff)
        : generateSubtractionRound(diff);
    setDifficulty(diff);
    if (notify) onChangeDifficulty(diff);
    setStep(1);
    setCompleted(0);
    setEarnedStickers([]);
    setEarnedBadges([]);
    setShowFinale(false);
    setRound(next);
    setStatus('playing');
    setMood('idle');
    setFeedback('');
    setWrongChoice(null);
    setTappedIndices([]);
    setRewardNote('');
  };

  const hasIntroRef = useRef(false);

  useEffect(() => {
    setDifficulty(initialDifficulty);
    startFreshSeries(initialDifficulty, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [operation, initialDifficulty]);

  useEffect(() => {
    setHelperFingerMask(Array.from({ length: 10 }, (_, i) => i < round.a));
    if (!hasIntroRef.current) {
      hasIntroRef.current = true;
      speakGameIntro(
        operation === 'add' ? 'addition' : 'subtraction',
        round.story,
        voiceEnabled
      );
    } else {
      speakFeedback('next', voiceEnabled, { thenText: round.story });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round]);

  const startNextRound = () => {
    if (completed >= ROUND_LENGTH) {
      setShowFinale(true);
      return;
    }
    const key =
      operation === 'add' ? `${round.a}+${round.b}` : `${round.a}-${round.b}`;
    const next =
      operation === 'add'
        ? generateAdditionRound(difficulty, key)
        : generateSubtractionRound(difficulty, key);
    setStep((s) => s + 1);
    setRound(next);
    setStatus('playing');
    setMood('idle');
    setFeedback('');
    setWrongChoice(null);
    setTappedIndices([]);
    setRewardNote('');
  };

  const handleTapVisualItem = (idx: number) => {
    setTappedIndices((prev) => {
      if (prev.includes(idx)) return prev;
      const next = [...prev, idx];
      playBasketDropSfx(soundEnabled, next.length);
      speakText(numberWord(next.length), voiceEnabled, { rate: 1.0 });
      return next;
    });
  };

  const buildHint = () =>
    operation === 'add'
      ? `Count the first group: ${round.a}. Now count ${round.b} more on your fingers!`
      : `Start with ${round.a}. ${round.b} are faded out. Count the bright ones left!`;

  const handleHint = () => {
    const hint = buildHint();
    setMood('hint');
    setShowFingers(true);
    setFeedback(hint);
    speakText(hint, true);
  };

  const handlePickAnswer = (choice: number) => {
    if (status === 'success') return;
    if (choice === round.answer) {
      playSuccessChimeSfx(soundEnabled);
      const praise = pickOne(PRAISE_PHRASES);
      setStatus('success');
      setMood('happy');
      setWrongChoice(null);
      const nextDone = completed + 1;
      setCompleted(nextDone);
      const isLast = nextDone >= ROUND_LENGTH;
      setFeedback(
        `${praise} ${round.a} ${theme.symbol} ${round.b} = ${round.answer}!`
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
        setRewardNote('Level Up! Now trying up to 10!');
      }
      const spoke = speakFeedback('praise', voiceEnabled, {
        alsoLevelUp: outcome.leveledUp,
        thenClipId: isLast ? 'milestone_trophy' : undefined,
      });
      setFeedback(
        `${spoke} ${round.a} ${theme.symbol} ${round.b} = ${round.answer}!`
      );
      if (isLast) {
        window.setTimeout(() => setShowFinale(true), 900);
      }
    } else {
      playGentleRetrySfx(soundEnabled);
      onGentleRetry();
      setStatus('retry');
      setMood('encourage');
      setWrongChoice(choice);
      const hint = buildHint();
      setFeedback(hint);
      speakFeedback('retry', voiceEnabled, { thenText: hint });
    }
  };

  const maxRangeLabel = difficulty === 'easy' ? 'Up to 6' : 'Up to 10';

  return (
    <main className="w-full max-w-5xl mx-auto px-4 sm:px-6 pb-10 pt-2">
      {/* Top Level, Round Progress & Voice controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex flex-wrap items-center gap-3">
          <RoundProgressBar
            currentStep={step}
            totalSteps={ROUND_LENGTH}
            completedCount={completed}
          />
          <div
            className="flex items-center gap-1.5 p-1.5 rounded-2xl border-2"
            style={{ backgroundColor: theme.softBg, borderColor: theme.border }}
          >
            <button
              type="button"
              onClick={() => startFreshSeries('easy')}
              className={`px-3.5 py-1.5 rounded-xl font-display font-bold text-sm cursor-pointer transition-colors ${
                difficulty === 'easy' ? 'text-white shadow-sm' : 'text-[#3A2514]'
              }`}
              style={{
                backgroundColor:
                  difficulty === 'easy' ? theme.accent : 'transparent',
              }}
            >
              Up to 6
            </button>
            <button
              type="button"
              onClick={() => startFreshSeries('medium')}
              className={`px-3.5 py-1.5 rounded-xl font-display font-bold text-sm cursor-pointer transition-colors ${
                difficulty === 'medium' ? 'text-white shadow-sm' : 'text-[#3A2514]'
              }`}
              style={{
                backgroundColor:
                  difficulty === 'medium' ? theme.accent : 'transparent',
              }}
            >
              Up to 10
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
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
            onClick={() => setShowFingers((s) => !s)}
            className={`toy-btn flex items-center gap-1.5 px-4 py-2.5 rounded-2xl font-display font-bold text-sm sm:text-base border-2 cursor-pointer ${
              showFingers
                ? 'bg-[#FEF3C7] text-[#92400E] border-[#FBBF24] shadow-[0_4px_0_#D97706]'
                : 'bg-[#FFFDF8] text-[#4A321F] border-[#E2D3BC] shadow-[0_4px_0_#CEBA9B]'
            }`}
          >
            <Hand className="w-5 h-5" />
            <span>{showFingers ? 'Hide Fingers' : 'Finger Help'}</span>
          </button>

          <button
            type="button"
            onClick={() => speakText(round.story, true)}
            className="toy-btn flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-[#E0F2FE] text-[#0369A1] font-display font-bold text-sm sm:text-base border-2 border-[#7DD3FC] shadow-[0_4px_0_#38BDF8] cursor-pointer"
          >
            <Volume2 className="w-5 h-5" strokeWidth={2.8} />
            <span>Hear Story</span>
          </button>
        </div>
      </div>

      {/* Main Math Stage */}
      <section
        className="rounded-[32px] bg-[#FFFDF8] border-3 p-4 sm:p-6"
        style={{
          borderColor: theme.border,
          boxShadow: `0 10px 0 ${theme.shadow}, 0 16px 30px rgba(74,48,24,0.08)`,
        }}
      >
        <div className="flex flex-col sm:flex-row items-center gap-4 mb-4">
          <AnimalCompanion
            animal={animal}
            mood={mood}
            bgColor={theme.softBg}
            borderColor={theme.border}
            size="sm"
          />

          <div className="flex-1 text-center sm:text-left">
            <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#3A2514] leading-snug">
              {round.story}
            </h1>
            <p className="text-[#6B5038] font-bold text-sm sm:text-base mt-0.5">
              {theme.label} · {maxRangeLabel} · Tap pictures to count out loud!
            </p>
          </div>
        </div>

        {/* Visual Groups Stage */}
        <div
          className="rounded-3xl border-2 p-4 sm:p-5 mb-5 flex flex-col items-center gap-3.5"
          style={{ backgroundColor: theme.softBg, borderColor: theme.border }}
        >
          {operation === 'add' ? (
            <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6">
              <div className="flex flex-wrap items-center justify-center gap-2 p-3 rounded-2xl bg-white/85 border-2 border-white shadow-sm min-w-[110px]">
                {Array.from({ length: round.a }).map((_, i) => {
                  const tappedIdx = tappedIndices.indexOf(i);
                  return (
                    <button
                      key={`a-${i}`}
                      type="button"
                      onClick={() => handleTapVisualItem(i)}
                      aria-label={`Count item ${i + 1}`}
                      className="relative w-13 h-13 sm:w-16 sm:h-16 hover:scale-110 transition-transform cursor-pointer"
                    >
                      <CollectibleItemSvg kind={round.item} className="w-full h-full" />
                      {tappedIdx !== -1 && (
                        <span className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-[#FBBF24] border-2 border-white text-[#451A03] font-display font-bold text-xs flex items-center justify-center">
                          {tappedIdx + 1}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <span
                className="font-display font-bold text-5xl sm:text-6xl leading-none"
                style={{ color: theme.accent }}
              >
                +
              </span>

              <div className="flex flex-wrap items-center justify-center gap-2 p-3 rounded-2xl bg-white/85 border-2 border-white shadow-sm min-w-[110px]">
                {Array.from({ length: round.b }).map((_, i) => {
                  const globalIdx = round.a + i;
                  const tappedIdx = tappedIndices.indexOf(globalIdx);
                  return (
                    <button
                      key={`b-${i}`}
                      type="button"
                      onClick={() => handleTapVisualItem(globalIdx)}
                      aria-label={`Count item ${globalIdx + 1}`}
                      className="relative w-13 h-13 sm:w-16 sm:h-16 hover:scale-110 transition-transform cursor-pointer"
                    >
                      <CollectibleItemSvg kind={round.item} className="w-full h-full" />
                      {tappedIdx !== -1 && (
                        <span className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-[#FBBF24] border-2 border-white text-[#451A03] font-display font-bold text-xs flex items-center justify-center">
                          {tappedIdx + 1}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-center gap-3 p-4 rounded-2xl bg-white/85 border-2 border-white shadow-sm">
              {Array.from({ length: round.a }).map((_, i) => {
                const isTaken = i >= round.answer;
                const tappedIdx = tappedIndices.indexOf(i);
                return (
                  <button
                    key={`sub-${i}`}
                    type="button"
                    disabled={isTaken}
                    onClick={() => handleTapVisualItem(i)}
                    aria-label={
                      isTaken
                        ? `Taken away item ${i + 1}`
                        : `Remaining item ${i + 1}`
                    }
                    className={`relative w-14 h-14 sm:w-16 sm:h-16 transition-all ${
                      isTaken
                        ? 'opacity-30 grayscale scale-90 cursor-default'
                        : 'hover:scale-110 cursor-pointer'
                    }`}
                  >
                    <CollectibleItemSvg kind={round.item} className="w-full h-full" />
                    {isTaken && (
                      <span
                        className="absolute inset-0 flex items-center justify-center pointer-events-none"
                        aria-hidden="true"
                      >
                        <span className="w-12 h-1.5 bg-[#7C3AED] rounded-full rotate-45 block" />
                      </span>
                    )}
                    {!isTaken && tappedIdx !== -1 && (
                      <span className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-[#FBBF24] border-2 border-white text-[#451A03] font-display font-bold text-xs flex items-center justify-center">
                        {tappedIdx + 1}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {/* Big Clear Equation Display */}
          <div
            className="flex items-center justify-center gap-3 sm:gap-5 font-display font-bold text-4xl sm:text-5xl text-[#3A2514] tabular-nums"
            data-testid="math-equation"
          >
            <span className="px-4 py-1.5 rounded-2xl bg-white shadow-sm border-2 border-[#E9D7BC]">
              {round.a}
            </span>
            <span style={{ color: theme.accent }}>{theme.symbol}</span>
            <span className="px-4 py-1.5 rounded-2xl bg-white shadow-sm border-2 border-[#E9D7BC]">
              {round.b}
            </span>
            <span className="text-[#9A7B5C]">=</span>
            <span
              className="px-5 py-1.5 rounded-2xl border-3 min-w-[68px] text-center"
              style={{
                backgroundColor:
                  status === 'success' ? '#DCFCE7' : '#FEF3C7',
                borderColor:
                  status === 'success' ? '#22C55E' : '#FBBF24',
                color: status === 'success' ? '#14532D' : '#92400E',
              }}
            >
              {status === 'success' ? round.answer : '?'}
            </span>
          </div>

          {showFingers && (
            <div className="w-full pt-3 border-t-2 border-dashed border-white anim-pop-in">
              <p className="text-center font-display font-bold text-sm sm:text-base text-[#5C442E] mb-2">
                {operation === 'add'
                  ? `Tap fingers to count ${round.a} and ${round.b} more!`
                  : `Start with ${round.a} fingers, then tuck ${round.b} down!`}
              </p>
              <FingerHands
                raisedCount={
                  status === 'success'
                    ? round.answer
                    : helperFingerMask.filter(Boolean).length
                }
                raisedMask={status === 'success' ? undefined : helperFingerMask}
                interactive={status !== 'success'}
                onToggleFinger={(idx) => {
                  setHelperFingerMask((prev) => {
                    const next = [...prev];
                    next[idx] = !next[idx];
                    const count = next.filter(Boolean).length;
                    if (next[idx]) {
                      playFingerSfx(soundEnabled, Math.max(1, count));
                      speakText(numberWord(count), voiceEnabled, { rate: 1.0 });
                    } else {
                      playPopSfx(soundEnabled, -1);
                    }
                    return next;
                  });
                }}
                size="md"
                showNumbers={true}
              />
            </div>
          )}
        </div>

        {/* 3 Giant Answer Buttons */}
        <div className="flex flex-col items-center gap-4">
          <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6">
            {round.choices.map((choice) => {
              const isWinner = status === 'success' && choice === round.answer;
              const isWrong = wrongChoice === choice;
              return (
                <button
                  key={choice}
                  type="button"
                  onClick={() => handlePickAnswer(choice)}
                  style={
                    isWinner
                      ? undefined
                      : isWrong
                        ? undefined
                        : {
                            backgroundColor: theme.accent,
                            boxShadow: `0 7px 0 ${theme.accentDark}`,
                          }
                  }
                  className={`toy-btn w-22 h-22 sm:w-24 sm:h-24 rounded-3xl font-display font-bold text-4xl sm:text-5xl tabular-nums border-4 border-white cursor-pointer ${
                    isWinner
                      ? 'bg-[#22C55E] text-white shadow-[0_7px_0_#15803D] scale-110'
                      : isWrong
                        ? 'bg-[#FEF3C7] text-[#92400E] border-[#FBBF24] shadow-[0_6px_0_#D97706] anim-wiggle'
                        : 'text-white'
                  }`}
                >
                  {choice}
                </button>
              );
            })}
          </div>

          {feedback && (
            <div
              className={`rounded-2xl px-6 py-3 font-display font-bold text-lg sm:text-xl border-2 anim-pop-in text-center ${
                status === 'success'
                  ? 'bg-[#DCFCE7] border-[#4ADE80] text-[#14532D]'
                  : 'bg-[#FEF3C7] border-[#FBBF24] text-[#78350F]'
              }`}
            >
              {feedback}
              {rewardNote && (
                <div className="mt-1 flex items-center justify-center gap-1.5 text-sm text-[#BE185D]">
                  <Sparkles className="w-4 h-4" />
                  <span>{rewardNote}</span>
                </div>
              )}
            </div>
          )}

          {status === 'success' && completed < ROUND_LENGTH && (
            <button
              type="button"
              onClick={startNextRound}
              className="toy-btn flex items-center gap-2 px-8 py-4 rounded-3xl bg-[#F97316] text-white font-display font-bold text-2xl border-4 border-white shadow-[0_7px_0_#C2410C] cursor-pointer"
            >
              <StarIcon className="w-7 h-7" />
              <span>Next Puzzle!</span>
            </button>
          )}
        </div>
      </section>

      {showFinale && (
        <RoundCelebration
          animal={animal}
          gameTitle={theme.label}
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
