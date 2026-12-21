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
