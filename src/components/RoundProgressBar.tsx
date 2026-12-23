import React from 'react';
import { StarIcon } from './StorybookArt';

export function RoundProgressBar({
  currentStep,
  totalSteps = 5,
  completedCount,
  compact = false,
}: {
  /** 1-indexed current question number (1..5) */
  currentStep: number;
  totalSteps?: number;
  /** Number of questions already completed in this round (0..5) */
  completedCount: number;
  compact?: boolean;
}) {
  return (
    <div
      className={`flex items-center shrink-0 rounded-2xl bg-[#FFFDF8] border-2 border-[#E9D7BC] shadow-[0_3px_0_#D8BE99] ${
        compact ? 'gap-1.5 px-2.5 py-1' : 'gap-2 px-3.5 py-2'
      }`}
      aria-label={`Round progress: ${completedCount} of ${totalSteps} stars`}
      data-testid="round-progress"
    >
      <div className={`flex items-center ${compact ? 'gap-0.5' : 'gap-1'}`}>
        {Array.from({ length: totalSteps }, (_, i) => {
          const filled = i < completedCount;
          const active = i === currentStep - 1 && !filled;
          return (
            <div
              key={i}
              className={`transition-transform duration-300 ${
                filled
                  ? 'scale-110'
                  : active
                    ? 'scale-105 animate-pulse'
                    : 'opacity-55'
              }`}
            >
              <StarIcon
                filled={filled}
                className={compact ? 'w-4 h-4 sm:w-5 sm:h-5' : 'w-6 h-6 sm:w-7 sm:h-7'}
              />
            </div>
          );
        })}
      </div>
      <span
        className={`font-display font-bold text-[#785A3A] tabular-nums whitespace-nowrap ${
          compact ? 'text-xs sm:text-sm ml-0.5' : 'text-sm sm:text-base ml-1'
        }`}
      >
        {Math.min(currentStep, totalSteps)}/{totalSteps}
      </span>
    </div>
  );
}
