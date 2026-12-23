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
}

interface FingerDef {
  index: number; // 0..9
  name: string;
  /** Base center X in 220x240 viewBox (left hand coordinates) */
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
  /** Percentage-based non-overlapping HTML button hit zone over the 220x240 box */
  hitLeft: number;
  hitTop: number;
  hitWidth: number;
  hitHeight: number;
  isThumb?: boolean;
}

const VIEW_W = 220;
const VIEW_H = 240;

// Left hand coordinates (index 0 = pinky -> index 4 = thumb).
// Right hand mirrors cleanly around x = VIEW_W / 2 (110).
const LEFT_FINGERS_BASE: FingerDef[] = [
  {
    index: 0,
    name: 'pinky',
    baseCx: 44,
    baseY: 128,
    width: 27,
    lengthUp: 62,
    rotateUp: -12,
    curlCx: 44,
    curlCy: 132,
    curlWidth: 27,
    curlHeight: 34,
    curlRotate: -6,
    hitLeft: 1,
    hitTop: 12,
    hitWidth: 21,
    hitHeight: 62,
  },
  {
    index: 1,
    name: 'ring finger',
    baseCx: 74,
    baseY: 120,
    width: 29,
    lengthUp: 80,
    rotateUp: -5,
    curlCx: 75,
    curlCy: 128,
    curlWidth: 29,
    curlHeight: 38,
    curlRotate: -2,
    hitLeft: 22,
    hitTop: 2,
    hitWidth: 17,
    hitHeight: 70,
  },
  {
    index: 2,
    name: 'middle finger',
    baseCx: 106,
    baseY: 118,
    width: 30,
    lengthUp: 90,
    rotateUp: 1,
    curlCx: 106,
    curlCy: 127,
    curlWidth: 30,
    curlHeight: 40,
    curlRotate: 1,
    hitLeft: 39,
    hitTop: 0,
    hitWidth: 18,
    hitHeight: 72,
  },
  {
    index: 3,
    name: 'index finger',
    baseCx: 137,
    baseY: 122,
    width: 29,
    lengthUp: 80,
    rotateUp: 7,
    curlCx: 136,
    curlCy: 129,
    curlWidth: 29,
    curlHeight: 38,
    curlRotate: 4,
    hitLeft: 57,
    hitTop: 4,
    hitWidth: 18,
    hitHeight: 68,
  },
  {
    index: 4,
    name: 'thumb',
    baseCx: 150,
    baseY: 158,
    width: 31,
    lengthUp: 62,
    rotateUp: 42,
    curlCx: 152,
    curlCy: 152,
    curlWidth: 36,
    curlHeight: 29,
    curlRotate: 18,
    hitLeft: 75,
    hitTop: 26,
    hitWidth: 24,
    hitHeight: 54,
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
}: {
  side: 'left' | 'right';
  fingers: FingerDef[];
  mask: boolean[];
  interactive: boolean;
  onToggleFinger?: (index: number) => void;
  showNumbers: boolean;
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
            x={side === 'left' ? 50 : 62}
            y="176"
            width="108"
            height="54"
            rx="22"
            fill={sleeveFill}
            stroke={outline}
            strokeWidth="4.5"
          />
          <rect
            x={side === 'left' ? 56 : 68}
            y="182"
            width="96"
            height="16"
            rx="8"
            fill="#FFFDF8"
            stroke={outline}
            strokeWidth="3"
          />
          <rect
            x={side === 'left' ? 58 : 70}
            y="214"
            width="92"
            height="10"
            rx="5"
            fill={sleeveShade}
            opacity="0.35"
          />
          {/* Cute button on sleeve */}
          <circle
            cx={side === 'left' ? 104 : 116}
            cy="209"
            r="6"
            fill="#FEF08A"
            stroke={outline}
            strokeWidth="2.5"
          />
        </g>

        {/* Layer 1: Raised ("UP") fingers attached behind the palm */}
        {fingers.map((f) => {
          const isUp = mask[f.index];
          if (!isUp) return null;
          const x = f.baseCx - f.width / 2;
          const y = f.baseY - f.lengthUp;
          return (
            <g
              key={`up-${f.index}`}
              transform={`rotate(${f.rotateUp} ${f.baseCx} ${f.baseY})`}
              style={{
                transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              {/* Soft outer sunny glow for raised finger clarity */}
              <rect
                x={x - 3}
                y={y - 3}
                width={f.width + 6}
                height={f.lengthUp + 12}
                rx={(f.width + 6) / 2}
                fill="#FDE047"
                opacity="0.4"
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
          );
        })}

        {/* Layer 2: Chubby friendly palm */}
        <g>
          <path
            d={
              side === 'left'
                ? 'M30 144 C26 112 52 108 90 108 C128 108 156 112 158 144 C160 176 142 192 104 192 C60 192 34 176 30 144 Z'
                : 'M62 144 C64 112 92 108 130 108 C168 108 194 112 190 144 C186 176 160 192 116 192 C78 192 60 176 62 144 Z'
            }
            fill={`url(#palm-grad-${side})`}
            stroke={outline}
            strokeWidth="4.5"
          />
          {/* Subtle rosy storybook cheeks on the palm */}
          <ellipse
            cx={side === 'left' ? 68 : 102}
            cy="166"
            rx="9"
            ry="5"
            fill="#F9A8D4"
            opacity="0.45"
          />
          <ellipse
            cx={side === 'left' ? 120 : 154}
            cy="166"
            rx="9"
            ry="5"
            fill="#F9A8D4"
            opacity="0.45"
          />
          {/* Gentle smiling palm crease */}
          <path
            d={
              side === 'left'
                ? 'M82 167 Q94 175 106 167'
                : 'M116 167 Q128 175 140 167'
            }
            fill="none"
            stroke="#B97B50"
            strokeWidth="2.8"
            strokeLinecap="round"
            opacity="0.65"
          />
        </g>

        {/* Layer 3: Folded ("DOWN") fingers curled clearly IN FRONT of the palm so kids can see & tap them! */}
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
                stroke={interactive ? '#9A5B2E' : outline}
                strokeWidth="3.8"
              />
              {/* Little curled tip crease */}
              <ellipse
                cx={f.curlCx}
                cy={y + f.curlHeight - 10}
                rx={f.curlWidth * 0.25}
                ry="4.2"
                fill="#FCE7D2"
                stroke="#D49A6A"
                strokeWidth="1.4"
                opacity="0.85"
              />
              {/* Subtle inviting tap dot when interactive so kids know to tap to open! */}
              {interactive && (
                <g transform={`translate(${f.curlCx}, ${y + 12})`}>
                  <circle r="7.5" fill="#FFFDF8" opacity="0.88" stroke="#9A5B2E" strokeWidth="1.8" />
                  <path
                    d="M 0 -3.4 L 0 3.4 M -3.4 0 L 3.4 0"
                    stroke="#0284C7"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  />
                </g>
              )}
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
            return (
              <g key={`badge-${f.index}`} transform={`translate(${pos.x}, ${pos.y})`}>
                <circle
                  r="14.5"
                  fill={badgeFill}
                  stroke="#FFFFFF"
                  strokeWidth="3.2"
                />
                <text
                  y="5.5"
                  textAnchor="middle"
                  fontSize="15"
                  fontWeight="800"
                  fill="#451A03"
                  style={{ fontFamily: 'Fredoka, sans-serif' }}
                >
                  {ord}
                </text>
              </g>
            );
          })}
      </svg>

      {/* Real non-overlapping HTML <button> tap lanes over every finger for instant mobile response */}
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
              className="absolute z-10 rounded-full cursor-pointer touch-manipulation bg-transparent hover:bg-[#FDE047]/18 active:bg-[#FBBF24]/30 focus-visible:outline-3 focus-visible:outline-[#0284C7] focus-visible:outline-offset-[-2px] transition-colors"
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
}: FingerHandsProps) {
  const mask: boolean[] =
    raisedMask && raisedMask.length === 10
      ? raisedMask
      : Array.from({ length: 10 }, (_, i) => i < raisedCount);

  return (
    <div
      className={`flex items-end justify-center gap-0.5 sm:gap-10 mx-auto ${
        size === 'md' ? 'max-w-[440px]' : 'max-w-[660px]'
      }`}
    >
      <div className={size === 'md' ? 'w-1/2 max-w-[205px]' : 'w-1/2 max-w-[300px]'}>
        <HandSvg
          side="left"
          fingers={LEFT_FINGERS}
          mask={mask}
          interactive={interactive}
          onToggleFinger={onToggleFinger}
          showNumbers={showNumbers}
        />
      </div>
      <div className={size === 'md' ? 'w-1/2 max-w-[205px]' : 'w-1/2 max-w-[300px]'}>
        <HandSvg
          side="right"
          fingers={RIGHT_FINGERS}
          mask={mask}
          interactive={interactive}
          onToggleFinger={onToggleFinger}
          showNumbers={showNumbers}
        />
      </div>
    </div>
  );
}
