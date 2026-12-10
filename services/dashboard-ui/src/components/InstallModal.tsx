import React from 'react';
import { X, Smartphone, Share, MoreVertical, ExternalLink, Download } from 'lucide-react';

interface InstallModalProps {
  isOpen: boolean;
  onClose: () => void;
  canPromptNative: boolean;
  onTriggerNativeInstall: () => void;
}

export const InstallModal: React.FC<InstallModalProps> = ({
  isOpen,
  onClose,
  canPromptNative,
  onTriggerNativeInstall,
}) => {
  if (!isOpen) return null;

  const isInAppBrowser = /FBAN|FBAV|Instagram|WhatsApp|Telegram|Line|MicroMessenger|wv\)/i.test(
    navigator.userAgent
  );
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-white dark:bg-[#11141c] border border-neutral-200 dark:border-neutral-800 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-neutral-100 dark:border-neutral-800 pb-3">
          <div className="flex items-center gap-2.5">
            <img
              src="/pwa-192.png"
              alt="AquaSure Icon"
              className="w-9 h-9 rounded-xl border border-neutral-200 dark:border-neutral-700"
            />
            <div>
              <h3 className="text-base font-semibold text-[#111111] dark:text-white">
                Install AquaSure App
              </h3>
              <p className="text-[11px] text-[#7b7b7b] dark:text-slate-400">
                Fullscreen SCADA Mobile App (Android & iOS)
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-neutral-400 hover:text-[#111111] dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {canPromptNative ? (
          <div className="space-y-3 text-xs text-neutral-600 dark:text-slate-300">
            <p>
              Your phone browser supports 1-tap native app installation. Tap the button below to add{' '}
              <b>AquaSure</b> directly to your home screen & app drawer.
            </p>
            <button
              onClick={onTriggerNativeInstall}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-full bg-[#111111] dark:bg-white text-white dark:text-[#111111] font-medium text-xs cursor-pointer hover:opacity-90 transition"
            >
              <Download className="h-4 w-4" />
              Install AquaSure Now
            </button>
          </div>
        ) : (
          <div className="space-y-3 text-xs text-neutral-600 dark:text-slate-300">
            {isInAppBrowser && (
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-700/50 text-amber-800 dark:text-amber-200 leading-relaxed">
                <b>Why the 3 dots are hidden:</b> You opened this link inside WhatsApp, Telegram, or
                another in-app viewer. Tap the top-right/bottom menu and select{' '}
                <b>"Open in Chrome"</b> or <b>"Open in Browser"</b> first!
              </div>
            )}

            {isIOS ? (
              <div className="p-3.5 rounded-xl bg-[#f7f7f5] dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 space-y-2">
                <div className="font-semibold text-[#111111] dark:text-white flex items-center gap-1.5">
                  <Smartphone className="h-4 w-4 text-sky-600" /> On iPhone / iPad (Safari):
                </div>
                <ol className="list-decimal pl-4 space-y-1.5">
                  <li>
                    Open <b>aquasure-scada.vercel.app</b> in <b>Safari</b>.
                  </li>
                  <li>
                    Tap the <b>Share</b> icon (<Share className="h-3.5 w-3.5 inline text-sky-600" />{' '}
                    at the bottom or <b>•••</b> menu).
                  </li>
                  <li>
                    Scroll down and tap <b>"Add to Home Screen"</b> &rarr; <b>Add</b>.
                  </li>
                </ol>
              </div>
            ) : (
              <div className="p-3.5 rounded-xl bg-[#f7f7f5] dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 space-y-2">
                <div className="font-semibold text-[#111111] dark:text-white flex items-center gap-1.5">
                  <Smartphone className="h-4 w-4 text-emerald-600" /> On Android (Chrome / Samsung):
                </div>
                <ol className="list-decimal pl-4 space-y-1.5">
                  <li>
                    Make sure you opened <b>aquasure-scada.vercel.app</b> directly in{' '}
                    <b>Google Chrome</b> (not inside WhatsApp/Telegram).
                  </li>
                  <li>
                    Scroll slightly up if Chrome's top bar auto-hid, then tap{' '}
                    <MoreVertical className="h-3.5 w-3.5 inline" /> (top-right) — or{' '}
                    <b>&#8801;</b> (bottom-right) in Samsung Browser.
                  </li>
                  <li>
                    Tap <b>"Install app"</b> or <b>"Add to Home screen"</b>.
                  </li>
                </ol>
              </div>
            )}

            <a
              href="https://aquasure-scada.vercel.app"
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-full bg-[#111111] dark:bg-white text-white dark:text-[#111111] font-medium text-xs"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Open in External Browser
            </a>
          </div>
        )}
      </div>
    </div>
  );
};
