import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      data-testid="offline-indicator"
      className="fixed bottom-4 left-4 z-50 flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-[#D97706] text-white border-2 border-[#FDE68A] shadow-lg font-display font-bold text-xs sm:text-sm"
    >
      <WifiOff className="w-4 h-4 shrink-0" strokeWidth={2.6} />
      <span>Offline Mode — Playing saved content</span>
    </div>
  );
};
