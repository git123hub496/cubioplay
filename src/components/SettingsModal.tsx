import React, { useState } from 'react';
import { GameAiSettingsPanel } from './GameAiSettingsPanel';
import { FullScreenGlassShell } from './FullScreenGlassShell';
import { PWAInstallButton } from './PWAInstallButton';
import { AiProviderId } from '../services/gameAiService';
import { setAdvancedPluginsEnabled, useAdvancedPluginsEnabled } from '../services/pluginService';
import { sounds } from '../services/sound';
import {
  SlidersHorizontal,
  Bot,
  Volume2,
  VolumeX,
  Lock,
  HelpCircle,
  History,
  ExternalLink,
  ChevronRight,
  Blocks,
} from 'lucide-react';

interface SettingsModalProps {
  initialTab?: 'general' | 'gameai';
  isMuted: boolean;
  onToggleMute: () => void;
  onOpenAccount: () => void;
  onOpenTutorial: () => void;
  onOpenVersionLog: () => void;
  onProviderChange?: (provider: AiProviderId) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  initialTab = 'general',
  isMuted,
  onToggleMute,
  onOpenAccount,
  onOpenTutorial,
  onOpenVersionLog,
  onProviderChange,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'general' | 'gameai'>(initialTab);
  const advancedPluginsEnabled = useAdvancedPluginsEnabled();

  return (
    <FullScreenGlassShell
      title="Settings"
      subtitle="Manage Game.ai engine, audio, account, and application options."
      icon={<SlidersHorizontal className="w-5 h-5 text-sky-600" />}
      onBack={onClose}
      backLabel="Back to Home"
      maxWidthClass="max-w-4xl"
    >
      {/* Segmented Tab Bar */}
      <div className="flex items-center gap-1.5 p-1.5 rounded-2xl backdrop-blur-2xl bg-white/55 dark:bg-white/[0.08] border border-white/80 dark:border-white/20 shadow-md">
        <button
          type="button"
          onClick={() => {
            sounds.playClick();
            setActiveTab('general');
          }}
          className={`flex-1 py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 whitespace-nowrap transition cursor-pointer ${
            activeTab === 'general'
              ? 'bg-white dark:bg-white/20 text-slate-900 dark:text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-white/40 dark:hover:bg-white/10'
          }`}
        >
          <SlidersHorizontal className="w-4 h-4 text-sky-600 dark:text-sky-300" />
          <span>General &amp; Account</span>
        </button>
        <button
          type="button"
          onClick={() => {
            sounds.playClick();
            setActiveTab('gameai');
          }}
          className={`flex-1 py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 whitespace-nowrap transition cursor-pointer ${
            activeTab === 'gameai'
              ? 'bg-violet-600 text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-white/40 dark:hover:bg-white/10'
          }`}
        >
          <Bot className="w-4 h-4" />
          <span>Game.ai Settings</span>
        </button>
      </div>

      {activeTab === 'gameai' ? (
        <div className="mt-5">
          <GameAiSettingsPanel onProviderChange={onProviderChange} />
        </div>
      ) : (
        <div className="mt-5 space-y-4">
          {/* Install App Card (auto-hides if already installed) */}
          <PWAInstallButton variant="full" />

          {/* Sound Toggle */}
          <div className="p-5 rounded-3xl backdrop-blur-2xl bg-white/55 dark:bg-white/[0.08] border border-white/80 dark:border-white/20 shadow-lg flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="p-3 rounded-2xl bg-white/75 dark:bg-white/10 border border-white/90 dark:border-white/20 shadow-sm">
                {isMuted ? (
                  <VolumeX className="w-5 h-5 text-rose-500 dark:text-rose-300" />
                ) : (
                  <Volume2 className="w-5 h-5 text-emerald-600 dark:text-emerald-300" />
                )}
              </div>
              <div className="min-w-0">
                <div className="text-sm font-black text-slate-900 dark:text-white">Sound Effects</div>
                <div className="text-xs text-slate-600 dark:text-slate-300">
                  {isMuted
                    ? 'Audio is currently muted'
                    : 'Synthesized platformer sound effects enabled'}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onToggleMute}
              className={`px-4 py-2.5 rounded-2xl border text-xs font-bold whitespace-nowrap shrink-0 shadow-sm transition cursor-pointer ${
                isMuted
                  ? 'bg-rose-500 hover:bg-rose-400 border-rose-400 text-white'
                  : 'bg-emerald-500 hover:bg-emerald-400 border-emerald-400 text-white'
              }`}
            >
              {isMuted ? 'Unmute Audio' : 'Mute Audio'}
            </button>
          </div>

          {/* Advanced Plugins Toggle (Hidden by default) */}
          <div className="p-5 rounded-3xl backdrop-blur-2xl bg-white/55 dark:bg-white/[0.08] border border-white/80 dark:border-white/20 shadow-lg flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="p-3 rounded-2xl bg-sky-500/15 border border-sky-400/35 text-sky-600 dark:text-sky-300 shadow-sm">
                <Blocks className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-black text-slate-900 dark:text-white">
                  Advanced Plugins
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-300">
                  Hidden by default. Enables visual Word-Block item coding, Design Studio, and /Plugins/studio.
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                sounds.playClick();
                setAdvancedPluginsEnabled(!advancedPluginsEnabled);
              }}
              className={`px-4 py-2.5 rounded-2xl border text-xs font-bold whitespace-nowrap shrink-0 shadow-sm transition cursor-pointer ${
                advancedPluginsEnabled
                  ? 'bg-sky-600 hover:bg-sky-500 border-sky-400 text-white'
                  : 'bg-white/75 hover:bg-white dark:bg-white/10 dark:hover:bg-white/20 border-white/90 dark:border-white/20 text-slate-800 dark:text-white'
              }`}
            >
              {advancedPluginsEnabled ? 'Enabled' : 'Hidden (Enable)'}
            </button>
          </div>

