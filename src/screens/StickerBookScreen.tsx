import React, { useEffect, useRef, useState } from 'react';
import {
  Award,
  Camera,
  CheckCircle2,
  Download,
  Lock,
  Monitor,
  Smartphone,
  Sparkles,
  Tablet,
  Trash2,
  Volume2,
} from 'lucide-react';
import {
  ANIMALS,
  ASSETS,
  BADGES,
  CustomStickerItem,
  EXTRA_STICKERS,
  MAX_CUSTOM_STICKERS,
  STICKERS,
  ThemeId,
  THEMES,
} from '../game/catalog';
import { PlayerProgress } from '../game/mathLogic';
import {
  resolveWallpaperSpec,
  WallpaperFormatId,
} from '../game/stickerBookLogic';
import {
  NatureStickerSvg,
  StarIcon,
  StickerIconSvg,
} from '../components/StorybookArt';
import { SelfieStickerModal } from '../utils/lazyModules';
import { playPopSfx, playStickerUnlockSfx, speakSequence, speakText } from '../utils/audio';
import { exportStickerBookWallpaper } from '../utils/wallpaperExport';

type StickerTrayTab = 'all' | 'friends' | 'nature' | 'rewards' | 'selfies';

const TRAY_TABS: Array<{ id: StickerTrayTab; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'friends', label: 'Friends' },
  { id: 'nature', label: 'Nature' },
  { id: 'rewards', label: 'Rewards' },
  { id: 'selfies', label: 'Selfies' },
];

interface StickerBookScreenProps {
  kidName: string;
  theme: ThemeId;
  progress: PlayerProgress;
  onToggleStickerOnScene: (stickerId: string) => void;
  onMoveSticker: (stickerId: string, xPct: number, yPct: number) => void;
  onAddCustomSticker: (sticker: CustomStickerItem) => void;
  onDeleteCustomSticker: (stickerId: string) => void;
}

const FORMAT_BUTTONS: Array<{
  id: WallpaperFormatId;
  label: string;
  icon: 'auto' | 'phone' | 'tablet' | 'pc';
}> = [
  { id: 'auto', label: 'This Screen', icon: 'auto' },
  { id: 'phone', label: 'Phone', icon: 'phone' },
  { id: 'tablet', label: 'Tablet', icon: 'tablet' },
  { id: 'pc', label: 'PC', icon: 'pc' },
];

