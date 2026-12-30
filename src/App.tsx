import React, { Suspense, useEffect, useRef, useState } from 'react';
import {
  ActivityId,
  AnimalId,
  BADGES,
  ScreenId,
  STICKERS,
  ThemeId,
} from './game/catalog';
import {
  ActivityDifficulty,
  addCustomSticker,
  createInitialProgress,
  deleteCustomSticker,
  movePlacedSticker,
  PlayerProgress,
  recordCorrectAnswer,
  recordGentleRetry,
  saveProgress,
  setActivityDifficulty,
  toggleStickerPlacement,
} from './game/mathLogic';
import {
  addKidProfile,
  deleteKidProfile,
  getActiveProfile,
  loadProfilesStore,
  ProfilesStore,
  saveProfilesStore,
  switchKidProfile,
  updateActiveProfileProgress,
  updateKidProfileMeta,
} from './game/profiles';
import { PlayHeader } from './components/PlayHeader';
import { ConfettiBurst } from './components/ConfettiBurst';
import { OfflineIndicator } from './components/OfflineIndicator';
import { TitleScreen } from './screens/TitleScreen';
import {
  CompareScreen,
  CountingBasketScreen,
  FingerCountingScreen,
  GrownUpModal,
  HubScreen,
  MathQuizScreen,
  NumberTraceScreen,
  OrderScreen,
  PatternsScreen,
  ProfileSwitcherModal,
  ShapesScreen,
  StickerBookScreen,
  SunnyClockScreen,
} from './utils/lazyModules';
import {
  playPopSfx,
  playStickerUnlockSfx,
  playTapSfx,
  resumeVoiceAudioOnVisibility,
  setVoiceStyle,
  speakSequence,
  speakText,
  stopSpeaking,
  unlockVoiceAudio,
} from './utils/audio';
import {
  isMusicRunning,
  pauseMusicForBackground,
  prewarmMusic,
  setMusicEnabled,
  tryAutoStartMusic,
  unlockMusic,
} from './utils/music';
import { StarIcon, StickerIconSvg } from './components/StorybookArt';
import { preloadCoreArtwork, warmAppShellOffline } from './utils/offlineManager';

