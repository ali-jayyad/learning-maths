import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  CloudDownload,
  Download,
  HardDrive,
  RefreshCw,
  Trash2,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { formatNextCheckLabel } from '../game/voiceSyncLogic';
import {
  fetchVoiceSyncStatus,
  getSavedVoiceIdsSnapshot,
  refreshSavedVoiceManifest,
  setVoiceAutoSyncEnabled,
  triggerVoiceSyncNow,
  type VoiceSyncStatusResponse,
} from '../utils/audio';
import {
  clearOfflineContent,
  downloadAllOfflineContent,
  formatBytes,
  formatLocalResetClock,
  inspectOfflineStatus,
  type OfflineSnapshot,
} from '../utils/offlineManager';
import { PWAInstallButton } from './PWAInstallButton';

export function OfflineSettingsPanel() {
  const isOnline = useOnlineStatus();
  const [voiceSync, setVoiceSync] = useState<VoiceSyncStatusResponse | null>(null);
  const [snapshot, setSnapshot] = useState<OfflineSnapshot | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState<{
    done: number;
    total: number;
    label: string;
  } | null>(null);
  const [syncChecking, setSyncChecking] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const refreshAll = async () => {
    await refreshSavedVoiceManifest();
    const serverState = await fetchVoiceSyncStatus();
    if (serverState) setVoiceSync(serverState);
    const hostedIds = serverState?.savedIds ?? getSavedVoiceIdsSnapshot();
    const snap = await inspectOfflineStatus(hostedIds);
    setSnapshot(snap);
  };

  useEffect(() => {
    void refreshAll();
    const timer = window.setInterval(() => {
      void fetchVoiceSyncStatus().then((data) => {
        if (data) setVoiceSync(data);
      });
    }, 10_000);
    return () => window.clearInterval(timer);
  }, []);

  const handleDownloadAll = async () => {
    if (downloading) return;
    setDownloading(true);
    setFeedback(null);
    try {
      await refreshSavedVoiceManifest();
      const hostedIds = voiceSync?.savedIds ?? getSavedVoiceIdsSnapshot();
      const result = await downloadAllOfflineContent(hostedIds, (done, total, label) => {
        setDownloadProgress({ done, total, label });
      });
      setSnapshot(result.snapshot);
      setFeedback(
        result.failed === 0
          ? `Saved ${result.downloaded} files for offline play!`
          : `Saved ${result.downloaded} files (${result.failed} skipped while offline).`
      );
    } finally {
      setDownloading(false);
      window.setTimeout(() => setDownloadProgress(null), 1200);
    }
  };

  const handleClearCache = async () => {
    const hostedIds = voiceSync?.savedIds ?? getSavedVoiceIdsSnapshot();
    const nextSnap = await clearOfflineContent(hostedIds);
    setSnapshot(nextSnap);
    setFeedback('Offline download cache cleared.');
  };

  const handleCheckVoicesNow = () => {
    setSyncChecking(true);
    setFeedback(null);
    void triggerVoiceSyncNow()
      .then((data) => {
        if (data) setVoiceSync(data);
        return refreshAll();
      })
      .finally(() => {
        window.setTimeout(() => setSyncChecking(false), 600);
      });
  };

  const handleToggleAutoSync = () => {
    if (!voiceSync) return;
    void setVoiceAutoSyncEnabled(!voiceSync.autoEnabled).then((data) => {
      if (data) setVoiceSync(data);
    });
  };

  const allFilesCached =
    snapshot && snapshot.totalFiles > 0 && snapshot.totalCachedFiles >= snapshot.totalFiles;

  const pctCached = snapshot
    ? Math.min(100, Math.round((snapshot.totalCachedFiles / Math.max(1, snapshot.totalFiles)) * 100))
    : 0;

  const voicesHostedCount = snapshot?.hostedVoiceIds.length ?? voiceSync?.savedCount ?? 6;
  const voicesTotalCount = snapshot?.totalCatalogVoices ?? voiceSync?.totalCount ?? 43;

  return (
    <div className="space-y-4" data-testid="offline-settings-panel">
      {/* Install App Card */}
      <div className="rounded-3xl bg-[#F0F9FF] border-2 border-[#BAE6FD] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="font-display font-bold text-base text-[#0C4A6E]">
            Install Sunny Paws Math App
          </h3>
          <p className="text-xs font-bold text-[#0369A1] mt-0.5">
            Add to your home screen or desktop to launch full-screen anytime, even without internet.
          </p>
        </div>
        <PWAInstallButton variant="card" className="shrink-0" />
      </div>

      {/* Offline Download & File Tracker */}
      <div className="rounded-3xl bg-[#FAF6EE] border-2 border-[#E9DFC9] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-2">
            <HardDrive className="w-5 h-5 text-[#0284C7]" strokeWidth={2.5} />
            <h3 className="font-display font-bold text-base text-[#3A2514]">
              Offline Content &amp; Files
            </h3>
          </div>
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[11px] font-display font-bold ${
              isOnline
                ? 'bg-[#DCFCE7] text-[#15803D]'
                : 'bg-[#FEF3C7] text-[#92400E]'
            }`}
          >
            {isOnline ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
            <span>{isOnline ? 'Online' : 'Offline Mode'}</span>
          </span>
        </div>

        {/* Progress Bar */}
        <div className="flex items-center justify-between text-xs font-bold text-[#6B5038] mb-1 tabular-nums">
          <span>
            {snapshot
              ? `${snapshot.totalCachedFiles}/${snapshot.totalFiles} offline files saved`
              : 'Checking saved files...'}
          </span>
          <span>{snapshot ? formatBytes(snapshot.approxBytes) : '—'}</span>
        </div>
        <div className="w-full h-3 rounded-full bg-[#E9DFC9] overflow-hidden mb-3">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#0284C7] to-[#10B981] transition-all duration-300"
            style={{ width: `${pctCached}%` }}
          />
        </div>

        {/* Category Breakdown */}
        {snapshot && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-3">
            <div className="rounded-2xl bg-white border border-[#E9DFC9] p-2.5">
              <div className="text-[11px] font-bold text-[#785A3A]">Artwork &amp; Scenes</div>
              <div className="font-display font-bold text-base text-[#3A2514] tabular-nums">
                {snapshot.artwork.cached}/{snapshot.artwork.total}
              </div>
            </div>
            <div className="rounded-2xl bg-white border border-[#E9DFC9] p-2.5">
              <div className="text-[11px] font-bold text-[#785A3A]">Hosted Voices</div>
              <div className="font-display font-bold text-base text-[#3A2514] tabular-nums">
                {snapshot.voices.cached}/{snapshot.voices.total}
              </div>
            </div>
            <div className="rounded-2xl bg-white border border-[#E9DFC9] p-2.5">
              <div className="text-[11px] font-bold text-[#785A3A]">App Shell (PWA)</div>
              <div className="font-display font-bold text-base text-[#15803D]">
                {snapshot.swState === 'active'
                  ? 'Ready'
                  : snapshot.swState === 'installing'
                    ? 'Preparing'
                    : 'Basic'}
              </div>
            </div>
          </div>
        )}

        {downloadProgress && (
          <p className="text-xs font-bold text-[#0369A1] mb-2">
            Downloading {downloadProgress.done}/{downloadProgress.total}: {downloadProgress.label}
          </p>
        )}

        {feedback && (
          <p className="flex items-center gap-1.5 text-xs font-bold text-[#15803D] mb-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{feedback}</span>
          </p>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleDownloadAll()}
            disabled={downloading || !isOnline}
            data-testid="download-offline-btn"
            className="toy-btn flex items-center gap-1.5 px-4 py-2 rounded-2xl bg-[#0284C7] text-white font-display font-bold text-xs shadow-[0_3px_0_#0369A1] disabled:opacity-60 cursor-pointer"
          >
            {downloading ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Download className="w-4 h-4" strokeWidth={2.6} />
            )}
            <span>
              {downloading
                ? 'Downloading...'
                : allFilesCached
                  ? 'Re-sync Offline Files'
                  : 'Download All for Offline'}
            </span>
          </button>

          {snapshot && snapshot.totalCachedFiles > 0 && (
            <button
              type="button"
              onClick={() => void handleClearCache()}
              disabled={downloading}
              data-testid="clear-offline-btn"
              className="toy-btn flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-white text-[#BE123C] font-display font-bold text-xs border-2 border-[#FECDD3] cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear Cache</span>
            </button>
          )}
        </div>

        {snapshot?.lastSyncedAt && (
          <p className="text-[11px] font-bold text-[#785A3A] mt-2">
            Last saved offline: {new Date(snapshot.lastSyncedAt).toLocaleString()}
          </p>
        )}
      </div>

      {/* Voices & Quota Reset Tracker */}
      <div
        data-testid="voice-sync-card"
        className="rounded-3xl bg-[#FAF6EE] border-2 border-[#E9DFC9] p-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-2">
            <CloudDownload className="w-5 h-5 text-[#0284C7]" strokeWidth={2.5} />
            <h3 className="font-display font-bold text-base text-[#3A2514]">
              Saved Voices &amp; Quota Reset
            </h3>
          </div>
          <span className="font-display font-bold text-sm text-[#0369A1] tabular-nums">
            {voicesHostedCount}/{voicesTotalCount} ready
          </span>
        </div>

        <div className="w-full h-2.5 rounded-full bg-[#E9DFC9] overflow-hidden mb-2.5">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#38BDF8] to-[#10B981] transition-all duration-500"
            style={{
              width: `${Math.min(
                100,
                Math.round((voicesHostedCount / Math.max(1, voicesTotalCount)) * 100)
              )}%`,
            }}
          />
        </div>

        <div className="flex items-center gap-1.5 text-xs font-bold text-[#6B5038] mb-2">
          <Clock className="w-4 h-4 text-[#D97706] shrink-0" />
          <span>
            Daily voice quota resets around{' '}
            <span className="text-[#3A2514]">{formatLocalResetClock()}</span> (midnight Pacific).
          </span>
        </div>

        {voiceSync ? (
          <>
            <p className="text-xs font-bold text-[#6B5038] mb-3">
              {voiceSync.status === 'complete'
                ? 'Every friendly voice clip is saved and hosted offline!'
                : voiceSync.status === 'syncing'
                  ? 'Downloading missing voice clips in the background...'
                  : voiceSync.status === 'waiting_quota'
                    ? `Waiting for voice quota reset. Auto-checking again ${formatNextCheckLabel(voiceSync.nextCheckAt)}.`
                    : !voiceSync.autoEnabled
                      ? 'Auto-download is paused. Turn it back on to catch quota resets automatically.'
                      : voiceSync.status === 'unconfigured'
                        ? 'Live voice generator is not connected here. Pre-saved clips still play offline.'
                        : voiceSync.nextCheckAt
                          ? `Next automatic check ${formatNextCheckLabel(voiceSync.nextCheckAt)}.`
                          : 'Ready to fetch remaining voice clips when quota is available.'}
            </p>

            {voiceSync.status !== 'complete' && voiceSync.status !== 'unconfigured' && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleToggleAutoSync}
                  data-testid="toggle-voice-autosync"
                  className={`toy-btn px-3.5 py-1.5 rounded-xl font-display font-bold text-xs border-2 cursor-pointer ${
                    voiceSync.autoEnabled
                      ? 'bg-[#DCFCE7] text-[#15803D] border-[#86EFAC]'
                      : 'bg-white text-[#786A5A] border-[#DED3C3]'
                  }`}
                >
                  Auto-Download: {voiceSync.autoEnabled ? 'On' : 'Off'}
                </button>

                <button
                  type="button"
                  onClick={handleCheckVoicesNow}
                  disabled={syncChecking || voiceSync.status === 'syncing'}
                  data-testid="check-voices-now"
                  className="toy-btn flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#0284C7] text-white font-display font-bold text-xs shadow-[0_3px_0_#0369A1] disabled:opacity-60 cursor-pointer"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${
                      syncChecking || voiceSync.status === 'syncing' ? 'animate-spin' : ''
                    }`}
                  />
                  <span>{voiceSync.status === 'syncing' ? 'Checking...' : 'Check Now'}</span>
                </button>
              </div>
            )}
          </>
        ) : (
          <p className="text-xs font-bold text-[#6B5038]">
            Playing pre-saved voices hosted right inside the app — zero API quota or internet needed for cached clips!
          </p>
        )}
      </div>
    </div>
  );
}
