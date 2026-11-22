import React from 'react';
import { Sparkles, History, Check } from 'lucide-react';
import { FullScreenGlassShell } from './FullScreenGlassShell';

interface VersionLogModalProps {
  onClose: () => void;
}

export const VersionLogModal: React.FC<VersionLogModalProps> = ({ onClose }) => {
  return (
    <FullScreenGlassShell
      title="Version Log"
      subtitle="Release history and updates"
      icon={<History className="w-5 h-5 text-indigo-600 dark:text-indigo-300" />}
      onBack={onClose}
      backLabel="Back to Home"
      maxWidthClass="max-w-3xl"
    >
      <div className="flex flex-col gap-4">
        {/* Version 3.0 (Current) */}
        <div className="p-6 rounded-3xl backdrop-blur-2xl bg-white/65 dark:bg-white/[0.08] border border-white/85 dark:border-white/20 shadow-xl">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2.5">
              <span className="text-base font-black text-indigo-700 dark:text-indigo-300">Version 3.0</span>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-400/40 text-[10px] font-black uppercase tracking-wider">
                Current
              </span>
            </div>
            <Sparkles className="w-4 h-4 text-indigo-500 dark:text-indigo-300" />
          </div>
          <ul className="text-sm text-slate-700 dark:text-slate-200 space-y-2 font-medium pl-1">
            <li className="flex items-start gap-2.5">
              <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-300 shrink-0 mt-0.5" />
              <span>Added Addon Studio</span>
            </li>
            <li className="flex items-start gap-2.5">
              <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-300 shrink-0 mt-0.5" />
              <span>Added Password Security</span>
            </li>
            <li className="flex items-start gap-2.5">
              <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-300 shrink-0 mt-0.5" />
              <span>Public Profiles</span>
            </li>
            <li className="flex items-start gap-2.5">
              <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-300 shrink-0 mt-0.5" />
              <span>Christmas Addon: Hats, Snowmen, Presents, Theme, and Home Screen</span>
            </li>
          </ul>
        </div>

        {/* Version 2.0 */}
        <div className="p-6 rounded-3xl backdrop-blur-2xl bg-white/55 dark:bg-white/[0.08] border border-white/80 dark:border-white/20 shadow-lg">
          <div className="flex items-center justify-between mb-3">
            <span className="text-base font-black text-slate-800 dark:text-white">Version 2.0</span>
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">October Update</span>
          </div>
          <ul className="text-sm text-slate-700 dark:text-slate-200 space-y-2 font-medium pl-1">
            <li className="flex items-start gap-2.5">
              <Check className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0 mt-0.5" />
              <span>Added Addons and Halloween Addon</span>
            </li>
          </ul>
        </div>

        {/* Version 1.0 */}
        <div className="p-6 rounded-3xl backdrop-blur-2xl bg-white/55 dark:bg-white/[0.08] border border-white/80 dark:border-white/20 shadow-lg">
          <div className="flex items-center justify-between mb-3">
            <span className="text-base font-black text-slate-800 dark:text-white">Version 1.0</span>
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">Initial Release</span>
          </div>
          <ul className="text-sm text-slate-700 dark:text-slate-200 space-y-2 font-medium pl-1">
            <li className="flex items-start gap-2.5">
              <Check className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0 mt-0.5" />
              <span>Base game and Map Editor</span>
            </li>
          </ul>
        </div>
      </div>
    </FullScreenGlassShell>
  );
};