export default function App() {
  const [screen, setScreen] = useState<ScreenId>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') return 'hub';
    }
    return 'title';
  });
  const [store, setStore] = useState<ProfilesStore>(() => loadProfilesStore());
  const storeRef = useRef(store);
  const [confettiKey, setConfettiKey] = useState(0);
  const [showGrownUps, setShowGrownUps] = useState(false);
  const [showProfiles, setShowProfiles] = useState(false);
  const [showGameControls, setShowGameControls] = useState(false);
  const [toastReward, setToastReward] = useState<{
    title: string;
    subtitle: string;
    stickerIcon?: (typeof STICKERS)[number]['icon'];
  } | null>(null);

  const activeProfile = getActiveProfile(store);
  const progress = activeProfile.progress;

  const commitStore = (next: ProfilesStore) => {
    storeRef.current = next;
    setStore(next);
    saveProfilesStore(next);
    saveProgress(getActiveProfile(next).progress);
  };

  const updateProgress = (updater: (prev: PlayerProgress) => PlayerProgress) => {
    const currentProgress = getActiveProfile(storeRef.current).progress;
    const nextProgress = updater(currentProgress);
    commitStore(updateActiveProfileProgress(storeRef.current, nextProgress));
    return nextProgress;
  };

  useEffect(() => {
    storeRef.current = store;
    saveProfilesStore(store);
    const active = getActiveProfile(store);
    saveProgress(active.progress);
    setMusicEnabled(active.progress.musicEnabled);
    setVoiceStyle(active.progress.voiceStyle);
    document.documentElement.dataset.theme = active.progress.theme;
  }, [store]);

  // Prewarm artwork & offline shell; only synthesize meadow music WAV during idle time when music is ON
  useEffect(() => {
    preloadCoreArtwork();
    warmAppShellOffline();
    const startMusicIdle = () => {
      if (getActiveProfile(storeRef.current).progress.musicEnabled) {
        prewarmMusic();
        if (!isMusicRunning()) {
          tryAutoStartMusic();
        }
      }
    };
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
    };
    if (typeof win.requestIdleCallback === 'function') {
      win.requestIdleCallback(startMusicIdle, { timeout: 600 });
    } else {
      window.setTimeout(startMusicIdle, 250);
    }
    const gestureEvents = ['touchend', 'click', 'keydown', 'pointerup'] as const;
    const handleGesture = () => {
      unlockVoiceAudio();
      if (!getActiveProfile(storeRef.current).progress.musicEnabled) return;
      if (!isMusicRunning()) {
        unlockMusic();
      }
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        pauseMusicForBackground();
      } else if (document.visibilityState === 'visible') {
        resumeVoiceAudioOnVisibility();
        if (
          getActiveProfile(storeRef.current).progress.musicEnabled &&
          !isMusicRunning()
        ) {
          unlockMusic();
        }
      }
    };
    gestureEvents.forEach((evt) => {
      window.addEventListener(evt, handleGesture, { capture: true, passive: true });
    });
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      gestureEvents.forEach((evt) => {
        window.removeEventListener(evt, handleGesture, { capture: true });
      });
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  useEffect(() => {
    document.body.dataset.state = screen === 'title' ? 'title' : 'playing';
  }, [screen]);

  useEffect(() => {
    if (!toastReward) return;
    const timer = window.setTimeout(() => setToastReward(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toastReward]);

  const navigate = (next: ScreenId) => {
    playTapSfx(getActiveProfile(storeRef.current).progress.soundEnabled);
    stopSpeaking();
    setShowGameControls(false);
    setScreen(next);
  };

  const handleRoundComplete = (activity: ActivityId, stars = 1) => {
    const currentProgress = getActiveProfile(storeRef.current).progress;
    const result = recordCorrectAnswer(currentProgress, activity, stars);
    commitStore(updateActiveProfileProgress(storeRef.current, result.progress));
    setConfettiKey((k) => k + 1);

    if (result.leveledUp) {
      playStickerUnlockSfx(result.progress.soundEnabled);
      setToastReward({
        title: 'Level Up! Growing Star!',
        subtitle: 'You unlocked bigger fun challenges!',
      });
    } else if (result.newStickerIds.length > 0) {
      const st = STICKERS.find((s) => s.id === result.newStickerIds[0]);
      if (st) {
        playStickerUnlockSfx(result.progress.soundEnabled);
        setToastReward({
          title: `New Sticker: ${st.name}!`,
          subtitle: 'Check your Sticker Book to place it!',
          stickerIcon: st.icon,
        });
      }
    } else if (result.newBadgeIds.length > 0) {
      const bd = BADGES.find((b) => b.id === result.newBadgeIds[0]);
      if (bd) {
        playStickerUnlockSfx(result.progress.soundEnabled);
        setToastReward({
          title: `Badge Earned: ${bd.name}!`,
          subtitle: bd.description,
        });
      }
    }

    return {
      newStickerIds: result.newStickerIds,
      newBadgeIds: result.newBadgeIds,
      leveledUp: result.leveledUp,
      newDifficulty: result.newDifficulty,
    };
  };

  const handleChangeDifficulty = (activity: ActivityId, diff: ActivityDifficulty) => {
    updateProgress((prev) => setActivityDifficulty(prev, activity, diff));
  };

  const handleGentleRetry = (activity?: ActivityId) => {
    const before = getActiveProfile(storeRef.current).progress;
    const prevDiff = activity ? before.activityDifficulty[activity] : 'easy';
    const after = updateProgress((prev) => recordGentleRetry(prev, activity));
    if (activity && prevDiff === 'medium' && after.activityDifficulty[activity] === 'easy') {
      setToastReward({
        title: 'Cozy Warm-Up!',
        subtitle: 'Switched back to gentle puzzles for you!',
      });
    }
  };

  const handleToggleVoice = () => {
    updateProgress((prev) => {
      const nextVoice = !prev.voiceEnabled;
      if (!nextVoice) stopSpeaking();
      else speakSequence([{ clipId: 'ui_voice_on' }], true);
      return { ...prev, voiceEnabled: nextVoice };
    });
  };

  const handleToggleSound = () => {
    updateProgress((prev) => {
      const nextSound = !prev.soundEnabled;
      if (nextSound) playPopSfx(true, 1);
      return { ...prev, soundEnabled: nextSound };
    });
  };

  const handleToggleMusic = () => {
    const currentMusic = getActiveProfile(storeRef.current).progress.musicEnabled;
    const nextMusic = !currentMusic;
    setMusicEnabled(nextMusic);
    if (nextMusic) {
      unlockMusic();
    }
    updateProgress((prev) => ({ ...prev, musicEnabled: !prev.musicEnabled }));
  };

  const handleResetProgress = () => {
    const fresh = createInitialProgress();
    commitStore(updateActiveProfileProgress(storeRef.current, fresh));
    setToastReward({
      title: `${getActiveProfile(storeRef.current).name}'s Progress Reset`,
      subtitle: 'Ready for a fresh math adventure!',
    });
  };

  const handleSelectProfile = (profileId: string) => {
    const next = switchKidProfile(storeRef.current, profileId);
    commitStore(next);
    const chosen = getActiveProfile(next);
    playPopSfx(chosen.progress.soundEnabled, 2);
    speakText(`Hi ${chosen.name}! Let us play!`, chosen.progress.voiceEnabled);
  };

  const handleChangeTheme = (theme: ThemeId) => {
    const active = getActiveProfile(storeRef.current);
    if (active.progress.theme === theme) return;
    document.documentElement.dataset.theme = theme;
    playPopSfx(active.progress.soundEnabled, theme === 'girl' ? 2 : 1);
    updateProgress((prev) => ({ ...prev, theme }));
  };

  const handleAddProfile = (name: string, avatar: AnimalId, theme: ThemeId) => {
    const res = addKidProfile(storeRef.current, name, avatar, theme);
    if (res.created) {
      commitStore(res.store);
      setToastReward({
        title: `Welcome, ${res.created.name}!`,
        subtitle: 'New star album ready!',
      });
    }
  };

  const handleUpdateProfile = (profileId: string, name: string, avatar: AnimalId) => {
    commitStore(updateKidProfileMeta(storeRef.current, profileId, name, avatar));
  };

  const handleDeleteProfile = (profileId: string) => {
    commitStore(deleteKidProfile(storeRef.current, profileId));
  };

  const screenTitle: Record<ScreenId, string> = {
    title: 'Sunny Paws Math',
    hub: 'Sunny Paws Math',
    counting: 'Basket Count',
    fingers: 'Finger Fun',
    addition: 'Add Together',
    subtraction: 'Take Away',
    compare: 'More or Fewer',
    patterns: 'Patterns',
    shapes: 'Shape Match',
    order: 'Number Order',
    tracing: 'Number Trace',
    clock: 'Sunny Clock',
    stickers: 'Sticker Book',
  };

  const isGameScreen =
    screen !== 'title' && screen !== 'hub' && screen !== 'stickers';

  const audioControls = {
    voiceEnabled: progress.voiceEnabled,
    musicEnabled: progress.musicEnabled,
    soundEnabled: progress.soundEnabled,
    onToggleVoice: handleToggleVoice,
    onToggleMusic: handleToggleMusic,
    onToggleSound: handleToggleSound,
  };

  return (
    <div
      data-theme={progress.theme}
      className={`${
        isGameScreen ? 'h-[100dvh] overflow-hidden' : 'min-h-screen'
      } w-full app-theme-bg relative flex flex-col`}
    >
      <ConfettiBurst activeKey={confettiKey} theme={progress.theme} />
      <OfflineIndicator />

      {/* Celebratory Sticker / Badge / Level Up Toast */}
      {toastReward && (
        <div
          role="status"
          className="fixed top-20 right-4 sm:right-6 z-50 flex items-center gap-3 px-4 py-3 rounded-3xl bg-[#FFFDF8] border-4 border-[#FBBF24] shadow-[0_7px_0_#D97706,0_16px_30px_rgba(74,48,24,0.2)] anim-pop-in max-w-xs"
        >
          <div className="w-11 h-11 rounded-2xl bg-[#FEF3C7] flex items-center justify-center shrink-0">
            {toastReward.stickerIcon ? (
              <StickerIconSvg
                icon={toastReward.stickerIcon}
                className="w-9 h-9"
              />
            ) : (
              <StarIcon className="w-8 h-8" />
            )}
          </div>
          <div>
            <p className="font-display font-bold text-base text-[#3A2514] leading-tight">
              {toastReward.title}
            </p>
            <p className="text-xs font-bold text-[#7A5B3E]">
              {toastReward.subtitle}
            </p>
          </div>
        </div>
      )}

      {showProfiles && (
        <Suspense fallback={null}>
          <ProfileSwitcherModal
            profiles={store.profiles}
            activeProfileId={store.activeProfileId}
            onSelectProfile={handleSelectProfile}
            onClose={() => setShowProfiles(false)}
          />
        </Suspense>
      )}

      {showGrownUps && (
        <Suspense fallback={null}>
          <GrownUpModal
            profiles={store.profiles}
            activeProfile={activeProfile}
            progress={progress}
            onClose={() => setShowGrownUps(false)}
            onSelectProfile={handleSelectProfile}
            onAddProfile={handleAddProfile}
            onUpdateProfile={handleUpdateProfile}
            onDeleteProfile={handleDeleteProfile}
            onChangeTheme={handleChangeTheme}
            onToggleVoice={handleToggleVoice}
            onToggleSound={handleToggleSound}
            onToggleMusic={handleToggleMusic}
            onResetProgress={handleResetProgress}
          />
        </Suspense>
      )}

      {screen === 'title' ? (
        <TitleScreen
          theme={progress.theme}
          voiceEnabled={progress.voiceEnabled}
          musicEnabled={progress.musicEnabled}
          onToggleMusic={handleToggleMusic}
          onUnlockMusic={unlockMusic}
          onOpenGrownUps={() => setShowGrownUps(true)}
          onStart={() => {
            unlockMusic();
            navigate('hub');
          }}
          onSayHello={() => {
            unlockMusic();
            speakSequence([{ clipId: 'ui_title_welcome' }], true);
          }}
        />
      ) : (
        <>
          <PlayHeader
            title={screenTitle[screen]}
            stars={progress.stars}
            activeProfile={activeProfile}
            voiceEnabled={progress.voiceEnabled}
            soundEnabled={progress.soundEnabled}
            musicEnabled={progress.musicEnabled}
            showBack={screen !== 'hub'}
            compact={isGameScreen}
            showControls={showGameControls}
            onBack={() => navigate('hub')}
            onHome={() => navigate('title')}
            onOpenStickers={() => navigate('stickers')}
            onOpenProfiles={() => setShowProfiles(true)}
            onToggleVoice={handleToggleVoice}
            onToggleSound={handleToggleSound}
            onToggleMusic={handleToggleMusic}
            onToggleControls={() => setShowGameControls(!showGameControls)}
          />

          <Suspense
            fallback={
              <div className="flex-1 flex items-center justify-center p-8">
                <div className="px-6 py-3 rounded-2xl bg-[#FFFDF8]/90 border-2 border-[#E6DAC5] font-display font-bold text-[#6B5038] shadow-sm">
                  Loading sunny meadow…
                </div>
              </div>
            }
          >
            {screen === 'hub' && (
              <HubScreen
                activeName={activeProfile.name}
                theme={progress.theme}
                voiceEnabled={progress.voiceEnabled}
                progress={progress}
                onSelectActivity={(act) => navigate(act)}
                onOpenStickers={() => navigate('stickers')}
                onSpeakWelcome={() =>
                  speakSequence([{ clipId: 'ui_hub_listen_games' }], true)
                }
              />
            )}

            {screen === 'tracing' && (
              <NumberTraceScreen
                key={`tracing-${activeProfile.id}`}
                initialDifficulty={progress.activityDifficulty.tracing}
                voiceEnabled={progress.voiceEnabled}
                soundEnabled={progress.soundEnabled}
                audioControls={audioControls}
                showControls={showGameControls}
                onToggleControls={() => setShowGameControls(!showGameControls)}
                onChangeDifficulty={(d) => handleChangeDifficulty('tracing', d)}
                onRoundComplete={(s) => handleRoundComplete('tracing', s)}
                onGoHub={() => navigate('hub')}
              />
            )}

            {screen === 'clock' && (
              <SunnyClockScreen
                key={`clock-${activeProfile.id}`}
                initialDifficulty={progress.activityDifficulty.clock}
                voiceEnabled={progress.voiceEnabled}
                soundEnabled={progress.soundEnabled}
                audioControls={audioControls}
                showControls={showGameControls}
                onToggleControls={() => setShowGameControls(!showGameControls)}
                onChangeDifficulty={(d) => handleChangeDifficulty('clock', d)}
                onRoundComplete={(s) => handleRoundComplete('clock', s)}
                onGentleRetry={() => handleGentleRetry('clock')}
                onGoHub={() => navigate('hub')}
              />
            )}

            {screen === 'counting' && (
              <CountingBasketScreen
                key={`counting-${activeProfile.id}`}
                initialDifficulty={progress.activityDifficulty.counting}
                voiceEnabled={progress.voiceEnabled}
                soundEnabled={progress.soundEnabled}
                audioControls={audioControls}
                showControls={showGameControls}
                onToggleControls={() => setShowGameControls(!showGameControls)}
                onChangeDifficulty={(d) => handleChangeDifficulty('counting', d)}
                onRoundComplete={(s) => handleRoundComplete('counting', s)}
                onGoHub={() => navigate('hub')}
              />
            )}

            {screen === 'fingers' && (
              <FingerCountingScreen
                key={`fingers-${activeProfile.id}`}
                voiceEnabled={progress.voiceEnabled}
                soundEnabled={progress.soundEnabled}
                audioControls={audioControls}
                showControls={showGameControls}
                onToggleControls={() => setShowGameControls(!showGameControls)}
                onRoundComplete={(s) => handleRoundComplete('fingers', s)}
                onGentleRetry={() => handleGentleRetry('fingers')}
                onGoHub={() => navigate('hub')}
              />
            )}

            {screen === 'addition' && (
              <MathQuizScreen
                key={`addition-${activeProfile.id}`}
                operation="add"
                initialDifficulty={progress.activityDifficulty.addition}
                voiceEnabled={progress.voiceEnabled}
                soundEnabled={progress.soundEnabled}
                audioControls={audioControls}
                showControls={showGameControls}
                onToggleControls={() => setShowGameControls(!showGameControls)}
                onChangeDifficulty={(d) => handleChangeDifficulty('addition', d)}
                onRoundComplete={(s) => handleRoundComplete('addition', s)}
                onGentleRetry={() => handleGentleRetry('addition')}
                onGoHub={() => navigate('hub')}
              />
            )}

            {screen === 'subtraction' && (
              <MathQuizScreen
                key={`subtraction-${activeProfile.id}`}
                operation="sub"
                initialDifficulty={progress.activityDifficulty.subtraction}
                voiceEnabled={progress.voiceEnabled}
                soundEnabled={progress.soundEnabled}
                audioControls={audioControls}
                showControls={showGameControls}
                onToggleControls={() => setShowGameControls(!showGameControls)}
                onChangeDifficulty={(d) => handleChangeDifficulty('subtraction', d)}
                onRoundComplete={(s) => handleRoundComplete('subtraction', s)}
                onGentleRetry={() => handleGentleRetry('subtraction')}
                onGoHub={() => navigate('hub')}
              />
            )}

            {screen === 'compare' && (
              <CompareScreen
                key={`compare-${activeProfile.id}`}
                initialDifficulty={progress.activityDifficulty.compare}
                voiceEnabled={progress.voiceEnabled}
                soundEnabled={progress.soundEnabled}
                audioControls={audioControls}
                showControls={showGameControls}
                onToggleControls={() => setShowGameControls(!showGameControls)}
                onChangeDifficulty={(d) => handleChangeDifficulty('compare', d)}
                onRoundComplete={(s) => handleRoundComplete('compare', s)}
                onGentleRetry={() => handleGentleRetry('compare')}
                onGoHub={() => navigate('hub')}
              />
            )}

            {screen === 'patterns' && (
              <PatternsScreen
                key={`patterns-${activeProfile.id}`}
                initialDifficulty={progress.activityDifficulty.patterns}
                voiceEnabled={progress.voiceEnabled}
                soundEnabled={progress.soundEnabled}
                audioControls={audioControls}
                showControls={showGameControls}
                onToggleControls={() => setShowGameControls(!showGameControls)}
                onChangeDifficulty={(d) => handleChangeDifficulty('patterns', d)}
                onRoundComplete={(s) => handleRoundComplete('patterns', s)}
                onGentleRetry={() => handleGentleRetry('patterns')}
                onGoHub={() => navigate('hub')}
              />
            )}

            {screen === 'shapes' && (
              <ShapesScreen
                key={`shapes-${activeProfile.id}`}
                initialDifficulty={progress.activityDifficulty.shapes}
                voiceEnabled={progress.voiceEnabled}
                soundEnabled={progress.soundEnabled}
                audioControls={audioControls}
                showControls={showGameControls}
                onToggleControls={() => setShowGameControls(!showGameControls)}
                onChangeDifficulty={(d) => handleChangeDifficulty('shapes', d)}
                onRoundComplete={(s) => handleRoundComplete('shapes', s)}
                onGentleRetry={() => handleGentleRetry('shapes')}
                onGoHub={() => navigate('hub')}
              />
            )}

            {screen === 'order' && (
              <OrderScreen
                key={`order-${activeProfile.id}`}
                initialDifficulty={progress.activityDifficulty.order}
                voiceEnabled={progress.voiceEnabled}
                soundEnabled={progress.soundEnabled}
                audioControls={audioControls}
                showControls={showGameControls}
                onToggleControls={() => setShowGameControls(!showGameControls)}
                onChangeDifficulty={(d) => handleChangeDifficulty('order', d)}
                onRoundComplete={(s) => handleRoundComplete('order', s)}
                onGentleRetry={() => handleGentleRetry('order')}
                onGoHub={() => navigate('hub')}
              />
            )}

            {screen === 'stickers' && (
              <StickerBookScreen
                kidName={activeProfile.name}
                theme={progress.theme}
                progress={progress}
                onToggleStickerOnScene={(id) =>
                  updateProgress((prev) => toggleStickerPlacement(prev, id))
                }
                onMoveSticker={(id, x, y) =>
                  updateProgress((prev) => movePlacedSticker(prev, id, x, y))
                }
                onAddCustomSticker={(sticker) =>
                  updateProgress((prev) => addCustomSticker(prev, sticker))
                }
                onDeleteCustomSticker={(id) =>
                  updateProgress((prev) => deleteCustomSticker(prev, id))
                }
              />
            )}
          </Suspense>
        </>
      )}
    </div>
  );
}
