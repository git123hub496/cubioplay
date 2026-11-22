import React, { useRef, useState } from 'react';
import { Hammer, Package, Map, Upload, X, ArrowRight, AlertCircle, Blocks } from 'lucide-react';
import { GameMap } from '../types';
import { importMapFromCagFile, saveLocalMap } from '../services/mapStorage';
import { sounds } from '../services/sound';

interface CreatePickerModalProps {
  onCreateMap: () => void;
  onCreateAddon: () => void;
  onCreateWorld: () => void;
  onUploadCag: (map: GameMap) => void;
  showPlugins?: boolean;
  onCreatePlugin?: () => void;
  onClose: () => void;
}

export const CreatePickerModal: React.FC<CreatePickerModalProps> = ({
  onCreateMap,
  onCreateAddon,
  onCreateWorld,
  onUploadCag,
  showPlugins = false,
  onCreatePlugin,
  onClose,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isImporting, setIsImporting] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadError(null);
    setIsImporting(true);
    try {
      const importedMap = await importMapFromCagFile(file);
      saveLocalMap(importedMap);
      sounds.playClick();
      onClose();
      onUploadCag(importedMap);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Could not read that .cag file.'
      );
    } finally {
      setIsImporting(false);
    }
  };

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
            <h2 className="text-lg font-black tracking-tight">Create</h2>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Choose what you want to build in LevelCraft
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              sounds.playClick();
              onClose();
            }}
            className="p-2 rounded-xl backdrop-blur-md bg-white/80 dark:bg-white/10 hover:bg-white dark:hover:bg-white/20 border border-slate-200 dark:border-white/20 text-slate-600 dark:text-slate-200 transition cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".cag,.json"
          onChange={handleFileChange}
          className="hidden"
        />

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={() => {
              sounds.playClick();
              onClose();
              onCreateMap();
            }}
            className="w-full p-4 rounded-2xl backdrop-blur-xl bg-gradient-to-r from-indigo-600/90 to-sky-600/90 hover:from-indigo-500 hover:to-sky-500 border border-white/30 text-white flex items-center justify-between gap-3 shadow-md transition cursor-pointer text-left"
          >
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-white/20 backdrop-blur-md">
                <Hammer className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-black">Create New Map</div>
                <div className="text-[11px] text-white/85">Design a playable platformer level</div>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => {
              sounds.playClick();
              onClose();
              onCreateAddon();
            }}
            className="w-full p-4 rounded-2xl backdrop-blur-xl bg-white/75 hover:bg-white/90 dark:bg-white/10 dark:hover:bg-white/20 border border-white/80 dark:border-white/20 flex items-center justify-between gap-3 shadow-sm transition cursor-pointer text-left"
          >
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-fuchsia-500/15 border border-fuchsia-400/35 text-fuchsia-600 dark:text-fuchsia-300">
                <Package className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-black text-slate-900 dark:text-white">Create New Add-on</div>
                <div className="text-[11px] text-slate-600 dark:text-slate-300">
                  Make custom blocks, hats, colors, and themes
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
              onCreateWorld();
            }}
            className="w-full p-4 rounded-2xl backdrop-blur-xl bg-white/75 hover:bg-white/90 dark:bg-white/10 dark:hover:bg-white/20 border border-white/80 dark:border-white/20 flex items-center justify-between gap-3 shadow-sm transition cursor-pointer text-left"
          >
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-amber-500/15 border border-amber-400/35 text-amber-700 dark:text-amber-300">
                <Map className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-black text-slate-900 dark:text-white">Create New World</div>
                <div className="text-[11px] text-slate-600 dark:text-slate-300">
                  Chain your maps together into a playable campaign timeline
                </div>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-500 dark:text-slate-300 shrink-0" />
          </button>

          <button
            type="button"
            disabled={isImporting}
            onClick={() => {
              sounds.playClick();
              setUploadError(null);
              fileInputRef.current?.click();
            }}
            className="w-full p-4 rounded-2xl backdrop-blur-xl bg-white/75 hover:bg-white/90 dark:bg-white/10 dark:hover:bg-white/20 border border-white/80 dark:border-white/20 flex items-center justify-between gap-3 shadow-sm transition cursor-pointer text-left disabled:opacity-60"
          >
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-400/35 text-emerald-700 dark:text-emerald-300">
                <Upload className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-black text-slate-900 dark:text-white">
                  {isImporting ? 'Importing .cag...' : 'Upload .cag'}
                </div>
                <div className="text-[11px] text-slate-600 dark:text-slate-300">
                  Open a .cag level file in the map editor
                </div>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-500 dark:text-slate-300 shrink-0" />
          </button>

          {showPlugins && onCreatePlugin && (
            <button
              type="button"
              onClick={() => {
                sounds.playClick();
                onClose();
                onCreatePlugin();
              }}
              className="w-full p-4 rounded-2xl backdrop-blur-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/45 flex items-center justify-between gap-3 shadow-sm transition cursor-pointer text-left"
            >
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-sky-500/20 border border-sky-400/40 text-sky-600 dark:text-sky-300">
                  <Blocks className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-black text-slate-900 dark:text-white">Create Advanced Plugin</div>
                  <div className="text-[11px] text-slate-600 dark:text-slate-300">
                    Design Studio with word blocks, code, and Game.ai
                  </div>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-500 dark:text-slate-300 shrink-0" />
            </button>
          )}
        </div>

        {uploadError && (
          <div className="p-3 rounded-2xl backdrop-blur-md bg-rose-500/15 border border-rose-400/45 text-xs text-rose-800 dark:text-rose-200 font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-300 shrink-0" />
            <span>{uploadError}</span>
          </div>
        )}
      </div>
    </div>
  );
};
