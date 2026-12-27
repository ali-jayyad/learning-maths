import React, { useEffect, useRef, useState } from 'react';
import { Hand, Lightbulb, Play, RotateCcw, Volume2 } from 'lucide-react';
import { ANIMALS, PRAISE_PHRASES, RETRY_PHRASES } from '../game/catalog';
import {
  FingerQuizRound,
  generateFingerQuizRound,
  getHintPhaseIndex,
  numberWord,
  pickOne,
  ROUND_LENGTH,
  ROUND_TROPHY_BONUS,
} from '../game/mathLogic';
import { useVoiceHintSync } from '../hooks/useVoiceHintSync';
import { FingerHands } from '../components/FingerHands';
import { StarIcon } from '../components/StorybookArt';
import { AnimalCompanion, CompanionMood } from '../components/AnimalCompanion';
import { RoundProgressBar } from '../components/RoundProgressBar';
import { RoundCelebration } from '../components/RoundCelebration';
import { GameAudioControls, GameLayoutShell } from '../components/GameLayoutShell';
import { AnimatedNextButton } from '../components/AnimatedNextButton';
import {
  playFingerSfx,
  playGentleRetrySfx,
  playPopSfx,
  playSuccessChimeSfx,
  speakFeedback,
  speakGameIntro,
  speakText,
} from '../utils/audio';

interface FingerCountingScreenProps {
  voiceEnabled: boolean;
  soundEnabled: boolean;
  audioControls?: GameAudioControls;
  showControls?: boolean;
  onToggleControls?: () => void;
  onRoundComplete: (stars: number) => {
    newStickerIds: string[];
    newBadgeIds: string[];
  };
  onGentleRetry: () => void;
  onGoHub: () => void;
}

