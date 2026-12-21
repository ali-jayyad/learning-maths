import React, { useEffect, useRef, useState } from 'react';
import { Lightbulb, Minus, Plus, Sun, Volume2 } from 'lucide-react';
import { ANIMALS, PRAISE_PHRASES, RETRY_PHRASES } from '../game/catalog';
import {
  ActivityDifficulty,
  ClockChoice,
  ClockRound,
  formatClockDigital,
  formatClockSpeech,
  generateClockRound,
  pickOne,
  ROUND_LENGTH,
  ROUND_TROPHY_BONUS,
} from '../game/mathLogic';
import { StarIcon } from '../components/StorybookArt';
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

interface SunnyClockScreenProps {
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

function SunClockFace({
  hour,
  minute,
  highlight = false,
}: {
  hour: number;
  minute: number;
  highlight?: boolean;
}) {
  const normalizedHour = ((hour - 1 + 12) % 12) + 1;
  const minuteAngle = minute * 6;
  const hourAngle = ((normalizedHour % 12) + minute / 60) * 30;

  return (
    <svg
      viewBox="0 0 280 280"
      className="w-60 h-60 sm:w-72 sm:h-72 drop-shadow-md select-none"
      role="img"
      aria-label={`Sunny Clock showing ${formatClockSpeech(normalizedHour, minute)}`}
    >
      {/* Golden sun rays */}
      {Array.from({ length: 12 }).map((_, i) => {
        const angle = i * 30;
        return (
          <polygon
            key={`ray-${i}`}
            points="140,8 131,28 149,28"
            fill={i % 2 === 0 ? '#FBBF24' : '#F59E0B'}
            transform={`rotate(${angle} 140 140)`}
          />
        );
      })}

      {/* Outer warm bezel */}
      <circle
        cx="140"
        cy="140"
        r="112"
        fill={highlight ? '#DCFCE7' : '#FFFBEB'}
        stroke={highlight ? '#22C55E' : '#F59E0B'}
        strokeWidth="12"
      />
      <circle cx="140" cy="140" r="104" fill="#FFFDF8" />

      {/* 12 friendly hour markers and numerals */}
      {Array.from({ length: 12 }).map((_, idx) => {
        const num = idx + 1;
        const rad = ((num * 30 - 90) * Math.PI) / 180;
        const nx = 140 + Math.cos(rad) * 82;
        const ny = 140 + Math.sin(rad) * 82;
        const tx = 140 + Math.cos(rad) * 97;
        const ty = 140 + Math.sin(rad) * 97;
        return (
          <g key={`num-${num}`}>
            <circle
              cx={tx}
              cy={ty}
              r={num % 3 === 0 ? 3.5 : 2}
              fill={num % 3 === 0 ? '#F97316' : '#CBD5E1'}
            />
            <text
              x={nx}
              y={ny}
              textAnchor="middle"
              dominantBaseline="central"
              fontFamily="Fredoka, sans-serif"
              fontWeight="700"
              fontSize={num % 3 === 0 ? '20' : '16.5'}
              fill={num % 3 === 0 ? '#9A3412' : '#4A321F'}
            >
              {num}
            </text>
          </g>
        );
      })}

      {/* Subtle rosy cheeks for smiling clock */}
      <ellipse cx="116" cy="158" rx="9" ry="5" fill="#FECDD3" opacity="0.7" />
      <ellipse cx="164" cy="158" rx="9" ry="5" fill="#FECDD3" opacity="0.7" />

      {/* Long Minute Hand (teal) */}
      <g transform={`rotate(${minuteAngle} 140 140)`} className="transition-transform duration-300">
        <line
          x1="140"
          y1="140"
          x2="140"
          y2="76"
          stroke="#0D9488"
          strokeWidth="8.5"
          strokeLinecap="round"
        />
        <circle cx="140" cy="78" r="4.5" fill="#5EEAD4" />
      </g>

      {/* Short Hour Hand (sunny orange) */}
      <g transform={`rotate(${hourAngle} 140 140)`} className="transition-transform duration-300">
        <line
          x1="140"
          y1="140"
          x2="140"
          y2="96"
          stroke="#EA580C"
          strokeWidth="11"
          strokeLinecap="round"
        />
        <circle cx="140" cy="98" r="5" fill="#FDBA74" />
      </g>

      {/* Smiling Center Pin */}
      <circle cx="140" cy="140" r="14" fill="#FBBF24" stroke="#B45309" strokeWidth="3.5" />
      <circle cx="135" cy="138" r="2" fill="#451A03" />
      <circle cx="145" cy="138" r="2" fill="#451A03" />
      <path
        d="M 135 143 Q 140 148 145 143"
        fill="none"
        stroke="#451A03"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function SunnyClockScreen({
  initialDifficulty,
  voiceEnabled,
  soundEnabled,
  onChangeDifficulty,
  onRoundComplete,
  onGentleRetry,
  onGoHub,
}: SunnyClockScreenProps) {
  const [difficulty, setDifficulty] = useState<ActivityDifficulty>(initialDifficulty);
  const [mode, setMode] = useState<'quiz' | 'explore'>('quiz');
  const [round, setRound] = useState<ClockRound>(() =>
    generateClockRound(initialDifficulty)
  );
  const [exploreHour, setExploreHour] = useState(3);
  const [exploreMinute, setExploreMinute] = useState(0);
  const [step, setStep] = useState(1);
  const [completed, setCompleted] = useState(0);
  const [status, setStatus] = useState<'playing' | 'success' | 'retry'>('playing');
  const [mood, setMood] = useState<CompanionMood>('idle');
  const [feedback, setFeedback] = useState('');
  const [wrongLabel, setWrongLabel] = useState<string | null>(null);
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
      speakGameIntro(
        'clock',
        mode === 'quiz'
          ? round.prompt
          : `Right now it is ${formatClockSpeech(exploreHour, exploreMinute)}!`,
        voiceEnabled
      );
      return;
    }
    if (mode === 'quiz') {
      speakFeedback('next', voiceEnabled, { thenText: round.prompt });
    } else {
      speakText(
        `Play with the Sunny Clock! Right now it is ${formatClockSpeech(exploreHour, exploreMinute)}!`,
        voiceEnabled
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, round]);

  const startFreshSeries = (nextDiff = difficulty) => {
    setDifficulty(nextDiff);
    onChangeDifficulty(nextDiff);
    setStep(1);
    setCompleted(0);
    setEarnedStickers([]);
    setEarnedBadges([]);
    setShowFinale(false);
    setRound(generateClockRound(nextDiff));
    setStatus('playing');
    setMood('idle');
    setFeedback('');
    setWrongLabel(null);
  };

  const advanceQuestion = () => {
    if (completed >= ROUND_LENGTH) {
      setShowFinale(true);
      return;
    }
    setStep((s) => s + 1);
    setRound(generateClockRound(difficulty, `${round.hour}:${round.minute}`));
    setStatus('playing');
    setMood('idle');
    setFeedback('');
    setWrongLabel(null);
  };

  const handlePickChoice = (choice: ClockChoice) => {
    if (status === 'success') return;
    if (choice.hour === round.hour && choice.minute === round.minute) {
      playSuccessChimeSfx(soundEnabled);
      const praise = pickOne(PRAISE_PHRASES);
      setStatus('success');
      setMood('happy');
      setWrongLabel(null);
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
      const levelNote = out.leveledUp
        ? ' Level Up! Now learning half past too!'
        : '';
      const spoke = speakFeedback('praise', voiceEnabled, {
        alsoLevelUp: out.leveledUp,
        thenClipId: isLast ? 'milestone_trophy' : undefined,
      });
      setFeedback(`${spoke} It is ${choice.spoken}!${levelNote}`);
      if (out.leveledUp) {
        setDifficulty(out.newDifficulty);
      }
      if (isLast) {
        window.setTimeout(() => setShowFinale(true), 900);
      }
    } else {
      playGentleRetrySfx(soundEnabled);
      onGentleRetry();
      setStatus('retry');
      setMood('encourage');
      setWrongLabel(choice.label);
      setFeedback(round.hint);
      speakFeedback('retry', voiceEnabled, { thenText: round.hint });
    }
  };

  const adjustExplore = (deltaHours: number, deltaMinutes: number) => {
    playPopSfx(soundEnabled, deltaHours >= 0 && deltaMinutes >= 0 ? 1 : -1);
    let totalMins = (exploreHour % 12) * 60 + exploreMinute + deltaHours * 60 + deltaMinutes;
    totalMins = ((totalMins % 720) + 720) % 720;
    const nextH = Math.floor(totalMins / 60) || 12;
    const nextM = totalMins % 60;
    setExploreHour(nextH);
    setExploreMinute(nextM);
    setMood('happy');
    speakText(`It is ${formatClockSpeech(nextH, nextM)}!`, true);
  };

  return (
    <main className="w-full max-w-5xl mx-auto px-4 sm:px-6 pb-10 pt-2">
      {/* Top Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 bg-[#FFF7ED] p-1.5 rounded-2xl border-2 border-[#FED7AA]">
            <button
              type="button"
              onClick={() => {
                setMode('quiz');
                startFreshSeries(difficulty);
              }}
              className={`px-3.5 py-1.5 rounded-xl font-display font-bold text-sm cursor-pointer ${
                mode === 'quiz' ? 'bg-[#EA580C] text-white' : 'text-[#9A3412]'
              }`}
            >
              Clock Quiz
            </button>
            <button
              type="button"
              onClick={() => setMode('explore')}
              className={`px-3.5 py-1.5 rounded-xl font-display font-bold text-sm cursor-pointer ${
                mode === 'explore' ? 'bg-[#EA580C] text-white' : 'text-[#9A3412]'
              }`}
            >
              Play Clock
            </button>
          </div>

          {mode === 'quiz' && (
            <>
              <RoundProgressBar
                currentStep={step}
                totalSteps={ROUND_LENGTH}
                completedCount={completed}
              />
              <div className="flex items-center gap-1 bg-[#FFFBEB] p-1 rounded-2xl border-2 border-[#FDE68A]">
                <button
                  type="button"
                  onClick={() => startFreshSeries('easy')}
                  className={`px-3 py-1 rounded-xl font-display font-bold text-xs sm:text-sm cursor-pointer ${
                    difficulty === 'easy'
                      ? 'bg-[#EA580C] text-white'
                      : 'text-[#9A3412]'
                  }`}
                >
                  O&apos;Clock
                </button>
                <button
                  type="button"
                  onClick={() => startFreshSeries('medium')}
                  className={`px-3 py-1 rounded-xl font-display font-bold text-xs sm:text-sm cursor-pointer ${
                    difficulty === 'medium'
                      ? 'bg-[#EA580C] text-white'
                      : 'text-[#9A3412]'
                  }`}
                >
                  Half &amp; Quarter
                </button>
              </div>
            </>
          )}
        </div>

        <div className="flex items-center gap-2">
          {mode === 'quiz' && (
            <button
              type="button"
              onClick={() => {
                setMood('hint');
                setFeedback(round.hint);
                speakText(round.hint, true);
              }}
              className="toy-btn flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-[#FEF3C7] text-[#92400E] font-display font-bold text-sm sm:text-base border-2 border-[#FBBF24] shadow-[0_4px_0_#D97706] cursor-pointer"
            >
              <Lightbulb className="w-5 h-5" />
              <span>Hint</span>
            </button>
          )}
          <button
            type="button"
            onClick={() =>
              mode === 'quiz'
                ? speakText(round.prompt, true)
                : speakText(`It is ${formatClockSpeech(exploreHour, exploreMinute)}!`, true)
            }
            className="toy-btn flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-[#E0F2FE] text-[#0369A1] font-display font-bold text-sm sm:text-base border-2 border-[#7DD3FC] shadow-[0_4px_0_#38BDF8] cursor-pointer"
          >
            <Volume2 className="w-5 h-5" />
            <span>{mode === 'quiz' ? 'Listen' : 'Say Time'}</span>
          </button>
        </div>
      </div>

      {/* Main Stage */}
      <section className="rounded-[32px] bg-[#FFFDF8] border-3 border-[#FDBA74] shadow-[0_10px_0_#EA580C22,0_16px_30px_rgba(74,48,24,0.08)] p-5 sm:p-7">
        <div className="flex flex-col sm:flex-row items-center gap-4 mb-5">
          <AnimalCompanion
            animal={ANIMALS.oliver}
            mood={mood}
            bgColor="#FFF7ED"
            borderColor="#FDBA74"
            size="sm"
          />
          <div className="flex-1 text-center sm:text-left">
            <h1 className="font-display font-bold text-3xl sm:text-4xl text-[#3A2514]">
              {mode === 'quiz'
                ? 'What time does the Sunny Clock show?'
                : `It is ${formatClockSpeech(exploreHour, exploreMinute)}!`}
            </h1>
            <p className="text-[#6B5038] font-bold text-sm sm:text-base mt-1">
              The short <span className="text-[#C2410C]">orange hand</span> is the hour. The long{' '}
              <span className="text-[#0F766E]">teal hand</span> is the minutes!
            </p>
          </div>
        </div>

        <div className="flex flex-col md:flex-row items-center justify-center gap-6 md:gap-10">
          {/* Analog Sun Clock */}
          <div className="flex flex-col items-center gap-3">
            <SunClockFace
              hour={mode === 'quiz' ? round.hour : exploreHour}
              minute={mode === 'quiz' ? round.minute : exploreMinute}
              highlight={mode === 'quiz' && status === 'success'}
            />
            {mode === 'explore' && (
              <div className="px-5 py-2 rounded-2xl bg-[#FEF3C7] border-3 border-[#F59E0B] font-display font-bold text-3xl text-[#92400E] tabular-nums flex items-center gap-2">
                <Sun className="w-6 h-6 text-[#D97706]" />
                <span data-testid="explore-clock-time">
                  {formatClockDigital(exploreHour, exploreMinute)}
                </span>
              </div>
            )}
          </div>

          {/* Right side: Quiz choices or Explore controls */}
          {mode === 'quiz' ? (
            <div className="flex flex-col items-center gap-4 w-full max-w-[320px]">
              <div className="grid grid-cols-1 gap-3.5 w-full">
                {round.choices.map((choice) => {
                  const isWinner =
                    status === 'success' &&
                    choice.hour === round.hour &&
                    choice.minute === round.minute;
                  const isWrong = wrongLabel === choice.label;
                  return (
                    <button
                      key={choice.label}
                      type="button"
                      onClick={() => handlePickChoice(choice)}
                      data-testid={`clock-choice-${choice.label}`}
                      className={`toy-btn w-full py-4 px-5 rounded-3xl border-4 flex items-center justify-between cursor-pointer ${
                        isWinner
                          ? 'bg-[#22C55E] text-white border-white shadow-[0_7px_0_#15803D] scale-[1.03]'
                          : isWrong
                            ? 'bg-[#FEF3C7] text-[#92400E] border-[#FBBF24] shadow-[0_6px_0_#D97706] anim-wiggle'
                            : 'bg-[#FFF7ED] text-[#3A2514] border-[#FB923C] shadow-[0_6px_0_#EA580C55]'
                      }`}
                    >
                      <span className="font-display font-bold text-3xl tabular-nums">
                        {choice.label}
                      </span>
                      <span className="font-display font-semibold text-base opacity-85">
                        {choice.spoken}
                      </span>
                    </button>
                  );
                })}
              </div>

              {feedback && (
                <div
                  className={`w-full rounded-2xl px-5 py-3 font-display font-bold text-base sm:text-lg border-2 text-center anim-pop-in ${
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
                  className="toy-btn w-full flex items-center justify-center gap-2 px-6 py-4 rounded-3xl bg-[#10B981] text-white font-display font-bold text-2xl border-4 border-white shadow-[0_7px_0_#047857] cursor-pointer"
                >
                  <StarIcon className="w-7 h-7" />
                  <span>Next Time!</span>
                </button>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-stretch gap-3.5 w-full max-w-[300px]">
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => adjustExplore(-1, 0)}
                  className="toy-btn flex items-center justify-center gap-1.5 py-3.5 rounded-2xl bg-[#FFF7ED] text-[#9A3412] font-display font-bold text-base border-2 border-[#FDBA74] shadow-[0_5px_0_#EA580C33] cursor-pointer"
                >
                  <Minus className="w-5 h-5" />
                  <span>1 Hour</span>
                </button>
                <button
                  type="button"
                  onClick={() => adjustExplore(1, 0)}
                  className="toy-btn flex items-center justify-center gap-1.5 py-3.5 rounded-2xl bg-[#EA580C] text-white font-display font-bold text-base border-2 border-white shadow-[0_5px_0_#9A3412] cursor-pointer"
                >
                  <Plus className="w-5 h-5" />
                  <span>1 Hour</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => adjustExplore(0, -15)}
                  className="toy-btn flex items-center justify-center gap-1.5 py-3.5 rounded-2xl bg-[#F0FDFA] text-[#115E59] font-display font-bold text-base border-2 border-[#5EEAD4] shadow-[0_5px_0_#0D948833] cursor-pointer"
                >
                  <Minus className="w-5 h-5" />
                  <span>15 Min</span>
                </button>
                <button
                  type="button"
                  onClick={() => adjustExplore(0, 15)}
                  className="toy-btn flex items-center justify-center gap-1.5 py-3.5 rounded-2xl bg-[#0D9488] text-white font-display font-bold text-base border-2 border-white shadow-[0_5px_0_#115E59] cursor-pointer"
                >
                  <Plus className="w-5 h-5" />
                  <span>15 Min</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => adjustExplore(0, 30)}
                className="toy-btn py-3.5 rounded-2xl bg-[#FEF3C7] text-[#92400E] font-display font-bold text-base border-2 border-[#FBBF24] shadow-[0_5px_0_#D97706] cursor-pointer"
              >
                + Half Hour (30 Min)
              </button>

              <button
                type="button"
                onClick={() => {
                  setMode('quiz');
                  startFreshSeries(difficulty);
                }}
                className="toy-btn mt-2 py-4 rounded-3xl bg-[#10B981] text-white font-display font-bold text-xl border-4 border-white shadow-[0_7px_0_#047857] cursor-pointer"
              >
                Try Clock Quiz!
              </button>
            </div>
          )}
        </div>
      </section>

      {showFinale && (
        <RoundCelebration
          animal={ANIMALS.oliver}
          gameTitle="Sunny Clock"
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
