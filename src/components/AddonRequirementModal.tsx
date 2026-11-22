import React, { useState, useEffect } from 'react';
import { GameMap } from '../types';
import {
  isHalloweenAdded,
  isHalloweenEnabled,
  addHalloweenAddon,
  enableHalloweenAddon,
  isChristmasAdded,
  isChristmasEnabled,
  addChristmasAddon,
  enableChristmasAddon,
  isThanksgivingAdded,
  isThanksgivingEnabled,
  addThanksgivingAddon,
  enableThanksgivingAddon,
} from '../services/addonService';
import { sounds } from '../services/sound';
import { AlertCircle, Download, Check, Sparkles, Play, Snowflake, Leaf } from 'lucide-react';
import { FullScreenGlassShell } from './FullScreenGlassShell';

interface AddonRequirementModalProps {
  map: GameMap;
  onProceed: () => void;
  onClose: () => void;
}

export const AddonRequirementModal: React.FC<AddonRequirementModalProps> = ({
  map,
  onProceed,
  onClose,
}) => {
  const requiresHalloween =
    map.theme === 'Halloween' ||
    Boolean(map.elements && map.elements.some((e) => e.type === 'pumpkin' || e.type === 'jackolantern'));

  const requiresChristmas =
    map.theme === 'Christmas' ||
    Boolean(
      map.elements &&
        map.elements.some(
          (e) =>
            e.type === 'snowman' ||
            e.type === 'present' ||
            e.type === 'christmastree' ||
            e.type === 'candycane'
        )
    );

  const requiresThanksgiving =
    map.theme === 'Thanksgiving' ||
    Boolean(
      map.elements &&
        map.elements.some(
          (e) =>
            e.type === 'turkey' ||
            e.type === 'cornucopia' ||
            e.type === 'pumpkinpie' ||
            e.type === 'haybale'
        )
    );

  const [halloweenAdded, setHalloweenAdded] = useState(isHalloweenAdded());
  const [halloweenEnabled, setHalloweenEnabled] = useState(isHalloweenEnabled());
  const [christmasAdded, setChristmasAdded] = useState(isChristmasAdded());
  const [christmasEnabled, setChristmasEnabled] = useState(isChristmasEnabled());
  const [thanksgivingAdded, setThanksgivingAdded] = useState(isThanksgivingAdded());
  const [thanksgivingEnabled, setThanksgivingEnabled] = useState(isThanksgivingEnabled());

  useEffect(() => {
    const handleUpdate = () => {
      setHalloweenAdded(isHalloweenAdded());
      setHalloweenEnabled(isHalloweenEnabled());
      setChristmasAdded(isChristmasAdded());
      setChristmasEnabled(isChristmasEnabled());
      setThanksgivingAdded(isThanksgivingAdded());
      setThanksgivingEnabled(isThanksgivingEnabled());
    };
    window.addEventListener('cag_addon_update', handleUpdate);
    return () => window.removeEventListener('cag_addon_update', handleUpdate);
  }, []);

  const handleDownloadHalloween = () => {
    sounds.playClick();
    addHalloweenAddon();
    setHalloweenAdded(true);
  };

  const handleEnableHalloween = () => {
    sounds.playVictory();
    enableHalloweenAddon();
    setHalloweenEnabled(true);
  };

  const handleDownloadChristmas = () => {
    sounds.playClick();
    addChristmasAddon();
    setChristmasAdded(true);
  };

  const handleEnableChristmas = () => {
    sounds.playVictory();
    enableChristmasAddon();
    setChristmasEnabled(true);
  };

  const handleDownloadThanksgiving = () => {
    sounds.playClick();
    addThanksgivingAddon();
    setThanksgivingAdded(true);
  };

  const handleEnableThanksgiving = () => {
    sounds.playVictory();
    enableThanksgivingAddon();
    setThanksgivingEnabled(true);
  };

  const isHalloweenReady = !requiresHalloween || (halloweenAdded && halloweenEnabled);
  const isChristmasReady = !requiresChristmas || (christmasAdded && christmasEnabled);
  const isThanksgivingReady = !requiresThanksgiving || (thanksgivingAdded && thanksgivingEnabled);
  const allReady = isHalloweenReady && isChristmasReady && isThanksgivingReady;

  return (
    <FullScreenGlassShell
      title="Add-ons Required"
      subtitle={`Target course: ${map.title}`}
      icon={<AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-300" />}
      onBack={onClose}
      backLabel="Cancel"
      maxWidthClass="max-w-xl"
    >
      <div className="backdrop-blur-2xl bg-white/60 dark:bg-white/[0.08] border border-white/85 dark:border-white/20 rounded-3xl p-6 shadow-xl space-y-5">
        {requiresThanksgiving && (
          <div className="p-5 rounded-2xl backdrop-blur-xl bg-amber-800/10 dark:bg-amber-800/20 border-2 border-amber-800/70 dark:border-amber-700 space-y-3">
            <div className="text-sm font-black text-amber-950 dark:text-amber-200 flex items-center gap-1.5">
              <Leaf className="w-4 h-4 text-amber-800 dark:text-amber-300" />
              <span>Thanksgiving Harvest Addon</span>
            </div>
            <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
              Required for Thanksgiving sunset sky, Tom Turkeys, cornucopias, pumpkin pies, hay bales, and harvest hats.
            </p>
            <div className="flex items-center justify-between pt-2 border-t border-amber-800/25 text-xs">
              <span className="text-slate-600 dark:text-slate-300 font-medium">Addon Status:</span>
              {thanksgivingEnabled ? (
                <span className="font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" />
                  Enabled
                </span>
              ) : thanksgivingAdded ? (
                <span className="font-bold text-amber-800 dark:text-amber-300">Downloaded (Needs Activation)</span>
              ) : (
                <span className="font-bold text-slate-500 dark:text-slate-400">Not Downloaded</span>
              )}
            </div>
            {!thanksgivingEnabled && (
              <button
                onClick={!thanksgivingAdded ? handleDownloadThanksgiving : handleEnableThanksgiving}
                className="w-full py-2.5 rounded-2xl bg-amber-800 hover:bg-amber-700 text-white font-black text-xs flex items-center justify-center gap-2 shadow transition cursor-pointer"
              >
                {!thanksgivingAdded ? <Download className="w-3.5 h-3.5" /> : <Check className="w-3.5 h-3.5" />}
                <span>{!thanksgivingAdded ? 'Download Thanksgiving Addon' : 'Enable Thanksgiving Addon'}</span>
              </button>
            )}
          </div>
        )}

        {requiresChristmas && (
          <div className="p-5 rounded-2xl backdrop-blur-xl bg-red-500/10 dark:bg-red-500/15 border-2 border-red-500/70 space-y-3">
            <div className="text-sm font-black text-emerald-800 dark:text-emerald-200 flex items-center gap-1.5">
              <Snowflake className="w-4 h-4 text-sky-600 dark:text-sky-300" />
              <span>Christmas Winter Addon</span>
            </div>
            <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
              Required for snowy winter theme, snowmen, presents, decorated pine trees, candy canes, and winter hats.
            </p>
            <div className="flex items-center justify-between pt-2 border-t border-emerald-400/25 text-xs">
              <span className="text-slate-600 dark:text-slate-300 font-medium">Addon Status:</span>
              {christmasEnabled ? (
                <span className="font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" />
                  Enabled
                </span>
              ) : christmasAdded ? (
                <span className="font-bold text-amber-700 dark:text-amber-300">Downloaded (Needs Activation)</span>
              ) : (
                <span className="font-bold text-slate-500 dark:text-slate-400">Not Downloaded</span>
              )}
            </div>
            {!christmasEnabled && (
              <button
                onClick={!christmasAdded ? handleDownloadChristmas : handleEnableChristmas}
                className="w-full py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-white font-black text-xs flex items-center justify-center gap-2 shadow transition cursor-pointer"
              >
                {!christmasAdded ? <Download className="w-3.5 h-3.5" /> : <Check className="w-3.5 h-3.5" />}
                <span>{!christmasAdded ? 'Download Christmas Addon' : 'Enable Christmas Addon'}</span>
              </button>
            )}
          </div>
        )}

        {requiresHalloween && (
          <div className="p-5 rounded-2xl backdrop-blur-xl bg-orange-500/10 dark:bg-orange-500/15 border-2 border-orange-500/75 space-y-3">
            <div className="text-sm font-black text-orange-800 dark:text-orange-200 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-orange-600 dark:text-orange-300" />
              <span>Halloween Addon</span>
            </div>
            <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
              Required for Halloween sky, pumpkins, glowing jack-o'-lanterns, and festive costumes.
            </p>
            <div className="flex items-center justify-between pt-2 border-t border-orange-400/25 text-xs">
              <span className="text-slate-600 dark:text-slate-300 font-medium">Addon Status:</span>
              {halloweenEnabled ? (
                <span className="font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" />
                  Enabled
                </span>
              ) : halloweenAdded ? (
                <span className="font-bold text-amber-700 dark:text-amber-300">Downloaded (Needs Activation)</span>
              ) : (
                <span className="font-bold text-slate-500 dark:text-slate-400">Not Downloaded</span>
              )}
            </div>
            {!halloweenEnabled && (
              <button
                onClick={!halloweenAdded ? handleDownloadHalloween : handleEnableHalloween}
                className="w-full py-2.5 rounded-2xl bg-orange-500 hover:bg-orange-400 text-white font-black text-xs flex items-center justify-center gap-2 shadow transition cursor-pointer"
              >
                {!halloweenAdded ? <Download className="w-3.5 h-3.5" /> : <Check className="w-3.5 h-3.5" />}
                <span>{!halloweenAdded ? 'Download Halloween Addon' : 'Enable Halloween Addon'}</span>
              </button>
            )}
          </div>
        )}

        <div className="flex flex-col gap-2.5 pt-2">
          {allReady ? (
            <button
              onClick={() => {
                sounds.playClick();
                onProceed();
              }}
              className="w-full py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-white font-black text-sm flex items-center justify-center gap-2 shadow-lg transition cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Play Map Now</span>
            </button>
          ) : (
            <div className="text-center text-xs text-slate-600 dark:text-slate-300 font-medium">
              Download and enable the required addon above to play this map.
            </div>
          )}

          <button
            onClick={() => {
              sounds.playClick();
              onClose();
            }}
            className="w-full py-2.5 rounded-2xl bg-white/75 dark:bg-white/10 hover:bg-white dark:hover:bg-white/20 border border-white/90 dark:border-white/20 text-xs font-bold text-slate-700 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white transition cursor-pointer"
          >
            Cancel
          </button>
        </div>
      </div>
    </FullScreenGlassShell>
  );
};
