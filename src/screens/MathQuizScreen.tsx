import React, { useEffect, useRef, useState } from 'react';
import { Hand, Lightbulb, Volume2 } from 'lucide-react';
import { ANIMALS, PRAISE_PHRASES, RETRY_PHRASES } from '../game/catalog';
import {
  ActivityDifficulty,
  generateAdditionRound,
  generateSubtractionRound,
  getHintPhaseByWeights,
  MathEquationRound,
  numberWord,
  pickOne,
  ROUND_LENGTH,
  ROUND_TROPHY_BONUS,
} from '../game/mathLogic';
import {
  buildMathHintSequence,
  buildMathStorySequence,
  HINT_VOCABULARY_CLIP_IDS,
} from '../game/hintSequences';
import { useVoiceHintSync } from '../hooks/useVoiceHintSync';
import { CollectibleItemSvg, StarIcon } from '../components/StorybookArt';
import { FingerHands } from '../components/FingerHands';
import { AnimalCompanion, CompanionMood } from '../components/AnimalCompanion';
import { RoundProgressBar } from '../components/RoundProgressBar';
import { RoundCelebration } from '../components/RoundCelebration';
import { GameAudioControls, GameLayoutShell } from '../components/GameLayoutShell';
import { AnimatedNextButton } from '../components/AnimatedNextButton';
import {
  playBasketDropSfx,
  playFingerSfx,
  playGentleRetrySfx,
  playPopSfx,
  playSuccessChimeSfx,
  preloadVoiceClipsByIds,
  speakFeedback,
  speakGameIntro,
  speakSequence,
  speakText,
} from '../utils/audio';

