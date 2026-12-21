import React from 'react';
import { ShapeKind, SHAPES_CATALOG } from '../game/catalog';

export function ShapeCharacterSvg({
  kind,
  className = 'w-24 h-24',
  showFace = true,
}: {
  kind: ShapeKind;
  className?: string;
  showFace?: boolean;
}) {
  const def = SHAPES_CATALOG.find((s) => s.kind === kind) ?? SHAPES_CATALOG[0];

  const renderBody = () => {
    switch (kind) {
      case 'circle':
        return (
          <circle
            cx="50"
            cy="50"
            r="38"
            fill={def.colorHex}
            stroke={def.strokeHex}
            strokeWidth="4.5"
          />
        );
      case 'square':
        return (
          <rect
            x="14"
            y="14"
            width="72"
            height="72"
            rx="12"
            fill={def.colorHex}
            stroke={def.strokeHex}
            strokeWidth="4.5"
          />
        );
      case 'triangle':
        return (
          <path
            d="M50 10 L89 82 Q91 86 85 86 L15 86 Q9 86 11 82 Z"
            fill={def.colorHex}
            stroke={def.strokeHex}
            strokeWidth="4.5"
            strokeLinejoin="round"
          />
        );
      case 'star':
        return (
          <path
            d="M50 8 L61.8 33 L89 36.8 L69.2 55.8 L74 82.8 L50 70 L26 82.8 L30.8 55.8 L11 36.8 L38.2 33 Z"
            fill={def.colorHex}
            stroke={def.strokeHex}
            strokeWidth="4.5"
            strokeLinejoin="round"
          />
        );
      case 'heart':
        return (
          <path
            d="M50 84 C20 64 10 46 10 31 C10 17 21 10 32 10 C40 10 46 15 50 22 C54 15 60 10 68 10 C79 10 90 17 90 31 C90 46 80 64 50 84 Z"
            fill={def.colorHex}
            stroke={def.strokeHex}
            strokeWidth="4.5"
            strokeLinejoin="round"
          />
        );
      case 'diamond':
        return (
          <path
            d="M50 7 L89 50 L50 93 L11 50 Z"
            fill={def.colorHex}
            stroke={def.strokeHex}
            strokeWidth="4.5"
            strokeLinejoin="round"
          />
        );
      case 'oval':
        return (
          <ellipse
            cx="50"
            cy="50"
            rx="42"
            ry="29"
            fill={def.colorHex}
            stroke={def.strokeHex}
            strokeWidth="4.5"
          />
        );
      case 'rectangle':
      default:
        return (
          <rect
            x="8"
            y="24"
            width="84"
            height="52"
            rx="10"
            fill={def.colorHex}
            stroke={def.strokeHex}
            strokeWidth="4.5"
          />
        );
    }
  };

  const faceY = kind === 'triangle' ? 60 : kind === 'heart' ? 42 : 50;

  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      {renderBody()}
      {showFace && (
        <g>
          {/* Cute rosy cheeks */}
          <ellipse cx="32" cy={faceY + 6} rx="6" ry="3.5" fill="#FFFFFF" opacity="0.4" />
          <ellipse cx="68" cy={faceY + 6} rx="6" ry="3.5" fill="#FFFFFF" opacity="0.4" />
          {/* Sparkling eyes */}
          <circle cx="38" cy={faceY - 3} r="5.2" fill="#2B1B12" />
          <circle cx="36.5" cy={faceY - 5} r="2" fill="#FFFFFF" />
          <circle cx="62" cy={faceY - 3} r="5.2" fill="#2B1B12" />
          <circle cx="60.5" cy={faceY - 5} r="2" fill="#FFFFFF" />
          {/* Cheerful smile */}
          <path
            d={`M41 ${faceY + 6} Q50 ${faceY + 14} 59 ${faceY + 6}`}
            fill="none"
            stroke="#2B1B12"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
        </g>
      )}
    </svg>
  );
}
