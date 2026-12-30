import { VOICE_CLIPS } from '../game/voiceClips';
import { useEffect, useState } from 'react';
import { useOnlineStatus } from './useOnlineStatus';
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
  inspectOfflineStatus,
  type OfflineSnapshot,
} from '../utils/offlineManager';

import { preloadAllLazyModules } from '../utils/lazyModules';

const ALL_CATALOG_VOICE_IDS = VOICE_CLIPS.map((c) => c.id);

export function useOfflineDownloads() {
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
    const serverState =
      typeof navigator === 'undefined' || navigator.onLine !== false
        ? await fetchVoiceSyncStatus()
        : null;
    if (serverState) setVoiceSync(serverState);
    const hostedIds = serverState?.savedIds ?? (getSavedVoiceIdsSnapshot().length > 0 ? getSavedVoiceIdsSnapshot() : ALL_CATALOG_VOICE_IDS);
    const snap = await inspectOfflineStatus(hostedIds);
    setSnapshot(snap);
  };

  useEffect(() => {
    void refreshAll();
    const onSwChange = () => {
      void refreshAll();
    };
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('controllerchange', onSwChange);
      void navigator.serviceWorker.ready.then(() => {
        void refreshAll();
      });
    }
    const timer = window.setInterval(() => {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
      void fetchVoiceSyncStatus().then((data) => {
        if (data) setVoiceSync(data);
      });
    }, 10_000);
    return () => {
      window.clearInterval(timer);
      if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener('controllerchange', onSwChange);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOnline]);

  const handleDownloadAll = async () => {
    if (downloading) return;
    setDownloading(true);
    setFeedback(null);
    try {
      await refreshSavedVoiceManifest();
      const hostedIds = voiceSync?.savedIds ?? getSavedVoiceIdsSnapshot();
      const result = await downloadAllOfflineContent(
        hostedIds,
        (done, total, label) => {
          setDownloadProgress({ done, total, label });
        },
        preloadAllLazyModules
      );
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

  return {
    isOnline,
    voiceSync,
    snapshot,
    downloading,
    downloadProgress,
    syncChecking,
    feedback,
    handleDownloadAll,
    handleClearCache,
    handleCheckVoicesNow,
    handleToggleAutoSync,
  };
}
