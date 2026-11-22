import React from 'react';
import { Wifi, Globe, X, ArrowRight } from 'lucide-react';
import { sounds } from '../services/sound';

interface PartyPickerModalProps {
  onSelectWifi: () => void;
  onSelectOnline: () => void;
  onClose: () => void;
}

export const PartyPickerModal: React.FC<PartyPickerModalProps> = ({
  onSelectWifi,
  onSelectOnline,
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
            <h2 className="text-lg font-black tracking-tight">Party</h2>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Choose how you want to play together with zero cloud storage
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
              onSelectOnline();
            }}
            className="w-full p-4 rounded-2xl backdrop-blur-xl bg-gradient-to-r from-indigo-600 to-sky-600 hover:from-indigo-500 hover:to-sky-500 text-white flex items-center justify-between gap-3 shadow-md transition cursor-pointer text-left"
          >
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-white/20">
                <Globe className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-black">Online Party</div>
                <div className="text-[11px] text-white/85">
                  Play across any distance via WebRTC P2P + resilient relay fallback
                </div>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => {
              sounds.playClick();
              onClose();
              onSelectWifi();
            }}
            className="w-full p-4 rounded-2xl backdrop-blur-xl bg-white/75 hover:bg-white dark:bg-white/10 dark:hover:bg-white/20 border border-white dark:border-white/20 flex items-center justify-between gap-3 shadow-sm transition cursor-pointer text-left"
          >
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-sky-500/15 border border-sky-400/35 text-sky-600 dark:text-sky-300">
                <Wifi className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-black text-slate-900 dark:text-white">Wi-Fi Party</div>
                <div className="text-[11px] text-slate-600 dark:text-slate-300">
                  Scan nearby rooms or share a code on your local Wi-Fi
                </div>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-500 dark:text-slate-300 shrink-0" />
          </button>
        </div>
      </div>
    </div>
  );
};
