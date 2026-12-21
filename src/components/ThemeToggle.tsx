import React from 'react';
import { Flower2, Rocket } from 'lucide-react';
import { ThemeId } from '../game/catalog';

interface ThemeToggleProps {
  theme: ThemeId;
  onChange: (theme: ThemeId) => void;
  size?: 'sm' | 'md';
  testIdPrefix?: string;
}

export function ThemeToggle({
  theme,
  onChange,
  size = 'md',
  testIdPrefix = 'theme',
}: ThemeToggleProps) {
  const isSm = size === 'sm';
  return (
    <div
      role="group"
      aria-label="Choose theme"
      className={`inline-flex items-center gap-1 rounded-2xl border-2 bg-[#FFFDF8]/95 shadow-[0_4px_0_rgba(22,50,79,0.12)] ${
        isSm ? 'p-1' : 'p-1.5'
      }`}
      style={{
        borderColor: theme === 'boy' ? '#7DD3FC' : '#F9A8D4',
      }}
    >
      <button
        type="button"
        onClick={() => onChange('boy')}
        aria-pressed={theme === 'boy'}
        data-testid={`${testIdPrefix}-boy`}
        className={`toy-btn flex items-center gap-1.5 rounded-xl font-display font-bold cursor-pointer whitespace-nowrap transition-colors ${
          isSm ? 'px-3 py-1.5 text-xs sm:text-sm' : 'px-3.5 py-2 text-sm sm:text-base'
        } ${
          theme === 'boy'
            ? 'bg-[#0284C7] text-white shadow-[0_3px_0_#0369A1]'
            : 'text-[#1E4F78] hover:bg-[#E0F2FE]'
        }`}
      >
        <Rocket className={isSm ? 'w-3.5 h-3.5 sm:w-4 sm:h-4' : 'w-4 h-4 sm:w-5 sm:h-5'} strokeWidth={2.5} />
        <span>Boy</span>
      </button>

      <button
        type="button"
        onClick={() => onChange('girl')}
        aria-pressed={theme === 'girl'}
        data-testid={`${testIdPrefix}-girl`}
        className={`toy-btn flex items-center gap-1.5 rounded-xl font-display font-bold cursor-pointer whitespace-nowrap transition-colors ${
          isSm ? 'px-3 py-1.5 text-xs sm:text-sm' : 'px-3.5 py-2 text-sm sm:text-base'
        } ${
          theme === 'girl'
            ? 'bg-[#DB2777] text-white shadow-[0_3px_0_#9D174D]'
            : 'text-[#8B245B] hover:bg-[#FCE7F3]'
        }`}
      >
        <Flower2 className={isSm ? 'w-3.5 h-3.5 sm:w-4 sm:h-4' : 'w-4 h-4 sm:w-5 sm:h-5'} strokeWidth={2.5} />
        <span>Girl</span>
      </button>
    </div>
  );
}
