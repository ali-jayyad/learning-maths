import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Eraser, Eye, Lightbulb, Play, RotateCcw, Volume2 } from 'lucide-react';
import { ANIMALS } from '../game/catalog';
import {
  ActivityDifficulty,
  generateTracingRound,
  numberWord,
  ROUND_LENGTH,
  ROUND_TROPHY_BONUS,
  TracingRound,
} from '../game/mathLogic';
import { useVoiceHintSync } from '../hooks/useVoiceHintSync';
import {
  evaluateTraceProgress,
  getGhostAnimationCycleMs,
  getStrokeDirectionMarkers,
  NUMBER_TRACE_PATHS,
  resolveTracingStage,
  sampleGhostAnimation,
  strokeToSvgPath,
  TRACE_STROKE_THRESHOLD,
  TracePoint,
  TracingStage,
} from '../game/tracingPaths';
import { AnimalCompanion, CompanionMood } from '../components/AnimalCompanion';
import { RoundProgressBar } from '../components/RoundProgressBar';
import { RoundCelebration } from '../components/RoundCelebration';
import { GameAudioControls, GameLayoutShell } from '../components/GameLayoutShell';
import { AnimatedNextButton } from '../components/AnimatedNextButton';
import {
  playBasketDropSfx,
  playGentleRetrySfx,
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
  showControls?: boolean;
  onToggleControls?: () => void;
  onChangeDifficulty: (diff: ActivityDifficulty) => void;
  onRoundComplete: (stars: number) => {
    newStickerIds: string[];
    newBadgeIds: string[];
    leveledUp: boolean;
    newDifficulty: ActivityDifficulty;
  };
  onGoHub: () => void;
}

const TRACE_PRACTICE_PRAISE_IDS = ['praise_1', 'praise_3', 'praise_4'] as const;

