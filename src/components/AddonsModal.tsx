import React, { useState, useEffect } from 'react';
import {
  isHalloweenAdded,
  isHalloweenEnabled,
  addHalloweenAddon,
  enableHalloweenAddon,
  disableHalloweenAddon,
  isThanksgivingAdded,
  isThanksgivingEnabled,
  addThanksgivingAddon,
  enableThanksgivingAddon,
  disableThanksgivingAddon,
} from '../services/addonService';
import { FullScreenGlassShell } from './FullScreenGlassShell';
import { sounds } from '../services/sound';
import { Package, Check, Sparkles, Power, Plus, Leaf } from 'lucide-react';

interface AddonsModalProps {
  onClose: () => void;
}

export const AddonsModal: React.FC<AddonsModalProps> = ({ onClose }) => {
  const [added, setAdded] = useState(isHalloweenAdded());
  const [enabled, setEnabled] = useState(isHalloweenEnabled());
  const [tgAdded, setTgAdded] = useState(isThanksgivingAdded());
  const [tgEnabled, setTgEnabled] = useState(isThanksgivingEnabled());

  useEffect(() => {
    const handleUpdate = () => {
      setAdded(isHalloweenAdded());
      setEnabled(isHalloweenEnabled());
      setTgAdded(isThanksgivingAdded());
      setTgEnabled(isThanksgivingEnabled());
    };
    window.addEventListener('cag_addon_update', handleUpdate);
    return () => window.removeEventListener('cag_addon_update', handleUpdate);
  }, []);

  const handleAdd = () => {
    sounds.playClick();
    addHalloweenAddon();
    setAdded(true);
    setEnabled(false);
  };

  const handleEnable = () => {
    sounds.playVictory();
    enableHalloweenAddon();
    setEnabled(true);
  };

  const handleDisable = () => {
    sounds.playClick();
    disableHalloweenAddon();
    setEnabled(false);
  };

  return (
    <FullScreenGlassShell
      title="Add-ons"
      subtitle="Expand your sandbox with thematic content"
      icon={<Package className="w-5 h-5 text-orange-600 dark:text-orange-300" />}
      onBack={onClose}
      backLabel="Back"
      maxWidthClass="max-w-3xl"
    >
      <div className="space-y-5">
        <div className="p-6 rounded-3xl backdrop-blur-2xl bg-white/75 dark:bg-white/[0.12] border-2 border-amber-800 dark:border-amber-700 ring-1 ring-amber-800/25 transition shadow-xl">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-2xl bg-amber-800/15 border border-amber-800/40 flex items-center justify-center shrink-0">
              <Leaf className="w-7 h-7 text-amber-800 dark:text-amber-300" />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-lg font-black text-slate-900 dark:text-white">Thanksgiving</h3>
                <span className="px-2 py-0.5 rounded-full bg-amber-800/15 border border-amber-800/50 text-[10px] font-bold text-amber-900 dark:text-amber-300">
                  Official
                </span>
                {tgEnabled ? (
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/50 text-[10px] font-extrabold text-emerald-800 dark:text-emerald-200 flex items-center gap-1">
                    <Check className="w-3 h-3" /> Enabled
                  </span>
                ) : tgAdded ? (
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/50 text-[10px] font-extrabold text-amber-800 dark:text-amber-200">
                    Added
                  </span>
                ) : null}
              </div>
              <p className="text-xs text-slate-700 dark:text-slate-200 mt-1.5 leading-relaxed">
                Unlocks Tom Turkey, Cornucopia, collectible Pumpkin Pie, walkable Hay Bale blocks, Thanksgiving hats, harvest colors, and the Thanksgiving sunset theme.
              </p>
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-200/80 dark:border-white/10 flex items-center justify-between gap-3">
            <div className="text-xs text-slate-600 dark:text-slate-300">
              {!tgAdded ? 'Press Add, then press Enable' : !tgEnabled ? 'Press Enable to activate' : 'Active across all menus'}
            </div>
            <div className="flex items-center gap-2">
              {!tgAdded ? (
                <button
                  onClick={() => {
                    sounds.playClick();
                    addThanksgivingAddon();
                  }}
                  className="px-4 py-2 rounded-xl bg-amber-800 hover:bg-amber-700 text-white font-black text-xs flex items-center gap-1.5 shadow-md transition cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              ) : !tgEnabled ? (
                <button
                  onClick={() => {
                    sounds.playVictory();
                    enableThanksgivingAddon();
                  }}
                  className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white font-black text-xs flex items-center gap-1.5 shadow-md transition cursor-pointer"
                >
                  <Power className="w-3.5 h-3.5" />
                  <span>Enable</span>
                </button>
              ) : (
                <button
                  onClick={() => {
                    sounds.playClick();
                    disableThanksgivingAddon();
                  }}
                  className="px-3.5 py-2 rounded-xl bg-white/85 dark:bg-white/10 hover:bg-white dark:hover:bg-white/20 border border-slate-200 dark:border-white/20 text-slate-700 dark:text-slate-200 font-bold text-xs transition cursor-pointer"
                >
                  Disable
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="p-6 rounded-3xl backdrop-blur-2xl bg-white/75 dark:bg-white/[0.12] border-2 border-orange-500 ring-1 ring-orange-400/25 transition shadow-xl">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-orange-400/25 to-pink-400/25 border border-orange-300 dark:border-orange-400/40 flex items-center justify-center shrink-0">
              <Sparkles className="w-7 h-7 text-orange-600 dark:text-orange-300" />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-lg font-black text-slate-900 dark:text-white">Halloween</h3>
                <span className="px-2 py-0.5 rounded-full bg-orange-500/15 border border-orange-400/50 text-[10px] font-bold text-orange-700 dark:text-orange-300">
                  Official
                </span>
                {enabled ? (
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/50 text-[10px] font-extrabold text-emerald-800 dark:text-emerald-200 flex items-center gap-1">
                    <Check className="w-3 h-3" /> Enabled
                  </span>
                ) : added ? (
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/50 text-[10px] font-extrabold text-amber-800 dark:text-amber-200">
                    Added
                  </span>
                ) : null}
              </div>
              <p className="text-xs text-slate-700 dark:text-slate-200 mt-1.5 leading-relaxed">
                Unlocks Halloween head accessories (Pumpkin, Bat, Ghost, Witch Hat, Skull, Spider), vibrant Halloween colors (Pumpkin Orange, Neon Pink, and custom picker for any color), plus Halloween map themes.
              </p>
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-200/80 dark:border-white/10 flex items-center justify-between gap-3">
            <div className="text-xs text-slate-600 dark:text-slate-300">
              {!added ? 'Press Add, then press Enable' : !enabled ? 'Press Enable to activate' : 'Active across all menus'}
            </div>

            <div className="flex items-center gap-2">
              {!added ? (
                <button
                  onClick={handleAdd}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-orange-500 to-pink-500 hover:from-orange-400 hover:to-pink-400 text-white font-black text-xs flex items-center gap-1.5 shadow-md transition cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              ) : !enabled ? (
                <button
                  onClick={handleEnable}
                  className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white font-black text-xs flex items-center gap-1.5 shadow-md transition cursor-pointer"
                >
                  <Power className="w-3.5 h-3.5" />
                  <span>Enable</span>
                </button>
              ) : (
                <button
                  onClick={handleDisable}
                  className="px-3.5 py-2 rounded-xl bg-white/85 dark:bg-white/10 hover:bg-white dark:hover:bg-white/20 border border-slate-200 dark:border-white/20 text-slate-700 dark:text-slate-200 font-bold text-xs transition cursor-pointer"
                >
                  Disable
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="text-center text-xs text-slate-600 dark:text-slate-300">
          Add-ons save to your storage and automatically apply to your avatar and maps.
        </div>
      </div>
    </FullScreenGlassShell>
  );
};
