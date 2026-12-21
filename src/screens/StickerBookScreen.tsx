import React, { useEffect, useRef, useState } from 'react';
import { Award, CheckCircle2, Lock, Volume2 } from 'lucide-react';
import { ASSETS, BADGES, STICKERS } from '../game/catalog';
import { PlayerProgress } from '../game/mathLogic';
import { StarIcon, StickerIconSvg } from '../components/StorybookArt';
import { playPopSfx, speakSequence, speakText } from '../utils/audio';

interface StickerBookScreenProps {
  progress: PlayerProgress;
  onToggleStickerOnScene: (stickerId: string) => void;
  onMoveSticker: (stickerId: string, xPct: number, yPct: number) => void;
}

export function StickerBookScreen({
  progress,
  onToggleStickerOnScene,
  onMoveSticker,
}: StickerBookScreenProps) {
  const sceneRef = useRef<HTMLDivElement | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);

  useEffect(() => {
    speakSequence([{ clipId: 'ui_sticker_welcome' }], progress.voiceEnabled);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleScenePointerDown = (
    e: React.PointerEvent<HTMLButtonElement>,
    stickerId: string,
    name: string
  ) => {
    e.preventDefault();
    const startX = e.clientX;
    const startY = e.clientY;
    let moved = false;

    const handleMove = (ev: PointerEvent) => {
      if (Math.hypot(ev.clientX - startX, ev.clientY - startY) > 5) {
        moved = true;
        setDraggingId(stickerId);
        const rect = sceneRef.current?.getBoundingClientRect();
        if (rect) {
          const xPct = ((ev.clientX - rect.left) / rect.width) * 100;
          const yPct = ((ev.clientY - rect.top) / rect.height) * 100;
          onMoveSticker(stickerId, xPct, yPct);
        }
      }
    };

    const handleUp = () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      setDraggingId(null);
      if (!moved) {
        playPopSfx(progress.soundEnabled, 1);
        speakText(name, progress.voiceEnabled);
      }
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
  };

  return (
    <main className="w-full max-w-6xl mx-auto px-4 sm:px-6 pb-12 pt-2">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <h1 className="font-display font-bold text-3xl sm:text-4xl text-[#3A2514]">
            My Sticker Book
          </h1>
          <p className="text-[#6B5038] font-bold text-base sm:text-lg mt-0.5">
            Tap any unlocked sticker to put it in your sunny meadow and drag it around!
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            speakText(
              `You have ${progress.stars} shiny stars and ${progress.unlockedStickerIds.length} stickers!`,
              true
            )
          }
          className="toy-btn flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[#E0F2FE] text-[#0369A1] font-display font-bold text-base border-2 border-[#7DD3FC] shadow-[0_4px_0_#38BDF8] cursor-pointer"
        >
          <Volume2 className="w-5 h-5" />
          <span>Listen</span>
        </button>
      </div>

      {/* Interactive Watercolor Sticker Meadow Scene */}
      <section className="rounded-[32px] overflow-hidden border-4 border-white shadow-[0_10px_0_#D8BE9944,0_18px_30px_rgba(74,48,24,0.12)] mb-8">
        <div
          ref={sceneRef}
          className="relative w-full aspect-[16/8] min-h-[240px] max-h-[420px] bg-[#E8F6D8] overflow-hidden select-none"
        >
          <img
            src={ASSETS.stickerScene}
            alt="Sunny watercolor meadow for decorating with stickers"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover pointer-events-none"
          />

          {progress.placedStickers.length === 0 && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <span className="px-5 py-2.5 rounded-2xl bg-[#FFFDF8]/90 font-display font-bold text-lg text-[#5C442E] shadow-sm">
                Tap a sticker below to place it here!
              </span>
            </div>
          )}

          {progress.placedStickers.map((placed) => {
            const sticker = STICKERS.find((s) => s.id === placed.id);
            if (!sticker) return null;
            return (
              <button
                key={placed.id}
                type="button"
                onPointerDown={(e) =>
                  handleScenePointerDown(e, sticker.id, sticker.name)
                }
                aria-label={`${sticker.name} sticker on meadow`}
                style={{
                  left: `${placed.x}%`,
                  top: `${placed.y}%`,
                  transform: `translate(-50%, -50%) rotate(${placed.rotation}deg) scale(${draggingId === sticker.id ? 1.2 : 1})`,
                  backgroundColor: sticker.bgHex,
                  borderColor: '#FFFFFF',
                }}
                className="absolute w-16 h-16 sm:w-20 sm:h-20 rounded-full border-4 shadow-lg flex items-center justify-center cursor-grab active:cursor-grabbing touch-none transition-transform"
              >
                <StickerIconSvg
                  icon={sticker.icon}
                  className="w-11 h-11 sm:w-14 sm:h-14 pointer-events-none"
                />
              </button>
            );
          })}
        </div>
      </section>

      {/* Sticker Tray */}
      <section className="mb-9">
        <h2 className="font-display font-bold text-2xl text-[#3A2514] mb-4">
          Stickers ({progress.unlockedStickerIds.length}/{STICKERS.length})
        </h2>
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-4">
          {STICKERS.map((sticker) => {
            const unlocked = progress.unlockedStickerIds.includes(sticker.id);
            const placed = progress.placedStickers.some(
              (p) => p.id === sticker.id
            );

            return (
              <button
                key={sticker.id}
                type="button"
                disabled={!unlocked}
                onClick={() => {
                  if (!unlocked) return;
                  playPopSfx(progress.soundEnabled, placed ? -1 : 2);
                  speakText(sticker.name, progress.voiceEnabled);
                  onToggleStickerOnScene(sticker.id);
                }}
                style={{
                  backgroundColor: unlocked ? sticker.bgHex : '#F3EEE4',
                  borderColor: unlocked ? sticker.borderHex : '#D8CFC0',
                }}
                className={`relative rounded-3xl border-3 p-3 flex flex-col items-center justify-center text-center transition-all ${
                  unlocked
                    ? 'toy-card cursor-pointer shadow-[0_5px_0_rgba(74,48,24,0.1)]'
                    : 'opacity-70 cursor-not-allowed'
                }`}
              >
                {placed && (
                  <span
                    className="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-[#22C55E] border-2 border-white text-white flex items-center justify-center shadow-sm"
                    title="Placed in meadow"
                  >
                    <CheckCircle2 className="w-4 h-4" strokeWidth={3} />
                  </span>
                )}
                <div className="w-14 h-14 flex items-center justify-center">
                  {unlocked ? (
                    <StickerIconSvg icon={sticker.icon} className="w-14 h-14" />
                  ) : (
                    <Lock className="w-8 h-8 text-[#9A8B76]" strokeWidth={2.5} />
                  )}
                </div>
                <span className="mt-1.5 font-display font-bold text-xs sm:text-sm text-[#3A2514] leading-tight">
                  {sticker.name}
                </span>
                {!unlocked && (
                  <span className="mt-0.5 text-xs font-bold text-[#7A6A56] flex items-center gap-1 tabular-nums">
                    <StarIcon className="w-3.5 h-3.5" />
                    {sticker.unlockStars}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Achievement Badges */}
      <section>
        <h2 className="font-display font-bold text-2xl text-[#3A2514] mb-4">
          Badges ({progress.unlockedBadgeIds.length}/{BADGES.length})
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {BADGES.map((badge) => {
            const unlocked = progress.unlockedBadgeIds.includes(badge.id);
            const currentVal =
              badge.kind === 'total'
                ? progress.stars
                : badge.kind === 'streak'
                  ? progress.bestStreak
                  : progress.completedByActivity[badge.kind] ?? 0;
            const pct = Math.min(
              100,
              Math.round((currentVal / badge.goal) * 100)
            );

            return (
              <div
                key={badge.id}
                className="rounded-3xl bg-[#FFFDF8] border-3 p-4 flex items-center gap-4 shadow-[0_6px_0_rgba(74,48,24,0.06)]"
                style={{
                  borderColor: unlocked ? badge.colorHex : '#E5DCCB',
                }}
              >
                <div
                  className="w-16 h-16 rounded-2xl border-3 flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: unlocked ? badge.accentHex : '#EFEAE0',
                    borderColor: unlocked ? badge.colorHex : '#D4C8B6',
                  }}
                >
                  <Award
                    className="w-9 h-9"
                    style={{
                      color: unlocked ? badge.colorHex : '#9A8B76',
                    }}
                    strokeWidth={2.5}
                  />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display font-bold text-lg text-[#3A2514] truncate">
                      {badge.name}
                    </h3>
                    {unlocked && (
                      <span className="text-xs font-display font-bold text-[#15803D]">
                        Earned
                      </span>
                    )}
                  </div>
                  <p className="text-xs sm:text-sm font-bold text-[#6B5038]">
                    {badge.description}
                  </p>
                  <div className="mt-2 flex items-center gap-2">
                    <div className="flex-1 h-2.5 rounded-full bg-[#EFE7D8] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: unlocked ? '#22C55E' : badge.colorHex,
                        }}
                      />
                    </div>
                    <span className="text-xs font-display font-bold text-[#5C442E] tabular-nums">
                      {Math.min(currentVal, badge.goal)}/{badge.goal}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </main>
  );
}