export function NumberTraceScreen({
  initialDifficulty,
  voiceEnabled,
  soundEnabled,
  audioControls,
  showControls,
  onToggleControls,
  onChangeDifficulty,
  onRoundComplete,
  onGoHub,
}: NumberTraceScreenProps) {
  const [wrongTriesCount, setWrongTriesCount] = useState(0);
  const [difficulty, setDifficulty] = useState<ActivityDifficulty>(initialDifficulty);
  const [mode, setMode] = useState<'quiz' | 'practice'>('quiz');
  const [practiceStage, setPracticeStage] = useState<TracingStage>('guided');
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
  const finaleTimerRef = useRef<number | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const drawingRef = useRef(false);
  const currentStrokeRef = useRef<TracePoint[]>([]);
  const hintSync = useVoiceHintSync();
  const isHintPulsing = hintSync.isActive && status !== 'success';

  const activeDigit = mode === 'quiz' ? round.target : practiceDigit;
  const activePrompt =
    mode === 'quiz' ? round.prompt : `Trace the number ${practiceDigit}!`;
  const traceDef = NUMBER_TRACE_PATHS[activeDigit] ?? NUMBER_TRACE_PATHS[1];
  const stage = resolveTracingStage({
    difficulty,
    mode,
    step,
    practiceDigit,
    practiceStage,
  });
  const shouldAutoGhost =
    stage === 'guided' && status === 'playing' && !hasDrawnSinceReset;
  const isGhostActive = (shouldAutoGhost || isManualDemo) && status === 'playing';
  const showTeachingGuides = stage === 'guided' || isManualDemo || isHintPulsing;

  const drawnStrokes = useMemo(
    () => (currentStroke.length > 0 ? [...strokes, currentStroke] : strokes),
    [strokes, currentStroke]
  );
  const evaluation = useMemo(
    () => evaluateTraceProgress(traceDef, drawnStrokes),
    [traceDef, drawnStrokes]
  );
  const pct = evaluation.displayPercent;

  const isStrokeFinished = (idx: number) => {
    if (status === 'success') return true;
    if (traceDef.strokes.length === 1) return false;
    return (
      !isDrawing &&
      (evaluation.strokeCoverages[idx] ?? 0) >= TRACE_STROKE_THRESHOLD &&
      !(evaluation.strokeHasGap[idx] ?? false)
    );
  };

  const activeGuideStrokeIdx = useMemo(() => {
    const idx = evaluation.strokeCoverages.findIndex(
      (cov, i) => cov < TRACE_STROKE_THRESHOLD || (evaluation.strokeHasGap[i] ?? false)
    );
    return idx === -1 ? Math.max(0, traceDef.strokes.length - 1) : idx;
  }, [evaluation.strokeCoverages, evaluation.strokeHasGap, traceDef.strokes.length]);

  const ghostFrame = useMemo(() => {
    if (!isGhostActive) return null;
    return sampleGhostAnimation(traceDef, ghostTickMs);
  }, [isGhostActive, traceDef, ghostTickMs]);

  const clearFinaleTimer = () => {
    if (finaleTimerRef.current !== null) {
      window.clearTimeout(finaleTimerRef.current);
      finaleTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      clearFinaleTimer();
    };
  }, []);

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
    const manualDemoMaxMs = cycleMs * 2;
    demoStartTimeRef.current = performance.now();
    setGhostTickMs(0);

    const tick = (now: number) => {
      const elapsed = Math.max(0, now - demoStartTimeRef.current);
      if (isManualDemo && !shouldAutoGhost && elapsed >= manualDemoMaxMs) {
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
      speakGameIntro('tracing', activePrompt, voiceEnabled);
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
    hintSync.clearHint();
    clearFinaleTimer();
    stopDemo();
    drawingRef.current = false;
    currentStrokeRef.current = [];
    setIsDrawing(false);
    setHasDrawnSinceReset(false);
    setStrokes([]);
    setCurrentStroke([]);
    setWrongTriesCount(0);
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
    hintSync.clearHint();
    clearFinaleTimer();
    stopDemo();
    if (currentStrokeRef.current.length > 0) {
      const finalized = [...currentStrokeRef.current];
      currentStrokeRef.current = [];
      setStrokes((prev) => [...prev, finalized]);
      setCurrentStroke([]);
    }
    drawingRef.current = false;
    setIsDrawing(false);
    setWrongTriesCount(0);
    playSuccessChimeSfx(soundEnabled);
    setStatus('success');
    setMood('happy');

    if (mode === 'practice') {
      const clipId =
        TRACE_PRACTICE_PRAISE_IDS[
          practiceDigit % TRACE_PRACTICE_PRAISE_IDS.length
        ];
      speakSequence(
        [{ clipId }, { clipId: `num_${practiceDigit}`, fallbackText: numberWord(practiceDigit) }],
        voiceEnabled
      );
      setFeedback(`Awesome tracing! You drew ${numberWord(practiceDigit)}!`);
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
    speakFeedback('praise', voiceEnabled, {
      alsoLevelUp: out.leveledUp,
      thenClipId: isLast ? 'milestone_trophy' : undefined,
    });
    setFeedback(`Great job! You traced ${numberWord(activeDigit)}!${levelNote}`);
    if (out.leveledUp) {
      setDifficulty(out.newDifficulty);
    }
    if (isLast) {
      finaleTimerRef.current = window.setTimeout(() => {
        finaleTimerRef.current = null;
        setShowFinale(true);
      }, 900);
    }
  };

  useEffect(() => {
    if (status !== 'success' && evaluation.isComplete && !isDrawing) {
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
    hintSync.clearHint();
    stopDemo();
    setHasDrawnSinceReset(true);
    const pt = toSvgCoords(e.clientX, e.clientY);
    if (!pt) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events without active pointer capture
    }
    drawingRef.current = true;
    currentStrokeRef.current = [pt];
    setIsDrawing(true);
    setFeedback('');
    setCurrentStroke([pt]);
    playPopSfx(soundEnabled, 0);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!drawingRef.current || status === 'success') return;
    const pt = toSvgCoords(e.clientX, e.clientY);
    if (!pt) return;
    const prev = currentStrokeRef.current;
    const last = prev[prev.length - 1];
    if (last && Math.hypot(pt.x - last.x, pt.y - last.y) < 1.0) return;
    const next = [...prev, pt];
    currentStrokeRef.current = next;
    setCurrentStroke(next);
  };

  const handlePointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    setIsDrawing(false);

    let releasedStroke = currentStrokeRef.current;
    const endPt = toSvgCoords(e.clientX, e.clientY);
    if (endPt) {
      const last = releasedStroke[releasedStroke.length - 1];
      if (!last || Math.hypot(endPt.x - last.x, endPt.y - last.y) >= 0.4) {
        releasedStroke = [...releasedStroke, endPt];
      }
    }
    currentStrokeRef.current = [];
    setCurrentStroke([]);

    const nextStrokes =
      releasedStroke.length > 0 ? [...strokes, releasedStroke] : strokes;
    if (releasedStroke.length > 0) {
      setStrokes(nextStrokes);
    }

    if (status === 'success') return;
    const nextEval = evaluateTraceProgress(traceDef, nextStrokes);
    if (nextEval.isComplete) return;

    if (nextEval.isOffPath) {
      playGentleRetrySfx(soundEnabled);
      setMood('hint');
      setFeedback('Follow the dotted line from the golden star!');
      const nextWrong = wrongTriesCount + 1;
      setWrongTriesCount(nextWrong);
      if (nextWrong >= 3) {
        speakText('Keep going! Follow the dotted line carefully!', voiceEnabled);
        setWrongTriesCount(0);
      }
    } else if (releasedStroke.length > 0) {
      setWrongTriesCount(0);
      setMood('idle');
      if (nextEval.displayPercent >= 70) {
        setFeedback('Almost there! Finish tracing the rest of the dotted line!');
      } else {
        setFeedback('');
      }
      playBasketDropSfx(soundEnabled, Math.min(10, strokes.length + 2));
    }
  };

  const handleUndoStroke = () => {
    if (strokes.length === 0 || status === 'success') return;
    stopDemo();
    setStrokes((prev) => prev.slice(0, -1));
    setWrongTriesCount(0);
    setMood('idle');
    setFeedback('');
  };

  const handleShowDemo = () => {
    stopDemo();
    setMood('hint');
    setIsManualDemo(true);
    setFeedback(traceDef.hint);
    hintSync.playHint(traceDef.hint);
  };

  const bottomControls = (
    <>
      <div className="flex items-center gap-1 bg-[#FDF2F8] p-1 rounded-xl border border-[#FBCFE8]">
        <button
          type="button"
          onClick={() => {
            if (mode === 'quiz') return;
            setMode('quiz');
            if (completed >= ROUND_LENGTH) {
              startFreshSeries(difficulty);
            } else {
              resetCanvas();
            }
          }}
          className={`px-3 py-1.5 rounded-lg font-display font-bold text-xs sm:text-sm cursor-pointer whitespace-nowrap ${
            mode === 'quiz' ? 'bg-[#DB2777] text-white' : 'text-[#9D174D]'
          }`}
        >
          Game
        </button>
        <button
          type="button"
          onClick={() => {
            if (mode === 'practice') return;
            setMode('practice');
            resetCanvas();
          }}
          className={`px-3 py-1.5 rounded-lg font-display font-bold text-xs sm:text-sm cursor-pointer whitespace-nowrap ${
            mode === 'practice' ? 'bg-[#DB2777] text-white' : 'text-[#9D174D]'
          }`}
        >
          Practice
        </button>
      </div>

      {mode === 'quiz' ? (
        <div className="flex items-center gap-1 bg-[#FFF1F2] p-1 rounded-xl border border-[#FECDD3]">
          <button
            type="button"
            onClick={() => startFreshSeries('easy')}
            className={`px-3 py-1.5 rounded-lg font-display font-bold text-xs sm:text-sm cursor-pointer whitespace-nowrap ${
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
            className={`px-3 py-1.5 rounded-lg font-display font-bold text-xs sm:text-sm cursor-pointer whitespace-nowrap ${
              difficulty === 'medium'
                ? 'bg-[#DB2777] text-white'
                : 'text-[#9D174D]'
            }`}
          >
            1–10
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-1 bg-[#EFF6FF] p-1 rounded-xl border border-[#BFDBFE]">
          <button
            type="button"
            onClick={() => setPracticeStage('guided')}
            className={`px-3 py-1.5 rounded-lg font-display font-bold text-xs sm:text-sm cursor-pointer whitespace-nowrap ${
              practiceStage === 'guided'
                ? 'bg-[#0284C7] text-white'
                : 'text-[#0369A1]'
            }`}
          >
            Guided
          </button>
          <button
            type="button"
            onClick={() => setPracticeStage('independent')}
            className={`px-3 py-1.5 rounded-lg font-display font-bold text-xs sm:text-sm cursor-pointer whitespace-nowrap ${
              practiceStage === 'independent'
                ? 'bg-[#059669] text-white'
                : 'text-[#047857]'
            }`}
          >
            Solo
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
        <section className="rounded-[28px] bg-[#FFFDF8] border-3 border-[#F9A8D4] shadow-[0_8px_0_#DB277722,0_14px_24px_rgba(74,48,24,0.08)] p-2.5 sm:p-5 flex flex-col gap-2 sm:gap-4">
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
                  {mode === 'practice' ? (
                    <button
                      type="button"
                      onClick={() =>
                        setPracticeStage((s) =>
                          s === 'guided' ? 'independent' : 'guided'
                        )
                      }
                      aria-label="Toggle guided helpers"
                      data-testid="trace-stage-badge"
                      data-stage={stage}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-display font-bold text-[11px] border cursor-pointer ${
                        stage === 'guided'
                          ? 'bg-[#E0F2FE] text-[#0369A1] border-[#7DD3FC]'
                          : 'bg-[#ECFDF5] text-[#047857] border-[#6EE7B7]'
                      }`}
                    >
                      <Eye className="w-3 h-3" />
                      {stage === 'guided' ? 'Guided' : 'Solo'}
                    </button>
                  ) : (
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
                  )}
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

          {/* Visible Action Buttons Toolbar */}
          <div className="grid grid-cols-5 sm:flex sm:flex-wrap items-center justify-center gap-1 sm:gap-2">
            <button
              type="button"
              onClick={handleShowDemo}
              aria-label="Show me how to trace"
              className="toy-btn flex items-center justify-center gap-0.5 sm:gap-1 px-1 sm:px-3 py-1 sm:py-1.5 rounded-xl sm:rounded-2xl bg-[#E0F2FE] text-[#0369A1] font-display font-bold text-[10.5px] sm:text-sm border-2 border-[#7DD3FC] shadow-[0_2px_0_#38BDF8] sm:shadow-[0_3px_0_#38BDF8] cursor-pointer whitespace-nowrap"
            >
              <Play className="w-3 h-3 sm:w-4 sm:h-4 shrink-0" strokeWidth={2.5} />
              <span>Show Me</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (status === 'success') return;
                setMood('hint');
                setFeedback(traceDef.hint);
                hintSync.playHint(traceDef.hint);
              }}
              disabled={status === 'success'}
              data-testid="trace-hint-btn"
              aria-label="Hint"
              className={`toy-btn flex items-center justify-center gap-0.5 sm:gap-1 px-1 sm:px-3 py-1 sm:py-1.5 rounded-xl sm:rounded-2xl font-display font-bold text-[10.5px] sm:text-sm border-2 whitespace-nowrap ${
                status === 'success'
                  ? 'bg-[#F5F5F4] text-[#A8A29E] border-[#E7E5E4] opacity-60 cursor-not-allowed'
                  : 'bg-[#FEF3C7] text-[#92400E] border-[#FCD34D] shadow-[0_2px_0_#F59E0B] sm:shadow-[0_3px_0_#F59E0B] cursor-pointer'
              }`}
            >
              <Lightbulb className="w-3 h-3 sm:w-4 sm:h-4 shrink-0" strokeWidth={2.5} />
              <span>Hint</span>
            </button>
            <button
              type="button"
              onClick={() => {
                speakText(activePrompt, true);
              }}
              aria-label="Listen to instructions"
              className="toy-btn flex items-center justify-center gap-0.5 sm:gap-1 px-1 sm:px-3 py-1 sm:py-1.5 rounded-xl sm:rounded-2xl bg-[#DCFCE7] text-[#15803D] font-display font-bold text-[10.5px] sm:text-sm border-2 border-[#86EFAC] shadow-[0_2px_0_#4ADE80] sm:shadow-[0_3px_0_#4ADE80] cursor-pointer whitespace-nowrap"
            >
              <Volume2 className="w-3 h-3 sm:w-4 sm:h-4 shrink-0" strokeWidth={2.5} />
              <span>Listen</span>
            </button>
            <button
              type="button"
              onClick={handleUndoStroke}
              disabled={strokes.length === 0 || status === 'success'}
              aria-label="Undo last stroke"
              className={`toy-btn flex items-center justify-center gap-0.5 sm:gap-1 px-1 sm:px-3 py-1 sm:py-1.5 rounded-xl sm:rounded-2xl font-display font-bold text-[10.5px] sm:text-sm border-2 whitespace-nowrap ${
                strokes.length === 0 || status === 'success'
                  ? 'bg-[#F5F5F4] text-[#A8A29E] border-[#E7E5E4] opacity-60 cursor-not-allowed'
                  : 'bg-[#EDE9FE] text-[#6D28D9] border-[#C4B5FD] shadow-[0_2px_0_#8B5CF6] sm:shadow-[0_3px_0_#8B5CF6] cursor-pointer'
              }`}
            >
              <RotateCcw className="w-3 h-3 sm:w-4 sm:h-4 shrink-0" strokeWidth={2.5} />
              <span>Undo</span>
            </button>
            <button
              type="button"
              onClick={resetCanvas}
              aria-label="Clear and redraw"
              className="toy-btn flex items-center justify-center gap-0.5 sm:gap-1 px-1 sm:px-3 py-1 sm:py-1.5 rounded-xl sm:rounded-2xl bg-[#FCE7F3] text-[#9D174D] font-display font-bold text-[10.5px] sm:text-sm border-2 border-[#F9A8D4] shadow-[0_2px_0_#EC4899] sm:shadow-[0_3px_0_#EC4899] cursor-pointer whitespace-nowrap"
            >
              <Eraser className="w-3 h-3 sm:w-4 sm:h-4 shrink-0" strokeWidth={2.5} />
              <span>Clear</span>
            </button>
          </div>

          {/* Practice number picker (5x2 on mobile so no orphan row) */}
          {mode === 'practice' && (
            <div className="grid grid-cols-5 sm:flex sm:flex-wrap items-center justify-center justify-items-center gap-1 sm:gap-1.5 max-w-[215px] sm:max-w-none mx-auto">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => {
                    setPracticeDigit(d);
                    resetCanvas();
                  }}
                  className={`toy-btn w-8 h-8 sm:w-11 sm:h-11 rounded-lg sm:rounded-xl font-display font-bold text-sm sm:text-lg tabular-nums border-2 cursor-pointer ${
                    practiceDigit === d
                      ? 'bg-[#DB2777] text-white border-white shadow-[0_2px_0_#9D174D] sm:shadow-[0_3px_0_#9D174D]'
                      : 'bg-[#FFFDF8] text-[#9D174D] border-[#FBCFE8]'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          )}

          <div className="flex flex-col md:flex-row items-center justify-center gap-2 sm:gap-8">
            {/* Interactive Chalkboard / Meadow Slate */}
            <div className="relative w-full max-w-[224px] min-[390px]:max-w-[270px] sm:max-w-[420px] aspect-square rounded-[24px] sm:rounded-[28px] bg-[#FFFBF0] border-4 border-[#F472B6] shadow-[0_6px_0_#DB277733,inset_0_4px_12px_rgba(74,48,24,0.06)] overflow-hidden">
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
                {traceDef.strokes.map((st, idx) => {
                  const strokeDone = isStrokeFinished(idx);
                  return (
                    <path
                      key={`guide-${idx}`}
                      d={strokeToSvgPath(st)}
                      fill="none"
                      stroke={strokeDone ? '#BBF7D0' : '#E5E7EB'}
                      strokeWidth="12"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  );
                })}
                {traceDef.strokes.map((st, idx) => {
                  const strokeDone = isStrokeFinished(idx);
                  const isActiveHintStroke = isHintPulsing && idx === activeGuideStrokeIdx && !strokeDone;
                  return (
                    <path
                      key={`dots-${idx}`}
                      d={strokeToSvgPath(st)}
                      fill="none"
                      stroke={strokeDone ? '#16A34A' : isActiveHintStroke ? '#D97706' : '#9CA3AF'}
                      strokeWidth={isActiveHintStroke ? '2.4' : '1.6'}
                      strokeDasharray="0.8 4.2"
                      strokeLinecap="round"
                    />
                  );
                })}

                {/* Directional chevron arrows during Guided stage or manual Show Me */}
                {showTeachingGuides &&
                  status !== 'success' &&
                  traceDef.strokes.map((st, sIdx) =>
                    getStrokeDirectionMarkers(st).map((m, mIdx) => (
                      <g
                        key={`dir-${sIdx}-${mIdx}`}
                        transform={`translate(${m.x}, ${m.y}) rotate(${m.angleDeg})`}
                        data-testid="trace-direction-arrow"
                        opacity={sIdx === activeGuideStrokeIdx ? '0.85' : '0.45'}
                      >
                        <path
                          d="M -2.2 -2.4 L 1.6 0 L -2.2 2.4"
                          fill="none"
                          stroke={sIdx === activeGuideStrokeIdx ? '#0369A1' : '#64748B'}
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
                    stroke={status === 'success' ? '#22C55E' : '#F43F5E'}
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
                    const strokeDone = isStrokeFinished(idx);
                    const isActiveStroke = idx === activeGuideStrokeIdx;
                    return (
                      <g key={`markers-${idx}`} pointerEvents="none">
                        {!sameSpot && (
                          <g
                            transform={`translate(${ePt.x}, ${ePt.y})`}
                            data-testid="trace-end-badge"
                            opacity={isActiveStroke ? 1 : 0.6}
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
                          data-hint-highlighted={isHintPulsing && isActiveStroke && !strokeDone ? 'true' : 'false'}
                        >
                          <g
                            style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
                            className={isHintPulsing && isActiveStroke && !strokeDone ? 'anim-hint-bounce' : ''}
                          >
                            {isActiveStroke && !strokeDone && (
                              <circle
                                r={isHintPulsing ? '8.5' : '6.5'}
                                fill="#F59E0B"
                                opacity={isHintPulsing ? '0.42' : '0.24'}
                              />
                            )}
                            <circle
                              r={isActiveStroke ? (isHintPulsing ? 5.6 : 4.8) : 4.2}
                              fill={strokeDone ? '#22C55E' : isActiveStroke ? '#FBBF24' : '#FDE68A'}
                              stroke="#FFFFFF"
                              strokeWidth="1.4"
                            />
                            <text
                              y="1.7"
                              textAnchor="middle"
                              fontSize="4.6"
                              fontWeight="bold"
                              fill={strokeDone ? '#FFFFFF' : '#78350F'}
                            >
                              {strokeDone
                                ? '✓'
                                : traceDef.strokes.length > 1
                                  ? String(idx + 1)
                                  : '★'}
                            </text>
                          </g>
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

            {/* Right side: Trace Progress, Visual Feedback & Animated Next */}
            <div className="flex flex-col items-stretch gap-2 w-full max-w-[270px]">
              {feedback && (
                <div
                  data-testid="trace-feedback-banner"
                  className={`rounded-2xl px-3 py-2 text-xs sm:text-sm font-display font-bold border-2 text-center ${
                    status === 'success'
                      ? 'bg-[#DCFCE7] text-[#15803D] border-[#86EFAC]'
                      : mood === 'hint'
                        ? 'bg-[#FEF3C7] text-[#92400E] border-[#FCD34D]'
                        : 'bg-[#FDF2F8] text-[#9D174D] border-[#FBCFE8]'
                  }`}
                >
                  {feedback}
                </div>
              )}

              <div className="w-full rounded-2xl bg-[#FDF2F8] border-2 border-[#FBCFE8] px-3.5 py-2">
                <div className="flex items-center justify-between gap-2 text-xs sm:text-sm font-display font-bold text-[#9D174D] mb-1">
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
