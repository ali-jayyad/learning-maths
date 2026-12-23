import React from 'react';
import { ItemKind, NatureStickerIcon, StickerItem } from '../game/catalog';

interface IconProps {
  className?: string;
}

export function CollectibleItemSvg({
  kind,
  className = 'w-14 h-14',
}: {
  kind: ItemKind;
  className?: string;
}) {
  switch (kind) {
    case 'apple':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path
            d="M32 16 C32 10 38 7 40 7"
            fill="none"
            stroke="#6B4423"
            strokeWidth="4.5"
            strokeLinecap="round"
          />
          <path
            d="M34 15 C40 7 50 9 48 16 C45 21 38 20 34 15Z"
            fill="#4ADE80"
            stroke="#166534"
            strokeWidth="2.5"
          />
          <path
            d="M32 19 C23 14 11 21 12 36 C13 49 23 57 30 55 C31.5 54.5 32.5 54.5 34 55 C41 57 51 49 52 36 C53 21 41 14 32 19Z"
            fill="#EF4444"
            stroke="#991B1B"
            strokeWidth="3"
          />
          <ellipse
            cx="23"
            cy="28"
            rx="4.5"
            ry="7.5"
            transform="rotate(-22 23 28)"
            fill="#FCA5A5"
            opacity="0.75"
          />
          <circle cx="26" cy="22" r="2" fill="#FFFFFF" opacity="0.8" />
        </svg>
      );
    case 'carrot':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path
            d="M32 18 C27 8 18 8 22 17 C24 20 29 21 32 18Z"
            fill="#4ADE80"
            stroke="#15803D"
            strokeWidth="2.5"
          />
          <path
            d="M32 18 C32 6 42 5 39 16 C38 19 35 20 32 18Z"
            fill="#22C55E"
            stroke="#15803D"
            strokeWidth="2.5"
          />
          <path
            d="M34 19 C43 11 50 16 42 22 C39 23 36 22 34 19Z"
            fill="#4ADE80"
            stroke="#15803D"
            strokeWidth="2.5"
          />
          <path
            d="M20 22 C26 17 38 17 44 22 C49 27 40 49 34 56 C32.8 57.5 31.2 57.5 30 56 C24 49 15 27 20 22Z"
            fill="#FB923C"
            stroke="#C2410C"
            strokeWidth="3"
          />
          <path
            d="M25 28 L33 28 M31 37 L40 37 M27 45 L34 45"
            stroke="#EA580C"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <ellipse
            cx="26"
            cy="26"
            rx="2.5"
            ry="5"
            transform="rotate(-15 26 26)"
            fill="#FED7AA"
            opacity="0.7"
          />
        </svg>
      );
    case 'berry':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle
            cx="32"
            cy="35"
            r="20"
            fill="#6366F1"
            stroke="#3730A3"
            strokeWidth="3"
          />
          <path
            d="M25 18 L28 11 L32 16 L36 10 L39 18 L32 21 Z"
            fill="#4338CA"
            stroke="#312E81"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <ellipse
            cx="24"
            cy="29"
            rx="5"
            ry="8"
            transform="rotate(-24 24 29)"
            fill="#A5B4FC"
            opacity="0.7"
          />
          <circle cx="27" cy="24" r="2.2" fill="#FFFFFF" opacity="0.85" />
          <circle cx="25" cy="40" r="2.2" fill="#4338CA" opacity="0.45" />
          <circle cx="38" cy="42" r="2.5" fill="#4338CA" opacity="0.45" />
        </svg>
      );
    case 'acorn':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path
            d="M32 13 C32 8 36 6 38 6"
            fill="none"
            stroke="#78350F"
            strokeWidth="4.5"
            strokeLinecap="round"
          />
          <path
            d="M17 29 C17 44 25 54 32 57 C39 54 47 44 47 29 Z"
            fill="#D97706"
            stroke="#78350F"
            strokeWidth="3"
          />
          <ellipse
            cx="26"
            cy="39"
            rx="3.5"
            ry="7"
            transform="rotate(-12 26 39)"
            fill="#FDE68A"
            opacity="0.65"
          />
          <path
            d="M13 28 C13 17 22 12 32 12 C42 12 51 17 51 28 C51 31 48 32 32 32 C16 32 13 31 13 28Z"
            fill="#92400E"
            stroke="#451A03"
            strokeWidth="3"
          />
          <path
            d="M20 20 L44 20 M24 25 L40 25 M24 14 L20 28 M34 13 L32 29 M42 15 L44 28"
            stroke="#78350F"
            strokeWidth="1.8"
            strokeLinecap="round"
            opacity="0.55"
          />
        </svg>
      );
    case 'starCookie':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path
            d="M32 7 L39.5 22.5 L56.5 25 L44.2 37 L47 54 L32 45.8 L17 54 L19.8 37 L7.5 25 L24.5 22.5 Z"
            fill="#FBBF24"
            stroke="#B45309"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <circle cx="28" cy="27" r="2.6" fill="#78350F" />
          <circle cx="38" cy="34" r="2.6" fill="#78350F" />
          <circle cx="27" cy="39" r="2.3" fill="#78350F" />
          <circle cx="32" cy="19" r="2" fill="#FEF3C7" opacity="0.85" />
        </svg>
      );
    case 'daisy':
    default:
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          {[0, 60, 120, 180, 240, 300].map((angle) => (
            <ellipse
              key={angle}
              cx="32"
              cy="17"
              rx="8.5"
              ry="13"
              fill="#F9A8D4"
              stroke="#BE185D"
              strokeWidth="2.5"
              transform={`rotate(${angle} 32 32)`}
            />
          ))}
          <circle
            cx="32"
            cy="32"
            r="10.5"
            fill="#FACC15"
            stroke="#B45309"
            strokeWidth="2.8"
          />
          <circle cx="28.5" cy="29.5" r="2.2" fill="#FEF08A" />
        </svg>
      );
  }
}

