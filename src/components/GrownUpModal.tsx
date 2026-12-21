import React, { useState } from 'react';
import {
  Award,
  Bell,
  CheckCircle2,
  Download,
  HardDrive,
  Lock,
  Music,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  ACTIVITY_META,
  ActivityId,
  AnimalId,
  ANIMALS,
  BADGES,
  STICKERS,
  ThemeId,
  THEMES,
  VOICE_STYLES,
  VoiceStyle,
} from '../game/catalog';
import { generateParentGate, PlayerProgress } from '../game/mathLogic';
import { KidProfile, MAX_PROFILES } from '../game/profiles';
import { useOfflineDownloads } from '../hooks/useOfflineDownloads';
import { StarIcon } from './StorybookArt';
import { ThemeToggle } from './ThemeToggle';
import { OfflineSettingsPanel } from './OfflineSettingsPanel';
import { PWAInstallButton } from './PWAInstallButton';

interface GrownUpModalProps {
  profiles: KidProfile[];
  activeProfile: KidProfile;
  progress: PlayerProgress;
  onClose: () => void;
  onSelectProfile: (profileId: string) => void;
  onAddProfile: (name: string, avatar: AnimalId, theme: ThemeId) => void;
  onUpdateProfile: (profileId: string, name: string, avatar: AnimalId) => void;
  onDeleteProfile: (profileId: string) => void;
  onChangeTheme: (theme: ThemeId) => void;
  onToggleVoice: () => void;
  onToggleSound: () => void;
  onToggleMusic: () => void;
  onChangeVoiceStyle: (style: VoiceStyle) => void;
  onTestVoice: (style: VoiceStyle) => void;
  onResetProgress: () => void;
}

const ALL_ACTIVITIES: ActivityId[] = [
  'counting',
  'fingers',
  'addition',
  'subtraction',
  'compare',
  'patterns',
  'shapes',
  'order',
  'tracing',
  'clock',
];

const AVATAR_OPTIONS: AnimalId[] = ['pip', 'barnaby', 'milo', 'oliver'];

