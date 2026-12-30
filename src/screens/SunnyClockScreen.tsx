import React, { useEffect, useRef, useState } from 'react';
import { Lightbulb, Minus, Plus, Sun, Volume2 } from 'lucide-react';
import { ANIMALS } from '../game/catalog';
import {
  ActivityDifficulty,
  buildClockHint,
  ClockChoice,
  ClockHintHand,
  ClockRound,
  estimateClockHintDurationMs,
  formatClockDigital,
  formatClockSpeech,
  generateClockRound,
  getClockHintActiveHand,
  ROUND_LENGTH,
  ROUND_TROPHY_BONUS,
} from '../game/mathLogic';
import { AnimalCompanion, CompanionMood } from '../components/AnimalCompanion';
import { RoundProgressBar } from '../components/RoundProgressBar';
import { RoundCelebration } from '../components/RoundCelebration';
import { GameAudioControls, GameLayoutShell } from '../components/GameLayoutShell';
import { AnimatedNextButton } from '../components/AnimatedNextButton';
import {
  areAllClipsSaved,
  playGentleRetrySfx,
  playPopSfx,
  playSuccessChimeSfx,
  speakFeedback,
  speakGameIntro,
  speakSequence,
  speakText,
} from '../utils/audio';

interface SunnyClockScreenProps {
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

function SunClockFace({
  hour,
  minute,
  highlight = false,
  activeHand = null,
}: {
  hour: number;
  minute: number;
  highlight?: boolean;
  activeHand?: ClockHintHand;
}) {
  const normalizedHour = ((hour - 1 + 12) % 12) + 1;
  const minuteAngle = minute * 6;
  const hourAngle = ((normalizedHour % 12) + minute / 60) * 30;
  const isHourActive = activeHand === 'hour' || activeHand === 'both';
  const isMinuteActive = activeHand === 'minute' || activeHand === 'both';

  return (
    <div className="flex flex-col items-center gap-2">
      <svg
        viewBox="0 0 280 280"
        data-testid="sunny-clock-svg"
        data-active-hand={activeHand ?? 'none'}
        className="w-[260px] h-[260px] min-[390px]:w-[280px] min-[390px]:h-[280px] sm:w-80 sm:h-80 md:w-[340px] md:h-[340px] drop-shadow-md select-none"
        role="img"
        aria-label={`Sunny Clock showing ${formatClockSpeech(normalizedHour, minute)}`}
      >
        {/* Golden sun rays */}
        {Array.from({ length: 12 }).map((_, i) => {
          const angle = i * 30;
          return (
            <polygon
              key={`ray-${i}`}
              points="140,3 131,20 149,20"
              fill={i % 2 === 0 ? '#FBBF24' : '#F59E0B'}
              transform={`rotate(${angle} 140 140)`}
            />
          );
        })}

        {/* Outer warm bezel */}
        <circle
          cx="140"
          cy="140"
          r="118"
          fill={highlight ? '#DCFCE7' : '#FFFBEB'}
          stroke={highlight ? '#22C55E' : '#F59E0B'}
          strokeWidth="10"
        />
        <circle cx="140" cy="140" r="112" fill="#FFFDF8" />

        {/* 12 large, high-contrast hour markers and numerals */}
        {Array.from({ length: 12 }).map((_, idx) => {
          const num = idx + 1;
          const rad = ((num * 30 - 90) * Math.PI) / 180;
          const nx = 140 + Math.cos(rad) * 86;
          const ny = 140 + Math.sin(rad) * 86;
          const tx = 140 + Math.cos(rad) * 104;
          const ty = 140 + Math.sin(rad) * 104;
          return (
            <g key={`num-${num}`}>
              <circle
                cx={tx}
                cy={ty}
                r={num % 3 === 0 ? 4 : 2.2}
                fill={num % 3 === 0 ? '#F97316' : '#CBD5E1'}
              />
              <text
                x={nx}
                y={ny}
                textAnchor="middle"
                dominantBaseline="central"
                fontFamily="Fredoka, sans-serif"
                fontWeight="700"
                fontSize={num % 3 === 0 ? '25' : '21'}
                fill={num % 3 === 0 ? '#9A3412' : '#3A2514'}
              >
                {num}
              </text>
            </g>
          );
        })}

        {/* Subtle rosy cheeks for smiling clock */}
        <ellipse cx="114" cy="164" rx="9" ry="5" fill="#FECDD3" opacity="0.6" />
        <ellipse cx="166" cy="164" rx="9" ry="5" fill="#FECDD3" opacity="0.6" />

        {/* Long Minute Hand (teal) */}
        <g
          transform={`rotate(${minuteAngle} 140 140)`}
          className="transition-transform duration-300"
          opacity={activeHand === 'hour' ? 0.42 : 1}
        >
          <g
            data-testid="clock-minute-hand"
            data-highlighted={isMinuteActive ? 'true' : 'false'}
            style={{ transformOrigin: '140px 140px' }}
            className={isMinuteActive ? 'anim-clock-hand-bounce' : ''}
          >
            {isMinuteActive && (
              <line
                x1="140"
                y1="140"
                x2="140"
                y2="46"
                stroke="#5EEAD4"
                strokeWidth="26"
                strokeLinecap="round"
                opacity="0.65"
              />
            )}
            <line
              x1="140"
              y1="140"
              x2="140"
              y2="46"
              stroke="#0D9488"
              strokeWidth={isMinuteActive ? '10.5' : '9'}
              strokeLinecap="round"
            />
            <circle cx="140" cy="48" r={isMinuteActive ? 8 : 5.5} fill="#5EEAD4" />
          </g>
        </g>

        {/* Short Hour Hand (sunny orange) */}
        <g
          transform={`rotate(${hourAngle} 140 140)`}
          className="transition-transform duration-300"
          opacity={activeHand === 'minute' ? 0.42 : 1}
        >
          <g
            data-testid="clock-hour-hand"
            data-highlighted={isHourActive ? 'true' : 'false'}
            style={{ transformOrigin: '140px 140px' }}
            className={isHourActive ? 'anim-clock-hand-bounce' : ''}
          >
            {isHourActive && (
              <line
                x1="140"
                y1="140"
                x2="140"
                y2="82"
                stroke="#FDE047"
                strokeWidth="28"
                strokeLinecap="round"
                opacity="0.78"
              />
            )}
            <line
              x1="140"
              y1="140"
              x2="140"
              y2="82"
              stroke="#EA580C"
              strokeWidth={isHourActive ? '13.5' : '12'}
              strokeLinecap="round"
            />
            <circle cx="140" cy="84" r={isHourActive ? 9 : 6} fill="#FDBA74" />
          </g>
        </g>

        {/* Smiling Center Pin */}
        <circle cx="140" cy="140" r="14.5" fill="#FBBF24" stroke="#B45309" strokeWidth="3.5" />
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

      {/* Clear color + length key so kids always know which hand is Hour vs Minute */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        <div
          data-testid="clock-legend-hour"
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-xl border-2 font-display font-bold text-xs sm:text-sm transition-all duration-200 ${
            isHourActive
              ? 'bg-[#FFEDD5] text-[#9A3412] border-[#EA580C] scale-110 shadow-[0_3px_0_#EA580C55]'
              : 'bg-[#FFF7ED] text-[#9A3412] border-[#FDBA74]'
          }`}
        >
          <span className="inline-block w-3.5 h-2 rounded-full bg-[#EA580C]" />
          <span>Short = Hour</span>
        </div>
        <div
          data-testid="clock-legend-minute"
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-xl border-2 font-display font-bold text-xs sm:text-sm transition-all duration-200 ${
            isMinuteActive
              ? 'bg-[#CCFBF1] text-[#115E59] border-[#0D9488] scale-110 shadow-[0_3px_0_#0D948855]'
              : 'bg-[#F0FDFA] text-[#115E59] border-[#5EEAD4]'
          }`}
        >
          <span className="inline-block w-6 h-1.5 rounded-full bg-[#0D9488]" />
          <span>Long = Minute</span>
        </div>
      </div>
    </div>
  );
}

export function SunnyClockScreen({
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
  const [wrongLabel, setWrongLabel] = useState<string | null>(null);
  const [showFinale, setShowFinale] = useState(false);
  const [earnedStickers, setEarnedStickers] = useState<string[]>([]);
  const [earnedBadges, setEarnedBadges] = useState<string[]>([]);
  const [activeHintHand, setActiveHintHand] = useState<ClockHintHand>(null);

  const hasIntroRef = useRef(false);
  const hintSessionRef = useRef(0);
  const hintTimerRef = useRef<number | null>(null);
  const hintHasAudioProgressRef = useRef(false);

  const clearHintAnimation = () => {
    hintSessionRef.current += 1;
    hintHasAudioProgressRef.current = false;
    if (hintTimerRef.current !== null) {
      window.clearInterval(hintTimerRef.current);
      hintTimerRef.current = null;
    }
    setActiveHintHand(null);
  };

  const beginHintAnimationWindow = (minute: number, hintText: string) => {
    clearHintAnimation();
    const sessionId = hintSessionRef.current;
    const durationMs = estimateClockHintDurationMs(hintText);
    const startMs = performance.now();
    const AUDIO_STARTUP_GRACE_MS = 450;
    let audioBlockedOrFailed = false;
    let maxAudioFrac = 0;
    let maxTimerFrac = 0;
    setActiveHintHand(getClockHintActiveHand(minute, 0, true));

    hintTimerRef.current = window.setInterval(() => {
      if (hintSessionRef.current !== sessionId) return;
      if (hintHasAudioProgressRef.current) return;
      const elapsedMs = performance.now() - startMs;
      if (!audioBlockedOrFailed && elapsedMs < AUDIO_STARTUP_GRACE_MS) {
        return;
      }
      const effectiveElapsed = audioBlockedOrFailed
        ? elapsedMs
        : elapsedMs - AUDIO_STARTUP_GRACE_MS;
      const frac = effectiveElapsed / durationMs;
      if (frac <= maxTimerFrac) return;
      maxTimerFrac = frac;
      if (maxTimerFrac >= 1) {
        clearHintAnimation();
        return;
      }
      setActiveHintHand(getClockHintActiveHand(minute, maxTimerFrac, true));
    }, 60);

    return {
      sessionId,
      onAudioProgress: (frac: number) => {
        if (hintSessionRef.current !== sessionId) return;
        if (!Number.isFinite(frac)) return;
        if (frac >= 0.03) {
          hintHasAudioProgressRef.current = true;
        }
        if (frac <= maxAudioFrac) return;
        maxAudioFrac = frac;
        if (maxAudioFrac >= 1) {
          clearHintAnimation();
          return;
        }
        setActiveHintHand(getClockHintActiveHand(minute, maxAudioFrac, true));
      },
      onAudioDone: (outcome: 'played' | 'blocked' | 'failed') => {
        if (hintSessionRef.current !== sessionId) return;
        if (outcome === 'played') {
          clearHintAnimation();
        } else {
          // Audio blocked or unavailable: let the fallback timer drive smoothly from the start
          audioBlockedOrFailed = true;
        }
      },
    };
  };

  useEffect(() => {
    return () => {
      clearHintAnimation();
    };
  }, []);

  useEffect(() => {
    setDifficulty(initialDifficulty);
  }, [initialDifficulty]);

  useEffect(() => {
    clearHintAnimation();
    if (!hasIntroRef.current) {
      hasIntroRef.current = true;
      speakGameIntro(
        'clock',
        mode === 'quiz'
          ? round.prompt
          : `It is ${formatClockSpeech(exploreHour, exploreMinute)}!`,
        voiceEnabled
      );
      return;
    }
    if (mode === 'quiz') {
      speakFeedback('next', voiceEnabled, { thenText: round.prompt });
    } else {
      speakSequence(
        [
          { clipId: 'clock_explore_intro', fallbackText: 'Play with the Sunny Clock!' },
          `It is ${formatClockSpeech(exploreHour, exploreMinute)}!`,
        ],
        voiceEnabled
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, round]);

  const startFreshSeries = (nextDiff = difficulty) => {
    clearHintAnimation();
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
    setWrongLabel(null);
  };

  const advanceQuestion = () => {
    clearHintAnimation();
    if (completed >= ROUND_LENGTH) {
      setShowFinale(true);
      return;
    }
    setStep((s) => s + 1);
    setRound(generateClockRound(difficulty, `${round.hour}:${round.minute}`));
    setStatus('playing');
    setMood('idle');
    setWrongLabel(null);
  };

  const handleHint = () => {
    if (mode === 'quiz' && status === 'success') return;
    const h = mode === 'quiz' ? round.hour : exploreHour;
    const m = mode === 'quiz' ? round.minute : exploreMinute;
    const mm = String(m).padStart(2, '0');
    const hintText = mode === 'quiz' ? round.hint : buildClockHint(h, m);
    const hintClipId = `clock_hint_${h}_${mm}`;
    const timeClipId = `clock_time_${h}_${mm}`;
    setMood('hint');
    const anim = beginHintAnimationWindow(m, hintText);
    if (!areAllClipsSaved([{ clipId: hintClipId }]) && areAllClipsSaved([{ clipId: timeClipId }])) {
      speakSequence([{ clipId: timeClipId, fallbackText: hintText }], true, {
        onItemProgress: (_idx, frac) => anim.onAudioProgress(frac),
        onDone: anim.onAudioDone,
      });
      return;
    }
    speakText(hintText, true, {
      onProgress: anim.onAudioProgress,
      onDone: anim.onAudioDone,
    });
  };

  const handlePickChoice = (choice: ClockChoice) => {
    if (status === 'success') return;
    if (choice.hour === round.hour && choice.minute === round.minute) {
      clearHintAnimation();
      playSuccessChimeSfx(soundEnabled);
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
      speakFeedback('praise', voiceEnabled, {
        alsoLevelUp: out.leveledUp,
        thenClipId: isLast ? 'milestone_trophy' : undefined,
      });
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
      if (!voiceEnabled) {
        beginHintAnimationWindow(round.minute, round.hint);
        return;
      }
      clearHintAnimation();
      const pendingSession = hintSessionRef.current;
      let animHandles: ReturnType<typeof beginHintAnimationWindow> | null = null;
      const mm = String(round.minute).padStart(2, '0');
      const hintClipId = `clock_hint_${round.hour}_${mm}`;
      const timeClipId = `clock_time_${round.hour}_${mm}`;
      const hasExactHint = areAllClipsSaved([{ clipId: hintClipId }]);
      const hasTimeFallback = areAllClipsSaved([{ clipId: timeClipId }]);
      speakFeedback('retry', true, {
        thenClipId: !hasExactHint && hasTimeFallback ? timeClipId : undefined,
        thenText: hasExactHint || !hasTimeFallback ? round.hint : undefined,
        onItemStart: (index) => {
          if (hintSessionRef.current !== pendingSession && !animHandles) return;
          if (index === 1) {
            animHandles = beginHintAnimationWindow(round.minute, round.hint);
          }
        },
        onItemProgress: (index, frac) => {
          if (index === 1) {
            animHandles?.onAudioProgress(frac);
          }
        },
        onDone: (outcome) => {
          if (!animHandles && outcome === 'blocked') {
            beginHintAnimationWindow(round.minute, round.hint);
          } else {
            animHandles?.onAudioDone(outcome);
          }
        },
      });
    }
  };

  const adjustExplore = (deltaHours: number, deltaMinutes: number) => {
    clearHintAnimation();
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

  const bottomControls = (
    <>
      <div className="flex items-center gap-1 bg-[#FFF7ED] p-1 rounded-xl border border-[#FED7AA]">
        <button
          type="button"
          onClick={() => {
            setMode('quiz');
            startFreshSeries(difficulty);
          }}
          className={`px-2.5 sm:px-3 py-1 rounded-lg font-display font-bold text-xs sm:text-sm cursor-pointer whitespace-nowrap ${
            mode === 'quiz' ? 'bg-[#EA580C] text-white' : 'text-[#9A3412]'
          }`}
        >
          Clock Quiz
        </button>
        <button
          type="button"
          onClick={() => {
            clearHintAnimation();
            setMode('explore');
          }}
          className={`px-2.5 sm:px-3 py-1 rounded-lg font-display font-bold text-xs sm:text-sm cursor-pointer whitespace-nowrap ${
            mode === 'explore' ? 'bg-[#EA580C] text-white' : 'text-[#9A3412]'
          }`}
        >
          Play Clock
        </button>
      </div>

      {mode === 'quiz' && (
        <div className="flex items-center gap-1 bg-[#FFFBEB] p-1 rounded-xl border border-[#FDE68A]">
          <button
            type="button"
            onClick={() => startFreshSeries('easy')}
            className={`px-2 sm:px-2.5 py-1 rounded-lg font-display font-bold text-xs cursor-pointer whitespace-nowrap ${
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
            className={`px-2 sm:px-2.5 py-1 rounded-lg font-display font-bold text-xs cursor-pointer whitespace-nowrap ${
              difficulty === 'medium'
                ? 'bg-[#EA580C] text-white'
                : 'text-[#9A3412]'
            }`}
          >
            Half/Quarter
          </button>
        </div>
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
        <section className="rounded-[28px] bg-[#FFFDF8] border-3 border-[#FDBA74] shadow-[0_8px_0_#EA580C22,0_14px_24px_rgba(74,48,24,0.08)] p-3 sm:p-5 flex flex-col gap-2.5 sm:gap-3.5">
          {/* Compact Top Play Header */}
          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-1.5 sm:gap-3">
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
              <AnimalCompanion
                animal={ANIMALS.oliver}
                mood={mood}
                bgColor="#FFF7ED"
                borderColor="#FDBA74"
                size="sm"
              />
              <h1 className="font-display font-bold text-lg sm:text-3xl text-[#3A2514] leading-tight">
                {mode === 'quiz'
                  ? 'What time does the Sunny Clock show?'
                  : `It is ${formatClockSpeech(exploreHour, exploreMinute)}!`}
              </h1>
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

          {/* Visible Action Toolbar: always easy for kids to spot and press */}
          <div className="flex items-center justify-center sm:justify-start gap-2">
            <button
              type="button"
              onClick={handleHint}
              disabled={mode === 'quiz' && status === 'success'}
              data-testid="clock-hint-btn"
              className={`toy-btn flex items-center gap-1.5 px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-2xl font-display font-bold text-xs sm:text-sm border-2 whitespace-nowrap ${
                mode === 'quiz' && status === 'success'
                  ? 'bg-[#F5F5F4] text-[#A8A29E] border-[#E7E5E4] opacity-60 cursor-not-allowed'
                  : 'bg-[#FEF3C7] text-[#92400E] border-[#FBBF24] shadow-[0_3px_0_#F59E0B] cursor-pointer'
              }`}
            >
              <Lightbulb className="w-4 h-4 shrink-0" strokeWidth={2.5} />
              <span>Hint</span>
            </button>

            <button
              type="button"
              onClick={() =>
                mode === 'quiz'
                  ? speakText(round.prompt, true)
                  : speakText(`It is ${formatClockSpeech(exploreHour, exploreMinute)}!`, true)
              }
              data-testid="clock-listen-btn"
              className="toy-btn flex items-center gap-1.5 px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-2xl bg-[#E0F2FE] text-[#0369A1] font-display font-bold text-xs sm:text-sm border-2 border-[#7DD3FC] shadow-[0_3px_0_#38BDF8] cursor-pointer whitespace-nowrap"
            >
              <Volume2 className="w-4 h-4 shrink-0" strokeWidth={2.5} />
              <span>{mode === 'quiz' ? 'Listen' : 'Say Time'}</span>
            </button>
          </div>

          <div className="flex flex-col md:flex-row items-center justify-center gap-4 sm:gap-8">
            {/* Large Analog Sun Clock */}
            <div className="flex flex-col items-center gap-2">
              <SunClockFace
                hour={mode === 'quiz' ? round.hour : exploreHour}
                minute={mode === 'quiz' ? round.minute : exploreMinute}
                highlight={mode === 'quiz' && status === 'success'}
                activeHand={activeHintHand}
              />
              {mode === 'explore' && (
                <div className="px-4 py-1 rounded-2xl bg-[#FEF3C7] border-3 border-[#F59E0B] font-display font-bold text-2xl sm:text-3xl text-[#92400E] tabular-nums flex items-center gap-1.5">
                  <Sun className="w-5 h-5 text-[#D97706]" />
                  <span data-testid="explore-clock-time">
                    {formatClockDigital(exploreHour, exploreMinute)}
                  </span>
                </div>
              )}
            </div>

            {/* Right side: Quiz choices or Explore controls */}
            {mode === 'quiz' ? (
              <div className="flex flex-col items-center gap-3 w-full max-w-[320px]">
                <div className="grid grid-cols-1 gap-2 sm:gap-3 w-full">
                  {round.choices
                    .filter(
                      (choice) =>
                        status !== 'success' ||
                        (choice.hour === round.hour && choice.minute === round.minute)
                    )
                    .map((choice) => {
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
                          className={`toy-btn w-full py-2.5 sm:py-3.5 px-4 rounded-2xl sm:rounded-3xl border-3 sm:border-4 flex items-center justify-between cursor-pointer ${
                            isWinner
                              ? 'bg-[#22C55E] text-white border-white shadow-[0_6px_0_#15803D] scale-[1.02] anim-pop-in'
                              : isWrong
                                ? 'bg-[#FEF3C7] text-[#92400E] border-[#FBBF24] shadow-[0_5px_0_#D97706] anim-wiggle'
                                : 'bg-[#FFF7ED] text-[#3A2514] border-[#FB923C] shadow-[0_5px_0_#EA580C55]'
                          }`}
                        >
                          <span className="font-display font-bold text-2xl sm:text-3xl tabular-nums">
                            {choice.label}
                          </span>
                          <span className="font-display font-semibold text-sm sm:text-base opacity-85">
                            {choice.spoken}
                          </span>
                        </button>
                      );
                    })}
                </div>

                {status === 'success' && completed < ROUND_LENGTH && (
                  <AnimatedNextButton
                    label="Next Time!"
                    onClick={advanceQuestion}
                    voiceEnabled={voiceEnabled}
                    variant="emerald"
                    className="w-full"
                  />
                )}
              </div>
            ) : (
              <div className="flex flex-col items-stretch gap-2.5 w-full max-w-[300px]">
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => adjustExplore(-1, 0)}
                    className="toy-btn flex items-center justify-center gap-1 py-2.5 rounded-2xl bg-[#FFF7ED] text-[#9A3412] font-display font-bold text-sm sm:text-base border-2 border-[#FDBA74] shadow-[0_4px_0_#EA580C33] cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                    <span>1 Hour</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => adjustExplore(1, 0)}
                    className="toy-btn flex items-center justify-center gap-1 py-2.5 rounded-2xl bg-[#EA580C] text-white font-display font-bold text-sm sm:text-base border-2 border-white shadow-[0_4px_0_#9A3412] cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>1 Hour</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => adjustExplore(0, -15)}
                    className="toy-btn flex items-center justify-center gap-1 py-2.5 rounded-2xl bg-[#F0FDFA] text-[#115E59] font-display font-bold text-sm sm:text-base border-2 border-[#5EEAD4] shadow-[0_4px_0_#0D948833] cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                    <span>15 Min</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => adjustExplore(0, 15)}
                    className="toy-btn flex items-center justify-center gap-1 py-2.5 rounded-2xl bg-[#0D9488] text-white font-display font-bold text-sm sm:text-base border-2 border-white shadow-[0_4px_0_#115E59] cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>15 Min</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => adjustExplore(0, 30)}
                  className="toy-btn py-2.5 rounded-2xl bg-[#FEF3C7] text-[#92400E] font-display font-bold text-sm sm:text-base border-2 border-[#FBBF24] shadow-[0_4px_0_#D97706] cursor-pointer"
                >
                  + Half Hour (30 Min)
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMode('quiz');
                    startFreshSeries(difficulty);
                  }}
                  className="toy-btn py-3 rounded-2xl bg-[#10B981] text-white font-display font-bold text-lg sm:text-xl border-3 border-white shadow-[0_5px_0_#047857] cursor-pointer"
                >
                  Try Clock Quiz!
                </button>
              </div>
            )}
          </div>
        </section>
      </GameLayoutShell>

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
    </>
  );
}
