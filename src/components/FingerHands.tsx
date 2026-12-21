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
  label: string;
  x: number;
  yUp: number;
  heightUp: number;
  width: number;
  rotate: number;
  isThumb?: boolean;
}

// Left hand (indices 0..4, pinkie -> thumb) and right hand (5..9, thumb -> pinkie)
const LEFT_FINGERS: FingerDef[] = [
  { index: 0, label: '1', x: 30, yUp: 62, heightUp: 56, width: 22, rotate: -10 },
  { index: 1, label: '2', x: 54, yUp: 34, heightUp: 80, width: 23, rotate: -4 },
  { index: 2, label: '3', x: 80, yUp: 24, heightUp: 90, width: 23, rotate: 0 },
  { index: 3, label: '4', x: 105, yUp: 38, heightUp: 76, width: 23, rotate: 5 },
  { index: 4, label: '5', x: 118, yUp: 84, heightUp: 56, width: 25, rotate: 42, isThumb: true },
];

const RIGHT_FINGERS: FingerDef[] = [
  { index: 5, label: '6', x: 41, yUp: 84, heightUp: 56, width: 25, rotate: -42, isThumb: true },
  { index: 6, label: '7', x: 56, yUp: 38, heightUp: 76, width: 23, rotate: -5 },
  { index: 7, label: '8', x: 81, yUp: 24, heightUp: 90, width: 23, rotate: 0 },
  { index: 8, label: '9', x: 107, yUp: 34, heightUp: 80, width: 23, rotate: 4 },
  { index: 9, label: '10', x: 132, yUp: 62, heightUp: 56, width: 22, rotate: 10 },
];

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
  const palmColor = '#FDE2C4';
  const outlineColor = '#8C5835';
  const activeColor = '#FBBF24';

  const countBefore = (idx: number) =>
    mask.slice(0, idx + 1).filter(Boolean).length;

  return (
    <svg
      viewBox="0 0 184 205"
      className="w-full h-auto max-w-[230px] overflow-visible select-none"
      role="group"
      aria-label={side === 'left' ? 'Left hand' : 'Right hand'}
    >
      {/* Wrist */}
      <rect
        x={side === 'left' ? 46 : 44}
        y="150"
        width="88"
        height="48"
        rx="20"
        fill={side === 'left' ? '#38BDF8' : '#F472B6'}
        stroke={outlineColor}
        strokeWidth="4"
      />
      <rect
        x={side === 'left' ? 52 : 50}
        y="154"
        width="76"
        height="12"
        rx="6"
        fill="#FFFFFF"
        opacity="0.35"
      />

      {/* Fingers */}
      {fingers.map((f) => {
        const isUp = mask[f.index];
        const ord = countBefore(f.index);
        const h = isUp ? f.heightUp : 30;
        const y = isUp ? f.yUp : f.yUp + (f.heightUp - 26);
        const cx = f.x + f.width / 2;
        const cy = y + h;

        return (
          <g
            key={f.index}
            transform={`rotate(${isUp ? f.rotate : f.rotate * 0.4} ${cx} ${cy})`}
            style={{
              cursor: interactive ? 'pointer' : 'default',
              transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
            onClick={() => interactive && onToggleFinger?.(f.index)}
            role={interactive ? 'button' : undefined}
            tabIndex={interactive ? 0 : undefined}
            aria-label={
              interactive
                ? `${side} finger ${f.index + 1}, ${isUp ? 'up' : 'down'}`
                : undefined
            }
            onKeyDown={(e) => {
              if (interactive && (e.key === 'Enter' || e.key === ' ')) {
                e.preventDefault();
                onToggleFinger?.(f.index);
              }
            }}
          >
            {/* Finger capsule */}
            <rect
              x={f.x}
              y={y}
              width={f.width}
              height={h}
              rx={f.width / 2}
              fill={isUp ? palmColor : '#EED1B2'}
              stroke={isUp ? '#D97706' : outlineColor}
              strokeWidth={isUp ? '4' : '3.5'}
              style={{
                transition: 'all 220ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            />
            {/* Fingernail */}
            {isUp && (
              <ellipse
                cx={cx}
                cy={y + 11}
                rx={f.width * 0.28}
                ry="5.5"
                fill="#FFF7ED"
                stroke="#E5B995"
                strokeWidth="1.5"
              />
            )}
            {/* Glowing number bubble above raised finger */}
            {isUp && showNumbers && (
              <g>
                <circle
                  cx={cx}
                  cy={y - 16}
                  r="14"
                  fill={activeColor}
                  stroke="#FFFFFF"
                  strokeWidth="3"
                />
                <text
                  x={cx}
                  y={y - 11}
                  textAnchor="middle"
                  fontSize="14"
                  fontWeight="800"
                  fill="#451A03"
                  style={{ fontFamily: 'Fredoka, sans-serif' }}
                >
                  {ord}
                </text>
              </g>
            )}
          </g>
        );
      })}

      {/* Palm */}
      <path
        d={
          side === 'left'
            ? 'M28 118 C28 96 48 92 78 92 C110 92 128 96 130 120 C132 146 118 164 88 164 C52 164 28 150 28 118 Z'
            : 'M54 120 C56 96 74 92 106 92 C136 92 156 96 156 118 C156 150 132 164 96 164 C66 164 52 146 54 120 Z'
        }
        fill={palmColor}
        stroke={outlineColor}
        strokeWidth="4"
      />
      {/* Friendly rosy palm line */}
      <path
        d={
          side === 'left'
            ? 'M52 134 Q78 144 106 132'
            : 'M78 132 Q106 144 132 134'
        }
        fill="none"
        stroke="#D49A6A"
        strokeWidth="3"
        strokeLinecap="round"
        opacity="0.6"
      />
    </svg>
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
      className={`flex items-end justify-center gap-4 sm:gap-10 ${
        size === 'md' ? 'max-w-[360px] mx-auto' : 'max-w-[540px] mx-auto'
      }`}
    >
      <div className={size === 'md' ? 'w-1/2 max-w-[160px]' : 'w-1/2 max-w-[230px]'}>
        <HandSvg
          side="left"
          fingers={LEFT_FINGERS}
          mask={mask}
          interactive={interactive}
          onToggleFinger={onToggleFinger}
          showNumbers={showNumbers}
        />
      </div>
      <div className={size === 'md' ? 'w-1/2 max-w-[160px]' : 'w-1/2 max-w-[230px]'}>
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
