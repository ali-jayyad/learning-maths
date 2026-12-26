// Kid-friendly normalized SVG stroke waypoint paths for numbers 1–10 (0..100 grid)
// Decoupled pure geometry so tracing accuracy & guides are deterministic and unit-testable.

export interface TracePoint {
  x: number;
  y: number;
}

export interface NumberTraceDefinition {
  digit: number;
  strokes: TracePoint[][];
  hint: string;
}

function sampleSegment(from: TracePoint, to: TracePoint, steps = 6): TracePoint[] {
  const pts: TracePoint[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    pts.push({
      x: Math.round((from.x + (to.x - from.x) * t) * 10) / 10,
      y: Math.round((from.y + (to.y - from.y) * t) * 10) / 10,
    });
  }
  return pts;
}

function sampleArc(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  startDeg: number,
  endDeg: number,
  steps = 12
): TracePoint[] {
  const pts: TracePoint[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const rad = ((startDeg + (endDeg - startDeg) * t) * Math.PI) / 180;
    pts.push({
      x: Math.round((cx + Math.cos(rad) * rx) * 10) / 10,
      y: Math.round((cy + Math.sin(rad) * ry) * 10) / 10,
    });
  }
  return pts;
}

function buildPolyline(points: TracePoint[]): TracePoint[] {
  const out: TracePoint[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const seg = sampleSegment(points[i], points[i + 1], 6);
    if (i > 0) seg.shift();
    out.push(...seg);
  }
  return out;
}

export const NUMBER_TRACE_PATHS: Record<number, NumberTraceDefinition> = {
  1: {
    digit: 1,
    strokes: [sampleSegment({ x: 50, y: 18 }, { x: 50, y: 84 }, 12)],
    hint: 'Start at the top star and draw one straight line down!',
  },
  2: {
    digit: 2,
    strokes: [
      [
        ...sampleArc(49, 34, 18, 16, 195, 360, 12),
        ...sampleSegment({ x: 67, y: 34 }, { x: 32, y: 82 }, 10).slice(1),
        ...sampleSegment({ x: 32, y: 82 }, { x: 70, y: 82 }, 8).slice(1),
      ],
    ],
    hint: 'Curve around like a bunny ear, slide down, then go right!',
  },
  3: {
    digit: 3,
    strokes: [
      [
        ...sampleArc(47, 34, 19, 16, 200, 445, 12),
        ...sampleArc(48, 66, 20, 17, 275, 520, 12).slice(1),
      ],
    ],
    hint: 'Make a round bump on top, then a round bump on the bottom!',
  },
  4: {
    digit: 4,
    strokes: [
      buildPolyline([
        { x: 58, y: 18 },
        { x: 28, y: 58 },
        { x: 72, y: 58 },
      ]),
      sampleSegment({ x: 58, y: 18 }, { x: 58, y: 84 }, 10),
    ],
    hint: 'Down and across to make a seat, then one tall line straight down!',
  },
  5: {
    digit: 5,
    strokes: [
      buildPolyline([
        { x: 66, y: 20 },
        { x: 36, y: 20 },
        { x: 36, y: 52 },
      ]),
      sampleArc(49, 66, 18, 18, 224, 505, 14),
    ],
    hint: 'Go left across the top, drop down, then make a big round belly!',
  },
  6: {
    digit: 6,
    strokes: [
      [
        ...sampleArc(52, 48, 20, 29, 305, 180, 12),
        ...sampleSegment({ x: 32, y: 48 }, { x: 32, y: 65 }, 4).slice(1),
        ...sampleArc(50, 65, 18, 17, 180, -180, 16).slice(1),
      ],
    ],
    hint: 'Slide down and curve into a cozy round loop at the bottom!',
  },
  7: {
    digit: 7,
    strokes: [
      buildPolyline([
        { x: 30, y: 20 },
        { x: 70, y: 20 },
        { x: 42, y: 84 },
      ]),
    ],
    hint: 'Draw a roof straight across, then slide diagonally down!',
  },
  8: {
    digit: 8,
    strokes: [
      [
        ...sampleArc(50, 34, 16, 15, 270, 90, 10),
        ...sampleArc(50, 66, 19, 17, 270, 450, 10).slice(1),
        ...sampleArc(50, 66, 19, 17, 90, 270, 10).slice(1),
        ...sampleArc(50, 34, 16, 15, 90, -90, 10).slice(1),
      ],
    ],
    hint: 'Make a wiggly S down, then loop right back up to the top star!',
  },
  9: {
    digit: 9,
    strokes: [
      [
        ...sampleArc(49, 36, 17, 17, 0, -360, 14),
        ...sampleSegment({ x: 66, y: 36 }, { x: 66, y: 84 }, 10).slice(1),
      ],
    ],
    hint: 'Draw a round circle on top, then a straight tail right down!',
  },
  10: {
    digit: 10,
    strokes: [
      sampleSegment({ x: 26, y: 20 }, { x: 26, y: 82 }, 10),
      sampleArc(62, 51, 20, 30, 270, -90, 18),
    ],
    hint: 'First draw a tall 1, then trace a big happy oval 0 next to it!',
  },
};

