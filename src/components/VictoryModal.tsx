import React, { useState } from 'react';
import { GameMap } from '../types';
import { likeMap, hasLikedMap } from '../services/mapStorage';
import { sounds } from '../services/sound';
import { Trophy, RotateCcw, ArrowRight, Heart, Share2, Check, Cloud } from 'lucide-react';
import { FullScreenGlassShell } from './FullScreenGlassShell';

interface VictoryModalProps {
  map: GameMap;
  clearTimeMs: number;
  deaths: number;
  isVerificationMode?: boolean;
  worldProgress?: {
    worldTitle: string;
    currentStageIndex: number;
    totalStages: number;
    hasNextStage: boolean;
  } | null;
  onNextWorldStage?: () => void;
  onReturnToWorldTimeline?: () => void;
  onReplay: () => void;
  onPlayAnother?: () => void;
  onBackToMenu: () => void;
  onContinueToPublish?: () => void;
}

export const VictoryModal: React.FC<VictoryModalProps> = ({
  map,
  clearTimeMs,
  deaths,
  isVerificationMode = false,
  worldProgress = null,
  onNextWorldStage,
  onReturnToWorldTimeline,
  onReplay,
  onPlayAnother,
  onBackToMenu,
  onContinueToPublish,
}) => {
  const [liked, setLiked] = useState(() => hasLikedMap(map.id));
  const [copied, setCopied] = useState(false);

  const formattedTime = (ms: number) => {
    const totalSec = Math.floor(ms / 1000);
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    const cs = Math.floor((ms % 1000) / 10);
    return `${m > 0 ? `${m}:` : ''}${s < 10 && m > 0 ? '0' : ''}${s}.${cs < 10 ? '0' : ''}${cs}s`;
  };

  const handleLike = async () => {
    sounds.playCoin();
    const success = await likeMap(map.id);
    if (success) setLiked(true);
  };

  const handleShare = () => {
    sounds.playClick();
    const url = `${window.location.origin}${window.location.pathname}#/play/${map.id}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const titleText = isVerificationMode
    ? 'Map Verified!'
    : worldProgress && !worldProgress.hasNextStage
    ? 'World Complete!'
    : worldProgress
    ? `Stage ${worldProgress.currentStageIndex + 1} Clear!`
    : 'Course Clear!';

  return (
    <FullScreenGlassShell
      title={titleText}
      subtitle={worldProgress ? `${worldProgress.worldTitle} · ${map.title}` : map.title}
      icon={<Trophy className="w-5 h-5 text-amber-500 dark:text-amber-300" />}
      onBack={
        isVerificationMode
          ? onContinueToPublish
          : worldProgress && onReturnToWorldTimeline
          ? onReturnToWorldTimeline
          : onBackToMenu
      }
      backLabel={
        isVerificationMode
          ? 'Back to Editor'
          : worldProgress
          ? 'World Timeline'
          : 'Explore Maps'
      }
      maxWidthClass="max-w-xl"
    >
      <div className="backdrop-blur-2xl bg-white/60 dark:bg-white/[0.08] border border-white/85 dark:border-white/20 rounded-3xl p-6 sm:p-8 shadow-xl text-center space-y-6">
        <div className="w-20 h-20 mx-auto rounded-3xl bg-amber-400/25 border border-amber-400/50 flex items-center justify-center text-amber-600 dark:text-amber-300 shadow-lg">
          <Trophy className="w-10 h-10" />
        </div>

        <div>
          <h2 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white mb-1">
            {titleText}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 font-medium">
            {isVerificationMode
              ? 'You cleared your own course from start to finish. It is now officially beatable and ready for publishing!'
              : worldProgress && !worldProgress.hasNextStage
              ? `You conquered every stage in "${worldProgress.worldTitle}"!`
              : worldProgress
              ? `Cleared Stage ${worldProgress.currentStageIndex + 1} of ${worldProgress.totalStages} in "${worldProgress.worldTitle}".`
              : `You conquered "${map.title}" by ${map.authorName}`}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="bg-white/75 dark:bg-white/10 border border-white/90 dark:border-white/15 rounded-2xl p-4 flex flex-col items-center shadow-sm">
            <span className="text-[11px] uppercase font-bold text-slate-500 dark:text-slate-400 tracking-wider">
              Completion Time
            </span>
            <span className="text-2xl font-mono font-black text-emerald-600 dark:text-emerald-300 tabular-nums mt-0.5">
              {formattedTime(clearTimeMs)}
            </span>
          </div>

          <div className="bg-white/75 dark:bg-white/10 border border-white/90 dark:border-white/15 rounded-2xl p-4 flex flex-col items-center shadow-sm">
            <span className="text-[11px] uppercase font-bold text-slate-500 dark:text-slate-400 tracking-wider">
              Deaths
            </span>
            <span className="text-2xl font-mono font-black text-rose-600 dark:text-rose-300 tabular-nums mt-0.5">
              {deaths}
            </span>
          </div>
        </div>

        {isVerificationMode ? (
          <div className="flex flex-col gap-3">
            <button
              onClick={() => {
                sounds.playVictory();
                onContinueToPublish?.();
              }}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white font-black text-sm flex items-center justify-center gap-2 shadow-lg transition cursor-pointer"
            >
              <Cloud className="w-4 h-4 fill-current" />
              <span>Back to Editor to Publish to Cloud</span>
            </button>

            <button
              onClick={onReplay}
              className="w-full py-3 rounded-2xl bg-white/75 dark:bg-white/10 hover:bg-white dark:hover:bg-white/20 border border-white/90 dark:border-white/20 text-slate-700 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Practice Again</span>
            </button>
          </div>
        ) : worldProgress ? (
          <div className="flex flex-col gap-3">
            {worldProgress.hasNextStage && onNextWorldStage ? (
              <button
                onClick={() => {
                  sounds.playClick();
                  onNextWorldStage();
                }}
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white font-black text-sm flex items-center justify-center gap-2 shadow-lg transition cursor-pointer"
              >
                <ArrowRight className="w-4 h-4" />
                <span>Next Stage (Stage {worldProgress.currentStageIndex + 2})</span>
              </button>
            ) : null}

            <div className="flex items-center gap-2.5">
              <button
                onClick={onReplay}
                className="flex-1 py-2.5 rounded-2xl bg-white/75 dark:bg-white/10 hover:bg-white dark:hover:bg-white/20 border border-white/90 dark:border-white/20 text-slate-700 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Replay Stage</span>
              </button>

              {onReturnToWorldTimeline && (
                <button
                  onClick={() => {
                    sounds.playClick();
                    onReturnToWorldTimeline();
                  }}
                  className="flex-1 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition shadow cursor-pointer"
                >
                  <span>Back to World Timeline</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2.5">
              <button
                onClick={handleLike}
                disabled={liked}
                className={`flex-1 py-2.5 rounded-2xl border text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  liked
                    ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-400/50'
                    : 'bg-white/75 dark:bg-white/10 hover:bg-white dark:hover:bg-white/20 text-slate-700 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white border-white/90 dark:border-white/20'
                }`}
              >
                <Heart className={`w-4 h-4 ${liked ? 'fill-current' : ''}`} />
                <span>{liked ? 'Starred!' : 'Star This Map'}</span>
              </button>

              <button
                onClick={handleShare}
                className="px-4 py-2.5 rounded-2xl bg-white/75 dark:bg-white/10 hover:bg-white dark:hover:bg-white/20 text-slate-700 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white border border-white/90 dark:border-white/20 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-300" /> : <Share2 className="w-4 h-4" />}
                <span>{copied ? 'Copied' : 'Share'}</span>
              </button>
            </div>

            {onPlayAnother && (
              <button
                onClick={() => {
                  sounds.playClick();
                  onPlayAnother();
                }}
                className="w-full py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-white font-black text-sm flex items-center justify-center gap-2 shadow-lg transition cursor-pointer"
              >
                <ArrowRight className="w-4 h-4" />
                <span>Play Another Random Map</span>
              </button>
            )}

            <div className="flex items-center gap-2.5">
              <button
                onClick={onReplay}
                className="flex-1 py-2.5 rounded-2xl bg-white/75 dark:bg-white/10 hover:bg-white dark:hover:bg-white/20 border border-white/90 dark:border-white/20 text-slate-700 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Play Again</span>
              </button>

              <button
                onClick={onBackToMenu}
                className="flex-1 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition shadow cursor-pointer"
              >
                <span>Explore Maps</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </FullScreenGlassShell>
  );
};