export function GrownUpModal({
  profiles,
  activeProfile,
  progress,
  onClose,
  onSelectProfile,
  onAddProfile,
  onUpdateProfile,
  onDeleteProfile,
  onChangeTheme,
  onToggleVoice,
  onToggleSound,
  onToggleMusic,
  onChangeVoiceStyle,
  onTestVoice,
  onResetProgress,
}: GrownUpModalProps) {
  const [gate] = useState(() => generateParentGate());
  const [unlocked, setUnlocked] = useState(false);
  const [gateError, setGateError] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [newName, setNewName] = useState('');
  const [newAvatar, setNewAvatar] = useState<AnimalId>('milo');
  const [newTheme, setNewTheme] = useState<ThemeId>('boy');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editAvatar, setEditAvatar] = useState<AnimalId>('pip');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'offline'>('overview');
  const offline = useOfflineDownloads();

  const totalSolved = ALL_ACTIVITIES.reduce(
    (sum, id) => sum + (progress.completedByActivity[id] ?? 0),
    0
  );

  const handleGateChoice = (choice: number) => {
    if (choice === gate.answer) {
      setUnlocked(true);
      setGateError(false);
    } else {
      setGateError(true);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2E1E12]/50"
      role="dialog"
      aria-modal="true"
      aria-label="Grown-Up Corner"
      data-testid="grownup-modal"
    >
      <div className="relative w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-[32px] bg-[#FFFDF8] border-4 border-[#E9D7BC] shadow-[0_12px_36px_rgba(46,30,18,0.28)] p-6 sm:p-7 anim-pop-in">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Grown-Up Corner"
          className="absolute top-4 right-4 w-10 h-10 rounded-full bg-[#F5EFE6] text-[#6B5038] flex items-center justify-center hover:bg-[#EAE0D0] cursor-pointer"
        >
          <X className="w-5 h-5" strokeWidth={2.8} />
        </button>

        {!unlocked ? (
          <div className="text-center py-4">
            <div className="w-16 h-16 rounded-2xl bg-[#E0E7FF] border-2 border-[#A5B4FC] flex items-center justify-center mx-auto mb-4">
              <Lock className="w-8 h-8 text-[#4338CA]" strokeWidth={2.5} />
            </div>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#3A2514]">
              Grown-Ups Only
            </h2>
            <p className="text-[#6B5038] font-bold text-base mt-1">
              Ask a parent to solve this quick sum to open settings:
            </p>

            <div className="mt-5 font-display font-bold text-4xl text-[#312E81] tabular-nums">
              {gate.a} + {gate.b} = ?
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              {gate.choices.map((choice) => (
                <button
                  key={choice}
                  type="button"
                  onClick={() => handleGateChoice(choice)}
                  className="toy-btn w-20 h-16 rounded-2xl bg-[#4F46E5] text-white font-display font-bold text-2xl tabular-nums shadow-[0_5px_0_#3730A3] cursor-pointer"
                >
                  {choice}
                </button>
              ))}
            </div>

            {gateError && (
              <p className="mt-4 font-bold text-sm text-[#B45309]">
                Not quite — try again!
              </p>
            )}
          </div>
        ) : (
          <div>
            <div className="flex items-center gap-3 mb-4 pr-10">
              <div className="w-12 h-12 rounded-2xl bg-[#DCFCE7] border-2 border-[#86EFAC] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-7 h-7 text-[#15803D]" strokeWidth={2.5} />
              </div>
              <div>
                <h2 className="font-display font-bold text-2xl text-[#3A2514]">
                  Grown-Up Corner
                </h2>
                <p className="text-sm font-bold text-[#6B5038]">
                  Progress, sound, themes, and offline downloads
                </p>
              </div>
            </div>

            {/* Settings Tabs */}
            <div
              role="tablist"
              aria-label="Grown-Up Corner sections"
              className="grid grid-cols-2 gap-2 p-1.5 rounded-2xl bg-[#F3ECE0] border-2 border-[#E5DAC5] mb-5"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'overview'}
                data-testid="tab-kids-audio"
                onClick={() => setActiveTab('overview')}
                className={`toy-btn flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl font-display font-bold text-xs sm:text-sm cursor-pointer ${
                  activeTab === 'overview'
                    ? 'bg-white text-[#3A2514] shadow-[0_3px_0_rgba(58,37,20,0.12)]'
                    : 'text-[#6B5038]'
                }`}
              >
                <Users className="w-4 h-4 shrink-0" />
                <span>Kids &amp; Audio</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'offline'}
                data-testid="tab-offline-voices"
                onClick={() => setActiveTab('offline')}
                className={`toy-btn flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl font-display font-bold text-xs sm:text-sm cursor-pointer ${
                  activeTab === 'offline'
                    ? 'bg-white text-[#0369A1] shadow-[0_3px_0_rgba(2,132,199,0.18)]'
                    : 'text-[#6B5038]'
                }`}
              >
                <HardDrive className="w-4 h-4 shrink-0" />
                <span>Download &amp; Install</span>
              </button>
            </div>

            {activeTab === 'offline' ? (
              <OfflineSettingsPanel offline={offline} />
            ) : (
              <>
            {/* Summary Metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
              <div className="rounded-2xl bg-[#FEF3C7] border-2 border-[#FCD34D] p-3 text-center">
                <div className="flex items-center justify-center gap-1 font-display font-bold text-2xl text-[#92400E] tabular-nums">
                  <StarIcon className="w-5 h-5" />
                  <span>{progress.stars}</span>
                </div>
                <div className="text-xs font-bold text-[#785A3A]">Total Stars</div>
              </div>
              <div className="rounded-2xl bg-[#E0F2FE] border-2 border-[#7DD3FC] p-3 text-center">
                <div className="font-display font-bold text-2xl text-[#0369A1] tabular-nums">
                  {totalSolved}
                </div>
                <div className="text-xs font-bold text-[#0C4A6E]">Puzzles Solved</div>
              </div>
              <div className="rounded-2xl bg-[#FCE7F3] border-2 border-[#F9A8D4] p-3 text-center">
                <div className="font-display font-bold text-2xl text-[#9D174D] tabular-nums">
                  {progress.unlockedStickerIds.length}/{STICKERS.length}
                </div>
                <div className="text-xs font-bold text-[#831843]">Stickers</div>
              </div>
              <div className="rounded-2xl bg-[#DCFCE7] border-2 border-[#86EFAC] p-3 text-center">
                <div className="flex items-center justify-center gap-1 font-display font-bold text-2xl text-[#15803D] tabular-nums">
                  <Award className="w-5 h-5" />
                  <span>{progress.unlockedBadgeIds.length}/{BADGES.length}</span>
                </div>
                <div className="text-xs font-bold text-[#166534]">Badges</div>
              </div>
            </div>

            {/* Download & Install Quick Card */}
            <div
              data-testid="grownup-download-install-card"
              className="mb-6 rounded-3xl bg-[#F0F9FF] border-2 border-[#BAE6FD] p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                  <Download className="w-5 h-5 text-[#0284C7]" strokeWidth={2.5} />
                  <h3 className="font-display font-bold text-base sm:text-lg text-[#0C4A6E]">
                    Download &amp; Install App
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('offline')}
                  className="text-xs font-display font-bold text-[#0369A1] underline underline-offset-2 cursor-pointer"
                >
                  Details &amp; Voices
                </button>
              </div>
              <p className="text-xs font-bold text-[#0369A1] mb-3">
                Install on your home screen or download all scenes &amp; voices for offline play (
                {offline.snapshot
                  ? `${offline.snapshot.totalCachedFiles}/${offline.snapshot.totalFiles} files saved`
                  : 'checking saved files...'}
                ).
              </p>
              <div className="flex flex-wrap items-center gap-2.5">
                <PWAInstallButton variant="card" />
                <button
                  type="button"
                  onClick={() => void offline.handleDownloadAll()}
                  disabled={offline.downloading || !offline.isOnline}
                  data-testid="overview-download-offline-btn"
                  className="toy-btn flex items-center gap-1.5 px-4 py-2 rounded-2xl bg-[#10B981] text-white font-display font-bold text-xs border-2 border-[#A7F3D0] shadow-[0_3px_0_#047857] disabled:opacity-60 cursor-pointer whitespace-nowrap"
                >
                  {offline.downloading ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <HardDrive className="w-4 h-4" strokeWidth={2.5} />
                  )}
                  <span>
                    {offline.downloading
                      ? 'Downloading...'
                      : offline.snapshot &&
                          offline.snapshot.totalFiles > 0 &&
                          offline.snapshot.totalCachedFiles >= offline.snapshot.totalFiles
                        ? 'Offline Pack Ready'
                        : 'Download for Offline'}
                  </span>
                </button>
              </div>
              {offline.downloadProgress && (
                <p className="mt-2 text-xs font-bold text-[#0369A1]">
                  Saving {offline.downloadProgress.done}/{offline.downloadProgress.total}:{' '}
                  {offline.downloadProgress.label}
                </p>
              )}
              {offline.feedback && (
                <p className="mt-2 flex items-center gap-1.5 text-xs font-bold text-[#15803D]">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{offline.feedback}</span>
                </p>
              )}
            </div>

            {/* Kids Profiles Section */}
            <div className="mb-6 rounded-3xl bg-[#FAF6EE] border-2 border-[#E9DFC9] p-4">
              <div className="flex items-center gap-2 mb-3">
                <Users className="w-5 h-5 text-[#4338CA]" />
                <h3 className="font-display font-bold text-lg text-[#3A2514]">
                  Kid Profiles ({profiles.length}/{MAX_PROFILES})
                </h3>
              </div>

              <div className="flex flex-col gap-2 mb-3">
                {profiles.map((p) => {
                  const isCurrent = p.id === activeProfile.id;
                  const isEditing = editingId === p.id;
                  const animal = ANIMALS[p.avatar];
                  return (
                    <div
                      key={p.id}
                      className={`rounded-2xl p-2.5 border-2 bg-white ${
                        isCurrent ? 'border-[#F59E0B]' : 'border-[#E9DFC9]'
                      }`}
                    >
                      {isEditing ? (
                        <div className="flex flex-col gap-2">
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              value={editName}
                              maxLength={18}
                              onChange={(e) => setEditName(e.target.value)}
                              className="flex-1 px-3 py-1.5 rounded-xl border-2 border-[#D8BE99] font-bold text-sm text-[#3A2514]"
                              placeholder="Kid's name"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                onUpdateProfile(p.id, editName, editAvatar);
                                setEditingId(null);
                              }}
                              className="px-3 py-1.5 rounded-xl bg-[#10B981] text-white font-display font-bold text-xs cursor-pointer"
                            >
                              Save
                            </button>
                          </div>
                          <div className="flex items-center gap-2">
                            {AVATAR_OPTIONS.map((av) => (
                              <button
                                key={av}
                                type="button"
                                onClick={() => setEditAvatar(av)}
                                className={`w-9 h-9 rounded-full border-2 p-0.5 cursor-pointer ${
                                  editAvatar === av ? 'border-[#F59E0B] bg-[#FEF3C7]' : 'border-[#E9DFC9]'
                                }`}
                              >
                                <img
                                  src={ANIMALS[av].image}
                                  alt={ANIMALS[av].name}
                                  className="w-full h-full object-contain rounded-full"
                                />
                              </button>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2.5">
                          <img
                            src={animal.image}
                            alt={animal.name}
                            className="w-10 h-10 rounded-full object-contain border border-[#E9DFC9] bg-[#FFF7ED]"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5 font-display font-bold text-sm text-[#3A2514] truncate">
                              <span className="truncate">
                                {p.name} {isCurrent ? '· Active' : ''}
                              </span>
                              <span
                                className="shrink-0 px-1.5 py-0.5 rounded-md text-[10px] font-display font-bold"
                                style={{
                                  backgroundColor: THEMES[p.progress.theme].softBg,
                                  color: THEMES[p.progress.theme].accentDarkHex,
                                }}
                              >
                                {THEMES[p.progress.theme].label}
                              </span>
                            </div>
                            <div className="text-xs font-bold text-[#785A3A] tabular-nums">
                              {p.progress.stars} {p.progress.stars === 1 ? 'star' : 'stars'} · {p.progress.unlockedStickerIds.length} {p.progress.unlockedStickerIds.length === 1 ? 'sticker' : 'stickers'}
                            </div>
                          </div>
                          {!isCurrent && (
                            <button
                              type="button"
                              onClick={() => onSelectProfile(p.id)}
                              className="px-2.5 py-1 rounded-xl bg-[#EEF2FF] text-[#3730A3] font-display font-bold text-xs cursor-pointer"
                            >
                              Switch
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(p.id);
                              setEditName(p.name);
                              setEditAvatar(p.avatar);
                            }}
                            className="px-2.5 py-1 rounded-xl bg-[#F5EFE6] text-[#5C442E] font-display font-bold text-xs cursor-pointer"
                          >
                            Edit
                          </button>
                          {profiles.length > 1 &&
                            (confirmDeleteId === p.id ? (
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteProfile(p.id);
                                  setConfirmDeleteId(null);
                                }}
                                className="px-2.5 py-1 rounded-xl bg-[#E11D48] text-white font-display font-bold text-xs cursor-pointer"
                              >
                                Confirm
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(p.id)}
                                aria-label={`Delete ${p.name}`}
                                className="p-1.5 rounded-xl text-[#BE123C] hover:bg-[#FFF1F2] cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {profiles.length < MAX_PROFILES && (
                <div className="pt-2 border-t border-dashed border-[#D8BE99] flex flex-col gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={newName}
                      maxLength={18}
                      onChange={(e) => setNewName(e.target.value)}
                      placeholder="Add another child (e.g. Maya)"
                      aria-label="New kid profile name"
                      className="flex-1 min-w-[160px] px-3 py-2 rounded-xl bg-white border-2 border-[#D8BE99] font-bold text-sm text-[#3A2514]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const trimmed = newName.trim();
                        if (!trimmed) return;
                        onAddProfile(trimmed, newAvatar, newTheme);
                        setNewName('');
                      }}
                      className="toy-btn flex items-center gap-1 px-3.5 py-2 rounded-xl bg-[#4F46E5] text-white font-display font-bold text-sm cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Add Kid</span>
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-[#6B5038]">Buddy:</span>
                      {AVATAR_OPTIONS.map((av) => (
                        <button
                          key={av}
                          type="button"
                          onClick={() => setNewAvatar(av)}
                          aria-label={`Choose ${ANIMALS[av].name}`}
                          className={`w-8 h-8 rounded-full border-2 p-0.5 cursor-pointer ${
                            newAvatar === av
                              ? 'border-[#4F46E5] bg-[#E0E7FF]'
                              : 'border-[#E9DFC9] bg-white'
                          }`}
                        >
                          <img
                            src={ANIMALS[av].image}
                            alt={ANIMALS[av].name}
                            className="w-full h-full object-contain rounded-full"
                          />
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-[#6B5038]">Theme:</span>
                      <ThemeToggle
                        theme={newTheme}
                        onChange={setNewTheme}
                        size="sm"
                        testIdPrefix="new-kid-theme"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Per-Activity Breakdown */}
            <h3 className="font-display font-bold text-lg text-[#3A2514] mb-3">
              {activeProfile.name}&apos;s Progress &amp; Level
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-6">
              {ALL_ACTIVITIES.map((id) => {
                const meta = ACTIVITY_META[id];
                const count = progress.completedByActivity[id] ?? 0;
                const diff = progress.activityDifficulty[id] ?? 'easy';
                const pct = Math.min(100, Math.round((count / 10) * 100));
                return (
                  <div
                    key={id}
                    className="rounded-2xl bg-[#FAF6EE] border border-[#E9DFC9] p-3"
                  >
                    <div className="flex items-center justify-between gap-2 text-sm font-bold text-[#3A2514] mb-1.5">
                      <span>{meta.name}</span>
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`px-2 py-0.5 rounded-lg text-[10px] font-display font-bold ${
                            diff === 'medium'
                              ? 'bg-[#DCFCE7] text-[#15803D]'
                              : 'bg-[#FEF3C7] text-[#92400E]'
                          }`}
                        >
                          {diff === 'medium' ? 'Lv 2' : 'Lv 1'}
                        </span>
                        <span className="tabular-nums text-[#6B5038]">{count}</span>
                      </div>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-[#E9DFC9] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: meta.colorHex,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Active Profile Theme */}
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5 rounded-2xl bg-[#FAF6EE] border-2 border-[#E9DFC9] p-3.5">
              <div>
                <h3 className="font-display font-bold text-base text-[#3A2514]">
                  {activeProfile.name}&apos;s Theme
                </h3>
                <p className="text-xs font-bold text-[#6B5038]">
                  {THEMES[progress.theme].title} — {THEMES[progress.theme].description}
                </p>
              </div>
              <ThemeToggle
                theme={progress.theme}
                onChange={onChangeTheme}
                size="md"
                testIdPrefix="grownup-theme"
              />
            </div>

            {/* Audio Controls */}
            <h3 className="font-display font-bold text-lg text-[#3A2514] mb-3">
              Sound &amp; Music Settings
            </h3>
            <div className="flex flex-wrap gap-2.5 mb-5">
              <button
                type="button"
                onClick={onToggleVoice}
                className={`toy-btn flex items-center gap-2 px-4 py-2.5 rounded-2xl font-display font-bold text-sm border-2 cursor-pointer ${
                  progress.voiceEnabled
                    ? 'bg-[#E0F2FE] text-[#0369A1] border-[#7DD3FC]'
                    : 'bg-[#F5EFE6] text-[#786A5A] border-[#DED3C3]'
                }`}
              >
                {progress.voiceEnabled ? (
                  <Volume2 className="w-5 h-5" />
                ) : (
                  <VolumeX className="w-5 h-5" />
                )}
                <span>Voice: {progress.voiceEnabled ? 'On' : 'Off'}</span>
              </button>

              <button
                type="button"
                onClick={onToggleMusic}
                className={`toy-btn flex items-center gap-2 px-4 py-2.5 rounded-2xl font-display font-bold text-sm border-2 cursor-pointer ${
                  progress.musicEnabled
                    ? 'bg-[#FEF9C3] text-[#A16207] border-[#FDE047]'
                    : 'bg-[#F5EFE6] text-[#786A5A] border-[#DED3C3]'
                }`}
              >
                <Music className="w-5 h-5" />
                <span>Calm Music: {progress.musicEnabled ? 'On' : 'Off'}</span>
              </button>

              <button
                type="button"
                onClick={onToggleSound}
                className={`toy-btn flex items-center gap-2 px-4 py-2.5 rounded-2xl font-display font-bold text-sm border-2 cursor-pointer ${
                  progress.soundEnabled
                    ? 'bg-[#DCFCE7] text-[#15803D] border-[#86EFAC]'
                    : 'bg-[#F5EFE6] text-[#786A5A] border-[#DED3C3]'
                }`}
              >
                <Bell className="w-5 h-5" />
                <span>Sound Effects: {progress.soundEnabled ? 'On' : 'Off'}</span>
              </button>
            </div>

            {/* Friendly Voice Style */}
            <div className="mb-6">
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <h3 className="font-display font-bold text-lg text-[#3A2514]">
                  Friendly Narrator Voice
                </h3>
                <button
                  type="button"
                  onClick={() => onTestVoice(progress.voiceStyle)}
                  className="toy-btn flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#F97316] text-white font-display font-bold text-xs shadow-[0_3px_0_#C2410C] cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-white" />
                  <span>Try Voice</span>
                </button>
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                {VOICE_STYLES.map((preset) => {
                  const active = progress.voiceStyle === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onChangeVoiceStyle(preset.id)}
                      className={`toy-btn rounded-2xl p-2.5 text-center border-2 cursor-pointer ${
                        active
                          ? 'bg-[#E0F2FE] border-[#38BDF8] text-[#0C4A6E]'
                          : 'bg-[#FAF6EE] border-[#E9DFC9] text-[#5C442E]'
                      }`}
                    >
                      <div className="font-display font-bold text-sm">
                        {preset.label}
                      </div>
                      <div className="text-xs font-bold opacity-80">
                        {preset.description}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Reset Progress */}
            <div className="pt-4 border-t-2 border-dashed border-[#E9DFC9]">
              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="toy-btn flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[#FFF1F2] text-[#BE123C] font-display font-bold text-sm border-2 border-[#FECDD3] cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Reset All Progress</span>
                </button>
              ) : (
                <div className="rounded-2xl bg-[#FFF1F2] border-2 border-[#FDA4AF] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <p className="text-sm font-bold text-[#9F1239]">
                    Clear all stars, stickers, and badges?
                  </p>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="px-4 py-2 rounded-xl bg-white text-[#5C442E] font-display font-bold text-sm border border-[#D8BE99] cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onResetProgress();
                        setConfirmReset(false);
                      }}
                      className="px-4 py-2 rounded-xl bg-[#E11D48] text-white font-display font-bold text-sm cursor-pointer"
                    >
                      Yes, Reset
                    </button>
                  </div>
                </div>
              )}
            </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