export const TRACE_PASS_THRESHOLD = 0.94;
export const TRACE_STROKE_THRESHOLD = 0.9;
export const TRACE_TOLERANCE = 6.2;
export const TRACE_ENDPOINT_TOLERANCE = 5.5;
export const TRACE_ON_PATH_TOLERANCE = 9.5;
export const TRACE_MIN_PRECISION = 0.72;
export const TRACE_MIN_TANGENT_DOT = 0.45;
export const TRACE_MIN_STROKE_ARC_LEN = 3.2;

export type TracingStage = 'guided' | 'independent';

export function resolveTracingStage(params: {
  difficulty: 'easy' | 'medium';
  mode: 'quiz' | 'practice';
  step: number;
  practiceDigit: number;
  practiceStage?: TracingStage;
}): TracingStage {
  if (params.mode === 'quiz') {
    if (params.difficulty === 'medium') return 'independent';
    return params.step <= 3 ? 'guided' : 'independent';
  }
  if (params.practiceStage) return params.practiceStage;
  return params.practiceDigit <= 5 ? 'guided' : 'independent';
}

export function flattenStrokePoints(def: NumberTraceDefinition): TracePoint[] {
  return def.strokes.flat();
}

export function strokeToSvgPath(points: readonly TracePoint[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) {
    return `M ${points[0].x} ${points[0].y} L ${points[0].x + 0.1} ${points[0].y + 0.1}`;
  }
  return points
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
}

interface DirectedPoint extends TracePoint {
  dx: number;
  dy: number;
  hasDir: boolean;
  fromContinuousStroke: boolean;
  strokeId: number;
  strokeStart: TracePoint;
  strokeLocalProgress: number; // 0..1 within its own drawn stroke
}

function measurePolylineLength(points: readonly TracePoint[]): number {
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    total += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
  }
  return total;
}

