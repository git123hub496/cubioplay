import React, { useState, useEffect } from 'react';
import { AvatarConfig, GameMap, GameWorld, WorldLevelEntry } from '../types';
import { fetchUserMaps, getMyCreatorId } from '../services/mapStorage';
import {
  generateWorldId,
  saveLocalWorld,
  publishWorldToCloud,
} from '../services/worldStorage';
import { sounds } from '../services/sound';
import { FullScreenGlassShell } from './FullScreenGlassShell';
import {
  Map as MapIcon,
  Plus,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Play,
  Cloud,
  Check,
  Search,
  Pencil,
  Flag,
  Loader2,
  Save,
} from 'lucide-react';

interface WorldEditorProps {
  initialWorld?: GameWorld | null;
  avatar: AvatarConfig;
  onBack: () => void;
  onPlayWorld: (world: GameWorld) => void;
  onEditMap?: (map: GameMap) => void;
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

export const WorldEditor: React.FC<WorldEditorProps> = ({
  initialWorld,
  avatar,
  onBack,
  onPlayWorld,
  onEditMap,
}) => {
  const [worldId] = useState(() => initialWorld?.id || generateWorldId());
  const [title, setTitle] = useState(initialWorld?.title || 'My Adventure World');
  const [description, setDescription] = useState(initialWorld?.description || '');
  const [levels, setLevels] = useState<WorldLevelEntry[]>(initialWorld?.levels || []);
  const [myMaps, setMyMaps] = useState<GameMap[]>([]);
  const [loadingMaps, setLoadingMaps] = useState(true);
  const [mapSearch, setMapSearch] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setLoadingMaps(true);
    fetchUserMaps(avatar.name)
      .then((list) => setMyMaps(list))
      .finally(() => setLoadingMaps(false));
  }, [avatar.name]);

  const buildWorldObject = (publishedFlag?: boolean): GameWorld => ({
    id: worldId,
    title: title.trim() || 'Untitled World',
    description: description.trim(),
    authorName: avatar.name || 'Creator',
    authorId: initialWorld?.authorId || getMyCreatorId(),
    levels,
    published: publishedFlag ?? Boolean(initialWorld?.published),
    playCount: initialWorld?.playCount || 0,
    clearCount: initialWorld?.clearCount || 0,
    likesCount: initialWorld?.likesCount || 0,
    createdAt: initialWorld?.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  const handleAddMap = (map: GameMap) => {
    sounds.playPlace();
    setErrorMsg(null);
    const entry: WorldLevelEntry = {
      id: `${map.id}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      mapId: map.id,
      title: map.title || 'Untitled Map',
      theme: map.theme,
      difficulty: map.difficulty,
      gameMode: map.gameMode,
      verified: Boolean(map.verified),
      mapSnapshot: map,
    };
    setLevels((prev) => [...prev, entry]);
  };

  const handleRemoveStage = (index: number) => {
    sounds.playErase();
    setLevels((prev) => prev.filter((_, i) => i !== index));
  };

  const handleMoveStage = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= levels.length) return;
    sounds.playClick();
    setLevels((prev) => {
      const next = [...prev];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return next;
    });
  };

  const handleSaveDraft = () => {
    sounds.playClick();
    setIsSaving(true);
    const world = buildWorldObject(false);
    saveLocalWorld(world);
    setStatusMsg('World saved locally.');
    setTimeout(() => {
      setIsSaving(false);
      setStatusMsg(null);
    }, 1400);
  };

  const handlePublish = async () => {
    if (!title.trim()) {
      setErrorMsg('Please enter a World title.');
      return;
    }
    if (levels.length === 0) {
      setErrorMsg('Add at least 1 map stage to your World timeline before publishing.');
      return;
    }

    setErrorMsg(null);
    setIsPublishing(true);
    sounds.playClick();
    try {
      const saved = await publishWorldToCloud(buildWorldObject(true));
      sounds.playVictory();
      setStatusMsg(`Published World "${saved.title}" (${saved.id})!`);
      setTimeout(() => {
        onPlayWorld(saved);
      }, 900);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to publish World.');
    } finally {
      setIsPublishing(false);
    }
  };

  const handlePreviewTimeline = () => {
    if (levels.length === 0) {
      setErrorMsg('Add at least 1 map stage to view and play the World timeline.');
      return;
    }
    sounds.playClick();
    const world = buildWorldObject(initialWorld?.published);
    saveLocalWorld(world);
    onPlayWorld(world);
  };

  const filteredMaps = myMaps.filter((m) => {
    const q = mapSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      (m.title || '').toLowerCase().includes(q) ||
      (m.theme || '').toLowerCase().includes(q)
    );
  });

  return (
    <FullScreenGlassShell
      title="World Builder"
      subtitle="Link your maps together into a Mario-style sequential stage timeline"
      icon={<MapIcon className="w-5 h-5 text-amber-600 dark:text-amber-300" />}
      onBack={onBack}
      backLabel="Home"
      maxWidthClass="max-w-6xl"
      headerRight={
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={handleSaveDraft}
            disabled={isSaving}
            className="px-3.5 py-2 rounded-2xl backdrop-blur-xl bg-white/75 hover:bg-white dark:bg-white/10 dark:hover:bg-white/20 border border-white dark:border-white/20 text-xs font-bold text-slate-800 dark:text-white flex items-center gap-1.5 shadow-sm transition cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save</span>
          </button>

          <button
            type="button"
            onClick={handlePreviewTimeline}
            className="px-3.5 py-2 rounded-2xl backdrop-blur-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-md transition cursor-pointer"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>Play Timeline</span>
          </button>

          <button
            type="button"
            onClick={handlePublish}
            disabled={isPublishing}
            className="px-4 py-2 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 disabled:opacity-50 text-white text-xs font-black flex items-center gap-1.5 shadow-lg transition cursor-pointer"
          >
            {isPublishing ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Cloud className="w-3.5 h-3.5" />
            )}
            <span>{isPublishing ? 'Publishing...' : 'Publish World'}</span>
          </button>
        </div>
      }
    >
      <div className="space-y-6">
        {errorMsg && (
          <div className="p-3.5 rounded-2xl bg-rose-500/15 border border-rose-400/50 text-rose-800 dark:text-rose-200 text-xs font-bold">
            {errorMsg}
          </div>
        )}
        {statusMsg && (
          <div className="p-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-400/50 text-emerald-900 dark:text-emerald-200 text-xs font-bold flex items-center gap-2">
            <Check className="w-4 h-4" />
            <span>{statusMsg}</span>
          </div>
        )}

        {/* World Info Card */}
        <section className="p-5 rounded-3xl backdrop-blur-2xl bg-white/60 dark:bg-white/[0.08] border border-white/85 dark:border-white/20 shadow-xl grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
              World Name *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Super Harvest World"
              maxLength={48}
              className="w-full px-3.5 py-2.5 rounded-xl bg-white/85 dark:bg-slate-900/60 border border-slate-200 dark:border-white/20 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
              Description
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the adventure across your stages..."
              maxLength={140}
              className="w-full px-3.5 py-2.5 rounded-xl bg-white/85 dark:bg-slate-900/60 border border-slate-200 dark:border-white/20 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
            />
          </div>
        </section>

        {/* Mario-Style Overworld Stage Timeline */}
        <section className="p-5 sm:p-6 rounded-3xl backdrop-blur-2xl bg-white/60 dark:bg-white/[0.08] border border-white/85 dark:border-white/20 shadow-xl space-y-4">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div>
              <h2 className="text-base font-black text-slate-900 dark:text-white">
                World Timeline ({levels.length} {levels.length === 1 ? 'Stage' : 'Stages'})
              </h2>
              <p className="text-[11px] text-slate-600 dark:text-slate-300">
                Players progress from Stage 1 across the path to clear the entire World
              </p>
            </div>
            <span className="text-[11px] font-mono font-bold px-2.5 py-1 rounded-xl bg-white/75 dark:bg-white/10 border border-white dark:border-white/20 text-slate-700 dark:text-slate-200">
              {worldId}
            </span>
          </div>

          {levels.length === 0 ? (
            <div className="py-12 px-4 rounded-2xl border-2 border-dashed border-slate-300/80 dark:border-white/20 bg-white/40 dark:bg-white/[0.03] text-center space-y-2">
              <div className="text-sm font-black text-slate-800 dark:text-white">
                Your World timeline is empty
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 max-w-md mx-auto">
                Pick maps you created from the list below to add Stage 1, Stage 2, Stage 3, and beyond.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto pb-3">
              <div className="inline-flex items-center gap-0 min-w-full px-3 py-6">
                {levels.map((entry, idx) => {
                  const waveOffset = idx % 2 === 0 ? '-translate-y-2' : 'translate-y-2';
                  return (
                    <React.Fragment key={entry.id || `${entry.mapId}-${idx}`}>
                      <div
                        className={`relative shrink-0 w-52 p-3.5 rounded-2xl backdrop-blur-xl bg-white/85 dark:bg-slate-900/75 border-2 border-white dark:border-white/25 shadow-lg transition transform ${waveOffset}`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span className="px-2 py-0.5 rounded-lg bg-gradient-to-r from-amber-500 to-orange-500 text-white text-[10px] font-black tracking-wide">
                            STAGE {idx + 1}
                          </span>
                          <span
                            className="w-3 h-3 rounded-full border border-white shadow-sm"
                            style={{ backgroundColor: getThemeDotColor(entry.theme) }}
                            title={entry.theme || 'Grassland'}
                          />
                        </div>

                        <div className="text-xs font-black text-slate-900 dark:text-white truncate">
                          {entry.title}
                        </div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                          {entry.theme || 'Grassland'} · {entry.difficulty || 'Normal'}
                        </div>

                        <div className="mt-3 pt-2.5 border-t border-slate-200/80 dark:border-white/10 flex items-center justify-between gap-1">
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleMoveStage(idx, -1)}
                              disabled={idx === 0}
                              className="p-1 rounded-lg bg-white dark:bg-white/10 border border-slate-200 dark:border-white/15 text-slate-600 dark:text-slate-300 disabled:opacity-30 hover:text-slate-950 dark:hover:text-white cursor-pointer transition"
                              title="Move stage earlier"
                            >
                              <ChevronLeft className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMoveStage(idx, 1)}
                              disabled={idx === levels.length - 1}
                              className="p-1 rounded-lg bg-white dark:bg-white/10 border border-slate-200 dark:border-white/15 text-slate-600 dark:text-slate-300 disabled:opacity-30 hover:text-slate-950 dark:hover:text-white cursor-pointer transition"
                              title="Move stage later"
                            >
                              <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <div className="flex items-center gap-1">
                            {onEditMap && entry.mapSnapshot && (
                              <button
                                type="button"
                                onClick={() => {
                                  sounds.playClick();
                                  saveLocalWorld(buildWorldObject(initialWorld?.published));
                                  onEditMap(entry.mapSnapshot!);
                                }}
                                className="p-1 rounded-lg bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-700 dark:text-indigo-300 cursor-pointer transition"
                                title="Edit this map"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleRemoveStage(idx)}
                              className="p-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-700 dark:text-rose-300 cursor-pointer transition"
                              title="Remove stage from World"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Dashed Mario Path Connector */}
                      <div className="shrink-0 w-10 flex items-center justify-center">
                        <div className="w-full border-t-4 border-dotted border-amber-500/75 dark:border-amber-400/70" />
                      </div>
                    </React.Fragment>
                  );
                })}

                {/* Goal Node */}
                <div className="shrink-0 w-24 h-24 rounded-2xl backdrop-blur-xl bg-emerald-500/20 border-2 border-emerald-400/70 flex flex-col items-center justify-center gap-1 text-emerald-800 dark:text-emerald-200 shadow-lg">
                  <Flag className="w-6 h-6" />
                  <span className="text-[10px] font-black uppercase tracking-wider">Goal</span>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Maps You Made Picker */}
        <section className="p-5 sm:p-6 rounded-3xl backdrop-blur-2xl bg-white/60 dark:bg-white/[0.08] border border-white/85 dark:border-white/20 shadow-xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-black text-slate-900 dark:text-white">
                Add Maps You Made ({myMaps.length})
              </h3>
              <p className="text-[11px] text-slate-600 dark:text-slate-300">
                Click Add to append any map to your World timeline
              </p>
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={mapSearch}
                onChange={(e) => setMapSearch(e.target.value)}
                placeholder="Search your maps..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-white/85 dark:bg-slate-900/60 border border-slate-200 dark:border-white/20 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          {loadingMaps ? (
            <div className="py-10 flex items-center justify-center gap-2 text-xs text-slate-600 dark:text-slate-300">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Loading your maps...</span>
            </div>
          ) : filteredMaps.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-600 dark:text-slate-300">
              {mapSearch.trim()
                ? 'No maps matched your search.'
                : 'No saved maps found yet. Create a map first to add it to a World!'}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredMaps.map((m) => (
                <div
                  key={m.id}
                  className="p-3.5 rounded-2xl backdrop-blur-xl bg-white/75 dark:bg-white/10 border border-white dark:border-white/15 flex items-center justify-between gap-2 shadow-sm"
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-black text-slate-900 dark:text-white truncate">
                      {m.title || 'Untitled Map'}
                    </div>
                    <div className="text-[10px] text-slate-600 dark:text-slate-300 mt-0.5 flex items-center gap-1.5">
                      <span
                        className="w-2 h-2 rounded-full inline-block"
                        style={{ backgroundColor: getThemeDotColor(m.theme) }}
                      />
                      <span>{m.theme}</span>
                      <span>·</span>
                      <span>{m.difficulty}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleAddMap(m)}
                    className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1 shadow-sm transition cursor-pointer shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </FullScreenGlassShell>
  );
};
