import React, { useState } from 'react';
import { AvatarConfig, GameWorld } from '../types';
import {
  getWorldClearedStages,
  hasLikedWorld,
  likeWorld,
} from '../services/worldStorage';
import { getMyCreatorId } from '../services/mapStorage';
import { sounds } from '../services/sound';
import { FullScreenGlassShell } from './FullScreenGlassShell';
import {
  Map as MapIcon,
  Play,
  Check,
  Trophy,
  Heart,
  Share2,
  Pencil,
  Flag,
  Lock,
} from 'lucide-react';

interface WorldPlayViewProps {
  world: GameWorld;
  avatar: AvatarConfig;
  onPlayStage: (stageIndex: number) => void;
  onEditWorld?: (world: GameWorld) => void;
  onBack: () => void;
}

const getThemeDotColor = (theme?: string): string => {
  switch (theme) {
    case 'Thanksgiving':
      return '#b45309';
    case 'Halloween':
      return '#f97316';
    case 'Christmas':
      return '#38bdf8';
    case 'Volcano':
      return '#ef4444';
    case 'Cyber':
      return '#06b6d4';
    case 'Underground':
      return '#64748b';
    default:
      return '#22c55e';
  }
};

export const WorldPlayView: React.FC<WorldPlayViewProps> = ({
  world,
  avatar,
  onPlayStage,
  onEditWorld,
  onBack,
}) => {
  const [clearedStages] = useState<number[]>(() => getWorldClearedStages(world.id));
  const [liked, setLiked] = useState(() => hasLikedWorld(world.id));
  const [likesCount, setLikesCount] = useState(world.likesCount || 0);
  const [copied, setCopied] = useState(false);

  const clearedSet = new Set(clearedStages);
  const highestCleared = clearedStages.length > 0 ? Math.max(...clearedStages) : -1;
  const nextStageIndex = Math.min(highestCleared + 1, Math.max(0, world.levels.length - 1));
  const isWorldCleared =
    world.levels.length > 0 && world.levels.every((_, idx) => clearedSet.has(idx));

  const isOwner =
    world.authorId === getMyCreatorId() ||
    (world.authorName &&
      avatar.name &&
      world.authorName.toLowerCase() === avatar.name.toLowerCase());

  const handleLike = async () => {
    sounds.playCoin();
    const ok = await likeWorld(world.id);
    if (ok) {
      setLiked(true);
      setLikesCount((c) => c + 1);
    }
  };

  const handleShare = () => {
    sounds.playClick();
    const url = `${window.location.origin}${window.location.pathname}#/world/${world.id}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <FullScreenGlassShell
      title={world.title}
      subtitle={`By ${world.authorName || 'Creator'} · ${world.levels.length} Stage Timeline`}
      icon={<MapIcon className="w-5 h-5 text-amber-600 dark:text-amber-300" />}
      onBack={onBack}
      backLabel="Back"
      maxWidthClass="max-w-6xl"
      headerRight={
        <div className="flex items-center gap-2 flex-wrap">
          {isOwner && onEditWorld && (
            <button
              type="button"
              onClick={() => {
                sounds.playClick();
                onEditWorld(world);
              }}
              className="px-3.5 py-2 rounded-2xl backdrop-blur-xl bg-white/75 hover:bg-white dark:bg-white/10 dark:hover:bg-white/20 border border-white dark:border-white/20 text-xs font-bold text-slate-800 dark:text-white flex items-center gap-1.5 shadow-sm transition cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>Edit World</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleLike}
            disabled={liked}
            className={`px-3.5 py-2 rounded-2xl border text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
              liked
                ? 'bg-rose-500/15 border-rose-400/50 text-rose-700 dark:text-rose-300'
                : 'bg-white/75 hover:bg-white dark:bg-white/10 dark:hover:bg-white/20 border-white dark:border-white/20 text-slate-800 dark:text-white'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${liked ? 'fill-current' : ''}`} />
            <span>{likesCount}</span>
          </button>

          <button
            type="button"
            onClick={handleShare}
            className="px-3.5 py-2 rounded-2xl backdrop-blur-xl bg-white/75 hover:bg-white dark:bg-white/10 dark:hover:bg-white/20 border border-white dark:border-white/20 text-xs font-bold text-slate-800 dark:text-white flex items-center gap-1.5 shadow-sm transition cursor-pointer"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-300" />
            ) : (
              <Share2 className="w-3.5 h-3.5" />
            )}
            <span>{copied ? 'Copied' : 'Share'}</span>
          </button>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Progress Summary Banner */}
        <section className="p-5 sm:p-6 rounded-3xl backdrop-blur-2xl bg-white/65 dark:bg-white/[0.08] border border-white/85 dark:border-white/20 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-xl bg-amber-500/20 border border-amber-400/50 text-amber-900 dark:text-amber-200 text-[11px] font-black">
                {clearedSet.size} / {world.levels.length} Stages Cleared
              </span>
              {isWorldCleared && (
                <span className="px-2.5 py-0.5 rounded-xl bg-emerald-500/20 border border-emerald-400/50 text-emerald-800 dark:text-emerald-200 text-[11px] font-black flex items-center gap-1">
                  <Trophy className="w-3 h-3" />
                  <span>World Complete</span>
                </span>
              )}
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 max-w-2xl">
              {world.description ||
                'Clear each stage along the timeline in order to beat the full World.'}
            </p>
          </div>

          {world.levels.length > 0 && (
            <button
              type="button"
              onClick={() => {
                sounds.playClick();
                onPlayStage(nextStageIndex);
              }}
              className="px-6 py-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white text-sm font-black flex items-center justify-center gap-2 shadow-lg transition cursor-pointer shrink-0"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>
                {isWorldCleared
                  ? 'Replay Stage 1'
                  : `Play Stage ${nextStageIndex + 1}`}
              </span>
            </button>
          )}
        </section>

        {/* Mario-Style Interactive Overworld Timeline */}
        <section className="p-6 rounded-3xl backdrop-blur-2xl bg-white/60 dark:bg-white/[0.08] border border-white/85 dark:border-white/20 shadow-xl space-y-3">
          <div className="text-xs font-black uppercase tracking-wider text-slate-600 dark:text-slate-300">
            World Stage Timeline
          </div>

          <div className="overflow-x-auto pb-4">
            <div className="inline-flex items-center min-w-full px-3 py-8">
              {world.levels.map((stage, idx) => {
                const cleared = clearedSet.has(idx);
                const unlocked = idx === 0 || clearedSet.has(idx - 1) || cleared;
                const isNext = !cleared && unlocked;
                const waveOffset = idx % 2 === 0 ? '-translate-y-3' : 'translate-y-3';

                return (
                  <React.Fragment key={stage.id || `${stage.mapId}-${idx}`}>
                    <button
                      type="button"
                      disabled={!unlocked}
                      onClick={() => {
                        if (!unlocked) return;
                        sounds.playClick();
                        onPlayStage(idx);
                      }}
                      className={`relative shrink-0 w-52 p-4 rounded-2xl backdrop-blur-xl text-left transition transform ${waveOffset} ${
                        cleared
                          ? 'bg-emerald-500/20 hover:bg-emerald-500/30 border-2 border-emerald-500 shadow-lg cursor-pointer'
                          : isNext
                          ? 'bg-white/90 dark:bg-slate-900/85 hover:scale-[1.03] border-2 border-amber-500 ring-4 ring-amber-400/30 shadow-xl cursor-pointer'
                          : 'bg-white/45 dark:bg-white/[0.04] border border-white/60 dark:border-white/10 opacity-70 cursor-not-allowed'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span
                          className={`px-2 py-0.5 rounded-lg text-[10px] font-black ${
                            cleared
                              ? 'bg-emerald-600 text-white'
                              : isNext
                              ? 'bg-amber-500 text-white'
                              : 'bg-slate-400/40 text-slate-700 dark:text-slate-200'
                          }`}
                        >
                          STAGE {idx + 1}
                        </span>
                        {cleared ? (
                          <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-300" />
                        ) : !unlocked ? (
                          <Lock className="w-3.5 h-3.5 text-slate-500" />
                        ) : (
                          <span
                            className="w-3 h-3 rounded-full border border-white shadow-sm"
                            style={{ backgroundColor: getThemeDotColor(stage.theme) }}
                          />
                        )}
                      </div>

                      <div className="text-sm font-black text-slate-900 dark:text-white truncate">
                        {stage.title}
                      </div>
                      <div className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
                        {stage.theme || 'Grassland'} · {stage.difficulty || 'Normal'}
                      </div>

                      <div className="mt-3 text-[11px] font-bold flex items-center gap-1 text-indigo-700 dark:text-sky-300">
                        {unlocked ? (
                          <>
                            <Play className="w-3 h-3 fill-current" />
                            <span>{cleared ? 'Replay Stage' : 'Start Stage'}</span>
                          </>
                        ) : (
                          <span className="text-slate-500">Clear Stage {idx} to unlock</span>
                        )}
                      </div>
                    </button>

                    <div className="shrink-0 w-10 flex items-center justify-center">
                      <div
                        className={`w-full border-t-4 border-dotted ${
                          cleared
                            ? 'border-emerald-500'
                            : 'border-amber-500/60 dark:border-amber-400/50'
                        }`}
                      />
                    </div>
                  </React.Fragment>
                );
              })}

              <div
                className={`shrink-0 w-28 h-28 rounded-2xl backdrop-blur-xl border-2 flex flex-col items-center justify-center gap-1 shadow-lg ${
                  isWorldCleared
                    ? 'bg-amber-400/25 border-amber-400 text-amber-800 dark:text-amber-200'
                    : 'bg-white/55 dark:bg-white/[0.06] border-white/75 dark:border-white/15 text-slate-500 dark:text-slate-400'
                }`}
              >
                {isWorldCleared ? (
                  <Trophy className="w-7 h-7 text-amber-500" />
                ) : (
                  <Flag className="w-6 h-6" />
                )}
                <span className="text-[10px] font-black uppercase tracking-wider">
                  {isWorldCleared ? 'Cleared' : 'World Goal'}
                </span>
              </div>
            </div>
          </div>
        </section>
      </div>
    </FullScreenGlassShell>
  );
};
