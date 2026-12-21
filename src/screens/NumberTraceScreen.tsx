import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Eraser, Lightbulb, Play, Sparkles, Volume2 } from 'lucide-react';
import { ANIMALS, PRAISE_PHRASES } from '../game/catalog';
import {
  ActivityDifficulty,
  generateTracingRound,
  numberWord,
  pickOne,
  ROUND_LENGTH,
  ROUND_TROPHY_BONUS,
  TracingRound,
} from '../game/mathLogic';
import {
  computeTraceCoverage,
  flattenStrokePoints,
  NUMBER_TRACE_PATHS,
  strokeToSvgPath,
  TRACE_PASS_THRESHOLD,
  TracePoint,
} from '../game/tracingPaths';
import { StarIcon } from '../components/StorybookArt';
import { AnimalCompanion, CompanionMood } from '../components/AnimalCompanion';
import { RoundProgressBar } from '../components/RoundProgressBar';
import { RoundCelebration } from '../components/RoundCelebration';
import {
  playBasketDropSfx,
  playPopSfx,
  playSuccessChimeSfx,
  speakFeedback,
  speakGameIntro,
  speakText,
} from '../utils/audio';

interface NumberTraceScreenProps {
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
  onGoHub: () => void;
}

export function NumberTraceScreen({
  initialDifficulty,
  voiceEnabled,
  soundEnabled,
  onChangeDifficulty,
  onRoundComplete,
  onGoHub,
}: NumberTraceScreenProps) {
  const [difficulty, setDifficulty] = useState<ActivityDifficulty>(initialDifficulty);
  const [mode, setMode] = useState<'quiz' | 'practice'>('quiz');
  const [round, setRound] = useState<TracingRound>(() =>
    generateTracingRound(initialDifficulty)
  );
  const [practiceDigit, setPracticeDigit] = useState(1);
  const [step, setStep] = useState(1);
  const [completed, setCompleted] = useState(0);
  const [strokes, setStrokes] = useState<TracePoint[][]>([]);
  const [currentStroke, setCurrentStroke] = useState<TracePoint[]>([]);
  const [status, setStatus] = useState<'playing' | 'success'>('playing');
  const [mood, setMood] = useState<CompanionMood>('idle');
  const [feedback, setFeedback] = useState('');
  const [showFinale, setShowFinale] = useState(false);
  const [earnedStickers, setEarnedStickers] = useState<string[]>([]);
  const [earnedBadges, setEarnedBadges] = useState<string[]>([]);
  const [demoPoint, setDemoPoint] = useState<TracePoint | null>(null);
  const demoTimerRef = useRef<number | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const drawingRef = useRef(false);

  const activeDigit = mode === 'quiz' ? round.target : practiceDigit;
  const traceDef = NUMBER_TRACE_PATHS[activeDigit] ?? NUMBER_TRACE_PATHS[1];
  const targetPoints = useMemo(() => flattenStrokePoints(traceDef), [traceDef]);
  const drawnFlat = useMemo(
    () => [...strokes.flat(), ...currentStroke],
    [strokes, currentStroke]
  );
  const coverage = useMemo(
    () => computeTraceCoverage(targetPoints, drawnFlat),
    [targetPoints, drawnFlat]
  );
  const pct = Math.min(100, Math.round((coverage / TRACE_PASS_THRESHOLD) * 100));

  useEffect(() => {
    setDifficulty(initialDifficulty);
  }, [initialDifficulty]);

  useEffect(() => {
    return () => {
      if (demoTimerRef.current !== null) {
        window.clearInterval(demoTimerRef.current);
      }
    };
  }, []);

  const hasIntroRef = useRef(false);

  useEffect(() => {
    if (!hasIntroRef.current) {
      hasIntroRef.current = true;
      speakGameIntro(
        'tracing',
        mode === 'quiz' ? round.prompt : `Trace the number ${practiceDigit}!`,
        voiceEnabled
      );
      return;
    }
    if (mode === 'quiz') {
      speakFeedback('next', voiceEnabled, { thenText: round.prompt });
    } else {
      speakText(`Trace the number ${practiceDigit}!`, voiceEnabled);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, round, practiceDigit]);

  const stopDemo = () => {
    if (demoTimerRef.current !== null) {
      window.clearInterval(demoTimerRef.current);
      demoTimerRef.current = null;
    }
    setDemoPoint(null);
  };

  const resetCanvas = () => {
    stopDemo();
    setStrokes([]);
    setCurrentStroke([]);
    setStatus('playing');
    setMood('idle');
    setFeedback('');
  };

  const startFreshSeries = (nextDiff = difficulty) => {
    setDifficulty(nextDiff);
    onChangeDifficulty(nextDiff);
    setStep(1);
    setCompleted(0);
    setEarnedStickers([]);
    setEarnedBadges([]);
    setShowFinale(false);
    setRound(generateTracingRound(nextDiff));
    resetCanvas();
  };

  const advanceQuestion = () => {
    if (completed >= ROUND_LENGTH) {
      setShowFinale(true);
      return;
    }
    setStep((s) => s + 1);
    setRound(generateTracingRound(difficulty, round.target));
    resetCanvas();
  };

  const completeDigit = () => {
    if (status === 'success') return;
    playSuccessChimeSfx(soundEnabled);
    setStatus('success');
    setMood('happy');
    const praise = pickOne(PRAISE_PHRASES);

    if (mode === 'practice') {
      const spoke = speakFeedback('praise', voiceEnabled, {
        thenText: numberWord(practiceDigit),
      });
      setFeedback(`${spoke} You traced ${numberWord(practiceDigit)}!`);
      return;
    }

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
    const levelNote = out.leveledUp ? ' Level Up! Now trying 1 to 10!' : '';
    const spoke = speakFeedback('praise', voiceEnabled, {
      alsoLevelUp: out.leveledUp,
      thenClipId: isLast ? 'milestone_trophy' : undefined,
    });
    setFeedback(`${spoke} You traced ${numberWord(activeDigit)}!${levelNote}`);
    if (out.leveledUp) {
      setDifficulty(out.newDifficulty);
    }
    if (isLast) {
      window.setTimeout(() => setShowFinale(true), 900);
    }
  };

  useEffect(() => {
    if (status !== 'success' && coverage >= TRACE_PASS_THRESHOLD) {
      completeDigit();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [coverage, status]);

  const toSvgCoords = (clientX: number, clientY: number): TracePoint | null => {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    return {
      x: Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100)),
      y: Math.max(0, Math.min(100, ((clientY - rect.top) / rect.height) * 100)),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (status === 'success') return;
    stopDemo();
    const pt = toSvgCoords(e.clientX, e.clientY);
    if (!pt) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    setCurrentStroke([pt]);
    playPopSfx(soundEnabled, 0);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!drawingRef.current || status === 'success') return;
    const pt = toSvgCoords(e.clientX, e.clientY);
    if (!pt) return;
    setCurrentStroke((prev) => {
      const last = prev[prev.length - 1];
      if (last && Math.hypot(pt.x - last.x, pt.y - last.y) < 1.2) return prev;
      return [...prev, pt];
    });
  };

  const handlePointerUp = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    setCurrentStroke((prev) => {
      if (prev.length > 0) {
        setStrokes((old) => [...old, prev]);
        playBasketDropSfx(soundEnabled, Math.min(10, strokes.length + 2));
      }
      return [];
    });
  };

  const handleShowDemo = () => {
    stopDemo();
    setMood('hint');
    speakText(traceDef.hint, true);
    let idx = 0;
    setDemoPoint(targetPoints[0]);
    demoTimerRef.current = window.setInterval(() => {
      idx += 1;
      if (idx >= targetPoints.length) {
        stopDemo();
        return;
      }
      setDemoPoint(targetPoints[idx]);
    }, 65);
  };

  const startPoint = traceDef.strokes[0]?.[0];

  return (
    <main className="w-full max-w-5xl mx-auto px-4 sm:px-6 pb-10 pt-2">
      {/* Top Mode, Progress, Level & Helper Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 bg-[#FDF2F8] p-1.5 rounded-2xl border-2 border-[#FBCFE8]">
            <button
              type="button"
              onClick={() => {
                setMode('quiz');
                startFreshSeries(difficulty);
              }}
              className={`px-3.5 py-1.5 rounded-xl font-display font-bold text-sm cursor-pointer ${
                mode === 'quiz' ? 'bg-[#DB2777] text-white' : 'text-[#9D174D]'
              }`}
            >
              Trace Game
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('practice');
                resetCanvas();
              }}
              className={`px-3.5 py-1.5 rounded-xl font-display font-bold text-sm cursor-pointer ${
                mode === 'practice' ? 'bg-[#DB2777] text-white' : 'text-[#9D174D]'
              }`}
            >
              Practice 1–10
            </button>
          </div>

          {mode === 'quiz' && (
            <>
              <RoundProgressBar
                currentStep={step}
                totalSteps={ROUND_LENGTH}
                completedCount={completed}
              />
              <div className="flex items-center gap-1 bg-[#FFF1F2] p-1 rounded-2xl border-2 border-[#FECDD3]">
                <button
                  type="button"
                  onClick={() => startFreshSeries('easy')}
                  className={`px-3 py-1 rounded-xl font-display font-bold text-xs sm:text-sm cursor-pointer ${
                    difficulty === 'easy'
                      ? 'bg-[#DB2777] text-white'
                      : 'text-[#9D174D]'
                  }`}
                >
                  1–5
                </button>
                <button
                  type="button"
                  onClick={() => startFreshSeries('medium')}
                  className={`px-3 py-1 rounded-xl font-display font-bold text-xs sm:text-sm cursor-pointer ${
                    difficulty === 'medium'
                      ? 'bg-[#DB2777] text-white'
                      : 'text-[#9D174D]'
                  }`}
                >
                  1–10
                </button>
              </div>
            </>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleShowDemo}
            className="toy-btn flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-[#FEF3C7] text-[#92400E] font-display font-bold text-sm sm:text-base border-2 border-[#FBBF24] shadow-[0_4px_0_#D97706] cursor-pointer"
          >
            <Play className="w-4 h-4 fill-[#92400E]" />
            <span>Show Me</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMood('hint');
              setFeedback(traceDef.hint);
              speakText(traceDef.hint, true);
            }}
            className="toy-btn flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl bg-[#FCE7F3] text-[#9D174D] font-display font-bold text-sm sm:text-base border-2 border-[#F9A8D4] shadow-[0_4px_0_#EC4899] cursor-pointer"
          >
            <Lightbulb className="w-5 h-5" />
            <span>Hint</span>
          </button>
          <button
            type="button"
            onClick={() =>
              speakText(`Trace the number ${activeDigit}! ${traceDef.hint}`, true)
            }
            aria-label="Listen to instructions"
            className="toy-btn p-2.5 rounded-2xl bg-[#E0F2FE] text-[#0369A1] border-2 border-[#7DD3FC] shadow-[0_4px_0_#38BDF8] cursor-pointer"
          >
            <Volume2 className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Main Tracing Stage */}
      <section className="rounded-[32px] bg-[#FFFDF8] border-3 border-[#F9A8D4] shadow-[0_10px_0_#DB277722,0_16px_30px_rgba(74,48,24,0.08)] p-5 sm:p-7">
        <div className="flex flex-col sm:flex-row items-center gap-4 mb-5">
          <AnimalCompanion
            animal={ANIMALS.pip}
            mood={mood}
            bgColor="#FDF2F8"
            borderColor="#F9A8D4"
            size="sm"
          />
          <div className="flex-1 text-center sm:text-left">
            <h1 className="font-display font-bold text-3xl sm:text-4xl text-[#3A2514]">
              Trace the number{' '}
              <span
                className="inline-block px-3.5 py-0.5 rounded-2xl bg-[#FCE7F3] text-[#BE185D] border-2 border-[#F472B6] tabular-nums"
                data-testid="trace-target"
              >
                {activeDigit}
              </span>{' '}
              ({numberWord(activeDigit)})!
            </h1>
            <p className="text-[#6B5038] font-bold text-sm sm:text-base mt-1">
              {traceDef.hint}
            </p>
          </div>
        </div>

        {/* Practice number picker */}
        {mode === 'practice' && (
          <div className="flex flex-wrap items-center justify-center gap-2 mb-5">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => {
                  setPracticeDigit(d);
                  resetCanvas();
                }}
                className={`toy-btn w-12 h-12 rounded-2xl font-display font-bold text-xl tabular-nums border-2 cursor-pointer ${
                  practiceDigit === d
                    ? 'bg-[#DB2777] text-white border-white shadow-[0_4px_0_#9D174D]'
                    : 'bg-[#FFFDF8] text-[#9D174D] border-[#FBCFE8]'
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        )}

        <div className="flex flex-col md:flex-row items-center justify-center gap-6 md:gap-10">
          {/* Interactive Chalkboard / Meadow Slate */}
          <div className="relative w-full max-w-[340px] sm:max-w-[360px] aspect-square rounded-[32px] bg-[#FFFBF0] border-4 border-[#F472B6] shadow-[0_8px_0_#DB277733,inset_0_4px_12px_rgba(74,48,24,0.06)] overflow-hidden">
            <svg
              ref={svgRef}
              viewBox="0 0 100 100"
              className="w-full h-full touch-none select-none cursor-crosshair"
              data-testid="trace-canvas"
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
            >
              {/* Soft primary writing guide lines */}
              <line x1="8" y1="20" x2="92" y2="20" stroke="#BFDBFE" strokeWidth="0.7" />
              <line
                x1="8"
                y1="52"
                x2="92"
                y2="52"
                stroke="#FDE68A"
                strokeWidth="0.8"
                strokeDasharray="2.5 2.5"
              />
              <line x1="8" y1="84" x2="92" y2="84" stroke="#BBF7D0" strokeWidth="1" />

              {/* Big soft dotted guide paths */}
              {traceDef.strokes.map((st, idx) => (
                <path
                  key={`guide-${idx}`}
                  d={strokeToSvgPath(st)}
                  fill="none"
                  stroke={status === 'success' ? '#86EFAC' : '#E5E7EB'}
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              ))}
              {traceDef.strokes.map((st, idx) => (
                <path
                  key={`dots-${idx}`}
                  d={strokeToSvgPath(st)}
                  fill="none"
                  stroke={status === 'success' ? '#16A34A' : '#9CA3AF'}
                  strokeWidth="1.6"
                  strokeDasharray="0.8 4.2"
                  strokeLinecap="round"
                />
              ))}

              {/* Child's colorful drawn strokes */}
              {strokes.map((st, idx) => (
                <path
                  key={`drawn-${idx}`}
                  d={strokeToSvgPath(st)}
                  fill="none"
                  stroke={status === 'success' ? '#22C55E' : '#EC4899'}
                  strokeWidth="7.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              ))}
              {currentStroke.length > 0 && (
                <path
                  d={strokeToSvgPath(currentStroke)}
                  fill="none"
                  stroke="#F43F5E"
                  strokeWidth="7.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {/* Start star marker */}
              {startPoint && status !== 'success' && (
                <g transform={`translate(${startPoint.x}, ${startPoint.y})`}>
                  <circle r="4.8" fill="#FBBF24" stroke="#FFFFFF" strokeWidth="1.4" />
                  <text
                    y="1.8"
                    textAnchor="middle"
                    fontSize="5.2"
                    fontWeight="bold"
                    fill="#78350F"
                  >
                    ★
                  </text>
                </g>
              )}

              {/* Animated "Show Me" paw guide dot */}
              {demoPoint && (
                <circle
                  cx={demoPoint.x}
                  cy={demoPoint.y}
                  r="5.5"
                  fill="#0EA5E9"
                  stroke="#FFFFFF"
                  strokeWidth="1.6"
                  opacity="0.92"
                />
              )}
            </svg>
          </div>

          {/* Right side: Trace Progress, Clear & Next */}
          <div className="flex flex-col items-center sm:items-stretch gap-4 w-full max-w-[270px]">
            <div className="rounded-3xl bg-[#FDF2F8] border-2 border-[#FBCFE8] p-4">
              <div className="flex items-center justify-between text-sm font-display font-bold text-[#9D174D] mb-2">
                <span>Tracing Progress</span>
                <span className="tabular-nums">{status === 'success' ? '100%' : `${pct}%`}</span>
              </div>
              <div className="w-full h-4 rounded-full bg-white border border-[#F9A8D4] overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-200"
                  style={{
                    width: `${status === 'success' ? 100 : pct}%`,
                    backgroundColor: status === 'success' ? '#22C55E' : '#EC4899',
                  }}
                />
              </div>
            </div>

            {feedback && (
              <div className="rounded-2xl bg-[#DCFCE7] border-2 border-[#4ADE80] p-4 text-center font-display font-bold text-base sm:text-lg text-[#14532D] anim-pop-in">
                <div className="flex items-center justify-center gap-1.5 mb-1">
                  <Sparkles className="w-5 h-5 text-[#16A34A]" />
                  <span>{status === 'success' ? 'Shiny Number!' : 'Tip'}</span>
                </div>
                {feedback}
              </div>
            )}

            <button
              type="button"
              onClick={resetCanvas}
              className="toy-btn flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-[#FFFDF8] text-[#6B5038] font-display font-bold text-base border-2 border-[#E2D3BC] shadow-[0_4px_0_#CEBA9B] cursor-pointer"
            >
              <Eraser className="w-5 h-5" />
              <span>Clear &amp; Redo</span>
            </button>

            {status === 'success' && mode === 'quiz' && completed < ROUND_LENGTH && (
              <button
                type="button"
                onClick={advanceQuestion}
                className="toy-btn flex items-center justify-center gap-2 px-6 py-4 rounded-3xl bg-[#10B981] text-white font-display font-bold text-2xl border-4 border-white shadow-[0_7px_0_#047857] cursor-pointer"
              >
                <StarIcon className="w-7 h-7" />
                <span>Next Number!</span>
              </button>
            )}

            {status === 'success' && mode === 'quiz' && completed >= ROUND_LENGTH && (
              <button
                type="button"
                onClick={() => setShowFinale(true)}
                className="toy-btn flex items-center justify-center gap-2 px-6 py-4 rounded-3xl bg-[#F59E0B] text-white font-display font-bold text-2xl border-4 border-white shadow-[0_7px_0_#B45309] cursor-pointer"
              >
                <StarIcon className="w-7 h-7" />
                <span>See Trophy!</span>
              </button>
            )}

            {status === 'success' && mode === 'practice' && (
              <button
                type="button"
                onClick={() => {
                  const next = practiceDigit >= 10 ? 1 : practiceDigit + 1;
                  setPracticeDigit(next);
                  resetCanvas();
                }}
                className="toy-btn flex items-center justify-center gap-2 px-6 py-4 rounded-3xl bg-[#DB2777] text-white font-display font-bold text-xl border-4 border-white shadow-[0_7px_0_#9D174D] cursor-pointer"
              >
                <span>Try {practiceDigit >= 10 ? 1 : practiceDigit + 1}!</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {showFinale && (
        <RoundCelebration
          animal={ANIMALS.pip}
          gameTitle="Number Trace"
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
