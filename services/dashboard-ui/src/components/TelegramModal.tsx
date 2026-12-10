import React, { useState } from 'react';
import { X, Send, CheckCircle2, Bell, Shield, ExternalLink, Zap } from 'lucide-react';

interface TelegramModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const TelegramModal: React.FC<TelegramModalProps> = ({ isOpen, onClose }) => {
  const [testSent, setTestSent] = useState(false);
  const [isSending, setIsSending] = useState(false);

  if (!isOpen) return null;

  const botUsername = 'aquasure_scada_bot';
  const botLink = `https://t.me/${botUsername}`;

  const handleSendTestAlert = () => {
    setIsSending(true);
    fetch('/api/telemetry', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Device-Key': 'jal_sec_dev_local_key',
      },
      body: JSON.stringify({
        device_id: 'ESP32_AQUASURE_01',
        turbidity_ntu: 28.5,
        tds_ppm: 620.0,
        temp_c: 26.5,
        state: 'ALARM',
      }),
    })
      .then(() => {
        setTestSent(true);
        setTimeout(() => setTestSent(false), 5000);
      })
      .catch((err) => {
        console.error('Test notification trigger error:', err);
      })
      .finally(() => {
        setIsSending(false);
      });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-up">
      <div className="bg-white dark:bg-[#11141c] border border-neutral-200 dark:border-neutral-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl relative text-left">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-neutral-100 dark:border-neutral-800">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-sky-50 dark:bg-sky-500/10 border border-sky-200 dark:border-sky-500/30 text-sky-600 dark:text-sky-400 flex items-center justify-center">
              <Bell className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-[#111111] dark:text-white tracking-tight">
                Incident Alert Dispatcher
              </h3>
              <p className="text-xs text-[#7b7b7b] dark:text-slate-400">
                Automated Push Alerts via Telegram Bot Gateway
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-neutral-400 hover:text-[#111111] dark:hover:text-white p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Configuration Matrix */}
        <div className="my-5 space-y-3">
          <div className="p-3.5 rounded-xl bg-[#f7f7f5] dark:bg-neutral-950/70 border border-neutral-200/80 dark:border-neutral-800 grid grid-cols-2 gap-3 text-xs">
            <div>
              <span className="text-neutral-400 dark:text-slate-500 text-[11px] uppercase tracking-wider block">
                Gateway Service
              </span>
              <span className="text-[#111111] dark:text-slate-200 font-medium">
                api.telegram.org (HTTPS)
              </span>
            </div>
            <div>
              <span className="text-neutral-400 dark:text-slate-500 text-[11px] uppercase tracking-wider block">
                Gateway Status
              </span>
              <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-semibold">
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                Live & Armored
              </span>
            </div>
            <div>
              <span className="text-neutral-400 dark:text-slate-500 text-[11px] uppercase tracking-wider block">
                Bot Identity
              </span>
              <a
                href={botLink}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sky-600 dark:text-sky-400 hover:underline font-medium inline-flex items-center gap-1"
              >
                @{botUsername} <ExternalLink className="h-3 w-3" />
              </a>
            </div>
            <div>
              <span className="text-neutral-400 dark:text-slate-500 text-[11px] uppercase tracking-wider block">
                Secret Handling
              </span>
              <span className="text-[#111111] dark:text-slate-200 font-medium">
                Vercel Encrypted Env
              </span>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[#f7f7f5]/60 dark:bg-neutral-950/40 border border-neutral-200/70 dark:border-neutral-800/80 text-xs text-neutral-600 dark:text-slate-300 space-y-2">
            <span className="text-neutral-500 dark:text-slate-400 font-semibold block text-[11px] uppercase tracking-wider">
              Alert Policy & Debounce Matrix
            </span>
            <div className="flex items-start gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              <span>
                <b>30s Qualification:</b> Fires only after 30 seconds of sustained <code>ALARM</code>{' '}
                to prevent false notifications from transient splashes.
              </span>
            </div>
            <div className="flex items-start gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              <span>
                <b>Smart Cooldown:</b> Rate-limited to max 1 alert per 5 minutes during ongoing
                contamination.
              </span>
            </div>
            <div className="flex items-start gap-2">
              <Shield className="h-4 w-4 text-sky-600 dark:text-sky-400 shrink-0 mt-0.5" />
              <span>
                <b>Test Note:</b> Clicking Test once starts the 30s qualification window; clicking
                again after 31s dispatches the Telegram message immediately.
              </span>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
          <a
            href={botLink}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-full bg-[#111111] dark:bg-sky-600 hover:opacity-90 text-white font-medium text-xs transition shadow-sm"
          >
            <Send className="h-3.5 w-3.5" />
            Open @{botUsername}
          </a>

          <button
            onClick={handleSendTestAlert}
            disabled={isSending}
            className={`w-full sm:w-auto flex items-center justify-center gap-2 py-2.5 px-4 rounded-full border text-xs font-medium transition cursor-pointer ${
              testSent
                ? 'bg-emerald-50 dark:bg-emerald-950/80 border-emerald-300 dark:border-emerald-500/50 text-emerald-700 dark:text-emerald-300'
                : 'bg-white dark:bg-neutral-900 hover:bg-neutral-50 dark:hover:bg-neutral-800 border-neutral-200 dark:border-neutral-700 text-[#111111] dark:text-slate-200'
            }`}
          >
            <Zap
              className={`h-3.5 w-3.5 ${
                testSent ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-500'
              }`}
            />
            {isSending ? 'Sending...' : testSent ? 'ALARM Sample Queued!' : 'Send Test Notification'}
          </button>
        </div>
      </div>
    </div>
  );
};
