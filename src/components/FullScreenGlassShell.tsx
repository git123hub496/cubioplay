import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { sounds } from '../services/sound';

interface FullScreenGlassShellProps {
  title: string;
  subtitle?: string;
  badge?: string;
  icon?: React.ReactNode;
  onBack?: () => void;
  backLabel?: string;
  headerRight?: React.ReactNode;
  zIndexClass?: string;
  maxWidthClass?: string;
  children: React.ReactNode;
}

export const FullScreenGlassShell: React.FC<FullScreenGlassShellProps> = ({
  title,
  subtitle,
  badge,
  icon,
  onBack,
  backLabel = 'Back',
  headerRight,
  zIndexClass = 'z-50',
  maxWidthClass = 'max-w-5xl',
  children,
}) => {
  return (
    <div
      className={`fixed inset-0 ${zIndexClass} w-screen h-screen overflow-y-auto flex flex-col bg-gradient-to-br from-sky-200 via-indigo-100 to-rose-100 dark:from-slate-900 dark:via-indigo-950 dark:to-purple-950 text-slate-900 dark:text-slate-100 select-none`}
    >
      {/* Playful Blurred Ambient Orbs */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-cyan-300/50 dark:bg-cyan-500/20 blur-3xl" />
        <div className="absolute top-1/3 -right-24 w-[28rem] h-[28rem] rounded-full bg-violet-300/45 dark:bg-violet-500/25 blur-3xl" />
        <div className="absolute -bottom-24 left-1/3 w-96 h-96 rounded-full bg-amber-200/55 dark:bg-fuchsia-500/20 blur-3xl" />
        <div
          className="absolute inset-0 opacity-35 dark:opacity-25"
          style={{
            backgroundImage:
              'radial-gradient(rgba(99,102,241,0.22) 1px, transparent 1px), radial-gradient(rgba(14,165,233,0.22) 1px, transparent 1px)',
            backgroundSize: '32px 32px',
            backgroundPosition: '0 0, 16px 16px',
          }}
        />
      </div>

      {/* Full-Width Frosted Sticky Top Navigation Bar */}
      <header className="sticky top-0 z-30 w-full backdrop-blur-2xl bg-white/55 dark:bg-white/[0.08] border-b border-white/75 dark:border-white/15 shadow-sm px-4 sm:px-6 py-3.5 shrink-0">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {onBack && (
              <button
                type="button"
                onClick={() => {
                  sounds.playClick();
                  onBack();
                }}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-2xl backdrop-blur-xl bg-white/70 hover:bg-white dark:bg-white/10 dark:hover:bg-white/20 border border-white/80 dark:border-white/20 text-slate-800 hover:text-slate-950 dark:text-slate-100 dark:hover:text-white text-xs font-bold shadow-sm transition cursor-pointer whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{backLabel}</span>
              </button>
            )}

            {icon && (
              <div className="p-2 rounded-2xl backdrop-blur-xl bg-white/70 dark:bg-white/10 border border-white/80 dark:border-white/20 shadow-sm shrink-0">
                {icon}
              </div>
            )}

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-black tracking-tight text-slate-900 dark:text-white truncate">
                  {title}
                </h1>
                {badge && (
                  <span className="px-2 py-0.5 rounded-full backdrop-blur-md bg-violet-500/15 dark:bg-violet-400/20 border border-violet-400/40 text-violet-700 dark:text-violet-200 text-[10px] font-black uppercase tracking-wider shrink-0">
                    {badge}
                  </span>
                )}
              </div>
              {subtitle && (
                <p className="text-xs text-slate-600 dark:text-slate-300 truncate">{subtitle}</p>
              )}
            </div>
          </div>

          {headerRight && (
            <div className="flex items-center gap-2 shrink-0">{headerRight}</div>
          )}
        </div>
      </header>

      {/* Main Full-Screen Content Area */}
      <main className={`relative z-10 w-full ${maxWidthClass} mx-auto px-4 sm:px-6 py-6 flex-1`}>
        {children}
      </main>
    </div>
  );
};
