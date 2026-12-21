import React, { useState } from 'react';
import { CheckCircle2, Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'card';
  className?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'compact',
  className = '',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [showDesktopTip, setShowDesktopTip] = useState(false);

  if (isInstalled) {
    if (variant === 'card') {
      return (
        <div
          className={`flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-[#DCFCE7] border-2 border-[#86EFAC] text-[#15803D] font-display font-bold text-xs ${className}`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>Installed on this device</span>
        </div>
      );
    }
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        data-testid="pwa-install-btn"
        className={`toy-btn flex items-center justify-center gap-2 rounded-2xl bg-[#0284C7] text-white font-display font-bold border-2 border-[#BAE6FD] shadow-[0_4px_0_#0369A1] cursor-pointer whitespace-nowrap ${
          variant === 'card' ? 'px-4 py-2.5 text-sm w-full sm:w-auto' : 'px-3.5 py-2 text-xs sm:text-sm'
        } ${className}`}
      >
        <Download className="w-4 h-4" strokeWidth={2.6} />
        <span>Install App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          data-testid="pwa-install-ios-btn"
          className={`toy-btn flex items-center justify-center gap-2 rounded-2xl bg-[#E0F2FE] text-[#0369A1] font-display font-bold border-2 border-[#7DD3FC] shadow-[0_3px_0_#38BDF8] cursor-pointer whitespace-nowrap ${
            variant === 'card' ? 'px-4 py-2.5 text-sm w-full sm:w-auto' : 'px-3.5 py-2 text-xs sm:text-sm'
          } ${className}`}
        >
          <Share className="w-4 h-4" strokeWidth={2.5} />
          <span>Install on iOS</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-[#2E1E12]/55"
            role="dialog"
            aria-modal="true"
            aria-label="Install on iPhone or iPad"
          >
            <div className="relative w-full max-w-sm rounded-[28px] bg-[#FFFDF8] border-4 border-[#7DD3FC] p-6 shadow-xl">
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label="Close install instructions"
                className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full bg-[#F5EFE6] text-[#6B5038] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
              <h3 className="font-display font-bold text-xl text-[#3A2514] pr-6">
                Add to Home Screen
              </h3>
              <ol className="mt-3 space-y-2 text-sm font-bold text-[#6B5038] list-decimal list-inside">
                <li>
                  Tap the <span className="text-[#0284C7]">Share</span> button in Safari.
                </li>
                <li>
                  Scroll down and choose{' '}
                  <span className="text-[#0284C7]">Add to Home Screen</span>.
                </li>
                <li>Open SunnyPaws anytime — even without internet!</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="toy-btn mt-5 w-full py-2.5 rounded-2xl bg-[#0284C7] text-white font-display font-bold text-sm cursor-pointer"
              >
                Got it!
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  // Fallback inside Grown-Up Corner card so parents on browsers without beforeinstallprompt still get clear guidance
  if (variant === 'card') {
    return (
      <div className={className}>
        <button
          type="button"
          onClick={() => setShowDesktopTip((v) => !v)}
          data-testid="pwa-install-guide-btn"
          className="toy-btn flex items-center justify-center gap-2 px-4 py-2 rounded-2xl bg-[#0284C7] text-white font-display font-bold text-xs border-2 border-[#BAE6FD] shadow-[0_3px_0_#0369A1] cursor-pointer whitespace-nowrap"
        >
          <Download className="w-4 h-4" strokeWidth={2.6} />
          <span>Install App</span>
        </button>
        {showDesktopTip && (
          <p className="mt-2 text-xs font-bold text-[#6B5038] leading-snug max-w-[260px]">
            Open your browser&apos;s address bar install icon or menu and pick{' '}
            <span className="text-[#0369A1]">Install Sunny Paws Math</span> /{' '}
            <span className="text-[#0369A1]">Add to Home Screen</span>.
          </p>
        )}
      </div>
    );
  }

  return null;
};