export function FingerCountingScreen({
  voiceEnabled,
  soundEnabled,
  audioControls,
  showControls,
  onToggleControls,
  onRoundComplete,
  onGentleRetry,
  onGoHub,
}: FingerCountingScreenProps) {
  const [mode, setMode] = useState<'explore' | 'quiz'>('explore');
  const [raisedMask, setRaisedMask] = useState<boolean[]>(() =>
    Array.from({ length: 10 }, (_, i) => i < 5)
  );
  const [isAnimating, setIsAnimating] = useState(false);
  const [mood, setMood] = useState<CompanionMood>('idle');
  const animTimerRef = useRef<number | null>(null);
  const hasIntroRef = useRef(false);

  // 5-question Quiz state
  const [quizRound, setQuizRound] = useState<FingerQuizRound>(() =>
    generateFingerQuizRound()
  );
  const [step, setStep] = useState(1);
  const [completed, setCompleted] = useState(0);
  const [quizStatus, setQuizStatus] = useState<'playing' | 'success' | 'retry'>('playing');
  const [feedback, setFeedback] = useState('');
  const [wrongChoice, setWrongChoice] = useState<number | null>(null);
  const [rewardNote, setRewardNote] = useState('');
  const [showNumbersHint, setShowNumbersHint] = useState(false);
  const [showFinale, setShowFinale] = useState(false);
  const [earnedStickers, setEarnedStickers] = useState<string[]>([]);
  const [earnedBadges, setEarnedBadges] = useState<string[]>([]);
  const hintSync = useVoiceHintSync();

  const raisedCount = raisedMask.filter(Boolean).length;
  const activeHintFinger =
    mode === 'quiz'
      ? getHintPhaseIndex(
          hintSync.progress ?? -1,
          quizRound.target,
          hintSync.isActive
        )
      : null;

  useEffect(() => {
    return () => {
      if (animTimerRef.current !== null) {
        window.clearInterval(animTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    hintSync.clearHint();
    if (!hasIntroRef.current) {
      hasIntroRef.current = true;
      speakGameIntro(
        'fingers',
        mode === 'explore'
          ? 'Tap any finger or pick a number to count with Barnaby!'
          : quizRound.prompt,
        voiceEnabled
      );
      return;
    }
    if (mode === 'explore') {
      speakText(
        'Tap any finger or pick a number to count with Barnaby!',
        voiceEnabled
      );
    } else {
      speakFeedback('next', voiceEnabled, { thenText: quizRound.prompt });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, quizRound]);

  const stopAutoCount = () => {
    if (animTimerRef.current !== null) {
      window.clearInterval(animTimerRef.current);
      animTimerRef.current = null;
    }
    setIsAnimating(false);
  };

  const setCountPreset = (n: number) => {
    stopAutoCount();
    setRaisedMask(Array.from({ length: 10 }, (_, i) => i < n));
    setMood(n > 0 ? 'happy' : 'idle');
    if (n > 0) {
      playFingerSfx(soundEnabled, n);
      speakText(numberWord(n), voiceEnabled, { rate: 0.95 });
    } else {
      playPopSfx(soundEnabled, -2);
      speakText('Zero fingers up!', voiceEnabled);
    }
  };

  const handleToggleFinger = (idx: number) => {
    if (mode !== 'explore') return;
    stopAutoCount();
    setRaisedMask((prev) => {
      const next = [...prev];
      next[idx] = !next[idx];
      const count = next.filter(Boolean).length;
      if (next[idx]) {
        playFingerSfx(soundEnabled, Math.max(1, count));
        speakText(numberWord(count), voiceEnabled, { rate: 1.0 });
        setMood('happy');
      } else {
        playPopSfx(soundEnabled, -1);
      }
      return next;
    });
  };

  const handleWatchMeCount = () => {
    stopAutoCount();
    const target = raisedCount > 0 ? raisedCount : 5;
    setRaisedMask(Array(10).fill(false));
    setIsAnimating(true);
    setMood('hint');
    let stepNum = 0;
    animTimerRef.current = window.setInterval(() => {
      stepNum += 1;
      setRaisedMask(Array.from({ length: 10 }, (_, i) => i < stepNum));
      playFingerSfx(soundEnabled, stepNum);
      speakText(numberWord(stepNum), voiceEnabled, { rate: 1.05 });
      if (stepNum >= target) {
        stopAutoCount();
        setMood('happy');
      }
    }, 760);
  };

  const startFreshQuizSeries = () => {
    hintSync.clearHint();
    setStep(1);
    setCompleted(0);
    setEarnedStickers([]);
    setEarnedBadges([]);
    setShowFinale(false);
    setQuizRound(generateFingerQuizRound());
    setQuizStatus('playing');
    setFeedback('');
    setWrongChoice(null);
    setRewardNote('');
    setShowNumbersHint(false);
    setMood('idle');
  };

  const startNextQuiz = () => {
    hintSync.clearHint();
    if (completed >= ROUND_LENGTH) {
      setShowFinale(true);
      return;
    }
    const next = generateFingerQuizRound(quizRound.target);
    setStep((s) => s + 1);
    setQuizRound(next);
    setQuizStatus('playing');
    setFeedback('');
    setWrongChoice(null);
    setRewardNote('');
    setShowNumbersHint(false);
    setMood('idle');
  };

  const handleHint = () => {
    if (mode === 'quiz' && quizStatus === 'success') return;
    setShowNumbersHint(true);
    setMood('hint');
    const hint = `Count the yellow numbers above each raised finger from 1 up to ${quizRound.target}!`;
    setFeedback('I turned on the finger numbers to help you count!');
    hintSync.playHint(hint);
  };

  const handleAnswerQuiz = (choice: number) => {
    if (quizStatus === 'success') return;
    if (choice === quizRound.target) {
      hintSync.clearHint();
      playSuccessChimeSfx(soundEnabled);
      const praise = pickOne(PRAISE_PHRASES);
      setQuizStatus('success');
      setMood('happy');
      setWrongChoice(null);
      const nextDone = completed + 1;
      setCompleted(nextDone);
      const isLast = nextDone >= ROUND_LENGTH;
      setFeedback(`${praise} ${quizRound.target} fingers up!`);
      const out = onRoundComplete(isLast ? 1 + ROUND_TROPHY_BONUS : 1);
      if (out.newStickerIds.length) {
        setEarnedStickers((p) => Array.from(new Set([...p, ...out.newStickerIds])));
        setRewardNote('New sticker unlocked!');
      }
      if (out.newBadgeIds.length) {
        setEarnedBadges((p) => Array.from(new Set([...p, ...out.newBadgeIds])));
        setRewardNote('New badge unlocked!');
      }
      const spoke = speakFeedback('praise', voiceEnabled, {
        thenClipId: isLast ? 'milestone_trophy' : undefined,
      });
      setFeedback(`${spoke} ${quizRound.target} fingers up!`);
      if (isLast) {
        window.setTimeout(() => setShowFinale(true), 900);
      }
    } else {
      playGentleRetrySfx(soundEnabled);
      onGentleRetry();
      setQuizStatus('retry');
      setMood('encourage');
      setWrongChoice(choice);
      setShowNumbersHint(true);
      const hintText = `Count the yellow numbers above each raised finger from 1 up to ${quizRound.target}!`;
      setFeedback('Count the numbered fingers together!');
      hintSync.playRetryWithHint(hintText, voiceEnabled);
    }
  };

  const bottomControls = (
    <>
      <div className="flex items-center gap-1 bg-[#EBF8FF] p-1 rounded-xl border border-[#BAE6FD]">
        <button
          type="button"
          onClick={() => {
            stopAutoCount();
            setMode('explore');
            setMood('idle');
          }}
          className={`px-2.5 sm:px-3 py-1 rounded-lg font-display font-bold text-xs sm:text-sm cursor-pointer transition-colors whitespace-nowrap ${
            mode === 'explore'
              ? 'bg-[#0EA5E9] text-white shadow-sm'
              : 'text-[#0369A1] hover:bg-[#E0F2FE]'
          }`}
        >
          Count Together
        </button>
        <button
          type="button"
          onClick={() => {
            stopAutoCount();
            setMode('quiz');
            startFreshQuizSeries();
          }}
          className={`px-2.5 sm:px-3 py-1 rounded-lg font-display font-bold text-xs sm:text-sm cursor-pointer transition-colors whitespace-nowrap ${
            mode === 'quiz'
              ? 'bg-[#0EA5E9] text-white shadow-sm'
              : 'text-[#0369A1] hover:bg-[#E0F2FE]'
          }`}
        >
          Finger Quiz
        </button>
      </div>

      {mode === 'explore' && (
        <button
          type="button"
          onClick={() => setCountPreset(0)}
          className="toy-btn flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-xl bg-[#FFFDF8] text-[#6B5038] font-display font-bold text-xs sm:text-sm border-2 border-[#E2D3BC] cursor-pointer whitespace-nowrap"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Put Down</span>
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
        <section className="rounded-[28px] bg-[#FFFDF8] border-3 border-[#7DD3FC] shadow-[0_8px_0_#0284C722,0_14px_24px_rgba(74,48,24,0.08)] p-2 sm:p-4 flex flex-col gap-2 sm:gap-3">
          {/* Compact Top Play Header */}
          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-1.5 sm:gap-3 px-1">
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
              <AnimalCompanion
                animal={ANIMALS.barnaby}
                mood={mood}
                bgColor="#EBF8FF"
                borderColor="#7DD3FC"
                size="sm"
              />
              {mode === 'explore' ? (
                <h1 className="font-display font-bold text-lg sm:text-3xl text-[#3A2514] leading-tight">
                  <span
                    className="inline-block px-2.5 py-0.5 rounded-xl bg-[#FEF3C7] text-[#0369A1] border-2 border-[#FCD34D] mr-1.5 tabular-nums"
                    data-testid="finger-count-value"
                  >
                    {raisedCount}
                  </span>
                  {raisedCount === 1 ? 'Finger' : 'Fingers'} Up ({numberWord(raisedCount)})
                </h1>
              ) : (
                <h1 className="font-display font-bold text-lg sm:text-3xl text-[#3A2514] leading-tight">
                  How many fingers are up?
                </h1>
              )}
            </div>

            {mode === 'quiz' && (
              <div className="self-end sm:self-auto shrink-0">
                <RoundProgressBar
                  currentStep={step}
                  totalSteps={ROUND_LENGTH}
                  completedCount={completed}
                  compact
                />
              </div>
            )}
          </div>

          {/* Visible Action Toolbar */}
          <div className="flex flex-wrap items-center gap-2 px-1">
            {mode === 'quiz' ? (
              <button
                type="button"
                onClick={handleHint}
                disabled={quizStatus === 'success'}
                data-testid="finger-hint-btn"
                className={`toy-btn flex items-center gap-1.5 px-3.5 py-1.5 rounded-2xl font-display font-bold text-xs sm:text-sm border-2 whitespace-nowrap ${
                  quizStatus === 'success'
                    ? 'bg-[#F5F5F4] text-[#A8A29E] border-[#E7E5E4] opacity-60 cursor-not-allowed'
                    : 'bg-[#FEF3C7] text-[#92400E] border-[#FBBF24] shadow-[0_3px_0_#F59E0B] cursor-pointer'
                }`}
              >
                <Lightbulb className="w-4 h-4 shrink-0" strokeWidth={2.5} />
                <span>Hint</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleWatchMeCount}
                disabled={isAnimating}
                data-testid="finger-hint-btn"
                className="toy-btn flex items-center gap-1.5 px-3.5 py-1.5 rounded-2xl bg-[#FEF3C7] text-[#92400E] font-display font-bold text-xs sm:text-sm border-2 border-[#FBBF24] shadow-[0_3px_0_#F59E0B] cursor-pointer whitespace-nowrap disabled:opacity-60"
              >
                <Lightbulb className="w-4 h-4 shrink-0" strokeWidth={2.5} />
                <span>Hint</span>
              </button>
            )}

            <button
              type="button"
              onClick={() =>
                mode === 'explore'
                  ? speakText(
                      raisedCount === 1
                        ? 'One finger is up!'
                        : `${numberWord(raisedCount)} fingers are up!`,
                      true
                    )
                  : speakText(quizRound.prompt, true)
              }
              data-testid="finger-listen-btn"
              className="toy-btn flex items-center gap-1.5 px-3.5 py-1.5 rounded-2xl bg-[#E0F2FE] text-[#0369A1] font-display font-bold text-xs sm:text-sm border-2 border-[#7DD3FC] shadow-[0_3px_0_#38BDF8] cursor-pointer whitespace-nowrap"
            >
              <Volume2 className="w-4 h-4 shrink-0" strokeWidth={2.5} />
              <span>Listen</span>
            </button>
          </div>

          <div className="rounded-2xl sm:rounded-3xl bg-[#F0F9FF] border-2 border-[#BAE6FD] px-0 sm:px-3 pt-2.5 pb-1.5 sm:pt-3 sm:pb-2.5">
            <FingerHands
              raisedCount={mode === 'explore' ? raisedCount : quizRound.target}
              raisedMask={mode === 'explore' ? raisedMask : undefined}
              interactive={mode === 'explore'}
              onToggleFinger={handleToggleFinger}
              size="lg"
              showNumbers={
                mode === 'explore' || quizStatus === 'success' || showNumbersHint
              }
              highlightedFingerIndex={activeHintFinger}
            />
          </div>

          {mode === 'explore' ? (
            <div className="flex flex-col items-center gap-2.5 sm:gap-3.5">
              <div className="grid grid-cols-5 sm:flex sm:flex-wrap items-center justify-center gap-1.5 sm:gap-2">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => {
                  const active = raisedCount === num;
                  return (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setCountPreset(num)}
                      aria-label={`Show ${num} fingers`}
                      className={`toy-btn w-11 h-11 sm:w-13 sm:h-13 rounded-2xl font-display font-bold text-lg sm:text-xl tabular-nums border-2 cursor-pointer ${
                        active
                          ? 'bg-[#0EA5E9] text-white border-[#FFFFFF] shadow-[0_4px_0_#0369A1]'
                          : 'bg-[#FFFDF8] text-[#0369A1] border-[#BAE6FD] shadow-[0_3px_0_#93C5FD]'
                      }`}
                    >
                      {num}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={handleWatchMeCount}
                  disabled={isAnimating}
                  className="toy-btn flex items-center gap-1.5 px-5 py-2.5 sm:py-3 rounded-2xl bg-[#10B981] text-white font-display font-bold text-base sm:text-lg border-3 border-white shadow-[0_4px_0_#047857] cursor-pointer disabled:opacity-60"
                >
                  <Play className="w-4 h-4 fill-white" />
                  <span>{isAnimating ? 'Counting...' : 'Count Out Loud'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    stopAutoCount();
                    setMode('quiz');
                    startFreshQuizSeries();
                  }}
                  className="toy-btn flex items-center gap-1.5 px-5 py-2.5 sm:py-3 rounded-2xl bg-[#F97316] text-white font-display font-bold text-base sm:text-lg border-3 border-white shadow-[0_4px_0_#C2410C] cursor-pointer"
                >
                  <Hand className="w-4 h-4" />
                  <span>Try Finger Quiz!</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3">
              <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-5">
                {quizRound.choices
                  .filter(
                    (choice) => quizStatus !== 'success' || choice === quizRound.target
                  )
                  .map((choice) => {
                    const isWinner =
                      quizStatus === 'success' && choice === quizRound.target;
                    const isWrong = wrongChoice === choice;
                    return (
                      <button
                        key={choice}
                        type="button"
                        onClick={() => handleAnswerQuiz(choice)}
                        data-testid={`finger-choice-${choice}`}
                        className={`toy-btn w-20 h-20 sm:w-24 sm:h-24 rounded-3xl font-display font-bold text-3xl sm:text-4xl tabular-nums border-4 cursor-pointer ${
                          isWinner
                            ? 'bg-[#22C55E] text-white border-white shadow-[0_6px_0_#15803D] scale-105 anim-pop-in'
                            : isWrong
                              ? 'bg-[#FEF3C7] text-[#92400E] border-[#FBBF24] shadow-[0_5px_0_#D97706] anim-wiggle'
                              : 'bg-[#0EA5E9] text-white border-white shadow-[0_6px_0_#0369A1]'
                        }`}
                      >
                        {choice}
                      </button>
                    );
                  })}
              </div>

              {quizStatus !== 'success' && feedback && (
                <div
                  className="rounded-2xl px-4 py-2 font-display font-bold text-sm sm:text-lg border-2 anim-pop-in text-center bg-[#FEF3C7] border-[#FBBF24] text-[#78350F]"
                >
                  {feedback}
                </div>
              )}

              {quizStatus === 'success' && completed < ROUND_LENGTH && (
                <AnimatedNextButton
                  label="Next Puzzle!"
                  onClick={startNextQuiz}
                  voiceEnabled={voiceEnabled}
                  variant="emerald"
                />
              )}
            </div>
          )}
        </section>
      </GameLayoutShell>

      {showFinale && (
        <RoundCelebration
          animal={ANIMALS.barnaby}
          gameTitle="Finger Quiz"
          roundStarsEarned={ROUND_LENGTH}
          unlockedStickerIds={earnedStickers}
          unlockedBadgeIds={earnedBadges}
          onPlayAgain={startFreshQuizSeries}
          onGoHub={onGoHub}
        />
      )}
    </>
  );
}
