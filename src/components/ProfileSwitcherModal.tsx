import React from 'react';
import { Check, Lock, X } from 'lucide-react';
import { ANIMALS, THEMES } from '../game/catalog';
import { KidProfile } from '../game/profiles';
import { StarIcon } from './StorybookArt';

interface ProfileSwitcherModalProps {
  profiles: KidProfile[];
  activeProfileId: string;
  onSelectProfile: (profileId: string) => void;
  onManageInGrownUps: () => void;
  onClose: () => void;
}

export function ProfileSwitcherModal({
  profiles,
  activeProfileId,
  onSelectProfile,
  onManageInGrownUps,
  onClose,
}: ProfileSwitcherModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2E1E12]/45"
      role="dialog"
      aria-modal="true"
      aria-label="Who is playing?"
      data-testid="profile-switcher-modal"
    >
      <div className="relative w-full max-w-md rounded-[32px] bg-[#FFFDF8] border-4 border-[#FCD34D] shadow-[0_12px_36px_rgba(46,30,18,0.25)] p-6 anim-pop-in">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close player switcher"
          className="absolute top-4 right-4 w-9 h-9 rounded-full bg-[#F5EFE6] text-[#6B5038] flex items-center justify-center hover:bg-[#EAE0D0] cursor-pointer"
        >
          <X className="w-5 h-5" strokeWidth={2.8} />
        </button>

        <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#3A2514] text-center pr-6">
          Who is playing?
        </h2>
        <p className="text-center text-sm font-bold text-[#6B5038] mt-1 mb-5">
          Tap your animal friend to load your stars and stickers!
        </p>

        <div className="grid grid-cols-1 gap-3 mb-5 max-h-[55vh] overflow-y-auto pr-0.5">
          {profiles.map((profile) => {
            const animal = ANIMALS[profile.avatar];
            const isActive = profile.id === activeProfileId;
            return (
              <button
                key={profile.id}
                type="button"
                onClick={() => {
                  onSelectProfile(profile.id);
                  onClose();
                }}
                data-testid={`switch-profile-${profile.name.toLowerCase().replace(/\s+/g, '-')}`}
                className={`toy-btn w-full rounded-2xl p-3 flex items-center gap-3.5 border-3 text-left cursor-pointer ${
                  isActive
                    ? 'bg-[#FEF3C7] border-[#F59E0B] shadow-[0_5px_0_#D9770633]'
                    : 'bg-[#FAF6EE] border-[#E9DFC9] hover:border-[#FCD34D]'
                }`}
              >
                <div
                  className="w-14 h-14 rounded-full border-3 bg-white flex items-center justify-center shrink-0 overflow-hidden"
                  style={{ borderColor: animal.accentHex }}
                >
                  <img
                    src={animal.image}
                    alt={animal.name}
                    referrerPolicy="no-referrer"
                    className="w-[88%] h-[88%] object-contain mix-blend-multiply"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 font-display font-bold text-xl text-[#3A2514] truncate">
                    <span className="truncate">{profile.name}</span>
                    <span
                      className="shrink-0 px-2 py-0.5 rounded-lg text-[11px] font-display font-bold"
                      style={{
                        backgroundColor: THEMES[profile.progress.theme].softBg,
                        color: THEMES[profile.progress.theme].accentDarkHex,
                      }}
                    >
                      {THEMES[profile.progress.theme].label}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-sm font-bold text-[#785A3A] tabular-nums">
                    <StarIcon className="w-4 h-4" />
                    <span>{profile.progress.stars} {profile.progress.stars === 1 ? 'star' : 'stars'}</span>
                    <span>·</span>
                    <span>{profile.progress.unlockedStickerIds.length} {profile.progress.unlockedStickerIds.length === 1 ? 'sticker' : 'stickers'}</span>
                  </div>
                </div>
                {isActive && (
                  <div className="w-8 h-8 rounded-full bg-[#22C55E] text-white flex items-center justify-center shrink-0">
                    <Check className="w-5 h-5" strokeWidth={3} />
                  </div>
                )}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => {
            onClose();
            onManageInGrownUps();
          }}
          className="toy-btn w-full flex items-center justify-center gap-2 py-3 rounded-2xl bg-[#EEF2FF] text-[#3730A3] font-display font-bold text-sm border-2 border-[#C7D2FE] cursor-pointer"
        >
          <Lock className="w-4 h-4" />
          <span>Add or Edit Kids in Grown-Ups</span>
        </button>
      </div>
    </div>
  );
}
