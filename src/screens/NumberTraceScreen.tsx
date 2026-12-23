import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Eraser, Eye, Lightbulb, Play, Sparkles, Volume2 } from 'lucide-react';
import { ANIMALS } from '../game/catalog';
import {
  ActivityDifficulty,
  generateTracingRound,
  numberWord,
  ROUND_LENGTH,
  ROUND_TROPHY_BONUS,
  TracingRound,
} from '../game/mathLogic';
import {
  evaluateTraceProgress,
  getGhostAnimationCycleMs,
  getStrokeDirectionMarkers,
  NUMBER_TRACE_PATHS,
  resolveTracingStage,
  sampleGhostAnimation,
  strokeToSvgPath,
  TracePoint,
} from '../game/tracingPaths';
import { StarIcon } from '../components/StorybookArt';
import { AnimalCompanion, CompanionMood } from '../components/AnimalCompanion';
import { RoundProgressBar } from '../components/RoundProgressBar';
import { RoundCelebration } from '../components/RoundCelebration';
import { GameAudioControls, GameLayoutShell } from '../components/GameLayoutShell';
import { AnimatedNextButton } from '../components/AnimatedNextButton';
import {
  playBasketDropSfx,
  playPopSfx,
  playSuccessChimeSfx,
  speakFeedback,
  speakGameIntro,
  speakSequence,
  speakText,
} from '../utils/audio';

interface NumberTraceScreenProps {
  initialDifficulty: ActivityDifficulty;
  voiceEnabled: boolean;
  soundEnabled: boolean;
  audioControls?: GameAudioControls;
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
  audioControls,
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
  const [isManualDemo, setIsManualDemo] = useState(false);
  const [hasDrawnSinceReset, setHasDrawnSinceReset] = useState(false);
  const [isDrawing, setIsDrawing] = useState(false);
  const [ghostTickMs, setGhostTickMs] = useState(0);
  const rafRef = useRef<number | null>(null);
  const demoStartTimeRef = useRef<number>(0);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const drawingRef = useRef(false);

  const activeDigit = mode === 'quiz' ? round.target : practiceDigit;
  const traceDef = NUMBER_TRACE_PATHS[activeDigit] ?? NUMBER_TRACE_PATHS[1];
  const stage = resolveTracingStage({
    difficulty,
    mode,
    step,
    practiceDigit,
  });
  const shouldAutoGhost =
    stage === 'guided' && status === 'playing' && !hasDrawnSinceReset;
  const isGhostActive = (shouldAutoGhost || isManualDemo) && status === 'playing';
  const showTeachingGuides = stage === 'guided' || isManualDemo;

  const drawnStrokes = useMemo(
    () => (currentStroke.length > 0 ? [...strokes, currentStroke] : strokes),
    [strokes, currentStroke]
  );
  const evaluation = useMemo(
    () => evaluateTraceProgress(traceDef, drawnStrokes),
    [traceDef, drawnStrokes]
  );
  const pct = evaluation.displayPercent;

  const ghostFrame = useMemo(() => {
    if (!isGhostActive) return null;
    return sampleGhostAnimation(traceDef, ghostTickMs);
  }, [isGhostActive, traceDef, ghostTickMs]);

  useEffect(() => {
    setDifficulty(initialDifficulty);
  }, [initialDifficulty]);

  useEffect(() => {
    if (!isGhostActive) {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      return;
    }

    const cycleMs = getGhostAnimationCycleMs(traceDef);
    demoStartTimeRef.current = performance.now();
    setGhostTickMs(0);

    const tick = (now: number) => {
      const elapsed = now - demoStartTimeRef.current;
      if (isManualDemo && !shouldAutoGhost && elapsed >= cycleMs) {
        setIsManualDemo(false);
        setGhostTickMs(0);
        rafRef.current = null;
        return;
      }
      setGhostTickMs(elapsed);
      rafRef.current = window.requestAnimationFrame(tick);
    };

    rafRef.current = window.requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [isGhostActive, isManualDemo, shouldAutoGhost, traceDef]);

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
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setIsManualDemo(false);
  };