export function WovenBasketSvg({
  highlight = false,
  className = 'w-64 h-44',
}: {
  highlight?: boolean;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 260 170" className={className} aria-hidden="true">
      {/* Basket handle arch */}
      <path
        d="M52 72 C52 12 208 12 208 72"
        fill="none"
        stroke={highlight ? '#D97706' : '#92400E'}
        strokeWidth="14"
        strokeLinecap="round"
      />
      <path
        d="M52 72 C52 16 208 16 208 72"
        fill="none"
        stroke={highlight ? '#FDE68A' : '#D97706'}
        strokeWidth="5"
        strokeLinecap="round"
        strokeDasharray="10 10"
        opacity="0.7"
      />
      {/* Shadow inside basket */}
      <ellipse cx="130" cy="72" rx="102" ry="18" fill="#5C2D0C" opacity="0.35" />
      {/* Woven body */}
      <path
        d="M28 70 L232 70 L206 148 C202 158 190 164 176 164 L84 164 C70 164 58 158 54 148 Z"
        fill={highlight ? '#F59E0B' : '#D97706'}
        stroke="#78350F"
        strokeWidth="5"
        strokeLinejoin="round"
      />
      {/* Horizontal weave lines */}
      <path
        d="M36 92 L224 92 M44 116 L216 116 M52 140 L208 140"
        stroke="#92400E"
        strokeWidth="4"
        strokeLinecap="round"
        opacity="0.65"
      />
      {/* Vertical weave strips */}
      <path
        d="M72 72 L86 162 M104 72 L110 162 M130 72 L130 162 M156 72 L150 162 M188 72 L174 162"
        stroke="#B45309"
        strokeWidth="5"
        strokeLinecap="round"
        opacity="0.55"
      />
      {/* Top rim */}
      <rect
        x="18"
        y="60"
        width="224"
        height="22"
        rx="11"
        fill={highlight ? '#FBBF24' : '#EA9A35'}
        stroke="#78350F"
        strokeWidth="5"
      />
      <rect
        x="34"
        y="65"
        width="192"
        height="5"
        rx="2.5"
        fill="#FEF3C7"
        opacity="0.65"
      />
      {/* Ribbon bow */}
      <path
        d="M128 74 C112 62 104 78 118 82 Z M132 74 C148 62 156 78 142 82 Z"
        fill="#EF4444"
        stroke="#991B1B"
        strokeWidth="2.5"
      />
      <circle cx="130" cy="76" r="5.5" fill="#F87171" stroke="#991B1B" strokeWidth="2.5" />
    </svg>
  );
}