          {/* Game.ai Settings Shortcut Card */}
          <button
            type="button"
            onClick={() => {
              sounds.playClick();
              setActiveTab('gameai');
            }}
            className="w-full p-5 rounded-3xl backdrop-blur-2xl bg-white/55 hover:bg-white/75 dark:bg-white/[0.08] dark:hover:bg-white/[0.14] border border-white/80 dark:border-white/20 shadow-lg flex items-center justify-between gap-3 text-left transition cursor-pointer group"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="p-3 rounded-2xl bg-violet-500/15 border border-violet-400/35 text-violet-600 dark:text-violet-300">
                <Bot className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-black text-slate-900 dark:text-white">
                  All Game.ai Settings
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-300">
                  Switch between GAME.AI, Groq, and ChatGPT, reset to GAME.AI, and inspect server quota.
                </div>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-slate-400 group-hover:text-slate-900 dark:group-hover:text-white group-hover:translate-x-0.5 transition shrink-0" />
          </button>

          {/* Account, Tutorial, Version Log */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <button
              type="button"
              onClick={() => {
                sounds.playClick();
                onClose();
                onOpenAccount();
              }}
              className="p-5 rounded-3xl backdrop-blur-2xl bg-white/55 hover:bg-white/80 dark:bg-white/[0.08] dark:hover:bg-white/[0.14] border border-white/80 dark:border-white/20 shadow-lg text-left transition cursor-pointer"
            >
              <Lock className="w-5 h-5 text-emerald-600 dark:text-emerald-300 mb-2.5" />
              <div className="text-sm font-black text-slate-900 dark:text-white">Account</div>
              <div className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                Login &amp; password security
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                sounds.playClick();
                onClose();
                onOpenTutorial();
              }}
              className="p-5 rounded-3xl backdrop-blur-2xl bg-white/55 hover:bg-white/80 dark:bg-white/[0.08] dark:hover:bg-white/[0.14] border border-white/80 dark:border-white/20 shadow-lg text-left transition cursor-pointer"
            >
              <HelpCircle className="w-5 h-5 text-sky-600 dark:text-sky-300 mb-2.5" />
              <div className="text-sm font-black text-slate-900 dark:text-white">Tutorial</div>
              <div className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                Controls &amp; builder guide
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                sounds.playClick();
                onClose();
                onOpenVersionLog();
              }}
              className="p-5 rounded-3xl backdrop-blur-2xl bg-white/55 hover:bg-white/80 dark:bg-white/[0.08] dark:hover:bg-white/[0.14] border border-white/80 dark:border-white/20 shadow-lg text-left transition cursor-pointer"
            >
              <History className="w-5 h-5 text-indigo-600 dark:text-indigo-300 mb-2.5" />
              <div className="text-sm font-black text-slate-900 dark:text-white">Release Log V3.0</div>
              <div className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                View recent updates
              </div>
            </button>
          </div>

          {/* Alternate Links */}
          <div className="p-5 rounded-3xl backdrop-blur-2xl bg-white/55 dark:bg-white/[0.08] border border-white/80 dark:border-white/20 shadow-lg space-y-3">
            <div className="text-xs font-black uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Alternate Mirror Links
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <a
                href="https://createagame.netlify.app/#"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between p-3.5 rounded-2xl bg-white/70 hover:bg-white dark:bg-white/[0.08] dark:hover:bg-white/[0.15] border border-white/90 dark:border-white/20 text-xs shadow-sm transition"
              >
                <div className="min-w-0">
                  <div className="font-bold text-slate-900 dark:text-white">Netlify Mirror</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono truncate">
                    https://createagame.netlify.app/#
                  </div>
                </div>
                <ExternalLink className="w-4 h-4 text-indigo-600 dark:text-sky-300 shrink-0 ml-2" />
              </a>
              <a
                href="https://createagame-alternate.vercel.app/#"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between p-3.5 rounded-2xl bg-white/70 hover:bg-white dark:bg-white/[0.08] dark:hover:bg-white/[0.15] border border-white/90 dark:border-white/20 text-xs shadow-sm transition"
              >
                <div className="min-w-0">
                  <div className="font-bold text-slate-900 dark:text-white">Vercel Mirror</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono truncate">
                    https://createagame-alternate.vercel.app/#
                  </div>
                </div>
                <ExternalLink className="w-4 h-4 text-indigo-600 dark:text-sky-300 shrink-0 ml-2" />
              </a>
            </div>
          </div>
        </div>
      )}
    </FullScreenGlassShell>
  );
};
