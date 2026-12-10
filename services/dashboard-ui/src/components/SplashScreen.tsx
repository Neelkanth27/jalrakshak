import React, { useEffect, useState } from 'react';

interface SplashScreenProps {
  onFinish: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onFinish }) => {
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const fadeTimer = setTimeout(() => setFading(true), 1050);
    const doneTimer = setTimeout(() => onFinish(), 1450);
    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(doneTimer);
    };
  }, [onFinish]);

  const dismissNow = () => {
    setFading(true);
    setTimeout(onFinish, 280);
  };

  return (
    <div
      onClick={dismissNow}
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#f7f7f5] dark:bg-[#090b0f] transition-opacity duration-400 select-none cursor-pointer ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="flex flex-col items-center gap-6 px-6 text-center">
        {/* Animated AquaSure Dot-Matrix Mark */}
        <div className="relative flex items-center justify-center w-16 h-16 rounded-2xl bg-white dark:bg-[#12161f] border border-neutral-200/90 dark:border-neutral-800 shadow-sm">
          <svg
            viewBox="0 0 24 24"
            className="w-8 h-8 text-[#111111] dark:text-white animate-pulse"
            fill="currentColor"
          >
            <path d="M12 2.4l5.2 5.45a7.35 7.35 0 1 1-10.4 0L12 2.4zm0 5.4a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4zm-2.6 4.1a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2zm5.2 0a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2zm-2.6 2.8a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4z" />
          </svg>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-center gap-2">
            <span className="text-lg font-semibold tracking-tight text-[#111111] dark:text-[#f3f3ef]">
              AquaSure
            </span>
            <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-neutral-200/70 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300">
              SCADA v2.0
            </span>
          </div>
          <p className="text-xs text-[#7b7b7b] dark:text-neutral-400">
            Initializing edge telemetry & BIS IS 10500:2012 engine...
          </p>
        </div>

        {/* Smooth Spectrum Progress Bar */}
        <div className="w-48 h-1 rounded-full bg-neutral-200 dark:bg-neutral-800 overflow-hidden">
          <div
            className="h-full w-1/2 rounded-full animate-shimmer-bar"
            style={{
              background:
                'linear-gradient(90deg, #ffcf5a, #7dffa8, #5ad7ff, #9b7bff, #ff6fd8)',
            }}
          />
        </div>
      </div>
    </div>
  );
};
