import React from 'react';
import { Download, Share, PlusSquare, X, Smartphone } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { sounds } from '../services/sound';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'full';
  className?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'compact',
  className = '',
}) => {
  const {
    canNativePrompt,
    isInstalled,
    isIOS,
    showIOSGuide,
    closeIOSGuide,
    install,
  } = usePWAInstall();

  if (isInstalled) {
    return null;
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          sounds.playClick();
          install();
        }}
        className={
          variant === 'full'
            ? `w-full px-4 py-3 rounded-2xl backdrop-blur-2xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/50 text-sky-950 dark:text-sky-100 text-xs font-black flex items-center justify-between gap-3 shadow-sm transition cursor-pointer ${className}`
            : `flex items-center gap-1.5 px-3 py-1.5 rounded-2xl backdrop-blur-2xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/50 text-sky-950 dark:text-sky-100 text-xs font-bold shadow-sm transition cursor-pointer whitespace-nowrap shrink-0 ${className}`
        }
        title="Install LevelCraft as an App"
      >
        <span className="flex items-center gap-1.5">
          <Download className="w-3.5 h-3.5 text-sky-600 dark:text-sky-300 shrink-0" />
          <span>Install App</span>
        </span>
      </button>

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center p-4 backdrop-blur-2xl bg-sky-950/35 dark:bg-slate-950/70"
          onClick={closeIOSGuide}
        >
          <div
            className="w-full max-w-sm rounded-3xl backdrop-blur-3xl bg-white/80 dark:bg-slate-900/80 border border-white/90 dark:border-white/20 shadow-2xl p-6 space-y-4 text-slate-900 dark:text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2.5 rounded-2xl bg-sky-500/15 border border-sky-400/40 text-sky-600 dark:text-sky-300">
                  <Smartphone className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black tracking-tight">Install LevelCraft</h3>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300">
                    Add to your home screen as a full-screen app
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeIOSGuide}
                className="p-2 rounded-xl backdrop-blur-md bg-white/80 dark:bg-white/10 border border-white/90 dark:border-white/20 text-slate-600 dark:text-slate-200 cursor-pointer"
                aria-label="Close install guide"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="space-y-2.5 text-xs text-slate-700 dark:text-slate-200">
                <li className="p-3 rounded-2xl backdrop-blur-xl bg-white/70 dark:bg-white/10 border border-white/80 dark:border-white/15 flex items-center gap-2.5">
                  <Share className="w-4 h-4 text-sky-600 dark:text-sky-300 shrink-0" />
                  <span>1. Tap the Share button in Safari&apos;s toolbar.</span>
                </li>
                <li className="p-3 rounded-2xl backdrop-blur-xl bg-white/70 dark:bg-white/10 border border-white/80 dark:border-white/15 flex items-center gap-2.5">
                  <PlusSquare className="w-4 h-4 text-emerald-600 dark:text-emerald-300 shrink-0" />
                  <span>2. Scroll down and tap &quot;Add to Home Screen&quot;.</span>
                </li>
              </ol>
            ) : (
              <div className="p-3.5 rounded-2xl backdrop-blur-xl bg-white/70 dark:bg-white/10 border border-white/80 dark:border-white/15 text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                {canNativePrompt
                  ? 'Tap Install in your browser prompt to add LevelCraft to your home screen.'
                  : 'Open your browser menu (three dots or Share icon) and choose "Install app" or "Add to Home Screen" to launch LevelCraft full-screen.'}
              </div>
            )}

            <button
              type="button"
              onClick={closeIOSGuide}
              className="w-full py-2.5 rounded-2xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-black transition cursor-pointer"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </>
  );
};
