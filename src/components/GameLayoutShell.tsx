import React from 'react';
import { Bell, Music, Volume2, VolumeX } from 'lucide-react';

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
  /** Compact secondary game controls placed cleanly in the bottom dock (difficulty/mode, hint, listen, etc.) */
  bottomControls: React.ReactNode;
  /** Optional quick audio state & toggles mounted compactly at the right side of the bottom control bar */
  audioControls?: GameAudioControls;
}

/**
 * Unified No-Scroll Game Frame:
 * - Main playable stage fills top & upper-middle area without vertical page scrolling.
 * - Compact secondary controls sit cleanly anchored in a slim bottom dock.
 */
export function GameLayoutShell({
  children,
  bottomControls,
  audioControls,
}: GameLayoutShellProps) {
  return (
    <main className="flex-1 min-h-0 w-full max-w-5xl mx-auto px-2.5 sm:px-6 pb-2 sm:pb-3 pt-0.5 flex flex-col justify-between gap-2 overflow-hidden">
      {/* Upper Main Playable Stage */}
      <div className="flex-1 min-h-0 flex flex-col justify-start overflow-y-auto sm:overflow-visible">
        {children}
      </div>

      {/* Compact Bottom Control Bar */}
      <footer
        data-testid="game-bottom-bar"
        className="shrink-0 w-full rounded-[22px] bg-[#FFFDF8]/95 border-2 border-[#E9D7BC] shadow-[0_4px_0_#D8BE99] px-2.5 sm:px-4 py-1.5 sm:py-2 flex flex-wrap items-center justify-between gap-1.5 sm:gap-2"
      >
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          {bottomControls}
        </div>

        {audioControls && (
          <div className="flex items-center gap-1 sm:gap-1.5 ml-auto shrink-0">
            <button
              type="button"
              onClick={audioControls.onToggleVoice}
              aria-label={audioControls.voiceEnabled ? 'Turn voice off' : 'Turn voice on'}
              title={audioControls.voiceEnabled ? 'Voice On' : 'Voice Off'}
              className={`toy-btn p-1.5 sm:p-2 rounded-xl border-2 cursor-pointer ${
                audioControls.voiceEnabled
                  ? 'bg-[#E0F2FE] text-[#0369A1] border-[#7DD3FC]'
                  : 'bg-[#F5EFE6] text-[#786A5A] border-[#DED3C3]'
              }`}
            >
              {audioControls.voiceEnabled ? (
                <Volume2 className="w-4 h-4" strokeWidth={2.5} />
              ) : (
                <VolumeX className="w-4 h-4" strokeWidth={2.5} />
              )}
            </button>
            <button
              type="button"
              onClick={audioControls.onToggleMusic}
              aria-label={audioControls.musicEnabled ? 'Turn music off' : 'Turn music on'}
              title={audioControls.musicEnabled ? 'Music On' : 'Music Off'}
              className={`toy-btn p-1.5 sm:p-2 rounded-xl border-2 cursor-pointer ${
                audioControls.musicEnabled
                  ? 'bg-[#FEF9C3] text-[#A16207] border-[#FDE047]'
                  : 'bg-[#F5EFE6] text-[#786A5A] border-[#DED3C3]'
              }`}
            >
              <Music className="w-4 h-4" strokeWidth={2.5} />
            </button>
            <button
              type="button"
              onClick={audioControls.onToggleSound}
              aria-label={audioControls.soundEnabled ? 'Turn sound effects off' : 'Turn sound effects on'}
              title={audioControls.soundEnabled ? 'Sounds On' : 'Sounds Off'}
              className={`toy-btn p-1.5 sm:p-2 rounded-xl border-2 cursor-pointer ${
                audioControls.soundEnabled
                  ? 'bg-[#DCFCE7] text-[#15803D] border-[#86EFAC]'
                  : 'bg-[#F5EFE6] text-[#786A5A] border-[#DED3C3]'
              }`}
            >
              <Bell className="w-4 h-4" strokeWidth={2.5} />
            </button>
          </div>
        )}
      </footer>
    </main>
  );
}