  const resetCanvas = () => {
    stopDemo();
    drawingRef.current = false;
    setIsDrawing(false);
    setHasDrawnSinceReset(false);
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
    stopDemo();
    playSuccessChimeSfx(soundEnabled);
    setStatus('success');
    setMood('happy');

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
    if (
      status !== 'success' &&
      evaluation.isComplete &&
      (!isDrawing || evaluation.overallCoverage >= 0.95)
    ) {
      completeDigit();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [evaluation, isDrawing, status]);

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
    setHasDrawnSinceReset(true);
    const pt = toSvgCoords(e.clientX, e.clientY);
    if (!pt) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    setIsDrawing(true);
    setFeedback('');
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
    setIsDrawing(false);
    const releasedStroke = currentStroke;
    const nextStrokes =
      releasedStroke.length > 0 ? [...strokes, releasedStroke] : strokes;
    const nextEval = evaluateTraceProgress(traceDef, nextStrokes);
    if (releasedStroke.length > 0) {
      setStrokes(nextStrokes);
      playBasketDropSfx(soundEnabled, Math.min(10, strokes.length + 2));
    }
    setCurrentStroke([]);
    if (!nextEval.isComplete) {
      if (nextEval.isOffPath) {
        setMood('hint');
        setFeedback('Follow the dotted number shape! Tap Clear & Redo to try again!');
      } else if (nextEval.overallCoverage >= 0.4) {
        setMood('hint');
        setFeedback('Almost! Keep tracing all the way to the finish!');
      }
    }
  };

  const handleShowDemo = () => {
    stopDemo();
    setMood('hint');
    setIsManualDemo(true);
    speakText(traceDef.hint, voiceEnabled);
  };

