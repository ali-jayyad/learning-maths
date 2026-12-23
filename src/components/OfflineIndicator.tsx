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
      className="sticky top-0 z-50 w-full flex items-center justify-center gap-2 px-3 py-1.5 bg-[#D97706] text-white border-b-2 border-[#FDE68A] shadow-sm font-display font-bold text-xs sm:text-sm"
    >
      <WifiOff className="w-4 h-4 shrink-0" strokeWidth={2.6} />
      <span>Offline Mode — Playing saved content</span>
    </div>
  );
};
