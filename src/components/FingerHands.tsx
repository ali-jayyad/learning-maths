import React from 'react';

interface FingerHandsProps {
  /** Number of fingers raised (0..10), filled left-to-right across both hands */
  raisedCount: number;
  /** Allow toggling individual fingers by clicking/tapping */
  interactive?: boolean;
  /** Optional custom active mask length 10 */
  raisedMask?: boolean[];
  onToggleFinger?: (index: number) => void;
  size?: 'md' | 'lg';
  showNumbers?: boolean;
  /** Optional 0..9 finger index to bounce in place during voice hints */
  highlightedFingerIndex?: number | null;
}

interface FingerDef {
  index: number; // 0..9
  name: string;
  /** Base center X in 244x256 viewBox (left hand coordinates) */
  baseCx: number;
  /** Base Y where finger meets palm */
  baseY: number;
  /** Width of the chubby finger */
  width: number;
  /** Length when raised up */
  lengthUp: number;
  /** Angle in degrees when raised up (negative = tilts left, positive = tilts right) */
  rotateUp: number;
  /** Position of the folded knuckle pad in front of the palm */
  curlCx: number;
  curlCy: number;
  curlWidth: number;
  curlHeight: number;
  curlRotate: number;
  /** Percentage-based non-overlapping HTML button hit zone over the 244x256 box */
  hitLeft: number;
  hitTop: number;
  hitWidth: number;
  hitHeight: number;
  isThumb?: boolean;
}

const VIEW_W = 244;
const VIEW_H = 256;

// Left hand coordinates (index 0 = pinky -> index 4 = thumb).
// Fanned out generously so every finger has comfortable spacing to tap.
// Right hand mirrors cleanly around x = VIEW_W / 2 (122).
const LEFT_FINGERS_BASE: FingerDef[] = [
  {
    index: 0,
    name: 'pinky',
    baseCx: 48,
    baseY: 144,
    width: 28,
    lengthUp: 62,
    rotateUp: -16,
    curlCx: 46,
    curlCy: 146,
    curlWidth: 28,
    curlHeight: 35,
    curlRotate: -7,
    hitLeft: 0,
    hitTop: 18,
    hitWidth: 20,
    hitHeight: 58,
  },
  {
    index: 1,
    name: 'ring finger',
    baseCx: 82,
    baseY: 132,
    width: 30,
    lengthUp: 82,
    rotateUp: -6,
    curlCx: 81,
    curlCy: 142,
    curlWidth: 30,
    curlHeight: 39,
    curlRotate: -2,
    hitLeft: 20,
    hitTop: 5,
    hitWidth: 19,
    hitHeight: 68,
  },
  {
    index: 2,
    name: 'middle finger',
    baseCx: 117,
    baseY: 130,
    width: 31,
    lengthUp: 90,
    rotateUp: 2,
    curlCx: 116,
    curlCy: 141,
    curlWidth: 31,
    curlHeight: 41,
    curlRotate: 1,
    hitLeft: 39,
    hitTop: 1,
    hitWidth: 18,
    hitHeight: 72,
  },
  {
    index: 3,
    name: 'index finger',
    baseCx: 151,
    baseY: 134,
    width: 30,
    lengthUp: 82,
    rotateUp: 11,
    curlCx: 149,
    curlCy: 144,
    curlWidth: 30,
    curlHeight: 39,
    curlRotate: 5,
    hitLeft: 57,
    hitTop: 6,
    hitWidth: 17,
    hitHeight: 68,
  },
  {
    index: 4,
    name: 'thumb',
    baseCx: 164,
    baseY: 168,
    width: 32,
    lengthUp: 62,
    rotateUp: 42,
    curlCx: 168,
    curlCy: 166,
    curlWidth: 36,
    curlHeight: 29,
    curlRotate: 18,
    hitLeft: 74,
    hitTop: 28,
    hitWidth: 26,
    hitHeight: 52,
    isThumb: true,
  },
];

function getHandFingers(side: 'left' | 'right'): FingerDef[] {
  if (side === 'left') return LEFT_FINGERS_BASE;
  return LEFT_FINGERS_BASE.slice()
    .reverse()
    .map((f, i) => ({
      ...f,
      index: 5 + i,
      baseCx: VIEW_W - f.baseCx,
      rotateUp: -f.rotateUp,
      curlCx: VIEW_W - f.curlCx,
      curlRotate: -f.curlRotate,
      hitLeft: 100 - (f.hitLeft + f.hitWidth),
    }));
}

