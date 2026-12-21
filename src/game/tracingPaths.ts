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
        { x: 34, y: 48 },
      ]),
      sampleArc(48, 64, 19, 19, 235, 505, 14),
    ],
    hint: 'Go left across the top, drop down, then make a big round belly!',
  },
  6: {
    digit: 6,
    strokes: [
      [
        ...sampleArc(54, 48, 22, 30, 300, 180, 12),
        ...sampleArc(50, 65, 19, 18, 180, 540, 16).slice(1),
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
        ...sampleArc(50, 66, 19, 17, 270, 90, 10).slice(1),
        ...sampleArc(50, 66, 19, 17, 90, 270, 10).slice(1),
        ...sampleArc(50, 34, 16, 15, 90, 270, 10).slice(1),
      ],
    ],
    hint: 'Make a wiggly S down, then loop right back up to the top star!',
  },
  9: {
    digit: 9,
    strokes: [
      [
        ...sampleArc(49, 36, 18, 18, 355, -5, 14),
        ...sampleSegment({ x: 67, y: 36 }, { x: 67, y: 84 }, 10).slice(1),
      ],
    ],
    hint: 'Draw a round circle on top, then a straight tail right down!',
  },
  10: {
    digit: 10,
    strokes: [
      sampleSegment({ x: 26, y: 20 }, { x: 26, y: 82 }, 10),
      sampleArc(62, 51, 20, 30, 270, 630, 18),
    ],
    hint: 'First draw a tall 1, then trace a big happy oval 0 next to it!',
  },
};

export const TRACE_PASS_THRESHOLD = 0.72;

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

export function computeTraceCoverage(
  targetPoints: readonly TracePoint[],
  drawnPoints: readonly TracePoint[],
  tolerance = 11.5
): number {
  if (targetPoints.length === 0) return 1;
  if (drawnPoints.length === 0) return 0;
  const tolSq = tolerance * tolerance;
  let covered = 0;
  for (const tp of targetPoints) {
    let hit = false;
    for (const dp of drawnPoints) {
      const dx = tp.x - dp.x;
      const dy = tp.y - dp.y;
      if (dx * dx + dy * dy <= tolSq) {
        hit = true;
        break;
      }
    }
    if (hit) covered += 1;
  }
  return covered / targetPoints.length;
}
