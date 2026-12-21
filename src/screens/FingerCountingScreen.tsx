import React, { useEffect, useRef, useState } from 'react';
import { Hand, Lightbulb, Play, RotateCcw, Sparkles, Volume2 } from 'lucide-react';
import { ANIMALS, PRAISE_PHRASES, RETRY_PHRASES } from '../game/catalog';
import {
  FingerQuizRound,
  generateFingerQuizRound,
  numberWord,
  pickOne,
  ROUND_LENGTH,
  ROUND_TROPHY_BONUS,
} from '../game/mathLogic';
import { FingerHands } from '../components/FingerHands';
import { StarIcon } from '../components/StorybookArt';
import { AnimalCompanion, CompanionMood } from '../components/AnimalCompanion';
import { RoundProgressBar } from '../components/RoundProgressBar';
import { RoundCelebration } from '../components/RoundCelebration';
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

  const raisedCount = raisedMask.filter(Boolean).length;

  useEffect(() => {
    return () => {
      if (animTimerRef.current !== null) {
        window.clearInterval(animTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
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
    setShowNumbersHint(true);
    setMood('hint');
    const hint = `Count the yellow numbers above each raised finger from 1 up to ${quizRound.target}!`;
    setFeedback('I turned on the finger numbers to help you count!');
    speakText(hint, true);
  };

  const handleAnswerQuiz = (choice: number) => {
    if (quizStatus === 'success') return;
    if (choice === quizRound.target) {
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
      const retry = speakFeedback('retry', voiceEnabled, {
        thenText: 'Count the numbered fingers together!',
      });
      setFeedback(`${retry} Count the numbered fingers together!`);
    }
  };

  return (
    <main className="w-full max-w-5xl mx-auto px-4 sm:px-6 pb-10 pt-2">
      {/* Mode switch, Round bar, Hint & Listen */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 bg-[#EBF8FF] p-1.5 rounded-2xl border-2 border-[#BAE6FD]">
            <button
              type="button"
              onClick={() => {
                stopAutoCount();
                setMode('explore');
                setMood('idle');
              }}
              className={`px-4 py-1.5 rounded-xl font-display font-bold text-sm sm:text-base cursor-pointer transition-colors ${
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
              className={`px-4 py-1.5 rounded-xl font-display font-bold text-sm sm:text-base cursor-pointer transition-colors ${
                mode === 'quiz'
                  ? 'bg-[#0EA5E9] text-white shadow-sm'
                  : 'text-[#0369A1] hover:bg-[#E0F2FE]'
              }`}
            >
              Finger Quiz
            </button>
          </div>
          {mode === 'quiz' && (
            <RoundProgressBar
              currentStep={step}
              totalSteps={ROUND_LENGTH}
              completedCount={completed}
            />
          )}
        </div>

        <div className="flex items-center gap-2">
          {mode === 'quiz' && (
            <button
              type="button"
              onClick={handleHint}
              className="toy-btn flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-[#FEF3C7] text-[#92400E] font-display font-bold text-sm sm:text-base border-2 border-[#FBBF24] shadow-[0_4px_0_#D97706] cursor-pointer"
            >
              <Lightbulb className="w-5 h-5" />
              <span>Hint</span>
            </button>
          )}
          <button
            type="button"
            onClick={() =>
              mode === 'explore'
                ? speakText(`${numberWord(raisedCount)} fingers are up!`, true)
                : speakText(quizRound.prompt, true)
            }
            className="toy-btn flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-[#E0F2FE] text-[#0369A1] font-display font-bold text-sm sm:text-base border-2 border-[#7DD3FC] shadow-[0_4px_0_#38BDF8] cursor-pointer"
          >
            <Volume2 className="w-5 h-5" strokeWidth={2.8} />
            <span>Listen</span>
          </button>
        </div>
      </div>

      {/* Main Finger Stage */}
      <section className="rounded-[32px] bg-[#FFFDF8] border-3 border-[#7DD3FC] shadow-[0_10px_0_#0284C722,0_16px_30px_rgba(74,48,24,0.08)] p-5 sm:p-7">
        <div className="flex flex-col sm:flex-row items-center gap-4 mb-5">
          <AnimalCompanion
            animal={ANIMALS.barnaby}
            mood={mood}
            bgColor="#EBF8FF"
            borderColor="#7DD3FC"
          />

          <div className="flex-1 text-center sm:text-left">
            {mode === 'explore' ? (
              <>
                <h1 className="font-display font-bold text-3xl sm:text-4xl text-[#3A2514]">
                  <span
                    className="inline-block px-3.5 py-0.5 rounded-2xl bg-[#FEF3C7] text-[#0369A1] border-2 border-[#FCD34D] mr-2 tabular-nums"
                    data-testid="finger-count-value"
                  >
                    {raisedCount}
                  </span>
                  {raisedCount === 1 ? 'Finger' : 'Fingers'} Up ({numberWord(raisedCount)})
                </h1>
                <p className="text-[#6B5038] font-bold text-base sm:text-lg mt-1">
                  Tap each finger to lift it up or tuck it down!
                </p>
              </>
            ) : (
              <>
                <h1 className="font-display font-bold text-3xl sm:text-4xl text-[#3A2514]">
                  How many fingers are up?
                </h1>
                <p className="text-[#6B5038] font-bold text-base sm:text-lg mt-1">
                  Count along on Barnaby&apos;s hands and tap the matching number!
                </p>
              </>
            )}
          </div>
        </div>

        <div className="rounded-3xl bg-[#F0F9FF] border-2 border-[#BAE6FD] px-4 py-7 sm:py-9 mb-6">
          <FingerHands
            raisedCount={mode === 'explore' ? raisedCount : quizRound.target}
            raisedMask={mode === 'explore' ? raisedMask : undefined}
            interactive={mode === 'explore'}
            onToggleFinger={handleToggleFinger}
            showNumbers={
              mode === 'explore' || quizStatus === 'success' || showNumbersHint
            }
          />
        </div>

        {mode === 'explore' ? (
          <div className="flex flex-col items-center gap-5">
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => {
                const active = raisedCount === num;
                return (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setCountPreset(num)}
                    aria-label={`Show ${num} fingers`}
                    className={`toy-btn w-13 h-13 sm:w-14 sm:h-14 rounded-2xl font-display font-bold text-2xl tabular-nums border-2 cursor-pointer ${
                      active
                        ? 'bg-[#0EA5E9] text-white border-[#FFFFFF] shadow-[0_5px_0_#0369A1]'
                        : 'bg-[#FFFDF8] text-[#0369A1] border-[#BAE6FD] shadow-[0_4px_0_#93C5FD]'
                    }`}
                  >
                    {num}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleWatchMeCount}
                disabled={isAnimating}
                className="toy-btn flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-[#10B981] text-white font-display font-bold text-lg border-3 border-white shadow-[0_5px_0_#047857] cursor-pointer disabled:opacity-60"
              >
                <Play className="w-5 h-5 fill-white" />
                <span>{isAnimating ? 'Counting...' : 'Count Out Loud'}</span>
              </button>

              <button
                type="button"
                onClick={() => setCountPreset(0)}
                className="toy-btn flex items-center gap-2 px-5 py-3.5 rounded-2xl bg-[#FFFDF8] text-[#6B5038] font-display font-bold text-base border-2 border-[#E2D3BC] shadow-[0_4px_0_#CEBA9B] cursor-pointer"
              >
                <RotateCcw className="w-5 h-5" />
                <span>Put Down</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  stopAutoCount();
                  setMode('quiz');
                  startFreshQuizSeries();
                }}
                className="toy-btn flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-[#F97316] text-white font-display font-bold text-lg border-3 border-white shadow-[0_5px_0_#C2410C] cursor-pointer"
              >
                <Hand className="w-5 h-5" />
                <span>Try Finger Quiz!</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-5">
            <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6">
              {quizRound.choices.map((choice) => {
                const isWinner =
                  quizStatus === 'success' && choice === quizRound.target;
                const isWrong = wrongChoice === choice;
                return (
                  <button
                    key={choice}
                    type="button"
                    onClick={() => handleAnswerQuiz(choice)}
                    className={`toy-btn w-24 h-24 sm:w-28 sm:h-28 rounded-3xl font-display font-bold text-4xl sm:text-5xl tabular-nums border-4 cursor-pointer ${
                      isWinner
                        ? 'bg-[#22C55E] text-white border-white shadow-[0_7px_0_#15803D] scale-110'
                        : isWrong
                          ? 'bg-[#FEF3C7] text-[#92400E] border-[#FBBF24] shadow-[0_6px_0_#D97706] anim-wiggle'
                          : 'bg-[#0EA5E9] text-white border-white shadow-[0_7px_0_#0369A1]'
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
                  quizStatus === 'success'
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

            {quizStatus === 'success' && completed < ROUND_LENGTH && (
              <button
                type="button"
                onClick={startNextQuiz}
                className="toy-btn flex items-center gap-2 px-8 py-4 rounded-3xl bg-[#10B981] text-white font-display font-bold text-2xl border-4 border-white shadow-[0_7px_0_#047857] cursor-pointer"
              >
                <StarIcon className="w-7 h-7" />
                <span>Next Puzzle!</span>
              </button>
            )}
          </div>
        )}
      </section>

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
    </main>
  );
}