  const bottomControls = (
    <>
      <div className="flex items-center gap-1 bg-[#FDF2F8] p-1 rounded-xl border border-[#FBCFE8]">
        <button
          type="button"
          onClick={() => {
            setMode('quiz');
            startFreshSeries(difficulty);
          }}
          className={`px-2 sm:px-3 py-1 rounded-lg font-display font-bold text-xs sm:text-sm cursor-pointer whitespace-nowrap ${
            mode === 'quiz' ? 'bg-[#DB2777] text-white' : 'text-[#9D174D]'
          }`}
        >
          Game
        </button>
        <button
          type="button"
          onClick={() => {
            setMode('practice');
            resetCanvas();
          }}
          className={`px-2 sm:px-3 py-1 rounded-lg font-display font-bold text-xs sm:text-sm cursor-pointer whitespace-nowrap ${
            mode === 'practice' ? 'bg-[#DB2777] text-white' : 'text-[#9D174D]'
          }`}
        >
          Practice
        </button>
      </div>

      {mode === 'quiz' && (
        <div className="flex items-center gap-1 bg-[#FFF1F2] p-1 rounded-xl border border-[#FECDD3]">
          <button
            type="button"
            onClick={() => startFreshSeries('easy')}
            className={`px-2 sm:px-2.5 py-1 rounded-lg font-display font-bold text-xs cursor-pointer whitespace-nowrap ${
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
            className={`px-2 sm:px-2.5 py-1 rounded-lg font-display font-bold text-xs cursor-pointer whitespace-nowrap ${
              difficulty === 'medium'
                ? 'bg-[#DB2777] text-white'
                : 'text-[#9D174D]'
            }`}
          >
            1–10
          </button>
        </div>
      )}

      <button
        type="button"
        onClick={handleShowDemo}
        className="toy-btn flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-xl bg-[#FEF3C7] text-[#92400E] font-display font-bold text-xs sm:text-sm border-2 border-[#FBBF24] cursor-pointer whitespace-nowrap"
      >
        <Play className="w-3.5 h-3.5 fill-[#92400E]" />
        <span>Show Me</span>
      </button>

      <button
        type="button"
        onClick={() => {
          setMood('hint');
          setFeedback(traceDef.hint);
          speakText(traceDef.hint, true);
        }}
        className="toy-btn flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-xl bg-[#FCE7F3] text-[#9D174D] font-display font-bold text-xs sm:text-sm border-2 border-[#F9A8D4] cursor-pointer whitespace-nowrap"
      >
        <Lightbulb className="w-3.5 h-3.5" />
        <span>Hint</span>
      </button>

      <button
        type="button"
        onClick={() =>
          speakSequence([`Trace the number ${activeDigit}!`, traceDef.hint], true)
        }
        aria-label="Listen to instructions"
        className="toy-btn flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-xl bg-[#E0F2FE] text-[#0369A1] font-display font-bold text-xs sm:text-sm border-2 border-[#7DD3FC] cursor-pointer whitespace-nowrap"
      >
        <Volume2 className="w-4 h-4" />
      </button>

      <button
        type="button"
        onClick={resetCanvas}
        className="toy-btn flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-xl bg-[#FFFDF8] text-[#6B5038] font-display font-bold text-xs sm:text-sm border-2 border-[#E2D3BC] cursor-pointer whitespace-nowrap"
      >
        <Eraser className="w-3.5 h-3.5" />
        <span>Clear</span>
      </button>
    </>
  );

  return (
    <>
      <GameLayoutShell bottomControls={bottomControls} audioControls={audioControls}>
        <section className="rounded-[28px] bg-[#FFFDF8] border-3 border-[#F9A8D4] shadow-[0_8px_0_#DB277722,0_14px_24px_rgba(74,48,24,0.08)] p-3 sm:p-5 flex flex-col gap-2.5 sm:gap-4">
          {/* Compact Top Play Header */}
          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-1.5 sm:gap-3">
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
              <AnimalCompanion
                animal={ANIMALS.pip}
                mood={mood}
                bgColor="#FDF2F8"
                borderColor="#F9A8D4"
                size="sm"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 mb-0.5">
                  <span
                    data-testid="trace-stage-badge"
                    data-stage={stage}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-display font-bold text-[11px] border ${
                      stage === 'guided'
                        ? 'bg-[#E0F2FE] text-[#0369A1] border-[#7DD3FC]'
                        : 'bg-[#ECFDF5] text-[#047857] border-[#6EE7B7]'
                    }`}
                  >
                    <Eye className="w-3 h-3" />
                    {stage === 'guided' ? 'Guided' : 'Solo'}
                  </span>
                </div>
                <h1 className="font-display font-bold text-lg sm:text-3xl text-[#3A2514] leading-tight">
                  Trace{' '}
                  <span
                    className="inline-block px-2.5 py-0.5 rounded-xl bg-[#FCE7F3] text-[#BE185D] border-2 border-[#F472B6] tabular-nums"
                    data-testid="trace-target"
                  >
                    {activeDigit}
                  </span>{' '}
                  ({numberWord(activeDigit)})!
                </h1>
              </div>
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

          {/* Practice number picker */}
          {mode === 'practice' && (
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => {
                    setPracticeDigit(d);
                    resetCanvas();
                  }}
                  className={`toy-btn w-9 h-9 sm:w-11 sm:h-11 rounded-xl font-display font-bold text-base sm:text-lg tabular-nums border-2 cursor-pointer ${
                    practiceDigit === d
                      ? 'bg-[#DB2777] text-white border-white shadow-[0_3px_0_#9D174D]'
                      : 'bg-[#FFFDF8] text-[#9D174D] border-[#FBCFE8]'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          )}

          <div className="flex flex-col md:flex-row items-center justify-center gap-3 sm:gap-8">
            {/* Interactive Chalkboard / Meadow Slate */}
            <div className="relative w-full max-w-[240px] sm:max-w-[310px] aspect-square rounded-[28px] bg-[#FFFBF0] border-4 border-[#F472B6] shadow-[0_6px_0_#DB277733,inset_0_4px_12px_rgba(74,48,24,0.06)] overflow-hidden">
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

                {/* Directional chevron arrows during Guided stage or manual Show Me */}
                {showTeachingGuides &&
                  status !== 'success' &&
                  traceDef.strokes.map((st, sIdx) =>
                    getStrokeDirectionMarkers(st).map((m, mIdx) => (
                      <g
                        key={`dir-${sIdx}-${mIdx}`}
                        transform={`translate(${m.x}, ${m.y}) rotate(${m.angleDeg})`}
                        data-testid="trace-direction-arrow"
                        opacity="0.7"
                      >
                        <path
                          d="M -2.2 -2.4 L 1.6 0 L -2.2 2.4"
                          fill="none"
                          stroke="#64748B"
                          strokeWidth="1.4"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </g>
                    ))
                  )}

                {/* Smooth Ghost Tracing Teaching Animation */}
                {ghostFrame && (
                  <g data-testid="trace-ghost-layer" pointerEvents="none">
                    {ghostFrame.completedStrokes.map((st, idx) => (
                      <path
                        key={`ghost-done-${idx}`}
                        d={strokeToSvgPath(st)}
                        fill="none"
                        stroke="#38BDF8"
                        strokeWidth="8.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        opacity="0.34"
                      />
                    ))}
                    {ghostFrame.activeTrail.length > 0 && (
                      <path
                        d={strokeToSvgPath(ghostFrame.activeTrail)}
                        fill="none"
                        stroke="#0EA5E9"
                        strokeWidth="8.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        opacity="0.58"
                      />
                    )}
                  </g>
                )}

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

                {/* Start and End finish target markers */}
                {showTeachingGuides &&
                  status !== 'success' &&
                  traceDef.strokes.map((st, idx) => {
                    const sPt = st[0];
                    const ePt = st[st.length - 1];
                    if (!sPt || !ePt) return null;
                    const sameSpot = Math.hypot(ePt.x - sPt.x, ePt.y - sPt.y) < 4;
                    return (
                      <g key={`markers-${idx}`} pointerEvents="none">
                        {!sameSpot && (
                          <g
                            transform={`translate(${ePt.x}, ${ePt.y})`}
                            data-testid="trace-end-badge"
                          >
                            <circle
                              r="3.4"
                              fill="#ECFDF5"
                              stroke="#10B981"
                              strokeWidth="1.3"
                            />
                            <circle r="1.4" fill="#10B981" />
                          </g>
                        )}
                        <g
                          transform={`translate(${sPt.x}, ${sPt.y})`}
                          data-testid="trace-start-badge"
                        >
                          <circle r="4.6" fill="#FBBF24" stroke="#FFFFFF" strokeWidth="1.4" />
                          <text
                            y="1.7"
                            textAnchor="middle"
                            fontSize="4.8"
                            fontWeight="bold"
                            fill="#78350F"
                          >
                            {traceDef.strokes.length > 1 ? String(idx + 1) : '★'}
                          </text>
                        </g>
                      </g>
                    );
                  })}

                {/* Animated ghost pen tip */}
                {ghostFrame?.cursor && (
                  <g
                    transform={`translate(${ghostFrame.cursor.x}, ${ghostFrame.cursor.y})`}
                    data-testid="trace-ghost-cursor"
                    pointerEvents="none"
                  >
                    <circle r="6.8" fill="#0EA5E9" opacity="0.22" />
                    <circle
                      r="4.3"
                      fill="#0284C7"
                      stroke="#FFFFFF"
                      strokeWidth="1.5"
                    />
                    <circle r="1.4" fill="#FEF08A" />
                  </g>
                )}
              </svg>
            </div>

            {/* Right side: Trace Progress, Feedback & Animated Next */}
            <div className="flex flex-col items-stretch gap-2.5 w-full max-w-[270px]">
              <div className="w-full rounded-2xl bg-[#FDF2F8] border-2 border-[#FBCFE8] px-3.5 py-2.5">
                <div className="flex items-center justify-between gap-2 text-xs sm:text-sm font-display font-bold text-[#9D174D] mb-1.5">
                  <span>Tracing Progress</span>
                  <span className="tabular-nums shrink-0">
                    {status === 'success' ? '100%' : `${pct}%`}
                  </span>
                </div>
                <div className="w-full h-3 rounded-full bg-white border border-[#F9A8D4] overflow-hidden">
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
                <div
                  className={`w-full rounded-2xl border-2 px-3.5 py-2 text-center font-display font-bold text-sm sm:text-base anim-pop-in ${
                    status === 'success'
                      ? 'bg-[#DCFCE7] border-[#4ADE80] text-[#14532D]'
                      : 'bg-[#FEF3C7] border-[#FBBF24] text-[#78350F]'
                  }`}
                >
                  <div className="flex items-center justify-center gap-1">
                    <Sparkles
                      className={`w-4 h-4 ${
                        status === 'success' ? 'text-[#16A34A]' : 'text-[#D97706]'
                      }`}
                    />
                    <span>{status === 'success' ? 'Shiny Number!' : 'Keep Going!'}</span>
                  </div>
                  {feedback}
                </div>
              )}

              {status === 'success' && mode === 'quiz' && completed < ROUND_LENGTH && (
                <AnimatedNextButton
                  label="Next Number!"
                  onClick={advanceQuestion}
                  voiceEnabled={voiceEnabled}
                  variant="emerald"
                  className="w-full"
                />
              )}

              {status === 'success' && mode === 'quiz' && completed >= ROUND_LENGTH && (
                <AnimatedNextButton
                  label="See Trophy!"
                  onClick={() => setShowFinale(true)}
                  voiceEnabled={voiceEnabled}
                  variant="amber"
                  className="w-full"
                />
              )}

              {status === 'success' && mode === 'practice' && (
                <AnimatedNextButton
                  label={`Try ${practiceDigit >= 10 ? 1 : practiceDigit + 1}!`}
                  onClick={() => {
                    const next = practiceDigit >= 10 ? 1 : practiceDigit + 1;
                    setPracticeDigit(next);
                    resetCanvas();
                  }}
                  voiceEnabled={voiceEnabled}
                  variant="orange"
                  className="w-full"
                />
              )}
            </div>
          </div>
        </section>
      </GameLayoutShell>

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
    </>
  );
}
