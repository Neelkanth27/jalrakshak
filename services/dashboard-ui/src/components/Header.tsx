import React, { useState } from 'react';
import {
  Send,
  FileDown,
  FileSpreadsheet,
  Volume2,
  VolumeX,
  Sun,
  Moon,
  Menu,
  X,
  Smartphone,
} from 'lucide-react';
import { SystemState } from '../types';

interface HeaderProps {
  state: SystemState;
  isConnected: boolean;
  isDark: boolean;
  onToggleTheme: () => void;
  isMuted?: boolean;
  onToggleMute?: () => void;
  onOpenTelegram: () => void;
  onOpenInstall: () => void;
  onExportReport: () => void;
  onExportCsv: () => void;
  onNavigate: (sectionId: string) => void;
}

const NAV_ITEMS = [
  { id: 'hero', label: 'Overview' },
  { id: 'dashboard', label: 'Live SCADA' },
  { id: 'reports', label: 'Past Reports' },
  { id: 'journal', label: 'Water Journal' },
  { id: 'about', label: 'About Us' },
];

export const Header: React.FC<HeaderProps> = ({
  state,
  isConnected,
  isDark,
  onToggleTheme,
  isMuted,
  onToggleMute,
  onOpenTelegram,
  onOpenInstall,
  onExportReport,
  onExportCsv,
  onNavigate,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const isAlarm = state === 'HIGH ANOMALY' || (state as string) === 'ALARM';

  const handleNavClick = (id: string) => {
    setMobileOpen(false);
    onNavigate(id);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-neutral-200/80 dark:border-neutral-800/90 bg-[#f7f7f5]/90 dark:bg-[#090b0f]/90 backdrop-blur-md transition-colors duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        {/* Left: Editorial Brand Mark (AquaSure) */}
        <button
          onClick={() => handleNavClick('hero')}
          className="flex items-center gap-2.5 text-left group cursor-pointer shrink-0"
        >
          <span className="flex items-center justify-center w-7 h-7 rounded-lg bg-[#111111] dark:bg-white text-white dark:text-[#111111] transition-transform duration-200 group-hover:scale-105">
            <svg width="14" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M12 2.4l5.4 5.65a7.65 7.65 0 1 1-10.8 0L12 2.4z" />
            </svg>
          </span>
          <div className="leading-tight">
            <div className="flex items-center gap-1.5">
              <span className="text-[15px] font-semibold tracking-[-0.015em] text-[#111111] dark:text-white">
                AquaSure
              </span>
              <span
                className={`hidden sm:inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-medium border ${
                  isConnected
                    ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-700/50'
                    : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-500 dark:text-neutral-400 border-neutral-200 dark:border-neutral-700'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    isConnected ? 'bg-emerald-500' : 'bg-rose-400 animate-pulse'
                  }`}
                />
                {isConnected ? 'LIVE 3s' : 'STANDBY'}
              </span>
            </div>
          </div>
        </button>

        {/* Center: Clean Editorial Navigation Links (Desktop) */}
        <nav className="hidden lg:flex items-center gap-[clamp(18px,2.2vw,34px)] text-[13.5px]">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              onClick={() => handleNavClick(item.id)}
              className="text-[#3a3a3a] dark:text-neutral-300 hover:text-black dark:hover:text-white font-medium transition-colors duration-200 cursor-pointer"
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Right: Utility Controls + Light/Dark Toggle + Primary Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Siren Mute / Armed Control */}
          {onToggleMute && (
            <button
              onClick={isAlarm ? onToggleMute : undefined}
              disabled={!isAlarm}
              className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-medium transition select-none ${
                !isAlarm
                  ? 'bg-white/70 dark:bg-neutral-900 border-neutral-200 dark:border-neutral-800 text-neutral-400 dark:text-neutral-500 cursor-not-allowed'
                  : isMuted
                  ? 'bg-emerald-50 dark:bg-emerald-950/80 border-emerald-300 dark:border-emerald-500/50 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 cursor-pointer'
                  : 'bg-rose-600 hover:bg-rose-500 border-rose-500 text-white cursor-pointer shadow-sm animate-pulse'
              }`}
              title={
                !isAlarm
                  ? 'Siren armed in standby. Unlocks during ALARM.'
                  : isMuted
                  ? 'Buzzer muted. Click to re-arm ON'
                  : 'Alarm sounding! Click to mute buzzer'
              }
            >
              {isMuted ? (
                <Volume2 className="h-3.5 w-3.5" />
              ) : (
                <VolumeX className="h-3.5 w-3.5" />
              )}
              <span>
                {!isAlarm
                  ? isMuted
                    ? 'Siren Muted'
                    : 'Siren Armed'
                  : isMuted
                  ? 'Muted (Turn ON)'
                  : 'Mute Siren'}
              </span>
            </button>
          )}

          {/* Telegram Alerts */}
          <button
            onClick={onOpenTelegram}
            className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white dark:bg-neutral-900 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-[#3a3a3a] dark:text-neutral-200 border border-neutral-200 dark:border-neutral-800 text-xs font-medium transition"
            title="Configure @aquasure_scada_bot Mobile Alerts"
          >
            <Send className="h-3.5 w-3.5 text-sky-500" />
            <span>Alerts</span>
          </button>

          {/* Export CSV */}
          <button
            onClick={onExportCsv}
            className="hidden xl:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white dark:bg-neutral-900 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-[#3a3a3a] dark:text-neutral-200 border border-neutral-200 dark:border-neutral-800 text-xs font-medium transition"
            title="Download full historical CSV log"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>CSV</span>
          </button>

          {/* Light / Dark Theme Toggle */}
          <button
            onClick={onToggleTheme}
            aria-label={isDark ? 'Switch to Light Theme' : 'Switch to Dark Theme'}
            title={isDark ? 'Switch to Light Editorial Theme' : 'Switch to Dark Telemetry Theme'}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-white dark:bg-neutral-900 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-[#111111] dark:text-neutral-200 border border-neutral-200 dark:border-neutral-800 text-xs font-medium transition cursor-pointer"
          >
            {isDark ? (
              <Sun className="h-3.5 w-3.5 text-amber-400" />
            ) : (
              <Moon className="h-3.5 w-3.5 text-neutral-700" />
            )}
            <span className="hidden sm:inline">{isDark ? 'Light' : 'Dark'}</span>
          </button>

          {/* Install App Button (Visible on Phone & Desktop) */}
          <button
            onClick={onOpenInstall}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-white dark:bg-neutral-900 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-[#111111] dark:text-neutral-200 border border-neutral-200 dark:border-neutral-800 text-xs font-medium transition cursor-pointer"
            title="Install AquaSure Mobile App"
          >
            <Smartphone className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
            <span className="hidden sm:inline">App</span>
          </button>

          {/* Primary Pill: Accurate Audit PDF */}
          <button
            onClick={onExportReport}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#111111] dark:bg-white text-white dark:text-[#111111] text-xs font-medium transition-transform duration-200 hover:-translate-y-[1px] shadow-sm cursor-pointer"
            title="Generate Signed AquaSure BIS IS 10500 PDF Certificate"
          >
            <FileDown className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Audit PDF</span>
            <span className="sm:hidden">PDF</span>
          </button>

          {/* Mobile Hamburger Menu Button */}
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle Navigation Menu"
            className="lg:hidden p-2 rounded-full bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-[#111111] dark:text-neutral-200"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Responsive Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-neutral-200 dark:border-neutral-800 bg-[#f7f7f5] dark:bg-[#0d1017] px-4 py-4 space-y-3 shadow-lg animate-fade-up">
          <div className="grid grid-cols-2 gap-2">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                onClick={() => handleNavClick(item.id)}
                className="text-left px-3.5 py-2.5 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-xs font-medium text-[#111111] dark:text-neutral-200 hover:border-neutral-400 transition"
              >
                {item.label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-neutral-200/80 dark:border-neutral-800">
            {onToggleMute && (
              <button
                onClick={isAlarm ? onToggleMute : undefined}
                disabled={!isAlarm}
                className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-medium ${
                  !isAlarm
                    ? 'bg-neutral-100 dark:bg-neutral-900 border-neutral-200 dark:border-neutral-800 text-neutral-400'
                    : isMuted
                    ? 'bg-emerald-50 dark:bg-emerald-950 border-emerald-400 text-emerald-700 dark:text-emerald-300'
                    : 'bg-rose-600 border-rose-500 text-white'
                }`}
              >
                {isMuted ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
                {!isAlarm ? 'Siren Armed' : isMuted ? 'Muted (Turn ON)' : 'Mute Siren'}
              </button>
            )}
            <button
              onClick={() => {
                setMobileOpen(false);
                onOpenTelegram();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-xs font-medium text-[#111111] dark:text-neutral-200"
            >
              <Send className="h-3.5 w-3.5 text-sky-500" />
              Alerts
            </button>
            <button
              onClick={() => {
                setMobileOpen(false);
                onOpenInstall();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-xs font-medium text-[#111111] dark:text-neutral-200"
            >
              <Smartphone className="h-3.5 w-3.5 text-sky-600" />
              Install App
            </button>
            <button
              onClick={() => {
                setMobileOpen(false);
                onExportCsv();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-xs font-medium text-[#111111] dark:text-neutral-200"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
              Export CSV
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