function splitAndResampleStrokes(
  input: readonly TracePoint[] | readonly (readonly TracePoint[])[],
  spacing = 2.6
): { points: DirectedPoint[]; totalArcLength: number } {
  if (input.length === 0) return { points: [], totalArcLength: 0 };
  const rawStrokes: TracePoint[][] = Array.isArray(input[0])
    ? (input as readonly (readonly TracePoint[])[]).map((s) => [...s])
    : (() => {
        const flat = input as readonly TracePoint[];
        const groups: TracePoint[][] = [];
        let curr: TracePoint[] = [];
        for (const pt of flat) {
          const prev = curr[curr.length - 1];
          if (prev && Math.hypot(pt.x - prev.x, pt.y - prev.y) > 18) {
            if (curr.length > 0) groups.push(curr);
            curr = [pt];
          } else {
            curr.push(pt);
          }
        }
        if (curr.length > 0) groups.push(curr);
        return groups;
      })();

  const out: DirectedPoint[] = [];
  let totalArcLength = 0;
  for (let strokeId = 0; strokeId < rawStrokes.length; strokeId++) {
    const stroke = rawStrokes[strokeId];
    if (stroke.length === 0) continue;
    const strokeLen = measurePolylineLength(stroke);
    totalArcLength += strokeLen;
    const fromContinuousStroke =
      stroke.length >= 2 && strokeLen >= TRACE_MIN_STROKE_ARC_LEN;

    const dense: TracePoint[] = [stroke[0]];
    for (let i = 1; i < stroke.length; i++) {
      const a = stroke[i - 1];
      const b = stroke[i];
      const dist = Math.hypot(b.x - a.x, b.y - a.y);
      const steps = Math.max(1, Math.ceil(dist / spacing));
      for (let s = 1; s <= steps; s++) {
        const t = s / steps;
        dense.push({
          x: a.x + (b.x - a.x) * t,
          y: a.y + (b.y - a.y) * t,
        });
      }
    }

    const strokeStart = dense[0];
    const denom = Math.max(1, dense.length - 1);
    for (let i = 0; i < dense.length; i++) {
      const a = dense[Math.max(0, i - 1)];
      const b = dense[Math.min(dense.length - 1, i + 1)];
      const vx = b.x - a.x;
      const vy = b.y - a.y;
      const mag = Math.hypot(vx, vy);
      out.push({
        x: dense[i].x,
        y: dense[i].y,
        dx: mag >= 1.0 ? vx / mag : 0,
        dy: mag >= 1.0 ? vy / mag : 0,
        hasDir: mag >= 1.0,
        fromContinuousStroke,
        strokeId,
        strokeStart,
        strokeLocalProgress: i / denom,
      });
    }
  }
  return { points: out, totalArcLength };
}

function buildTargetDirectedPoints(stroke: readonly TracePoint[]): DirectedPoint[] {
  const denom = Math.max(1, stroke.length - 1);
  const start = stroke[0] ?? { x: 0, y: 0 };
  return stroke.map((pt, i) => {
    const a = stroke[Math.max(0, i - 1)];
    const b = stroke[Math.min(stroke.length - 1, i + 1)];
    const vx = b.x - a.x;
    const vy = b.y - a.y;
    const mag = Math.hypot(vx, vy);
    return {
      x: pt.x,
      y: pt.y,
      dx: mag > 0.01 ? vx / mag : 0,
      dy: mag > 0.01 ? vy / mag : 0,
      hasDir: mag > 0.01,
      fromContinuousStroke: true,
      strokeId: 0,
      strokeStart: start,
      strokeLocalProgress: i / denom,
    };
  });
}

function hasPointNear(
  target: TracePoint,
  drawnPoints: readonly TracePoint[],
  tolerance: number
): boolean {
  const tolSq = tolerance * tolerance;
  for (const dp of drawnPoints) {
    const dx = target.x - dp.x;
    const dy = target.y - dp.y;
    if (dx * dx + dy * dy <= tolSq) return true;
  }
  return false;
}

function findAlignedMatch(
  target: DirectedPoint,
  targetStart: TracePoint,
  isSelfReturningStroke: boolean,
  drawnPoints: readonly DirectedPoint[],
  tolerance: number,
  minTangentDot = TRACE_MIN_TANGENT_DOT
): boolean {
  const tolSq = tolerance * tolerance;
  for (const dp of drawnPoints) {
    if (!dp.fromContinuousStroke) continue;
    const dx = target.x - dp.x;
    const dy = target.y - dp.y;
    if (dx * dx + dy * dy > tolSq) continue;
    if (target.hasDir) {
      if (!dp.hasDir) continue;
      const dot = target.dx * dp.dx + target.dy * dp.dy;
      if (dot < minTangentDot) continue;
    }
    // On closed/self-returning shapes (6, 8, 9, 0 in 10), prevent the start of a stroke
    // from falsely matching the returning tail segment (or end matching start).
    if (isSelfReturningStroke) {
      const startedNearTargetStart =
        Math.hypot(dp.strokeStart.x - targetStart.x, dp.strokeStart.y - targetStart.y) < 12;
      if (startedNearTargetStart) {
        if (target.strokeLocalProgress >= 0.72 && dp.strokeLocalProgress < 0.55) {
          continue;
        }
        if (target.strokeLocalProgress <= 0.28 && dp.strokeLocalProgress > 0.65) {
          continue;
        }
      }
    }
    return true;
  }
  return false;
}