interface MathQuizScreenProps {
  operation: 'add' | 'sub';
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

export function MathQuizScreen({
  operation,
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
  const hintSync = useVoiceHintSync();

  const addHintPhase =
    operation === 'add'
      ? hintSync.activeItemIndex !== null
        ? hintSync.activeItemIndex <= 1
          ? 0
          : 1
        : getHintPhaseByWeights(hintSync.progress ?? -1, [0.46, 0.54], hintSync.isActive)
      : null;
  const subHintPhase =
    operation === 'sub'
      ? hintSync.activeItemIndex !== null
        ? hintSync.activeItemIndex <= 1
          ? 0
          : hintSync.activeItemIndex <= 3
            ? 1
            : 2
        : getHintPhaseByWeights(hintSync.progress ?? -1, [0.3, 0.34, 0.36], hintSync.isActive)
      : null;
  const activeHintGroup =
    operation === 'add'
      ? addHintPhase === 0
        ? 'group-a'
        : addHintPhase === 1
          ? 'group-b'
          : 'none'
      : subHintPhase === 0
        ? 'all'
        : subHintPhase === 1
          ? 'taken'
          : subHintPhase === 2
            ? 'remaining'
            : 'none';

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
    hintSync.clearHint();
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
  const prevOpDiffRef = useRef({ operation, initialDifficulty });

  useEffect(() => {
    void preloadVoiceClipsByIds(HINT_VOCABULARY_CLIP_IDS);
  }, []);

  useEffect(() => {
    if (
      prevOpDiffRef.current.operation === operation &&
      prevOpDiffRef.current.initialDifficulty === initialDifficulty
    ) {
      return;
    }
    prevOpDiffRef.current = { operation, initialDifficulty };
    setDifficulty(initialDifficulty);
    startFreshSeries(initialDifficulty, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [operation, initialDifficulty]);

  useEffect(() => {
    hintSync.clearHint();
    setHelperFingerMask(Array.from({ length: 10 }, (_, i) => i < round.a));
    const storySequence = buildMathStorySequence(operation, round.a, round.b, round.item);
    if (!hasIntroRef.current) {
      hasIntroRef.current = true;
      speakGameIntro(
        operation === 'add' ? 'addition' : 'subtraction',
        storySequence,
        voiceEnabled
      );
    } else {
      speakFeedback('next', voiceEnabled, { thenItems: storySequence });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round]);

  const startNextRound = () => {
    hintSync.clearHint();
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
    if (status === 'success') return;
    const hint = buildHint();
    setMood('hint');
    setShowFingers(true);
    setFeedback(hint);
    hintSync.playHintSequence(buildMathHintSequence(operation, round.a, round.b), hint);
  };

  const handlePickAnswer = (choice: number) => {
    if (status === 'success') return;
    if (choice === round.answer) {
      hintSync.clearHint();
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
      setFeedback('');
      hintSync.playRetryWithHintSequence(
        buildMathHintSequence(operation, round.a, round.b),
        hint,
        voiceEnabled
      );
    }
  };

  const bottomControls = (
    <div
      className="flex items-center gap-1 p-1 rounded-xl border"
      style={{ backgroundColor: theme.softBg, borderColor: theme.border }}
    >
      <button
        type="button"
        onClick={() => startFreshSeries('easy')}
        className={`px-3 py-1.5 rounded-lg font-display font-bold text-xs sm:text-sm cursor-pointer transition-colors whitespace-nowrap ${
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
        className={`px-3 py-1.5 rounded-lg font-display font-bold text-xs sm:text-sm cursor-pointer transition-colors whitespace-nowrap ${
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
  );

  return (
    <>
      <GameLayoutShell
        bottomControls={bottomControls}
        audioControls={audioControls}
        showControls={showControls}
        onToggleControls={onToggleControls}
      >
        <section
          className="rounded-[28px] bg-[#FFFDF8] border-3 p-3 sm:p-5 flex flex-col gap-3"
          style={{
            borderColor: theme.border,
            boxShadow: `0 8px 0 ${theme.shadow}, 0 14px 24px rgba(74,48,24,0.08)`,
          }}
        >
          {/* Compact Top Play Header */}
          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-1.5 sm:gap-3">
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
              <AnimalCompanion
                animal={animal}
                mood={mood}
                bgColor={theme.softBg}
                borderColor={theme.border}
                size="sm"
              />
              <h1 className="font-display font-bold text-lg sm:text-2xl text-[#3A2514] leading-snug">
                {round.story}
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
              data-testid="math-hint-btn"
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
              onClick={() => setShowFingers((s) => !s)}
              className={`toy-btn flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-display font-bold text-xs sm:text-sm border-2 cursor-pointer ${
                showFingers
                  ? 'bg-[#FEF3C7] text-[#92400E] border-[#FBBF24]'
                  : 'bg-[#FFFDF8] text-[#4A321F] border-[#E2D3BC]'
              }`}
            >
              <Hand className="w-4 h-4" />
              <span>{showFingers ? 'Hide Fingers' : 'Finger Help'}</span>
            </button>
            <button
              type="button"
              onClick={() =>
                speakSequence(
                  buildMathStorySequence(operation, round.a, round.b, round.item),
                  true
                )
              }
              data-testid="math-listen-btn"
              className="toy-btn flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#E0F2FE] text-[#0369A1] font-display font-bold text-xs sm:text-sm border-2 border-[#7DD3FC] cursor-pointer"
            >
              <Volume2 className="w-4 h-4" strokeWidth={2.8} />
              <span>Listen</span>
            </button>
          </div>

          {/* Visual Groups Stage */}
          <div
            data-testid="math-visual-stage"
            data-hint-active={activeHintGroup}
            className="rounded-2xl sm:rounded-3xl border-2 p-3 sm:p-4 flex flex-col items-center gap-2.5 sm:gap-3"
            style={{ backgroundColor: theme.softBg, borderColor: theme.border }}
          >
            {operation === 'add' ? (
              <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-5">
                <div
                  data-testid="math-group-a"
                  className={`flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 p-2 sm:p-2.5 rounded-2xl border-2 shadow-sm min-w-[86px] transition-all duration-200 ${
                    addHintPhase === 0
                      ? 'bg-[#FEF3C7] border-[#F59E0B] anim-hint-bounce ring-4 ring-[#FDE047]/70'
                      : 'bg-white/85 border-white'
                  }`}
                >
                  {Array.from({ length: round.a }).map((_, i) => {
                    const tappedIdx = tappedIndices.indexOf(i);
                    return (
                      <button
                        key={`a-${i}`}
                        type="button"
                        onClick={() => handleTapVisualItem(i)}
                        aria-label={`Count item ${i + 1}`}
                        className="relative w-10 h-10 sm:w-14 sm:h-14 hover:scale-110 transition-transform cursor-pointer"
                      >
                        <CollectibleItemSvg kind={round.item} className="w-full h-full" />
                        {tappedIdx !== -1 && (
                          <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-[#FBBF24] border border-white text-[#451A03] font-display font-bold text-[10px] sm:text-xs flex items-center justify-center">
                            {tappedIdx + 1}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                <span
                  className="font-display font-bold text-3xl sm:text-5xl leading-none"
                  style={{ color: theme.accent }}
                >
                  +
                </span>

                <div
                  data-testid="math-group-b"
                  className={`flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 p-2 sm:p-2.5 rounded-2xl border-2 shadow-sm min-w-[86px] transition-all duration-200 ${
                    addHintPhase === 1
                      ? 'bg-[#FEF3C7] border-[#F59E0B] anim-hint-bounce ring-4 ring-[#FDE047]/70'
                      : 'bg-white/85 border-white'
                  }`}
                >
                  {Array.from({ length: round.b }).map((_, i) => {
                    const globalIdx = round.a + i;
                    const tappedIdx = tappedIndices.indexOf(globalIdx);
                    return (
                      <button
                        key={`b-${i}`}
                        type="button"
                        onClick={() => handleTapVisualItem(globalIdx)}
                        aria-label={`Count item ${globalIdx + 1}`}
                        className="relative w-10 h-10 sm:w-14 sm:h-14 hover:scale-110 transition-transform cursor-pointer"
                      >
                        <CollectibleItemSvg kind={round.item} className="w-full h-full" />
                        {tappedIdx !== -1 && (
                          <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-[#FBBF24] border border-white text-[#451A03] font-display font-bold text-[10px] sm:text-xs flex items-center justify-center">
                            {tappedIdx + 1}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 p-2.5 sm:p-3.5 rounded-2xl bg-white/85 border-2 border-white shadow-sm">
                {Array.from({ length: round.a }).map((_, i) => {
                  const isTaken = i >= round.answer;
                  const tappedIdx = tappedIndices.indexOf(i);
                  const shouldBounce =
                    subHintPhase === 0 ||
                    (subHintPhase === 1 && isTaken) ||
                    (subHintPhase === 2 && !isTaken);
                  return (
                    <button
                      key={`sub-${i}`}
                      type="button"
                      disabled={isTaken}
                      onClick={() => handleTapVisualItem(i)}
                      data-hint-bounce={shouldBounce ? 'true' : 'false'}
                      aria-label={
                        isTaken
                          ? `Taken away item ${i + 1}`
                          : `Remaining item ${i + 1}`
                      }
                      className={`relative w-11 h-11 sm:w-14 sm:h-14 transition-all ${
                        isTaken
                          ? shouldBounce
                            ? 'opacity-70 grayscale scale-95 cursor-default anim-hint-bounce'
                            : 'opacity-30 grayscale scale-90 cursor-default'
                          : shouldBounce
                            ? 'hover:scale-110 cursor-pointer anim-hint-bounce rounded-xl ring-3 ring-[#F59E0B]/80 bg-[#FEF3C7]/60'
                            : 'hover:scale-110 cursor-pointer'
                      }`}
                    >
                      <CollectibleItemSvg kind={round.item} className="w-full h-full" />
                      {isTaken && (
                        <span
                          className="absolute inset-0 flex items-center justify-center pointer-events-none"
                          aria-hidden="true"
                        >
                          <span className="w-10 h-1.5 bg-[#7C3AED] rounded-full rotate-45 block" />
                        </span>
                      )}
                      {!isTaken && tappedIdx !== -1 && (
                        <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-[#FBBF24] border border-white text-[#451A03] font-display font-bold text-[10px] sm:text-xs flex items-center justify-center">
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
              className="flex items-center justify-center gap-2.5 sm:gap-4 font-display font-bold text-3xl sm:text-4xl text-[#3A2514] tabular-nums"
              data-testid="math-equation"
            >
              <span className="px-3 py-1 rounded-xl bg-white shadow-sm border-2 border-[#E9D7BC]">
                {round.a}
              </span>
              <span style={{ color: theme.accent }}>{theme.symbol}</span>
              <span className="px-3 py-1 rounded-xl bg-white shadow-sm border-2 border-[#E9D7BC]">
                {round.b}
              </span>
              <span className="text-[#9A7B5C]">=</span>
              <span
                className="px-4 py-1 rounded-xl border-3 min-w-[54px] text-center"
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
              <div className="w-full pt-2 border-t-2 border-dashed border-white anim-pop-in">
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
          <div className="flex flex-col items-center gap-2.5 sm:gap-3">
            <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-5">
              {round.choices
                .filter((choice) => status !== 'success' || choice === round.answer)
                .map((choice) => {
                  const isWinner = status === 'success' && choice === round.answer;
                  const isWrong = wrongChoice === choice;
                  return (
                    <button
                      key={choice}
                      type="button"
                      onClick={() => handlePickAnswer(choice)}
                      data-testid={`math-choice-${choice}`}
                      style={
                        isWinner
                          ? undefined
                          : isWrong
                            ? undefined
                            : {
                                backgroundColor: theme.accent,
                                boxShadow: `0 6px 0 ${theme.accentDark}`,
                              }
                      }
                      className={`toy-btn w-20 h-20 sm:w-24 sm:h-24 rounded-3xl font-display font-bold text-3xl sm:text-4xl tabular-nums border-4 border-white cursor-pointer ${
                        isWinner
                          ? 'bg-[#22C55E] text-white shadow-[0_6px_0_#15803D] scale-105 anim-pop-in'
                          : isWrong
                            ? 'bg-[#FEF3C7] text-[#92400E] border-[#FBBF24] shadow-[0_5px_0_#D97706] anim-wiggle'
                            : 'text-white'
                      }`}
                    >
                      {choice}
                    </button>
                  );
                })}
            </div>

            {status !== 'success' && feedback && (
              <div
                className="rounded-2xl px-4 py-2 font-display font-bold text-sm sm:text-lg border-2 anim-pop-in text-center bg-[#FEF3C7] border-[#FBBF24] text-[#78350F]"
              >
                {feedback}
              </div>
            )}

            {status === 'success' && completed < ROUND_LENGTH && (
              <AnimatedNextButton
                label="Next Puzzle!"
                onClick={startNextRound}
                voiceEnabled={voiceEnabled}
                variant="orange"
              />
            )}
          </div>
        </section>
      </GameLayoutShell>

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
    </>
  );
}