export function StickerBookScreen({
  kidName,
  theme,
  progress,
  onToggleStickerOnScene,
  onMoveSticker,
  onAddCustomSticker,
  onDeleteCustomSticker,
}: StickerBookScreenProps) {
  const sceneRef = useRef<HTMLDivElement | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragPreview, setDragPreview] = useState<{ id: string; x: number; y: number } | null>(null);
  const [formatId, setFormatId] = useState<WallpaperFormatId>('auto');
  const [screenSize, setScreenSize] = useState<{ w: number; h: number }>(() => {
    if (typeof window === 'undefined') return { w: 1440, h: 900 };
    return {
      w: window.screen?.width || window.innerWidth || 1440,
      h: window.screen?.height || window.innerHeight || 900,
    };
  });
  const [includeRibbon, setIncludeRibbon] = useState(true);
  const [savingWallpaper, setSavingWallpaper] = useState(false);
  const [wallpaperSavedMsg, setWallpaperSavedMsg] = useState<string | null>(null);
  const [showSelfieModal, setShowSelfieModal] = useState(false);
  const [trayTab, setTrayTab] = useState<StickerTrayTab>('all');

  const activeTheme = THEMES[theme];

  useEffect(() => {
    speakSequence([{ clipId: 'ui_sticker_welcome' }], progress.voiceEnabled, {
      retryOnGestureIfBlocked: true,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const updateScreen = () => {
      setScreenSize({
        w: window.innerWidth || window.screen?.width || 1440,
        h: window.innerHeight || window.screen?.height || 900,
      });
    };
    updateScreen();
    window.addEventListener('resize', updateScreen);
    return () => window.removeEventListener('resize', updateScreen);
  }, []);

  useEffect(() => {
    if (!wallpaperSavedMsg) return;
    const t = window.setTimeout(() => setWallpaperSavedMsg(null), 5000);
    return () => window.clearTimeout(t);
  }, [wallpaperSavedMsg]);

  const activeSpec = resolveWallpaperSpec(formatId, screenSize.w, screenSize.h);
  const isPortrait = activeSpec.aspectRatio < 0.85;
  const isTabletRatio =
    !isPortrait && activeSpec.aspectRatio >= 1.15 && activeSpec.aspectRatio <= 1.5;

  const previewFrameClass = isPortrait
    ? 'w-[270px] sm:w-[310px] mx-auto'
    : isTabletRatio
      ? 'w-full max-w-[680px] mx-auto'
      : 'w-full max-w-[920px] mx-auto';

  const handleScenePointerDown = (
    e: React.PointerEvent<HTMLButtonElement>,
    stickerId: string,
    name: string
  ) => {
    e.preventDefault();
    const startX = e.clientX;
    const startY = e.clientY;
    let moved = false;

    let lastCoords: { x: number; y: number } | null = null;

    const handleMove = (ev: PointerEvent) => {
      if (Math.hypot(ev.clientX - startX, ev.clientY - startY) > 5) {
        moved = true;
        setDraggingId(stickerId);
        const rect = sceneRef.current?.getBoundingClientRect();
        if (rect && rect.width > 0 && rect.height > 0) {
          const xPct = Math.max(8, Math.min(92, ((ev.clientX - rect.left) / rect.width) * 100));
          const yPct = Math.max(12, Math.min(86, ((ev.clientY - rect.top) / rect.height) * 100));
          lastCoords = { x: xPct, y: yPct };
          setDragPreview({ id: stickerId, x: xPct, y: yPct });
        }
      }
    };

    const handleUp = () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
      setDraggingId(null);
      setDragPreview(null);
      if (moved && lastCoords) {
        onMoveSticker(stickerId, lastCoords.x, lastCoords.y);
      } else if (!moved) {
        playPopSfx(progress.soundEnabled, 1);
        speakText(name, progress.voiceEnabled);
      }
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
  };

  const handleDownloadWallpaper = async () => {
    if (savingWallpaper) return;
    setSavingWallpaper(true);
    setWallpaperSavedMsg(null);
    try {
      const result = await exportStickerBookWallpaper({
        progress,
        kidName,
        theme,
        formatId,
        screenWidth: screenSize.w,
        screenHeight: screenSize.h,
        includeAchievementBanner: includeRibbon,
      });
      playStickerUnlockSfx(progress.soundEnabled);
      setWallpaperSavedMsg(
        `Saved ${result.width}×${result.height} wallpaper! Set it as your ${activeSpec.deviceType} background or lock screen!`
      );
      speakText(
        'Yay! Your sunny sticker book wallpaper is saved!',
        progress.voiceEnabled
      );
    } catch {
      setWallpaperSavedMsg('Could not save wallpaper right now. Please try again!');
    } finally {
      setSavingWallpaper(false);
    }
  };

  const renderFormatIcon = (icon: 'auto' | 'phone' | 'tablet' | 'pc') => {
    const type = icon === 'auto' ? resolveWallpaperSpec('auto', screenSize.w, screenSize.h).deviceType : icon;
    if (type === 'phone') return <Smartphone className="w-4 h-4" />;
    if (type === 'tablet') return <Tablet className="w-4 h-4" />;
    return <Monitor className="w-4 h-4" />;
  };

  return (
    <main className="w-full max-w-6xl mx-auto px-4 sm:px-6 pb-12 pt-2">
      {showSelfieModal && (
        <React.Suspense fallback={null}>
          <SelfieStickerModal
            kidName={kidName}
            theme={theme}
            onClose={() => setShowSelfieModal(false)}
            onSaveSticker={(sticker) => {
              onAddCustomSticker(sticker);
              setShowSelfieModal(false);
              playStickerUnlockSfx(progress.soundEnabled);
              speakText(
                `Awesome selfie sticker, ${kidName}! Drag it anywhere in your meadow!`,
                progress.voiceEnabled
              );
            }}
          />
        </React.Suspense>
      )}

      {/* Header + Action Buttons */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <h1 className="font-display font-bold text-3xl sm:text-4xl text-[#3A2514]">
            My Sticker Book
          </h1>
          <p className="text-[#6B5038] font-bold text-sm sm:text-base mt-0.5">
            Decorate your sunny meadow, add your own selfie sticker, and save it as a device wallpaper!
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowSelfieModal(true)}
            disabled={progress.customStickers.length >= MAX_CUSTOM_STICKERS}
            data-testid="open-selfie-sticker-btn"
            style={{
              backgroundColor: activeTheme.accentHex,
              boxShadow: `0 4px 0 ${activeTheme.accentDarkHex}`,
            }}
            className="toy-btn flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-2xl text-white font-display font-bold text-sm sm:text-base cursor-pointer disabled:opacity-60"
          >
            <Camera className="w-5 h-5" />
            <span>Make Selfie Sticker</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadWallpaper}
            disabled={savingWallpaper}
            data-testid="save-wallpaper-btn"
            className="toy-btn flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-2xl bg-[#16A34A] text-white font-display font-bold text-sm sm:text-base shadow-[0_4px_0_#15803D] cursor-pointer disabled:opacity-60"
          >
            <Download className="w-5 h-5" />
            <span>{savingWallpaper ? 'Saving…' : 'Save Wallpaper'}</span>
          </button>

          <button
            type="button"
            onClick={() =>
              speakText(
                `You have ${progress.stars} shiny stars and ${progress.unlockedStickerIds.length + progress.customStickers.length} stickers!`,
                true
              )
            }
            className="toy-btn flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#E0F2FE] text-[#0369A1] font-display font-bold text-sm sm:text-base border-2 border-[#7DD3FC] shadow-[0_4px_0_#38BDF8] cursor-pointer"
          >
            <Volume2 className="w-5 h-5" />
            <span>Listen</span>
          </button>
        </div>
      </div>

      {/* Screen Format Bar for Wallpaper Fit */}
      <div
        className="rounded-3xl bg-[#FFFDF8]/95 border-2 border-[#E9DFC9] px-4 py-3 mb-4 flex flex-wrap items-center justify-between gap-3 shadow-xs"
        data-testid="wallpaper-format-bar"
      >
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-[#6B5038] mr-1">
            Wallpaper Size:
          </span>
          {FORMAT_BUTTONS.map((btn) => {
            const active = formatId === btn.id;
            const btnSpec = resolveWallpaperSpec(btn.id, screenSize.w, screenSize.h);
            return (
              <button
                key={btn.id}
                type="button"
                onClick={() => setFormatId(btn.id)}
                aria-pressed={active}
                data-testid={`wallpaper-format-${btn.id}`}
                style={
                  active
                    ? {
                        backgroundColor: activeTheme.softBg,
                        borderColor: activeTheme.accentHex,
                        color: activeTheme.accentDarkHex,
                      }
                    : undefined
                }
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border-2 font-display font-bold text-xs sm:text-sm cursor-pointer transition-colors ${
                  active
                    ? ''
                    : 'bg-[#FAF6EE] border-[#E5DCCB] text-[#5C442E] hover:bg-[#F3ECE0]'
                }`}
              >
                {renderFormatIcon(btn.icon)}
                <span>{btn.id === 'auto' ? btnSpec.label : btn.label}</span>
                <span className="opacity-70 text-[11px] font-body font-extrabold">
                  {btnSpec.ratioLabel}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-xs font-bold text-[#5C442E] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={includeRibbon}
              onChange={(e) => setIncludeRibbon(e.target.checked)}
              className="w-4 h-4 accent-[#F59E0B] rounded cursor-pointer"
            />
            <span>Achievement Ribbon</span>
          </label>
          <span
            className="text-xs font-display font-bold text-[#7A5B3E] tabular-nums"
            data-testid="wallpaper-dimensions-label"
          >
            {activeSpec.width} × {activeSpec.height} px
          </span>
        </div>
      </div>

      {wallpaperSavedMsg && (
        <div
          role="status"
          data-testid="wallpaper-saved-banner"
          className="mb-4 rounded-2xl bg-[#DCFCE7] border-2 border-[#86EFAC] px-4 py-3 text-sm font-bold text-[#14532D] flex items-center gap-2 anim-pop-in"
        >
          <Sparkles className="w-5 h-5 text-[#16A34A] shrink-0" />
          <span>{wallpaperSavedMsg}</span>
        </div>
      )}

      {/* Interactive Watercolor Sticker Meadow Scene sized to selected Screen Format */}
      <section className="mb-8">
        <div className={previewFrameClass}>
          <div
            ref={sceneRef}
            data-testid="sticker-meadow-canvas"
            data-wallpaper-format={activeSpec.id}
            style={{
              aspectRatio: String(activeSpec.aspectRatio),
            }}
            className="relative w-full max-h-[540px] rounded-[32px] overflow-hidden border-4 border-white shadow-[0_10px_0_#D8BE9944,0_18px_30px_rgba(74,48,24,0.14)] bg-[#E8F6D8] select-none transition-all duration-300"
          >
            <img
              src={ASSETS.stickerScene}
              alt="Sunny watercolor meadow for decorating with stickers"
              decoding="async"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover pointer-events-none"
            />

            {progress.placedStickers.length === 0 && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none p-4">
                <span className="px-5 py-2.5 rounded-2xl bg-[#FFFDF8]/90 font-display font-bold text-base sm:text-lg text-[#5C442E] shadow-sm text-center">
                  Tap any sticker below to place it here!
                </span>
              </div>
            )}

            {progress.placedStickers.map((placed) => {
              const displayX = dragPreview?.id === placed.id ? dragPreview.x : placed.x;
              const displayY = dragPreview?.id === placed.id ? dragPreview.y : placed.y;
              const custom = progress.customStickers.find(
                (c) => c.id === placed.id
              );
              if (custom) {
                return (
                  <button
                    key={placed.id}
                    type="button"
                    onPointerDown={(e) =>
                      handleScenePointerDown(e, custom.id, custom.name)
                    }
                    aria-label={`${custom.name} selfie sticker on meadow`}
                    style={{
                      left: `${displayX}%`,
                      top: `${displayY}%`,
                      transform: `translate(-50%, -50%) rotate(${placed.rotation}deg) scale(${draggingId === custom.id ? 1.2 : placed.scale})`,
                    }}
                    className="absolute w-20 h-20 sm:w-24 sm:h-24 flex items-center justify-center cursor-grab active:cursor-grabbing touch-none transition-transform"
                  >
                    <img
                      src={custom.dataUrl}
                      alt={custom.name}
                      decoding="async"
                      className="w-full h-full object-contain pointer-events-none drop-shadow-md"
                    />
                  </button>
                );
              }

              const extra = EXTRA_STICKERS.find((s) => s.id === placed.id);
              if (extra) {
                return (
                  <button
                    key={extra.id}
                    type="button"
                    onPointerDown={(e) =>
                      handleScenePointerDown(e, extra.id, extra.name)
                    }
                    aria-label={`${extra.name} sticker on meadow`}
                    style={{
                      left: `${displayX}%`,
                      top: `${displayY}%`,
                      transform: `translate(-50%, -50%) rotate(${placed.rotation}deg) scale(${draggingId === extra.id ? 1.2 : placed.scale})`,
                      backgroundColor:
                        extra.category === 'character' ? '#FFFDF8' : extra.bgHex,
                      borderColor: '#FFFFFF',
                    }}
                    className="absolute w-16 h-16 sm:w-20 sm:h-20 rounded-full border-4 shadow-lg flex items-center justify-center overflow-hidden cursor-grab active:cursor-grabbing touch-none transition-transform"
                  >
                    {extra.category === 'character' ? (
                      <img
                        src={ANIMALS[extra.animalId].image}
                        alt={extra.name}
                        decoding="async"
                        className="w-[92%] h-[92%] object-contain rounded-full pointer-events-none mix-blend-multiply"
                      />
                    ) : (
                      <NatureStickerSvg
                        icon={extra.natureIcon}
                        className="w-11 h-11 sm:w-14 sm:h-14 pointer-events-none"
                      />
                    )}
                  </button>
                );
              }

              const sticker = STICKERS.find((s) => s.id === placed.id);
              if (!sticker) return null;
              return (
                <button
                  key={sticker.id}
                  type="button"
                  onPointerDown={(e) =>
                    handleScenePointerDown(e, sticker.id, sticker.name)
                  }
                  aria-label={`${sticker.name} sticker on meadow`}
                  style={{
                    left: `${displayX}%`,
                    top: `${displayY}%`,
                    transform: `translate(-50%, -50%) rotate(${placed.rotation}deg) scale(${draggingId === sticker.id ? 1.2 : placed.scale})`,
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

            {includeRibbon && (
              <div
                className={`pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 max-w-[92%] rounded-full bg-[#FFFDF8]/95 border-2 shadow-sm text-center font-display font-bold leading-tight ${
                  isPortrait
                    ? 'px-3 py-1 text-[10px]'
                    : 'px-4 py-1.5 text-xs sm:text-sm whitespace-nowrap'
                }`}
                style={{
                  borderColor: activeTheme.accentHex,
                  color: activeTheme.inkHex,
                }}
              >
                {kidName}&apos;s Sunny Paws · ★ {progress.stars} Stars ·{' '}
                {progress.unlockedBadgeIds.length} Badges
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Sticker Tray (Selfies + Character Friends + Nature + Star Rewards) */}
      <section className="mb-9">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="font-display font-bold text-2xl text-[#3A2514]">
              Sticker Tray ({progress.placedStickers.length} on meadow)
            </h2>
            <p className="text-xs font-bold text-[#7A5B3E]">
              Tap any friend, nature, selfie, or reward sticker to add or remove it!
            </p>
          </div>
          {progress.customStickers.length >= MAX_CUSTOM_STICKERS && (
            <span className="text-xs font-bold text-[#7A5B3E]">
              Max {MAX_CUSTOM_STICKERS} selfie stickers saved — delete one to add another.
            </span>
          )}
        </div>

        {/* Category Filter Tabs */}
        <div
          role="tablist"
          aria-label="Sticker categories"
          className="inline-flex flex-wrap gap-1.5 p-1.5 rounded-2xl bg-[#F3ECE0] border-2 border-[#E5DAC5] mb-5"
        >
          {TRAY_TABS.map((tab) => {
            const active = trayTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                data-testid={`sticker-tab-${tab.id}`}
                onClick={() => setTrayTab(tab.id)}
                style={
                  active
                    ? {
                        color: activeTheme.accentDarkHex,
                      }
                    : undefined
                }
                className={`px-3.5 py-1.5 rounded-xl font-display font-bold text-xs sm:text-sm cursor-pointer transition-all ${
                  active
                    ? 'bg-white shadow-[0_2px_0_rgba(58,37,20,0.12)]'
                    : 'text-[#6B5038] hover:text-[#3A2514]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-4">
          {/* Quick Selfie Creator Card + Custom Selfie Cutout Stickers */}
          {(trayTab === 'all' || trayTab === 'selfies') && (
            <>
              <button
                type="button"
                onClick={() => setShowSelfieModal(true)}
                disabled={progress.customStickers.length >= MAX_CUSTOM_STICKERS}
                style={{
                  backgroundColor: activeTheme.softBg,
                  borderColor: activeTheme.accentHex,
                }}
                className="toy-card rounded-3xl border-3 border-dashed p-3 flex flex-col items-center justify-center text-center cursor-pointer shadow-[0_5px_0_rgba(74,48,24,0.08)] disabled:opacity-50"
              >
                <div className="w-14 h-14 rounded-full bg-white flex items-center justify-center shadow-xs">
                  <Camera
                    className="w-7 h-7"
                    style={{ color: activeTheme.accentHex }}
                    strokeWidth={2.5}
                  />
                </div>
                <span
                  className="mt-1.5 font-display font-bold text-xs sm:text-sm leading-tight"
                  style={{ color: activeTheme.accentDarkHex }}
                >
                  Add Selfie!
                </span>
              </button>

              {progress.customStickers.map((custom) => {
                const placed = progress.placedStickers.some((p) => p.id === custom.id);
                return (
                  <div
                    key={custom.id}
                    className="relative rounded-3xl border-3 p-3 flex flex-col items-center justify-center text-center bg-[#FFFDF8] border-[#FBBF24] shadow-[0_5px_0_rgba(74,48,24,0.1)]"
                  >
                    {placed && (
                      <span
                        className="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-[#22C55E] border-2 border-white text-white flex items-center justify-center shadow-sm pointer-events-none"
                        title="Placed in meadow"
                      >
                        <CheckCircle2 className="w-4 h-4" strokeWidth={3} />
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => onDeleteCustomSticker(custom.id)}
                      aria-label={`Delete selfie sticker ${custom.name}`}
                      className="absolute -top-2 -left-2 w-7 h-7 rounded-full bg-[#FFF1F2] border-2 border-[#FDA4AF] text-[#BE123C] flex items-center justify-center shadow-xs hover:bg-[#FFE4E6] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        playPopSfx(progress.soundEnabled, placed ? -1 : 2);
                        speakText(custom.name, progress.voiceEnabled);
                        onToggleStickerOnScene(custom.id);
                      }}
                      aria-label={`Toggle ${custom.name} selfie sticker on meadow`}
                      className="w-full flex flex-col items-center cursor-pointer"
                    >
                      <div className="w-14 h-14 flex items-center justify-center">
                        <img
                          src={custom.dataUrl}
                          alt={custom.name}
                          className="w-14 h-14 object-contain"
                        />
                      </div>
                      <span className="mt-1.5 font-display font-bold text-xs sm:text-sm text-[#3A2514] leading-tight truncate max-w-full">
                        {custom.name}
                      </span>
                    </button>
                  </div>
                );
              })}
            </>
          )}

          {/* Game Character Friends + Nature Stickers */}
          {EXTRA_STICKERS.filter((item) => {
            if (trayTab === 'all') return true;
            if (trayTab === 'friends') return item.category === 'character';
            if (trayTab === 'nature') return item.category === 'nature';
            return false;
          }).map((extra) => {
            const placed = progress.placedStickers.some((p) => p.id === extra.id);
            return (
              <button
                key={extra.id}
                type="button"
                data-testid={`sticker-card-${extra.id}`}
                onClick={() => {
                  playPopSfx(progress.soundEnabled, placed ? -1 : 2);
                  speakText(extra.name, progress.voiceEnabled);
                  onToggleStickerOnScene(extra.id);
                }}
                style={{
                  backgroundColor: extra.bgHex,
                  borderColor: extra.borderHex,
                }}
                className="toy-card relative rounded-3xl border-3 p-3 flex flex-col items-center justify-center text-center cursor-pointer shadow-[0_5px_0_rgba(74,48,24,0.1)]"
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
                  {extra.category === 'character' ? (
                    <div className="w-14 h-14 rounded-full bg-white border-2 border-white shadow-xs overflow-hidden flex items-center justify-center">
                      <img
                        src={ANIMALS[extra.animalId].image}
                        alt={extra.name}
                        className="w-[92%] h-[92%] object-contain rounded-full mix-blend-multiply"
                      />
                    </div>
                  ) : (
                    <NatureStickerSvg icon={extra.natureIcon} className="w-14 h-14" />
                  )}
                </div>
                <span className="mt-1.5 font-display font-bold text-xs sm:text-sm text-[#3A2514] leading-tight">
                  {extra.name}
                </span>
              </button>
            );
          })}

          {/* Built-in Star-Earned Storybook Stickers */}
          {(trayTab === 'all' || trayTab === 'rewards') &&
            STICKERS.map((sticker) => {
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