function isDrawnPointAlignedOnPath(
  dp: DirectedPoint,
  targets: readonly DirectedPoint[],
  tolerance: number,
  minTangentDot = TRACE_MIN_TANGENT_DOT
): { nearPath: boolean; aligned: boolean } {
  const tolSq = tolerance * tolerance;
  let nearPath = false;
  for (const tp of targets) {
    const dx = tp.x - dp.x;
    const dy = tp.y - dp.y;
    if (dx * dx + dy * dy > tolSq) continue;
    nearPath = true;
    if (!tp.hasDir || !dp.hasDir) return { nearPath: true, aligned: true };
    const dot = tp.dx * dp.dx + tp.dy * dp.dy;
    if (dot >= minTangentDot) return { nearPath: true, aligned: true };
  }
  return { nearPath, aligned: false };
}

export function computeTraceCoverage(
  targetPoints: readonly TracePoint[],
  drawnPoints: readonly TracePoint[],
  tolerance = TRACE_TOLERANCE
): number {
  if (targetPoints.length === 0) return 1;
  if (drawnPoints.length === 0) return 0;
  let covered = 0;
  for (const tp of targetPoints) {
    if (hasPointNear(tp, drawnPoints, tolerance)) {
      covered += 1;
    }
  }
  return covered / targetPoints.length;
}

export interface TraceEvaluation {
  overallCoverage: number;
  strokeCoverages: number[];
  strokeHasGap: boolean[];
  onPathRatio: number;
  isOffPath: boolean;
  allStrokesCovered: boolean;
  allEndpointsCovered: boolean;
  isComplete: boolean;
  displayPercent: number;
}

