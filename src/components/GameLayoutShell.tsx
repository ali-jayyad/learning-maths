import React, { useState } from 'react';
import { Bell, Music, Sliders, Volume2, VolumeX, X } from 'lucide-react';

export interface GameAudioControls {
  voiceEnabled: boolean;
  musicEnabled: boolean;
  soundEnabled: boolean;
  onToggleVoice: () => void;
  onToggleMusic: () => void;
  onToggleSound: () => void;
}

interface GameLayoutShellProps {
  /** Main playable puzzle card pinned cleanly at top/center */
  children: React.ReactNode;
  /** Compact secondary game controls placed cleanly in the bottom dock (difficulty/mode, etc.) */
  bottomControls: React.ReactNode;
  /** Optional quick audio state & toggles mounted compactly in the floating controls popup */
  audioControls?: GameAudioControls;
}

/**
 * Unified No-Scroll Game Frame:
 * - Main playable stage fills top & upper-middle area without vertical page scrolling.
 * - Bottom controls are hidden by default and toggle open via a floating round button in the bottom right corner.
 */
export function GameLayoutShell({
  children,
  bottomControls,
  audioControls,
}: GameLayoutShellProps) {
  const [showControls, setShowControls] = useState(false);

  return (
    <main className="relative flex-1 min-h-0 w-full max-w-6xl mx-auto px-2 sm:px-6 pb-2 sm:pb-4 pt-1 flex flex-col justify-between gap-3 overflow-hidden">
      {/* Upper Main Playable Stage (Full Screen Expanded) */}
      <div className="flex-1 min-h-0 flex flex-col justify-center overflow-y-auto sm:overflow-visible">
        {children}
      </div>

      {/* Floating Round Toggle Button in Bottom Right Corner */}
      <div className="fixed bottom-3 right-3 sm:bottom-4 sm:right-6 z-40">
        <button
          type="button"
          onClick={() => setShowControls((prev) => !prev)}
          aria-label={showControls ? 'Hide game controls' : 'Show game controls'}
          title={showControls ? 'Hide Controls' : 'Show Controls'}
          data-testid="game-controls-toggle"
          className="toy-btn w-13 h-13 sm:w-15 sm:h-15 rounded-full bg-[#F59E0B] text-white border-3 border-white shadow-[0_6px_0_#B45309] flex items-center justify-center cursor-pointer transition-transform hover:scale-110 active:scale-95"
        >
          {showControls ? (
            <X className="w-6 h-6 sm:w-7 sm:h-7" strokeWidth={2.8} />
          ) : (
            <Sliders className="w-6 h-6 sm:w-7 sm:h-7" strokeWidth={2.8} />
          )}
        </button>
      </div>

      {/* Floating Card Popup Overlay for Controls (Fixed right alignment, never overflows left) */}
      {showControls && (
        <>
          <div
            onClick={() => setShowControls(false)}
            aria-hidden="true"
            className="fixed inset-0 z-35 bg-[#16324f]/25 backdrop-blur-[1px]"
          />
          <footer
            data-testid="game-bottom-bar"
            className="fixed bottom-16 right-3 sm:bottom-20 sm:right-6 z-40 w-[calc(100vw-24px)] max-w-md rounded-[24px] bg-[#FFFDF8] border-3 border-[#D8BE99] shadow-[0_12px_32px_rgba(74,48,24,0.22)] p-3 sm:p-4 flex flex-col gap-2.5 anim-pop-in"
          >
            <div className="flex items-center justify-between border-b border-[#F0E6D2] pb-1.5">
              <span className="font-display font-bold text-xs sm:text-sm text-[#785A3A] uppercase tracking-wider">
                Game Settings
              </span>
              <button
                type="button"
                onClick={() => setShowControls(false)}
                aria-label="Close controls card"
                className="w-7 h-7 rounded-full bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A] flex items-center justify-center text-xs font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              {bottomControls}
            </div>

            {audioControls && (
              <div className="flex items-center gap-1.5 sm:gap-2 pt-1 border-t border-[#F0E6D2] mt-0.5">
                <span className="font-display font-semibold text-xs text-[#786A5A]">
                  Audio:
                </span>
                <button
                  type="button"
                  onClick={audioControls.onToggleVoice}
                  aria-label={audioControls.voiceEnabled ? 'Turn voice off' : 'Turn voice on'}
                  className={`toy-btn px-2.5 py-1.5 rounded-xl border-2 font-display font-bold text-xs flex items-center gap-1 cursor-pointer ${
                    audioControls.voiceEnabled
                      ? 'bg-[#E0F2FE] text-[#0369A1] border-[#7DD3FC]'
                      : 'bg-[#F5EFE6] text-[#786A5A] border-[#DED3C3]'
                  }`}
                >
                  {audioControls.voiceEnabled ? (
                    <Volume2 className="w-3.5 h-3.5" strokeWidth={2.5} />
                  ) : (
                    <VolumeX className="w-3.5 h-3.5" strokeWidth={2.5} />
                  )}
                  <span>Voice</span>
                </button>
                <button
                  type="button"
                  onClick={audioControls.onToggleMusic}
                  aria-label={audioControls.musicEnabled ? 'Turn music off' : 'Turn music on'}
                  className={`toy-btn px-2.5 py-1.5 rounded-xl border-2 font-display font-bold text-xs flex items-center gap-1 cursor-pointer ${
                    audioControls.musicEnabled
                      ? 'bg-[#FEF9C3] text-[#A16207] border-[#FDE047]'
                      : 'bg-[#F5EFE6] text-[#786A5A] border-[#DED3C3]'
                  }`}
                >
                  <Music className="w-3.5 h-3.5" strokeWidth={2.5} />
                  <span>Music</span>
                </button>
                <button
                  type="button"
                  onClick={audioControls.onToggleSound}
                  aria-label={audioControls.soundEnabled ? 'Turn sound effects off' : 'Turn sound effects on'}
                  className={`toy-btn px-2.5 py-1.5 rounded-xl border-2 font-display font-bold text-xs flex items-center gap-1 cursor-pointer ${
                    audioControls.soundEnabled
                      ? 'bg-[#DCFCE7] text-[#15803D] border-[#86EFAC]'
                      : 'bg-[#F5EFE6] text-[#786A5A] border-[#DED3C3]'
                  }`}
                >
                  <Bell className="w-3.5 h-3.5" strokeWidth={2.5} />
                  <span>Sfx</span>
                </button>
              </div>
            )}
          </footer>
        </>
      )}
    </main>
  );
}
