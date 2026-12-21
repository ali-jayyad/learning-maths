import React from 'react';
import { AnimalCharacter } from '../game/catalog';

export type CompanionMood = 'idle' | 'happy' | 'encourage' | 'hint';

export function AnimalCompanion({
  animal,
  mood = 'idle',
  borderColor,
  bgColor,
  size = 'md',
}: {
  animal: AnimalCharacter;
  mood?: CompanionMood;
  borderColor: string;
  bgColor: string;
  size?: 'sm' | 'md';
}) {
  const animClass =
    mood === 'happy'
      ? 'anim-bounce-once'
      : mood === 'encourage'
        ? 'anim-wiggle'
        : mood === 'hint'
          ? 'anim-sparkle'
          : 'anim-float-slow';

  const dim =
    size === 'sm' ? 'w-20 h-20 sm:w-22 sm:h-22' : 'w-22 h-22 sm:w-26 sm:h-26';

  return (
    <div
      key={mood === 'happy' || mood === 'encourage' ? `${mood}-${Date.now() % 1000}` : mood}
      className={`relative ${dim} rounded-full border-4 overflow-hidden shrink-0 flex items-center justify-center shadow-sm ${animClass}`}
      style={{ backgroundColor: bgColor, borderColor }}
    >
      <img
        src={animal.image}
        alt={animal.name}
        referrerPolicy="no-referrer"
        className="w-[88%] h-[88%] object-contain mix-blend-multiply"
      />
      {mood === 'happy' && (
        <span
          className="absolute -top-0.5 right-1 text-lg select-none"
          aria-hidden="true"
        >
          ★
        </span>
      )}
    </div>
  );
}
