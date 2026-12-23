import React from 'react';
import {
  ArrowLeft,
  Award,
  Bell,
  Music,
  Sliders,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { BrandEmblemSvg, StarIcon } from './StorybookArt';
import { ANIMALS } from '../game/catalog';
import { KidProfile } from '../game/profiles';

interface PlayHeaderProps {
  title: string;
  stars: number;
  activeProfile: KidProfile;
  voiceEnabled: boolean;
  soundEnabled: boolean;
  musicEnabled: boolean;
  showBack?: boolean;
  compact?: boolean;
  showControls?: boolean;
  onBack?: () => void;
  onHome: () => void;
  onOpenStickers: () => void;
  onOpenProfiles: () => void;
  onToggleVoice: () => void;
  onToggleSound: () => void;
  onToggleMusic: () => void;
  onToggleControls?: () => void;
}

export function PlayHeader({
  title,
  stars,
  activeProfile,
  voiceEnabled,
  soundEnabled,
  musicEnabled,
  showBack = false,
  compact = false,
  showControls = false,
  onBack,
  onHome,
  onOpenStickers,
  onOpenProfiles,
  onToggleVoice,
  onToggleSound,
  onToggleMusic,
  onToggleControls,
}: PlayHeaderProps) {
  const profileAnimal = ANIMALS[activeProfile.avatar];

  if (compact) {
    return (
      <header
        data-testid="compact-game-header"
        className="relative z-40 w-full max-w-5xl mx-auto px-2.5 sm:px-6 pt-2 pb-1.5 flex items-center justify-between gap-2 shrink-0"
      >
        <div className="flex items-center gap-2 shrink-0">
          {showBack && onBack && (
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to Games"
              className="toy-btn flex items-center gap-1.5 px-3 py-1.5 sm:py-2 rounded-2xl bg-[#FFFDF8] text-[#4A321F] font-display font-semibold text-sm sm:text-base border-2 border-[#E9D7BC] shadow-[0_3px_0_#D8BE99] whitespace-nowrap cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 sm:w-5 sm:h-5" strokeWidth={3} />
              <span>Games</span>
            </button>
          )}
        </div>

        <h2 className="font-display font-bold text-lg sm:text-2xl text-[#3A251D] tracking-tight truncate text-center">
          {title}
        </h2>

        <div className="flex items-center gap-1.5 shrink-0">
          {onToggleControls && (
            <button
              type="button"
              onClick={onToggleControls}
              aria-label={showControls ? 'Hide game controls' : 'Show game controls'}
              title={showControls ? 'Hide Controls' : 'Show Controls'}
              data-testid="game-controls-toggle"
              className="toy-btn w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-[#FEF3C7] text-[#92400E] border-2 border-[#FCD34D] shadow-[0_2px_0_#F59E0B] flex items-center justify-center cursor-pointer"
            >
              <Sliders className="w-4 h-4 sm:w-5 sm:h-5" strokeWidth={2.5} />
            </button>
          )}
          <div
            className="flex items-center gap-1 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-2xl bg-[#FEF3C7] border-2 border-[#FCD34D] shadow-[0_3px_0_#F59E0B] shrink-0"
            aria-label={`Stars earned: ${stars}`}
            data-testid="star-count"
          >
            <StarIcon className="w-4 h-4 sm:w-5 sm:h-5" />
            <span className="font-display font-bold text-sm sm:text-lg text-[#92400E] tabular-nums leading-none">
              {stars}
            </span>
          </div>
        </div>
      </header>
    );
  }

  return (
    <header className="relative z-40 w-full max-w-6xl mx-auto px-3 sm:px-6 pt-3 sm:pt-4 pb-2 flex items-center justify-between gap-2 sm:gap-3">
      {/* Left: Back or Brand */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {showBack && onBack ? (
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to Games"
            className="toy-btn flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-2 sm:py-2.5 rounded-2xl bg-[#FFFDF8] text-[#4A321F] font-display font-semibold text-base sm:text-lg border-2 border-[#E9D7BC] shadow-[0_4px_0_#D8BE99] whitespace-nowrap cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" strokeWidth={3} />
            <span className="hidden sm:inline">Games</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onHome}
            className="flex items-center gap-2 sm:gap-2.5 cursor-pointer group"
            aria-label="Sunny Paws Math Home"
          >
            <BrandEmblemSvg className="w-9 h-9 sm:w-11 sm:h-11 group-hover:scale-105 transition-transform" />
            <span className="hidden sm:inline font-display font-bold text-xl sm:text-2xl text-[#3A251D] tracking-tight whitespace-nowrap">
              {title}
            </span>
          </button>
        )}
      </div>

      {/* Right: Kid switcher + Audio toggles + Grown-Ups + Stickers + Star counter */}
      <div className="flex items-center gap-1 sm:gap-2 shrink-0">
        <button
          type="button"
          onClick={onOpenProfiles}
          aria-label={`Switch player (currently ${activeProfile.name})`}
          title={`Playing as ${activeProfile.name}`}
          data-testid="profile-switcher-btn"
          className="toy-btn flex items-center gap-1.5 p-1 sm:pr-2.5 rounded-full bg-[#FFFDF8] border-2 border-[#FCD34D] shadow-[0_3px_0_#D9770666] cursor-pointer"
        >
          <img
            src={profileAnimal.image}
            alt={activeProfile.name}
            referrerPolicy="no-referrer"
            className="w-7 h-7 sm:w-8 sm:h-8 rounded-full object-contain bg-[#FFF7ED]"
          />
          <span className="hidden lg:inline font-display font-bold text-sm text-[#4A321F] max-w-[90px] truncate">
            {activeProfile.name}
          </span>
        </button>
        <button
          type="button"
          onClick={onToggleVoice}
          aria-label={voiceEnabled ? 'Turn voice off' : 'Turn voice on'}
          title={voiceEnabled ? 'Voice On' : 'Voice Off'}
          className={`toy-btn p-2 sm:px-3.5 sm:py-2.5 rounded-2xl font-display font-semibold text-sm flex items-center gap-1.5 border-2 whitespace-nowrap cursor-pointer ${
            voiceEnabled
              ? 'bg-[#E0F2FE] text-[#0369A1] border-[#7DD3FC] shadow-[0_4px_0_#38BDF8]'
              : 'bg-[#F5EFE6] text-[#786A5A] border-[#DED3C3] shadow-[0_4px_0_#C6B9A6]'
          }`}
        >
          {voiceEnabled ? (
            <Volume2 className="w-4 h-4 sm:w-5 sm:h-5" strokeWidth={2.5} />
          ) : (
            <VolumeX className="w-4 h-4 sm:w-5 sm:h-5" strokeWidth={2.5} />
          )}
          <span className="hidden lg:inline">
            {voiceEnabled ? 'Voice On' : 'Voice Off'}
          </span>
        </button>

        <button
          type="button"
          onClick={onToggleMusic}
          aria-label={musicEnabled ? 'Turn music off' : 'Turn music on'}
          title={musicEnabled ? 'Music On' : 'Music Off'}
          data-testid="toggle-music"
          className={`toy-btn p-2 sm:p-2.5 rounded-2xl border-2 cursor-pointer ${
            musicEnabled
              ? 'bg-[#FEF9C3] text-[#A16207] border-[#FDE047] shadow-[0_4px_0_#EAB308]'
              : 'bg-[#F5EFE6] text-[#786A5A] border-[#DED3C3] shadow-[0_4px_0_#C6B9A6]'
          }`}
        >
          <Music className="w-4 h-4 sm:w-5 sm:h-5" strokeWidth={2.5} />
        </button>

        <button
          type="button"
          onClick={onToggleSound}
          aria-label={soundEnabled ? 'Turn sound effects off' : 'Turn sound effects on'}
          title={soundEnabled ? 'Sounds On' : 'Sounds Off'}
          data-testid="toggle-sound"
          className={`toy-btn p-2 sm:p-2.5 rounded-2xl border-2 cursor-pointer ${
            soundEnabled
              ? 'bg-[#DCFCE7] text-[#15803D] border-[#86EFAC] shadow-[0_4px_0_#4ADE80]'
              : 'bg-[#F5EFE6] text-[#786A5A] border-[#DED3C3] shadow-[0_4px_0_#C6B9A6]'
          }`}
        >
          <Bell className="w-4 h-4 sm:w-5 sm:h-5" strokeWidth={2.5} />
        </button>

        <button
          type="button"
          onClick={onOpenStickers}
          aria-label="Open Sticker Book"
          className="toy-btn flex items-center gap-1.5 p-2 sm:px-3.5 sm:py-2.5 rounded-2xl bg-[#FCE7F3] text-[#9D174D] font-display font-semibold text-sm sm:text-base border-2 border-[#F9A8D4] shadow-[0_4px_0_#EC4899] whitespace-nowrap cursor-pointer"
        >
          <Award className="w-4 h-4 sm:w-5 sm:h-5" strokeWidth={2.5} />
          <span className="hidden sm:inline">Stickers</span>
        </button>

        <div
          className="flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-2xl bg-[#FEF3C7] border-2 border-[#FCD34D] shadow-[0_4px_0_#F59E0B]"
          aria-label={`Stars earned: ${stars}`}
          data-testid="star-count"
        >
          <StarIcon className="w-5 h-5 sm:w-6 sm:h-6" />
          <span className="font-display font-bold text-base sm:text-xl text-[#92400E] tabular-nums leading-none">
            {stars}
          </span>
        </div>
      </div>
    </header>
  );
}