export function evaluateTraceProgress(
  def: NumberTraceDefinition,
  drawnInput: readonly TracePoint[] | readonly (readonly TracePoint[])[],
  tolerance = TRACE_TOLERANCE,
  endpointTolerance = TRACE_ENDPOINT_TOLERANCE
): TraceEvaluation {
  const { points: drawnPoints, totalArcLength: drawnArcLength } =
    splitAndResampleStrokes(drawnInput);
  const continuousPoints = drawnPoints.filter((p) => p.fromContinuousStroke);
  const targetStrokesDirected = def.strokes.map(buildTargetDirectedPoints);
  const allTargetsDirected = targetStrokesDirected.flat();

  if (allTargetsDirected.length === 0 || drawnPoints.length === 0) {
    return {
      overallCoverage: 0,
      strokeCoverages: def.strokes.map(() => 0),
      strokeHasGap: def.strokes.map(() => false),
      onPathRatio: 1,
      isOffPath: false,
      allStrokesCovered: false,
      allEndpointsCovered: false,
      isComplete: false,
      displayPercent: 0,
    };
  }

  const strokeHasGap: boolean[] = [];
  const strokeEndTrulyCovered: boolean[] = [];
  const strokeStartTrulyCovered: boolean[] = [];

  const strokeCoverages = targetStrokesDirected.map((st) => {
    if (st.length === 0) {
      strokeHasGap.push(false);
      strokeStartTrulyCovered.push(true);
      strokeEndTrulyCovered.push(true);
      return 1;
    }
    const startPt = st[0];
    const endPt = st[st.length - 1];
    // Detect closed loops (8, 0 in 10) or strokes returning near an earlier point (6, 9)
    const isSelfReturning =
      st.slice(0, Math.max(1, Math.floor(st.length * 0.6))).some(
        (p) => Math.hypot(p.x - endPt.x, p.y - endPt.y) < 12
      );

    const hits = st.map((tp) =>
      findAlignedMatch(tp, startPt, isSelfReturning, continuousPoints, tolerance)
    );
    const hitCount = hits.filter(Boolean).length;

    // Forbid 2+ consecutive missed target dots anywhere along a stroke
    let maxRun = 0;
    let curRun = 0;
    for (const h of hits) {
      if (h) {
        curRun = 0;
      } else {
        curRun += 1;
        if (curRun > maxRun) maxRun = curRun;
      }
    }
    strokeHasGap.push(maxRun >= 2);

    const startPts = continuousPoints.filter((dp) =>
      !isSelfReturning ||
      Math.hypot(dp.strokeStart.x - startPt.x, dp.strokeStart.y - startPt.y) >= 12 ||
      dp.strokeLocalProgress <= 0.65
    );
    const endPts = continuousPoints.filter((dp) =>
      !isSelfReturning ||
      Math.hypot(dp.strokeStart.x - startPt.x, dp.strokeStart.y - startPt.y) >= 12 ||
      dp.strokeLocalProgress >= 0.55
    );
    strokeStartTrulyCovered.push(hasPointNear(startPt, startPts, endpointTolerance));
    strokeEndTrulyCovered.push(
      hasPointNear(endPt, endPts, endpointTolerance) && (hits[hits.length - 1] || hits[Math.max(0, hits.length - 2)])
    );

    return hitCount / st.length;
  });

  const totalHits = targetStrokesDirected.reduce((sum, st, idx) => {
    return sum + Math.round(strokeCoverages[idx] * st.length);
  }, 0);
  const overallCoverage = totalHits / allTargetsDirected.length;

  let onPathCount = 0;
  let alignedOnPathCount = 0;
  for (const dp of drawnPoints) {
    const check = isDrawnPointAlignedOnPath(
      dp,
      allTargetsDirected,
      TRACE_ON_PATH_TOLERANCE,
      TRACE_MIN_TANGENT_DOT
    );
    if (check.nearPath) onPathCount += 1;
    if (check.aligned) alignedOnPathCount += 1;
  }
  const onPathRatio = onPathCount / drawnPoints.length;
  const alignedRatio = alignedOnPathCount / drawnPoints.length;
  const targetArcLength = def.strokes.reduce(
    (sum, st) => sum + measurePolylineLength(st),
    0
  );
  const isExcessiveScribble =
    targetArcLength > 0 && drawnArcLength > targetArcLength * 1.55 + 14;
  const isOffPath =
    (drawnPoints.length >= 10 &&
      (onPathRatio < TRACE_MIN_PRECISION || alignedRatio < 0.62)) ||
    isExcessiveScribble;

  const allStrokesCovered =
    strokeCoverages.length > 0 &&
    strokeCoverages.every((c, idx) => c >= TRACE_STROKE_THRESHOLD && !strokeHasGap[idx]);

  const allEndpointsCovered =
    strokeStartTrulyCovered.every(Boolean) && strokeEndTrulyCovered.every(Boolean);

  const isComplete =
    continuousPoints.length >= 6 &&
    overallCoverage >= TRACE_PASS_THRESHOLD &&
    allStrokesCovered &&
    allEndpointsCovered &&
    !isOffPath;

  const effectiveRatio = Math.min(onPathRatio, alignedRatio);
  const precisionScale =
    effectiveRatio >= TRACE_MIN_PRECISION
      ? 1
      : Math.max(0.25, effectiveRatio / TRACE_MIN_PRECISION);
  const rawPct = Math.round(
    ((overallCoverage * precisionScale) / TRACE_PASS_THRESHOLD) * 100
  );
  const displayPercent = isComplete ? 100 : Math.min(96, rawPct);

  return {
    overallCoverage,
    strokeCoverages,
    strokeHasGap,
    onPathRatio,
    isOffPath,
    allStrokesCovered,
    allEndpointsCovered,
    isComplete,
    displayPercent,
  };
}