export function StarIcon({
  filled = true,
  className = 'w-7 h-7',
}: {
  filled?: boolean;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <path
        d="M16 2.8 L20.1 11.1 L29.2 12.4 L22.6 18.8 L24.2 27.9 L16 23.6 L7.8 27.9 L9.4 18.8 L2.8 12.4 L11.9 11.1 Z"
        fill={filled ? '#FBBF24' : '#E5DCCB'}
        stroke={filled ? '#B45309' : '#B7AA95'}
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      {filled && (
        <path
          d="M16 7.2 L17.8 11.4 L22.3 12.1"
          fill="none"
          stroke="#FEF3C7"
          strokeWidth="2"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}

export function StickerIconSvg({
  icon,
  className = 'w-14 h-14',
}: {
  icon: StickerItem['icon'];
  className?: string;
}) {
  if (icon === 'apple') return <CollectibleItemSvg kind="apple" className={className} />;
  if (icon === 'carrot') return <CollectibleItemSvg kind="carrot" className={className} />;
  if (icon === 'berry') return <CollectibleItemSvg kind="berry" className={className} />;
  if (icon === 'acorn') return <CollectibleItemSvg kind="acorn" className={className} />;

  switch (icon) {
    case 'sun':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
            <rect
              key={a}
              x="29"
              y="4"
              width="6"
              height="11"
              rx="3"
              fill="#F59E0B"
              transform={`rotate(${a} 32 32)`}
            />
          ))}
          <circle cx="32" cy="32" r="16" fill="#FDE047" stroke="#D97706" strokeWidth="3" />
          <circle cx="26.5" cy="30" r="2.2" fill="#78350F" />
          <circle cx="37.5" cy="30" r="2.2" fill="#78350F" />
          <path d="M26 37 Q32 42 38 37" fill="none" stroke="#78350F" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      );
    case 'rainbow':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M10 44 A22 22 0 0 1 54 44" fill="none" stroke="#EF4444" strokeWidth="6" strokeLinecap="round" />
          <path d="M16 44 A16 16 0 0 1 48 44" fill="none" stroke="#FBBF24" strokeWidth="6" strokeLinecap="round" />
          <path d="M22 44 A10 10 0 0 1 42 44" fill="none" stroke="#38BDF8" strokeWidth="6" strokeLinecap="round" />
          <circle cx="14" cy="46" r="7" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2" />
          <circle cx="50" cy="46" r="7" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2" />
        </svg>
      );
    case 'butterfly':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <ellipse cx="19" cy="24" rx="13" ry="11" transform="rotate(-25 19 24)" fill="#38BDF8" stroke="#0369A1" strokeWidth="2.5" />
          <ellipse cx="45" cy="24" rx="13" ry="11" transform="rotate(25 45 24)" fill="#38BDF8" stroke="#0369A1" strokeWidth="2.5" />
          <ellipse cx="21" cy="41" rx="9" ry="9" fill="#F472B6" stroke="#BE185D" strokeWidth="2.5" />
          <ellipse cx="43" cy="41" rx="9" ry="9" fill="#F472B6" stroke="#BE185D" strokeWidth="2.5" />
          <rect x="28.5" y="18" width="7" height="30" rx="3.5" fill="#451A03" />
          <path d="M30 18 Q25 10 21 11 M34 18 Q39 10 43 11" fill="none" stroke="#451A03" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'bee':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <ellipse cx="26" cy="20" rx="9" ry="7" transform="rotate(-20 26 20)" fill="#E0F2FE" stroke="#0284C7" strokeWidth="2" />
          <ellipse cx="38" cy="20" rx="9" ry="7" transform="rotate(20 38 20)" fill="#E0F2FE" stroke="#0284C7" strokeWidth="2" />
          <ellipse cx="32" cy="36" rx="19" ry="14" fill="#FACC15" stroke="#451A03" strokeWidth="3" />
          <path d="M25 23 L25 49 M35 22 L35 50 M44 26 L44 46" stroke="#451A03" strokeWidth="4.5" />
          <circle cx="19" cy="33" r="2.2" fill="#451A03" />
        </svg>
      );
    case 'mushroom':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="22" y="32" width="20" height="22" rx="6" fill="#FEF3C7" stroke="#92400E" strokeWidth="3" />
          <path d="M10 34 C10 15 54 15 54 34 Z" fill="#F43F5E" stroke="#9F1239" strokeWidth="3" strokeLinejoin="round" />
          <circle cx="24" cy="24" r="4" fill="#FFFFFF" />
          <circle cx="38" cy="21" r="3.5" fill="#FFFFFF" />
          <circle cx="44" cy="29" r="3" fill="#FFFFFF" />
        </svg>
      );
    case 'balloon':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M32 45 Q28 52 34 58" fill="none" stroke="#64748B" strokeWidth="2.5" strokeLinecap="round" />
          <ellipse cx="32" cy="26" rx="17" ry="20" fill="#22C55E" stroke="#15803D" strokeWidth="3" />
          <ellipse cx="25" cy="18" rx="4" ry="7" transform="rotate(-18 25 18)" fill="#BBF7D0" opacity="0.8" />
          <polygon points="28,45 36,45 32,40" fill="#16A34A" />
        </svg>
      );
    case 'crown':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M10 46 L14 20 L25 32 L32 14 L39 32 L50 20 L54 46 Z" fill="#FACC15" stroke="#B45309" strokeWidth="3" strokeLinejoin="round" />
          <rect x="10" y="44" width="44" height="8" rx="3" fill="#F59E0B" stroke="#B45309" strokeWidth="3" />
          <circle cx="32" cy="36" r="3.5" fill="#EF4444" />
          <circle cx="21" cy="39" r="2.6" fill="#38BDF8" />
          <circle cx="43" cy="39" r="2.6" fill="#38BDF8" />
        </svg>
      );
    case 'cupcake':
    default:
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M16 34 L48 34 L43 54 L21 54 Z" fill="#F59E0B" stroke="#B45309" strokeWidth="3" strokeLinejoin="round" />
          <path d="M13 34 C13 22 22 18 32 18 C42 18 51 22 51 34 Z" fill="#F9A8D4" stroke="#BE185D" strokeWidth="3" />
          <circle cx="32" cy="14" r="5" fill="#EF4444" stroke="#991B1B" strokeWidth="2.5" />
          <circle cx="25" cy="27" r="2.2" fill="#FEF08A" />
          <circle cx="38" cy="25" r="2.2" fill="#38BDF8" />
        </svg>
      );
  }
}

