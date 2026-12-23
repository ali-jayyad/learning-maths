import React from 'react';
import { ArrowRight } from 'lucide-react';
import { useNextPromptReminder } from '../hooks/useNextPromptReminder';
import { StarIcon } from './StorybookArt';

interface AnimatedNextButtonProps {
  label: string;
  onClick: () => void;
  voiceEnabled: boolean;
  active?: boolean;
  variant?: 'emerald' | 'amber' | 'orange';
  className?: string;
  testId?: string;
}

const VARIANT_CLASSES: Record<'emerald' | 'amber' | 'orange', string> = {
  emerald: 'bg-[#10B981] shadow-[0_6px_0_#047857] ring-4 ring-[#6EE7B7]/75',
  amber: 'bg-[#F59E0B] shadow-[0_6px_0_#B45309] ring-4 ring-[#FDE68A]/80',
  orange: 'bg-[#F97316] shadow-[0_6px_0_#C2410C] ring-4 ring-[#FDBA74]/80',
};

export function AnimatedNextButton({
  label,
  onClick,
  voiceEnabled,
  active = true,
  variant = 'emerald',
  className = '',
  testId = 'animated-next-btn',
}: AnimatedNextButtonProps) {
  useNextPromptReminder({
    active,
    voiceEnabled,
  });

  return (
    <button
      type="button"
      onClick={onClick}
      data-testid={testId}
      data-animating={active ? 'true' : 'false'}
      className={`toy-btn ${
        active ? 'anim-next-bounce' : ''
      } flex items-center justify-center gap-2 px-6 sm:px-8 py-3 sm:py-3.5 rounded-3xl text-white font-display font-bold text-lg sm:text-2xl border-3 border-white whitespace-nowrap cursor-pointer ${
        VARIANT_CLASSES[variant]
      } ${className}`}
    >
      <StarIcon className="w-6 h-6 sm:w-7 sm:h-7 shrink-0" />
      <span>{label}</span>
      <ArrowRight className="w-5 h-5 sm:w-6 sm:h-6 shrink-0" strokeWidth={3} />
    </button>
  );
}