export interface DirectionMarker {
  x: number;
  y: number;
  angleDeg: number;
}

export function getStrokeDirectionMarkers(
  stroke: readonly TracePoint[],
  fractions: readonly number[] = [0.32, 0.68]
): DirectionMarker[] {
  if (stroke.length < 3) return [];
  return fractions.map((frac) => {
    const idx = Math.max(
      1,
      Math.min(stroke.length - 2, Math.round((stroke.length - 1) * frac))
    );
    const prev = stroke[idx - 1];
    const next = stroke[idx + 1];
    const angleDeg = (Math.atan2(next.y - prev.y, next.x - prev.x) * 180) / Math.PI;
    return {
      x: stroke[idx].x,
      y: stroke[idx].y,
      angleDeg,
    };
  });
}

export interface GhostAnimationFrame {
  cursor: TracePoint | null;
  activeStrokeIndex: number;
  completedStrokes: TracePoint[][];
  activeTrail: TracePoint[];
  phase: 'drawing' | 'lift' | 'pause';
  totalCycleMs: number;
}

const GHOST_MS_PER_STROKE = 1450;
const GHOST_LIFT_PAUSE_MS = 420;
const GHOST_END_PAUSE_MS = 950;

export function getGhostAnimationCycleMs(def: NumberTraceDefinition): number {
  const n = Math.max(1, def.strokes.length);
  return n * GHOST_MS_PER_STROKE + (n - 1) * GHOST_LIFT_PAUSE_MS + GHOST_END_PAUSE_MS;
}

export function sampleGhostAnimation(
  def: NumberTraceDefinition,
  elapsedMs: number
): GhostAnimationFrame {
  const totalCycleMs = getGhostAnimationCycleMs(def);
  const strokes = def.strokes;
  if (strokes.length === 0) {
    return {
      cursor: null,
      activeStrokeIndex: 0,
      completedStrokes: [],
      activeTrail: [],
      phase: 'pause',
      totalCycleMs,
    };
  }

  const tCycle = ((elapsedMs % totalCycleMs) + totalCycleMs) % totalCycleMs;
  const completedStrokes: TracePoint[][] = [];
  let cursorMs = 0;

  for (let i = 0; i < strokes.length; i++) {
    const st = strokes[i];
    const drawEnd = cursorMs + GHOST_MS_PER_STROKE;
    if (tCycle <= drawEnd && st.length > 0) {
      const progress = Math.max(0, Math.min(1, (tCycle - cursorMs) / GHOST_MS_PER_STROKE));
      const exactIdx = progress * (st.length - 1);
      const lo = Math.floor(exactIdx);
      const hi = Math.min(st.length - 1, lo + 1);
      const frac = exactIdx - lo;
      const interp: TracePoint = {
        x: Math.round((st[lo].x + (st[hi].x - st[lo].x) * frac) * 10) / 10,
        y: Math.round((st[lo].y + (st[hi].y - st[lo].y) * frac) * 10) / 10,
      };
      const activeTrail = [...st.slice(0, lo + 1), interp];
      return {
        cursor: interp,
        activeStrokeIndex: i,
        completedStrokes,
        activeTrail,
        phase: 'drawing',
        totalCycleMs,
      };
    }

    completedStrokes.push(st);
    cursorMs = drawEnd;

    if (i < strokes.length - 1) {
      const liftEnd = cursorMs + GHOST_LIFT_PAUSE_MS;
      if (tCycle <= liftEnd) {
        return {
          cursor: strokes[i + 1][0] ?? null,
          activeStrokeIndex: i + 1,
          completedStrokes,
          activeTrail: [],
          phase: 'lift',
          totalCycleMs,
        };
      }
      cursorMs = liftEnd;
    }
  }

  return {
    cursor: null,
    activeStrokeIndex: strokes.length - 1,
    completedStrokes,
    activeTrail: [],
    phase: 'pause',
    totalCycleMs,
  };
}
