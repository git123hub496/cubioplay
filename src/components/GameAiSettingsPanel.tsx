import React, { useState, useEffect } from 'react';
import {
  AiProviderId,
  fetchGameAiQuotaStatus,
  GameAiQuotaStatus,
  getSavedAiProvider,
  resetAiProvider,
  saveAiProvider,
} from '../services/gameAiService';
import { sounds } from '../services/sound';
import {
  Gauge,
  RefreshCw,
  RotateCcw,
  AlertCircle,
  ShieldCheck,
} from 'lucide-react';

interface GameAiSettingsPanelProps {
  onProviderChange?: (provider: AiProviderId) => void;
}

export const GameAiSettingsPanel: React.FC<GameAiSettingsPanelProps> = ({
  onProviderChange,
}) => {
  const [activeProvider, setActiveProvider] = useState<AiProviderId>(() =>
    getSavedAiProvider()
  );
  const [quotaStatus, setQuotaStatus] = useState<GameAiQuotaStatus | null>(null);
  const [isCheckingQuota, setIsCheckingQuota] = useState(false);

  useEffect(() => {
    let active = true;
    fetchGameAiQuotaStatus(false, activeProvider)
      .then((q) => {
        if (active && q) setQuotaStatus(q);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [activeProvider]);

  const handleSelectProvider = async (provider: AiProviderId) => {
    sounds.playClick();
    saveAiProvider(provider);
    setActiveProvider(provider);
    onProviderChange?.(provider);
    const q = await fetchGameAiQuotaStatus(false, provider);
    if (q) setQuotaStatus(q);
  };

  const handleResetToGameAi = async () => {
    sounds.playClick();
    const def = resetAiProvider();
    setActiveProvider(def);
    onProviderChange?.(def);
    const q = await fetchGameAiQuotaStatus(false, def);
    if (q) setQuotaStatus(q);
  };

  const handleProbeQuota = async () => {
    if (isCheckingQuota) return;
    setIsCheckingQuota(true);
    sounds.playClick();
    try {
      const q = await fetchGameAiQuotaStatus(true, activeProvider);
      if (q) setQuotaStatus(q);
    } finally {
      setIsCheckingQuota(false);
    }
  };

  return (
    <div className="p-5 sm:p-6 rounded-3xl backdrop-blur-2xl bg-white/55 dark:bg-white/[0.08] border border-white/80 dark:border-white/20 shadow-xl space-y-5 text-slate-900 dark:text-slate-100">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl backdrop-blur-md bg-sky-500/15 border border-sky-400/35 text-sky-600 dark:text-sky-300">
            <Gauge className="w-4 h-4 shrink-0" />
          </div>
          <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
            AI Engine &amp; Server Quota
          </h3>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <span
            className={`text-xs font-bold whitespace-nowrap ${
              quotaStatus?.status === 'ready'
                ? 'text-emerald-700 dark:text-emerald-300'
                : quotaStatus?.status === 'rate_limited'
                ? 'text-amber-700 dark:text-amber-300'
                : 'text-rose-700 dark:text-rose-300'
            }`}
          >
            {quotaStatus?.status === 'ready'
              ? 'Active'
              : quotaStatus?.status === 'rate_limited'
              ? `Rate Limited (${quotaStatus.cooldownRemainingSec}s)`
              : quotaStatus?.status === 'invalid'
              ? 'Key Invalid / Denied'
              : quotaStatus?.status === 'missing'
              ? 'Secret Not Set'
              : 'Checking...'}
          </span>

          <button
            type="button"
            onClick={handleResetToGameAi}
            disabled={activeProvider === 'gameai'}
            className={`px-3 py-2 rounded-xl backdrop-blur-md border text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition ${
              activeProvider === 'gameai'
                ? 'bg-white/40 dark:bg-white/5 border-white/60 dark:border-white/10 text-slate-400 dark:text-slate-500 cursor-default'
                : 'bg-violet-600 hover:bg-violet-500 border-violet-500 text-white shadow cursor-pointer'
            }`}
            title="Reset engine back to default GAME.AI"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset to GAME.AI</span>
          </button>

          <button
            type="button"
            onClick={handleProbeQuota}
            disabled={isCheckingQuota}
            className="px-3.5 py-2 rounded-xl backdrop-blur-md bg-sky-500 hover:bg-sky-400 disabled:opacity-60 text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 shadow transition cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isCheckingQuota ? 'animate-spin' : ''}`} />
            <span>{isCheckingQuota ? 'Checking...' : 'Check Quota'}</span>
          </button>
        </div>
      </div>

      {/* Engine Switcher Cards (Zero API Key Inputs - Server-Managed Secrets Only) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {(['gameai', 'groq', 'chatgpt'] as AiProviderId[]).map((pid) => {
          const info = quotaStatus?.providers?.[pid];
          const isSelected = activeProvider === pid;
          const title =
            pid === 'gameai' ? 'GAME.AI' : pid === 'groq' ? 'Groq' : 'ChatGPT';
          const subtitle =
            pid === 'gameai'
              ? 'Built-in Default'
              : pid === 'groq'
              ? 'Groq Server Secret'
              : 'OpenAI Server Secret';
          const configured = info?.configured ?? pid === 'gameai';
          return (
            <button
              key={pid}
              type="button"
              onClick={() => handleSelectProvider(pid)}
              className={`p-4 rounded-2xl backdrop-blur-xl border text-left transition cursor-pointer ${
                isSelected
                  ? 'bg-sky-500/20 dark:bg-sky-400/20 border-sky-500 shadow-lg ring-2 ring-sky-400/40'
                  : 'bg-white/60 hover:bg-white/85 dark:bg-white/[0.08] dark:hover:bg-white/[0.14] border-white/80 dark:border-white/15 shadow-sm'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-black text-slate-900 dark:text-white">{title}</span>
                <span
                  className={`text-[11px] font-bold whitespace-nowrap ${
                    configured ? 'text-emerald-700 dark:text-emerald-300' : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {configured ? 'Ready' : 'No Secret'}
                </span>
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 truncate">
                {subtitle}
              </div>
              {info?.model && (
                <div className="text-[11px] font-mono text-indigo-700 dark:text-sky-300 mt-1.5 truncate">
                  {info.model}
                </div>
              )}
            </button>
          );
        })}
      </div>

      {quotaStatus && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3.5 rounded-2xl backdrop-blur-md bg-white/65 dark:bg-white/[0.08] border border-white/85 dark:border-white/15 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-600 dark:text-slate-300 font-semibold">Requests / Min</span>
                <span className="text-slate-900 dark:text-white font-black tabular-nums">
                  {quotaStatus.rpmRemaining} / {quotaStatus.rpmLimit}
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-200/80 dark:bg-white/15 overflow-hidden">
                <div
                  className="h-full bg-sky-500 transition-all"
                  style={{
                    width: `${Math.min(
                      100,
                      Math.round(
                        (quotaStatus.rpmRemaining / Math.max(1, quotaStatus.rpmLimit)) *
                          100
                      )
                    )}%`,
                  }}
                />
              </div>
            </div>

            <div className="p-3.5 rounded-2xl backdrop-blur-md bg-white/65 dark:bg-white/[0.08] border border-white/85 dark:border-white/15 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-600 dark:text-slate-300 font-semibold">Daily Requests</span>
                <span className="text-slate-900 dark:text-white font-black tabular-nums">
                  {quotaStatus.rpdRemaining} / {quotaStatus.rpdLimit}
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-200/80 dark:bg-white/15 overflow-hidden">
                <div
                  className="h-full bg-emerald-500 transition-all"
                  style={{
                    width: `${Math.min(
                      100,
                      Math.round(
                        (quotaStatus.rpdRemaining / Math.max(1, quotaStatus.rpdLimit)) *
                          100
                      )
                    )}%`,
                  }}
                />
              </div>
            </div>

            <div className="p-3.5 rounded-2xl backdrop-blur-md bg-white/65 dark:bg-white/[0.08] border border-white/85 dark:border-white/15 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-600 dark:text-slate-300 font-semibold">Tokens / Min</span>
                <span className="text-slate-900 dark:text-white font-black tabular-nums">
                  {Math.round(quotaStatus.tpmRemaining / 1000)}k /{' '}
                  {Math.round(quotaStatus.tpmLimit / 1000)}k
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-200/80 dark:bg-white/15 overflow-hidden">
                <div
                  className="h-full bg-violet-500 transition-all"
                  style={{
                    width: `${Math.min(
                      100,
                      Math.round(
                        (quotaStatus.tpmRemaining / Math.max(1, quotaStatus.tpmLimit)) *
                          100
                      )
                    )}%`,
                  }}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
            <div className="px-3.5 py-2.5 rounded-2xl bg-white/60 dark:bg-white/[0.08] border border-white/80 dark:border-white/15">
              <div className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold">Model</div>
              <div className="font-mono text-slate-900 dark:text-white font-bold truncate">
                {quotaStatus.model}
              </div>
            </div>
            <div className="px-3.5 py-2.5 rounded-2xl bg-white/60 dark:bg-white/[0.08] border border-white/80 dark:border-white/15">
              <div className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold">Tokens Today</div>
              <div className="text-slate-900 dark:text-white font-bold tabular-nums">
                {quotaStatus.tokensToday.toLocaleString()}
              </div>
            </div>
            <div className="px-3.5 py-2.5 rounded-2xl bg-white/60 dark:bg-white/[0.08] border border-white/80 dark:border-white/15">
              <div className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold">Last Run</div>
              <div className="text-slate-900 dark:text-white font-bold tabular-nums">
                {quotaStatus.lastRunTokens.toLocaleString()} tok
              </div>
            </div>
            <div className="px-3.5 py-2.5 rounded-2xl bg-white/60 dark:bg-white/[0.08] border border-white/80 dark:border-white/15">
              <div className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold">Probe Latency</div>
              <div className="text-slate-900 dark:text-white font-bold tabular-nums">
                {quotaStatus.lastLatencyMs !== null
                  ? `${quotaStatus.lastLatencyMs} ms`
                  : 'N/A'}
              </div>
            </div>
          </div>

          {quotaStatus.lastErrorMessage && (
            <div className="p-3 rounded-2xl bg-rose-500/15 border border-rose-400/50 text-xs text-rose-800 dark:text-rose-200 font-medium flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-300 shrink-0 mt-0.5" />
              <span>{quotaStatus.lastErrorMessage}</span>
            </div>
          )}
        </>
      )}

      <div className="p-3.5 rounded-2xl backdrop-blur-md bg-indigo-500/10 dark:bg-indigo-400/15 border border-indigo-400/35 flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
        <ShieldCheck className="w-4 h-4 text-indigo-600 dark:text-indigo-300 shrink-0 mt-0.5" />
        <div>
          <span className="font-bold text-slate-900 dark:text-white">Hidden Server Secrets:</span>{' '}
          API keys are never shown or typed in the browser.{' '}
          <span className="font-bold text-slate-900 dark:text-white">GAME.AI</span> uses{' '}
          <code className="font-mono text-indigo-700 dark:text-sky-300 font-semibold">GEMINI_API_KEY</code> by default.
          To enable <span className="font-bold text-slate-900 dark:text-white">Groq</span> or{' '}
          <span className="font-bold text-slate-900 dark:text-white">ChatGPT</span>, configure{' '}
          <code className="font-mono text-indigo-700 dark:text-sky-300 font-semibold">GROQ_API_KEY</code> or{' '}
          <code className="font-mono text-indigo-700 dark:text-sky-300 font-semibold">OPENAI_API_KEY</code> in{' '}
          <span className="font-bold text-slate-900 dark:text-white">Settings &gt; Secrets</span>, or
          press <span className="font-bold text-slate-900 dark:text-white">Reset to GAME.AI</span>{' '}
          anytime.
        </div>
      </div>
    </div>
  );
};
