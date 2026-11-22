import React from 'react';
import { Compass, Package, Map, X, ArrowRight, Blocks } from 'lucide-react';
import { sounds } from '../services/sound';

interface ExplorePickerModalProps {
  onExploreMaps: () => void;
  onExploreAddons: () => void;
  onExploreWorlds: () => void;
  showPlugins?: boolean;
  onExplorePlugins?: () => void;
  onClose: () => void;
}

export const ExplorePickerModal: React.FC<ExplorePickerModalProps> = ({
  onExploreMaps,
  onExploreAddons,
  onExploreWorlds,
  showPlugins = false,
  onExplorePlugins,
  onClose,
}) => {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-2xl bg-sky-900/20 dark:bg-slate-950/60"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-3xl backdrop-blur-3xl bg-white/80 dark:bg-slate-900/80 border border-white/90 dark:border-white/20 shadow-2xl p-6 space-y-4 text-slate-900 dark:text-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-black tracking-tight">Explore</h2>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Pick what you want to browse in LevelCraft
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              sounds.playClick();
              onClose();
            }}
            className="p-2 rounded-xl bg-white/80 dark:bg-white/10 hover:bg-white dark:hover:bg-white/20 border border-slate-200 dark:border-white/20 text-slate-600 dark:text-slate-200 transition cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={() => {
              sounds.playClick();
              onClose();
              onExploreMaps();
            }}
            className="w-full p-4 rounded-2xl backdrop-blur-xl bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-500 hover:to-indigo-500 text-white flex items-center justify-between gap-3 shadow-md transition cursor-pointer text-left"
          >
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-white/20">
                <Compass className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-black">Maps</div>
                <div className="text-[11px] text-white/85">Play community-built courses</div>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => {
              sounds.playClick();
              onClose();
              onExploreAddons();
            }}
            className="w-full p-4 rounded-2xl backdrop-blur-xl bg-white/75 hover:bg-white dark:bg-white/10 dark:hover:bg-white/20 border border-white dark:border-white/20 flex items-center justify-between gap-3 shadow-sm transition cursor-pointer text-left"
          >
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-fuchsia-500/15 border border-fuchsia-400/35 text-fuchsia-600 dark:text-fuchsia-300">
                <Package className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-black text-slate-900 dark:text-white">Add-ons</div>
                <div className="text-[11px] text-slate-600 dark:text-slate-300">
                  Official holiday updates and community packs
                </div>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-500 dark:text-slate-300 shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => {
              sounds.playClick();
              onClose();
              onExploreWorlds();
            }}
            className="w-full p-4 rounded-2xl backdrop-blur-xl bg-white/75 hover:bg-white dark:bg-white/10 dark:hover:bg-white/20 border border-white dark:border-white/20 flex items-center justify-between gap-3 shadow-sm transition cursor-pointer text-left"
          >
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-amber-500/15 border border-amber-400/35 text-amber-700 dark:text-amber-300">
                <Map className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-black text-slate-900 dark:text-white">Worlds</div>
                <div className="text-[11px] text-slate-600 dark:text-slate-300">
                  Play multi-level timelines made by creators
                </div>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-500 dark:text-slate-300 shrink-0" />
          </button>

          {showPlugins && onExplorePlugins && (
            <button
              type="button"
              onClick={() => {
                sounds.playClick();
                onClose();
                onExplorePlugins();
              }}
              className="w-full p-4 rounded-2xl backdrop-blur-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/45 flex items-center justify-between gap-3 shadow-sm transition cursor-pointer text-left"
            >
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-sky-500/20 border border-sky-400/40 text-sky-600 dark:text-sky-300">
                  <Blocks className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-black text-slate-900 dark:text-white">Plugins</div>
                  <div className="text-[11px] text-slate-600 dark:text-slate-300">
                    Your Plugins, Community Plugins &amp; Design Studio
                  </div>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-500 dark:text-slate-300 shrink-0" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