export function NatureStickerSvg({
  icon,
  className = 'w-14 h-14',
}: {
  icon: NatureStickerIcon;
  className?: string;
}) {
  switch (icon) {
    case 'oakTree':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M27 36 L37 36 L39 56 C39 57 25 57 25 56 Z" fill="#92400E" stroke="#451A03" strokeWidth="2.8" strokeLinejoin="round" />
          <path d="M31 44 L23 36 M34 42 L41 35" stroke="#451A03" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="20" cy="27" r="11" fill="#22C55E" stroke="#15803D" strokeWidth="2.8" />
          <circle cx="44" cy="27" r="11" fill="#22C55E" stroke="#15803D" strokeWidth="2.8" />
          <circle cx="32" cy="18" r="13" fill="#4ADE80" stroke="#15803D" strokeWidth="2.8" />
          <circle cx="32" cy="29" r="12" fill="#4ADE80" />
          <circle cx="23" cy="21" r="2.5" fill="#FDE047" />
          <circle cx="41" cy="24" r="2.5" fill="#F9A8D4" />
          <circle cx="33" cy="14" r="2.2" fill="#FEF08A" />
        </svg>
      );
    case 'pineTree':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="27" y="45" width="10" height="12" rx="2" fill="#92400E" stroke="#451A03" strokeWidth="2.6" />
          <polygon points="32,22 52,47 12,47" fill="#16A34A" stroke="#14532D" strokeWidth="2.8" strokeLinejoin="round" />
          <polygon points="32,14 48,35 16,35" fill="#22C55E" stroke="#14532D" strokeWidth="2.8" strokeLinejoin="round" />
          <polygon points="32,7 44,24 20,24" fill="#4ADE80" stroke="#14532D" strokeWidth="2.8" strokeLinejoin="round" />
          <circle cx="32" cy="16" r="2" fill="#FEF08A" />
          <circle cx="25" cy="30" r="2" fill="#FEF08A" />
          <circle cx="39" cy="40" r="2" fill="#FEF08A" />
        </svg>
      );
    case 'bluebird':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M22 46 L22 55 M36 46 L36 55" stroke="#D97706" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M12 36 L6 30 L16 31 Z" fill="#0284C7" stroke="#0C4A6E" strokeWidth="2.4" strokeLinejoin="round" />
          <ellipse cx="29" cy="36" rx="16" ry="12" fill="#38BDF8" stroke="#0369A1" strokeWidth="2.8" />
          <circle cx="42" cy="24" r="10" fill="#38BDF8" stroke="#0369A1" strokeWidth="2.8" />
          <ellipse cx="32" cy="40" rx="9" ry="6" fill="#E0F2FE" />
          <ellipse cx="26" cy="34" rx="8" ry="5" transform="rotate(-14 26 34)" fill="#0EA5E9" stroke="#0369A1" strokeWidth="2.2" />
          <polygon points="51,22 59,25 51,28" fill="#F59E0B" stroke="#B45309" strokeWidth="2" strokeLinejoin="round" />
          <circle cx="45" cy="22" r="2.2" fill="#0F172A" />
          <circle cx="45.6" cy="21.3" r="0.8" fill="#FFFFFF" />
        </svg>
      );
    case 'robin':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M24 47 L24 55 M36 47 L36 55" stroke="#92400E" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M14 35 L7 28 L18 30 Z" fill="#92400E" stroke="#451A03" strokeWidth="2.4" strokeLinejoin="round" />
          <ellipse cx="30" cy="36" rx="15" ry="12" fill="#B45309" stroke="#451A03" strokeWidth="2.8" />
          <circle cx="41" cy="24" r="10" fill="#B45309" stroke="#451A03" strokeWidth="2.8" />
          <path d="M35 28 C44 28 46 43 32 45 C26 45 27 33 35 28Z" fill="#FB923C" />
          <ellipse cx="26" cy="34" rx="7" ry="4.5" transform="rotate(-12 26 34)" fill="#92400E" stroke="#451A03" strokeWidth="2" />
          <polygon points="50,22 58,25 50,27.5" fill="#FBBF24" stroke="#92400E" strokeWidth="2" strokeLinejoin="round" />
          <circle cx="44" cy="22" r="2.2" fill="#1E293B" />
          <circle cx="44.6" cy="21.4" r="0.8" fill="#FFFFFF" />
        </svg>
      );
    case 'honeybee':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <ellipse cx="25" cy="18" rx="9" ry="7" transform="rotate(-22 25 18)" fill="#E0F2FE" stroke="#0284C7" strokeWidth="2.2" />
          <ellipse cx="38" cy="18" rx="9" ry="7" transform="rotate(22 38 18)" fill="#E0F2FE" stroke="#0284C7" strokeWidth="2.2" />
          <polygon points="51,36 58,36 52,39" fill="#451A03" />
          <ellipse cx="32" cy="36" rx="19" ry="14" fill="#FACC15" stroke="#451A03" strokeWidth="3" />
          <path d="M26 23 L26 49 M36 22 L36 50 M45 26 L45 46" stroke="#451A03" strokeWidth="4.5" />
          <circle cx="19" cy="33" r="2.4" fill="#451A03" />
          <circle cx="19" cy="39" r="2.6" fill="#FB7185" opacity="0.7" />
          <path d="M16 24 Q12 16 8 17 M21 22 Q19 14 15 14" fill="none" stroke="#451A03" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case 'ladybug':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M14 28 L8 25 M13 36 L7 36 M16 44 L10 47 M50 28 L56 25 M51 36 L57 36 M48 44 L54 47" stroke="#1E293B" strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="32" cy="20" r="9" fill="#1E293B" />
          <path d="M27 12 Q23 6 19 8 M37 12 Q41 6 45 8" fill="none" stroke="#1E293B" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="32" cy="36" r="17" fill="#EF4444" stroke="#991B1B" strokeWidth="3" />
          <path d="M32 19 L32 53" stroke="#1E293B" strokeWidth="3" />
          <circle cx="23" cy="31" r="3.2" fill="#1E293B" />
          <circle cx="41" cy="31" r="3.2" fill="#1E293B" />
          <circle cx="25" cy="43" r="2.8" fill="#1E293B" />
          <circle cx="39" cy="43" r="2.8" fill="#1E293B" />
          <circle cx="29" cy="18" r="1.6" fill="#FFFFFF" />
          <circle cx="35" cy="18" r="1.6" fill="#FFFFFF" />
        </svg>
      );
    case 'caterpillar':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M20 46 L18 52 M30 46 L29 52 M40 44 L39 50 M49 42 L48 48" stroke="#166534" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="50" cy="34" r="8" fill="#84CC16" stroke="#3F6212" strokeWidth="2.6" />
          <circle cx="41" cy="37" r="8.5" fill="#A3E635" stroke="#3F6212" strokeWidth="2.6" />
          <circle cx="31" cy="38" r="9" fill="#4ADE80" stroke="#166534" strokeWidth="2.6" />
          <circle cx="19" cy="33" r="10.5" fill="#84CC16" stroke="#3F6212" strokeWidth="2.8" />
          <path d="M15 23 Q11 14 8 16 M22 23 Q23 14 27 15" fill="none" stroke="#3F6212" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="15.5" cy="31" r="2" fill="#1E293B" />
          <circle cx="22.5" cy="31" r="2" fill="#1E293B" />
          <path d="M16 36 Q19 39 22 36" fill="none" stroke="#1E293B" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'snail':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M10 47 C10 41 18 40 24 41 L46 41 C51 35 52 27 48 25 C45 24 43 29 44 35 C44 43 40 50 32 50 L15 50 C11 50 10 49 10 47Z" fill="#FDE68A" stroke="#B45309" strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M46 25 L43 16 M50 26 L53 17" fill="none" stroke="#B45309" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="43" cy="15" r="2.2" fill="#1E293B" />
          <circle cx="53" cy="16" r="2.2" fill="#1E293B" />
          <circle cx="27" cy="33" r="14" fill="#F59E0B" stroke="#92400E" strokeWidth="3" />
          <path d="M27 33 C27 29 32 29 32 33 C32 38 23 39 22 33 C21 26 34 24 36 33" fill="none" stroke="#78350F" strokeWidth="2.8" strokeLinecap="round" />
        </svg>
      );
    case 'dragonfly':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <ellipse cx="21" cy="24" rx="14" ry="5.5" transform="rotate(-18 21 24)" fill="#BAE6FD" stroke="#0284C7" strokeWidth="2.2" />
          <ellipse cx="43" cy="24" rx="14" ry="5.5" transform="rotate(18 43 24)" fill="#BAE6FD" stroke="#0284C7" strokeWidth="2.2" />
          <ellipse cx="22" cy="34" rx="12" ry="4.5" transform="rotate(14 22 34)" fill="#A7F3D0" stroke="#0D9488" strokeWidth="2.2" />
          <ellipse cx="42" cy="34" rx="12" ry="4.5" transform="rotate(-14 42 34)" fill="#A7F3D0" stroke="#0D9488" strokeWidth="2.2" />
          <rect x="29.5" y="21" width="5" height="33" rx="2.5" fill="#0D9488" stroke="#115E59" strokeWidth="2.4" />
          <circle cx="32" cy="18" r="6" fill="#14B8A6" stroke="#115E59" strokeWidth="2.5" />
          <circle cx="29" cy="16.5" r="2.2" fill="#1E293B" />
          <circle cx="35" cy="16.5" r="2.2" fill="#1E293B" />
        </svg>
      );
    case 'sunflower':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M32 36 L32 57" stroke="#15803D" strokeWidth="4.5" strokeLinecap="round" />
          <ellipse cx="24" cy="49" rx="7" ry="4" transform="rotate(-25 24 49)" fill="#4ADE80" stroke="#15803D" strokeWidth="2.2" />
          {[0, 36, 72, 108, 144, 180, 216, 252, 288, 324].map((angle) => (
            <ellipse
              key={angle}
              cx="32"
              cy="12"
              rx="4.8"
              ry="9.5"
              fill="#FACC15"
              stroke="#CA8A04"
              strokeWidth="2"
              transform={`rotate(${angle} 32 27)`}
            />
          ))}
          <circle cx="32" cy="27" r="10.5" fill="#78350F" stroke="#451A03" strokeWidth="2.5" />
          <circle cx="28.5" cy="25" r="1.5" fill="#FEF3C7" />
          <circle cx="35.5" cy="25" r="1.5" fill="#FEF3C7" />
          <path d="M28 30 Q32 33 36 30" fill="none" stroke="#FEF3C7" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'clover':
    default:
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M32 32 Q32 48 37 56" fill="none" stroke="#15803D" strokeWidth="4" strokeLinecap="round" />
          <circle cx="24" cy="22" r="10" fill="#22C55E" stroke="#15803D" strokeWidth="2.6" />
          <circle cx="40" cy="22" r="10" fill="#4ADE80" stroke="#15803D" strokeWidth="2.6" />
          <circle cx="24" cy="37" r="10" fill="#4ADE80" stroke="#15803D" strokeWidth="2.6" />
          <circle cx="40" cy="37" r="10" fill="#22C55E" stroke="#15803D" strokeWidth="2.6" />
          <circle cx="32" cy="29.5" r="4" fill="#FEF08A" stroke="#CA8A04" strokeWidth="2" />
        </svg>
      );
  }
}

export function BrandEmblemSvg({ className = 'w-11 h-11' }: IconProps) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <circle cx="24" cy="24" r="22" fill="#FBBF24" stroke="#FFFFFF" strokeWidth="3" />
      {/* Gentle smiling sun face (no paw) */}
      <circle cx="24" cy="24" r="16" fill="#FDE047" />
      {/* Smiling eyes & rosy cheeks */}
      <circle cx="19" cy="22" r="2.2" fill="#78350F" />
      <circle cx="29" cy="22" r="2.2" fill="#78350F" />
      <circle cx="16" cy="26" r="2.4" fill="#F97316" opacity="0.55" />
      <circle cx="32" cy="26" r="2.4" fill="#F97316" opacity="0.55" />
      <path
        d="M21 26 Q24 29 27 26"
        fill="none"
        stroke="#78350F"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}