const LEFT_FINGERS = getHandFingers('left');
const RIGHT_FINGERS = getHandFingers('right');

function HandSvg({
  side,
  fingers,
  mask,
  interactive,
  onToggleFinger,
  showNumbers,
  highlightedFingerIndex = null,
}: {
  side: 'left' | 'right';
  fingers: FingerDef[];
  mask: boolean[];
  interactive: boolean;
  onToggleFinger?: (index: number) => void;
  showNumbers: boolean;
  highlightedFingerIndex?: number | null;
}) {
  const palmFill = '#FFE2C2';
  const palmShade = '#F7CA9E';
  const outline = '#7D4A2A';
  const sleeveFill = side === 'left' ? '#38BDF8' : '#F472B6';
  const sleeveShade = side === 'left' ? '#0284C7' : '#DB2777';
  const badgeFill = '#FBBF24';

  const countUpTo = (idx: number) =>
    mask.slice(0, idx + 1).filter(Boolean).length;

  const computeBubblePos = (f: FingerDef) => {
    const rad = (f.rotateUp * Math.PI) / 180;
    const dist = f.lengthUp + 19;
    return {
      x: f.baseCx + Math.sin(rad) * dist,
      y: f.baseY - Math.cos(rad) * dist,
    };
  };

  return (
    <div
      className="relative w-full select-none touch-manipulation"
      role="group"
      aria-label={side === 'left' ? 'Left hand' : 'Right hand'}
    >
      <svg
        viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
        className="w-full h-auto block overflow-visible pointer-events-none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`palm-grad-${side}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFEBD4" />
            <stop offset="100%" stopColor={palmShade} />
          </linearGradient>
        </defs>

        {/* Wrist & cozy storybook sleeve */}
        <g>
          <rect
            x={side === 'left' ? 54 : 74}
            y="192"
            width="116"
            height="54"
            rx="22"
            fill={sleeveFill}
            stroke={outline}
            strokeWidth="4.5"
          />
          <rect
            x={side === 'left' ? 60 : 80}
            y="198"
            width="104"
            height="16"
            rx="8"
            fill="#FFFDF8"
            stroke={outline}
            strokeWidth="3"
          />
          <rect
            x={side === 'left' ? 62 : 82}
            y="230"
            width="100"
            height="10"
            rx="5"
            fill={sleeveShade}
            opacity="0.35"
          />
          {/* Cute button on sleeve */}
          <circle
            cx={side === 'left' ? 112 : 132}
            cy="225"
            r="6"
            fill="#FEF08A"
            stroke={outline}
            strokeWidth="2.5"
          />
        </g>

        {/* Layer 1: Raised ("UP") fingers OR dashed ghost trace of folded fingers */}
        {fingers.map((f) => {
          const isUp = mask[f.index];
          const x = f.baseCx - f.width / 2;
          const y = f.baseY - f.lengthUp;

          if (!isUp) {
            if (!interactive) return null;
            return (
              <g
                key={`ghost-${f.index}`}
                transform={`rotate(${f.rotateUp} ${f.baseCx} ${f.baseY})`}
              >
                {/* Ghost open-finger silhouette with dashed outline inviting taps */}
                <rect
                  x={x}
                  y={y}
                  width={f.width}
                  height={f.lengthUp + 10}
                  rx={f.width / 2}
                  fill="#E0F2FE"
                  fillOpacity="0.42"
                  stroke="#38BDF8"
                  strokeWidth="3"
                  strokeDasharray="6 5"
                  strokeLinecap="round"
                />
                {/* Soft dashed nail hint at the ghost tip */}
                <ellipse
                  cx={f.baseCx}
                  cy={y + 12}
                  rx={f.width * 0.27}
                  ry="6"
                  fill="none"
                  stroke="#7DD3FC"
                  strokeWidth="1.8"
                  strokeDasharray="3 3"
                />
              </g>
            );
          }

          const isHighlighted = highlightedFingerIndex === f.index;
          return (
            <g
              key={`up-${f.index}`}
              transform={`rotate(${f.rotateUp} ${f.baseCx} ${f.baseY})`}
              style={{
                transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              <g
                data-testid={`finger-up-${f.index}`}
                data-highlighted={isHighlighted ? 'true' : 'false'}
                style={{ transformOrigin: `${f.baseCx}px ${f.baseY}px` }}
                className={isHighlighted ? 'anim-finger-bounce' : ''}
              >
                {/* Soft outer sunny glow for raised finger clarity */}
                <rect
                  x={x - 3}
                  y={y - 3}
                  width={f.width + 6}
                  height={f.lengthUp + 12}
                  rx={(f.width + 6) / 2}
                  fill={isHighlighted ? '#F59E0B' : '#FDE047'}
                  opacity={isHighlighted ? '0.72' : '0.4'}
                />
              {/* Main chubby finger */}
              <rect
                x={x}
                y={y}
                width={f.width}
                height={f.lengthUp + 10}
                rx={f.width / 2}
                fill={palmFill}
                stroke="#D97706"
                strokeWidth="4.2"
              />
              {/* Inner highlight stripe */}
              <rect
                x={x + 5}
                y={y + 20}
                width={f.width * 0.24}
                height={Math.max(12, f.lengthUp - 30)}
                rx="4"
                fill="#FFFFFF"
                opacity="0.42"
              />
              {/* Cute rounded fingernail */}
              <ellipse
                cx={f.baseCx}
                cy={y + 12}
                rx={f.width * 0.29}
                ry="6.5"
                fill="#FFF8F0"
                stroke="#E4B58D"
                strokeWidth="1.8"
              />
              {/* Tiny knuckle smile line */}
              <path
                d={`M ${f.baseCx - 6} ${y + f.lengthUp * 0.56} Q ${f.baseCx} ${y + f.lengthUp * 0.56 + 3} ${f.baseCx + 6} ${y + f.lengthUp * 0.56}`}
                fill="none"
                stroke="#D99B6B"
                strokeWidth="2"
                strokeLinecap="round"
                opacity="0.6"
              />
              </g>
            </g>
          );
        })}

        {/* Layer 2: Chubby friendly palm */}
        <g>
          <path
            d={
              side === 'left'
                ? 'M34 158 C30 124 58 120 100 120 C142 120 172 124 174 158 C176 192 156 208 114 208 C66 208 38 192 34 158 Z'
                : 'M70 158 C72 124 102 120 144 120 C186 120 214 124 210 158 C206 192 178 208 130 208 C88 208 68 192 70 158 Z'
            }
            fill={`url(#palm-grad-${side})`}
            stroke={outline}
            strokeWidth="4.5"
          />
          {/* Subtle rosy storybook cheeks on the palm */}
          <ellipse
            cx={side === 'left' ? 76 : 114}
            cy="182"
            rx="10"
            ry="5.5"
            fill="#F9A8D4"
            opacity="0.45"
          />
          <ellipse
            cx={side === 'left' ? 132 : 170}
            cy="182"
            rx="10"
            ry="5.5"
            fill="#F9A8D4"
            opacity="0.45"
          />
          {/* Gentle smiling palm crease */}
          <path
            d={
              side === 'left'
                ? 'M92 183 Q104 191 116 183'
                : 'M129 183 Q141 191 153 183'
            }
            fill="none"
            stroke="#B97B50"
            strokeWidth="2.8"
            strokeLinecap="round"
            opacity="0.65"
          />
        </g>

        {/* Layer 3: Folded ("DOWN") fingers curled clearly IN FRONT of the palm (no + icon) */}
        {fingers.map((f) => {
          const isUp = mask[f.index];
          if (isUp) return null;
          const x = f.curlCx - f.curlWidth / 2;
          const y = f.curlCy - f.curlHeight / 2;
          return (
            <g
              key={`down-${f.index}`}
              transform={`rotate(${f.curlRotate} ${f.curlCx} ${f.curlCy})`}
              style={{
                transition: 'transform 200ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              {/* Soft shadow beneath folded finger */}
              <rect
                x={x}
                y={y + 3}
                width={f.curlWidth}
                height={f.curlHeight}
                rx={f.curlWidth / 2}
                fill="#B97B50"
                opacity="0.22"
              />
              {/* Plump folded finger pad */}
              <rect
                x={x}
                y={y}
                width={f.curlWidth}
                height={f.curlHeight}
                rx={f.curlWidth / 2}
                fill="#F0C59B"
                stroke={outline}
                strokeWidth="3.8"
              />
              {/* Soft top knuckle highlight */}
              <rect
                x={x + 6}
                y={y + 5}
                width={f.curlWidth - 12}
                height="5"
                rx="2.5"
                fill="#FFF8F0"
                opacity="0.45"
              />
              {/* Little curled tip nail crease */}
              <ellipse
                cx={f.curlCx}
                cy={y + f.curlHeight - 10}
                rx={f.curlWidth * 0.25}
                ry="4.2"
                fill="#FCE7D2"
                stroke="#D49A6A"
                strokeWidth="1.4"
                opacity="0.88"
              />
            </g>
          );
        })}

        {/* Layer 4: Sunny number badges cleanly above each raised finger */}
        {showNumbers &&
          fingers.map((f) => {
            const isUp = mask[f.index];
            if (!isUp) return null;
            const pos = computeBubblePos(f);
            const ord = countUpTo(f.index);
            const isHighlighted = highlightedFingerIndex === f.index;
            return (
              <g key={`badge-${f.index}`} transform={`translate(${pos.x}, ${pos.y})`}>
                <g
                  style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
                  className={isHighlighted ? 'anim-hint-bounce' : ''}
                >
                  <circle
                    r={isHighlighted ? '17.5' : '14.5'}
                    fill={isHighlighted ? '#F59E0B' : badgeFill}
                    stroke="#FFFFFF"
                    strokeWidth="3.2"
                  />
                  <text
                    y="5.5"
                    textAnchor="middle"
                    fontSize={isHighlighted ? '17' : '15'}
                    fontWeight="800"
                    fill="#451A03"
                    style={{ fontFamily: 'Fredoka, sans-serif' }}
                  >
                    {ord}
                  </text>
                </g>
              </g>
            );
          })}
      </svg>

      {/* Real non-overlapping HTML <button> tap lanes spanning both the ghost/raised finger and curled pad */}
      {interactive &&
        fingers.map((f) => {
          const isUp = mask[f.index];
          return (
            <button
              key={`btn-${f.index}`}
              type="button"
              data-testid={`finger-btn-${f.index}`}
              aria-pressed={isUp}
              aria-label={`${side === 'left' ? 'Left' : 'Right'} ${f.name}, ${isUp ? 'up — tap to fold down' : 'down — tap to raise up'}`}
              onClick={() => onToggleFinger?.(f.index)}
              style={{
                left: `${f.hitLeft}%`,
                top: `${f.hitTop}%`,
                width: `${f.hitWidth}%`,
                height: `${f.hitHeight}%`,
              }}
              className="absolute z-10 rounded-full cursor-pointer touch-manipulation bg-transparent hover:bg-[#38BDF8]/12 active:bg-[#FBBF24]/25 focus-visible:outline-3 focus-visible:outline-[#0284C7] focus-visible:outline-offset-[-2px] transition-colors"
            />
          );
        })}
    </div>
  );
}

export function FingerHands({
  raisedCount,
  raisedMask,
  interactive = false,
  onToggleFinger,
  size = 'lg',
  showNumbers = true,
  highlightedFingerIndex = null,
}: FingerHandsProps) {
  const mask: boolean[] =
    raisedMask && raisedMask.length === 10
      ? raisedMask
      : Array.from({ length: 10 }, (_, i) => i < raisedCount);

  return (
    <div
      data-testid="finger-hands"
      data-highlighted-finger={highlightedFingerIndex ?? 'none'}
      className={`flex items-end justify-center gap-0 sm:gap-8 mx-auto w-full ${
        size === 'md' ? 'max-w-[500px]' : 'max-w-[780px]'
      }`}
    >
      <div className={size === 'md' ? 'w-1/2 max-w-[235px]' : 'w-1/2 max-w-[355px]'}>
        <HandSvg
          side="left"
          fingers={LEFT_FINGERS}
          mask={mask}
          interactive={interactive}
          onToggleFinger={onToggleFinger}
          showNumbers={showNumbers}
          highlightedFingerIndex={highlightedFingerIndex}
        />
      </div>
      <div className={size === 'md' ? 'w-1/2 max-w-[235px]' : 'w-1/2 max-w-[355px]'}>
        <HandSvg
          side="right"
          fingers={RIGHT_FINGERS}
          mask={mask}
          interactive={interactive}
          onToggleFinger={onToggleFinger}
          showNumbers={showNumbers}
          highlightedFingerIndex={highlightedFingerIndex}
        />
      </div>
    </div>
  );
}
