import React, { useState, useEffect } from 'react';
import { GameMap, GameWorld, AvatarConfig, MapGameMode } from '../types';
import {
  fetchAllExploreMaps,
  fetchMapById,
  likeMap,
  hasLikedMap,
  exportMapToCagFile,
  getMyCreatorId,
  getLocalMaps,
  deleteMapFromEverywhere,
  getLastMapsCloudError,
} from '../services/mapStorage';
import {
  fetchAllExploreWorlds,
  likeWorld,
  hasLikedWorld,
  deleteWorldFromEverywhere,
  getLocalWorlds,
  fetchWorldById,
} from '../services/worldStorage';
import { sounds } from '../services/sound';
import {
  Compass,
  Search,
  Play,
  Heart,
  Share2,
  Download,
  RotateCw,
  ArrowLeft,
  Sparkles,
  Check,
  CheckCircle2,
  User,
  Bot,
  Clock,
  Layers,
  Trash2,
  Lock,
  Timer,
  Flame,
  Orbit,
  Map as MapIcon,
  Pencil,
  Flag,
  Plus,
  GitFork,
  AlertCircle,
} from 'lucide-react';
import { ProfileModal } from './ProfileModal';
import { FullScreenGlassShell } from './FullScreenGlassShell';

interface ExploreViewProps {
  avatar: AvatarConfig;
  initialSection?: 'maps' | 'worlds';
  onUpdateAvatar?: (updated: AvatarConfig) => void;
  onPlayMap: (map: GameMap) => void;
  onPlayWorld?: (world: GameWorld) => void;
  onEditWorld?: (world: GameWorld) => void;
  onCreateWorld?: () => void;
  onBack: () => void;
  onEditMap?: (map: GameMap) => void;
  onRemixMap?: (map: GameMap) => void;
}

export const ExploreView: React.FC<ExploreViewProps> = ({
  avatar,
  initialSection = 'maps',
  onUpdateAvatar,
  onPlayMap,
  onPlayWorld,
  onEditWorld,
  onCreateWorld,
  onBack,
  onEditMap,
  onRemixMap,
}) => {
  const [exploreSection, setExploreSection] = useState<'maps' | 'worlds'>(initialSection);
  const [maps, setMaps] = useState<GameMap[]>([]);
  const [worlds, setWorlds] = useState<GameWorld[]>([]);
  const [loading, setLoading] = useState(true);
  const [cloudError, setCloudError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [directId, setDirectId] = useState('');
  const [scopeFilter, setScopeFilter] = useState<'all' | 'mine'>('all');
  const [originFilter, setOriginFilter] = useState<'all' | 'human' | 'ai'>('all');
  const [timeFilter, setTimeFilter] = useState<'all' | 'today' | 'week' | 'month'>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<string>('All');
  const [themeFilter, setThemeFilter] = useState<string>('All');
  const [gameModeFilter, setGameModeFilter] = useState<'All' | MapGameMode>('All');
  const [sortBy, setSortBy] = useState<
    'newest' | 'oldest' | 'plays' | 'likes' | 'ai_first' | 'human_first' | 'theme'
  >('newest');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [mapToDelete, setMapToDelete] = useState<GameMap | null>(null);
  const [worldToDelete, setWorldToDelete] = useState<GameWorld | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [selectedProfile, setSelectedProfile] = useState<{ id: string; name?: string } | null>(null);
  const [remixModalInfo, setRemixModalInfo] = useState<{
    remixedMap: GameMap;
    originalMap: GameMap | null;
    loading: boolean;
  } | null>(null);

  const myCreatorId = getMyCreatorId();

  useEffect(() => {
    setExploreSection(initialSection);
  }, [initialSection]);

  const handleDeleteMap = (e: React.MouseEvent, mapItem: GameMap) => {
    e.stopPropagation();
    sounds.playClick();
    setMapToDelete(mapItem);
  };

  const confirmDelete = async () => {
    if (!mapToDelete) return;
    setIsDeleting(true);
    sounds.playErase();
    await deleteMapFromEverywhere(mapToDelete.id);
    setMaps((prev) => prev.filter((m) => m.id !== mapToDelete.id));
    setIsDeleting(false);
    setMapToDelete(null);
  };

  const handleDeleteWorld = (e: React.MouseEvent, worldItem: GameWorld) => {
    e.stopPropagation();
    sounds.playClick();
    setWorldToDelete(worldItem);
  };

  const confirmDeleteWorld = async () => {
    if (!worldToDelete) return;
    setIsDeleting(true);
    sounds.playErase();
    await deleteWorldFromEverywhere(worldToDelete.id);
    setWorlds((prev) => prev.filter((w) => w.id !== worldToDelete.id));
    setIsDeleting(false);
    setWorldToDelete(null);
  };

  const loadMaps = async (forceRefresh = false) => {
    setLoading(true);
    try {
      const [mapResults, worldResults] = await Promise.all([
        fetchAllExploreMaps(forceRefresh),
        fetchAllExploreWorlds(forceRefresh),
      ]);
      setMaps(mapResults);
      setWorlds(worldResults);
      setCloudError(getLastMapsCloudError());
    } catch {
      setCloudError(getLastMapsCloudError());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMaps(false);
  }, []);

  const handleLike = async (e: React.MouseEvent, mapId: string) => {
    e.stopPropagation();
    sounds.playCoin();
    const success = await likeMap(mapId);
    if (success) {
      setMaps((prev) =>
        prev.map((m) => (m.id === mapId ? { ...m, likesCount: (m.likesCount || 0) + 1 } : m))
      );
    }
  };

  const handleLikeWorld = async (e: React.MouseEvent, worldId: string) => {
    e.stopPropagation();
    sounds.playCoin();
    const success = await likeWorld(worldId);
    if (success) {
      setWorlds((prev) =>
        prev.map((w) => (w.id === worldId ? { ...w, likesCount: (w.likesCount || 0) + 1 } : w))
      );
    }
  };

  const handleCopyLink = (e: React.MouseEvent, mapId: string) => {
    e.stopPropagation();
    sounds.playClick();
    const url = `${window.location.origin}${window.location.pathname}#/play/${mapId}`;
    navigator.clipboard.writeText(url);
    setCopiedId(mapId);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleCopyWorldLink = (e: React.MouseEvent, worldId: string) => {
    e.stopPropagation();
    sounds.playClick();
    const url = `${window.location.origin}${window.location.pathname}#/world/${worldId}`;
    navigator.clipboard.writeText(url);
    setCopiedId(worldId);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleOpenRemixInfo = async (e: React.MouseEvent, mapItem: GameMap) => {
    e.stopPropagation();
    if (!mapItem.remixedFrom) return;
    sounds.playClick();
    const localMatch = maps.find((m) => m.id === mapItem.remixedFrom?.id) || null;
    if (localMatch) {
      setRemixModalInfo({
        remixedMap: mapItem,
        originalMap: localMatch,
        loading: false,
      });
      return;
    }
    setRemixModalInfo({
      remixedMap: mapItem,
      originalMap: null,
      loading: true,
    });
    try {
      const fetched = await fetchMapById(mapItem.remixedFrom.id);
      setRemixModalInfo((prev) =>
        prev && prev.remixedMap.id === mapItem.id
          ? { remixedMap: mapItem, originalMap: fetched, loading: false }
          : prev
      );
    } catch {
      setRemixModalInfo((prev) =>
        prev && prev.remixedMap.id === mapItem.id
          ? { remixedMap: mapItem, originalMap: null, loading: false }
          : prev
      );
    }
  };

  const handleDirectJump = async () => {
    if (!directId.trim()) return;
    sounds.playClick();
    const cleanId = directId.trim();
    if (cleanId.toUpperCase().startsWith('WLD-')) {
      const matchedWorld =
        worlds.find((w) => w.id.toLowerCase() === cleanId.toLowerCase()) ||
        (await fetchWorldById(cleanId));
      if (matchedWorld && onPlayWorld) {
        onPlayWorld(matchedWorld);
      } else {
        window.location.hash = `/world/${cleanId}`;
      }
      return;
    }
    const matched = maps.find((m) => m.id.toLowerCase() === cleanId.toLowerCase());
    if (matched) {
      onPlayMap(matched);
    } else {
      window.location.hash = `/play/${cleanId}`;
    }
  };

  const localMapIds = new Set(getLocalMaps().map((m) => m.id));
  const localWorldIds = new Set(getLocalWorlds().map((w) => w.id));

  const isUserMap = (mapItem: GameMap) => {
    return (
      mapItem.authorId === myCreatorId ||
      localMapIds.has(mapItem.id) ||
      (mapItem.authorName && avatar.name && mapItem.authorName.toLowerCase() === avatar.name.toLowerCase())
    );
  };

  const isUserWorld = (worldItem: GameWorld) => {
    return (
      worldItem.authorId === myCreatorId ||
      localWorldIds.has(worldItem.id) ||
      (worldItem.authorName && avatar.name && worldItem.authorName.toLowerCase() === avatar.name.toLowerCase())
    );
  };

  const visibleMaps = maps.filter((m) => m.verified || isUserMap(m));

  const formatMapDate = (isoDate?: string) => {
    if (!isoDate) return 'Unknown date';
    const ts = new Date(isoDate).getTime();
    if (!Number.isFinite(ts)) return 'Unknown date';
    const diffMs = Date.now() - ts;
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    if (diffHours < 1) return 'Just now';
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays < 7) return `${diffDays}d ago`;
    return new Date(ts).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
    });
  };

  const THEMES_LIST = [
    { name: 'Grassland', dot: '#22c55e' },
    { name: 'Thanksgiving', dot: '#b45309' },
    { name: 'Volcano', dot: '#ef4444' },
    { name: 'Cyber', dot: '#06b6d4' },
    { name: 'Underground', dot: '#64748b' },
    { name: 'Halloween', dot: '#f97316' },
    { name: 'Christmas', dot: '#38bdf8' },
  ];

  const isCustomMapTheme = (m: GameMap) =>
    Boolean(m.customTheme) || !THEMES_LIST.some((t) => t.name === m.theme);

  const filteredMaps = visibleMaps
    .filter((m) => {
      if (scopeFilter === 'mine' && !isUserMap(m)) {
        return false;
      }

      const isAi = Boolean(m.isAiGenerated);
      if (originFilter === 'ai' && !isAi) return false;
      if (originFilter === 'human' && isAi) return false;

      if (timeFilter !== 'all') {
        const createdMs = new Date(m.createdAt).getTime();
        if (!Number.isFinite(createdMs)) return false;
        const ageMs = Date.now() - createdMs;
        if (timeFilter === 'today' && ageMs > 24 * 60 * 60 * 1000) return false;
        if (timeFilter === 'week' && ageMs > 7 * 24 * 60 * 60 * 1000) return false;
        if (timeFilter === 'month' && ageMs > 30 * 24 * 60 * 60 * 1000) return false;
      }

      const q = searchQuery.toLowerCase();
      const matchesSearch =
        m.title.toLowerCase().includes(q) ||
        (m.authorName && m.authorName.toLowerCase().includes(q)) ||
        m.id.toLowerCase().includes(q);
      const matchesDiff = difficultyFilter === 'All' || m.difficulty === difficultyFilter;
      const matchesTheme =
        themeFilter === 'All' ||
        (themeFilter === 'Custom' ? isCustomMapTheme(m) : m.theme === themeFilter);
      const effectiveMode: MapGameMode =
        m.gameMode ||
        (m.elements?.some((el) => el.type === 'coinvault') ? 'coin_hunt' : 'classic');
      const matchesMode =
        gameModeFilter === 'All' || effectiveMode === gameModeFilter;
      return matchesSearch && matchesDiff && matchesTheme && matchesMode;
    })
    .sort((a, b) => {
      const aTime = new Date(a.createdAt).getTime() || 0;
      const bTime = new Date(b.createdAt).getTime() || 0;
      if (sortBy === 'plays') {
        const diff = (b.playCount || 0) - (a.playCount || 0);
        return diff !== 0 ? diff : bTime - aTime;
      }
      if (sortBy === 'likes') {
        const diff = (b.likesCount || 0) - (a.likesCount || 0);
        return diff !== 0 ? diff : bTime - aTime;
      }
      if (sortBy === 'oldest') {
        return aTime - bTime;
      }
      if (sortBy === 'ai_first') {
        const aVal = a.isAiGenerated ? 1 : 0;
        const bVal = b.isAiGenerated ? 1 : 0;
        return bVal !== aVal ? bVal - aVal : bTime - aTime;
      }
      if (sortBy === 'human_first') {
        const aVal = a.isAiGenerated ? 0 : 1;
        const bVal = b.isAiGenerated ? 0 : 1;
        return bVal !== aVal ? bVal - aVal : bTime - aTime;
      }
      if (sortBy === 'theme') {
        const cmp = (a.theme || '').localeCompare(b.theme || '');
        return cmp !== 0 ? cmp : bTime - aTime;
      }
      return bTime - aTime;
    });

  const myMapsCount = visibleMaps.filter(isUserMap).length;
  const scopedMaps = scopeFilter === 'mine' ? visibleMaps.filter(isUserMap) : visibleMaps;
  const aiMapsCount = scopedMaps.filter((m) => Boolean(m.isAiGenerated)).length;
  const humanMapsCount = scopedMaps.length - aiMapsCount;

  const visibleWorlds = worlds.filter((w) => w.published || isUserWorld(w));
  const filteredWorlds = visibleWorlds
    .filter((w) => {
      if (scopeFilter === 'mine' && !isUserWorld(w)) return false;
      const q = searchQuery.trim().toLowerCase();
      if (!q) return true;
      return (
        w.title.toLowerCase().includes(q) ||
        (w.authorName && w.authorName.toLowerCase().includes(q)) ||
        w.id.toLowerCase().includes(q) ||
        w.levels.some((l) => l.title.toLowerCase().includes(q))
      );
    })
    .sort((a, b) => {
      if (sortBy === 'plays') return (b.playCount || 0) - (a.playCount || 0);
      if (sortBy === 'likes') return (b.likesCount || 0) - (a.likesCount || 0);
      if (sortBy === 'oldest') {
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  const myWorldsCount = visibleWorlds.filter(isUserWorld).length;

  return (
    <div className="relative w-full h-full min-h-screen overflow-y-auto bg-gradient-to-br from-sky-200 via-indigo-100 to-rose-100 dark:from-slate-900 dark:via-indigo-950 dark:to-purple-950 text-slate-900 dark:text-slate-100 flex flex-col pb-24">
      {/* Ambient Orbs */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-cyan-300/50 dark:bg-cyan-500/20 blur-3xl" />
        <div className="absolute top-1/3 -right-24 w-[28rem] h-[28rem] rounded-full bg-violet-300/45 dark:bg-violet-500/25 blur-3xl" />
        <div className="absolute -bottom-24 left-1/3 w-96 h-96 rounded-full bg-amber-200/55 dark:bg-fuchsia-500/20 blur-3xl" />
      </div>

      {/* Top Sticky Frosted Bar */}
      <header className="border-b border-white/80 dark:border-white/15 bg-white/55 dark:bg-white/[0.08] backdrop-blur-2xl px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 sticky top-0 z-30 shadow-sm">
        <div className="flex items-center gap-3 flex-wrap">
          <button
            onClick={() => {
              sounds.playClick();
              onBack();
            }}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-white/75 hover:bg-white dark:bg-white/10 dark:hover:bg-white/20 border border-white dark:border-white/20 text-slate-800 hover:text-slate-950 dark:text-white text-xs font-bold shadow-sm transition cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Home</span>
          </button>
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-2xl bg-white/75 dark:bg-white/10 border border-white dark:border-white/20 shadow-sm">
              {exploreSection === 'worlds' ? (
                <MapIcon className="w-5 h-5 text-amber-600 dark:text-amber-300" />
              ) : (
                <Compass className="w-5 h-5 text-indigo-600 dark:text-indigo-300" />
              )}
            </div>
            <h1 className="text-base sm:text-lg font-black tracking-tight text-slate-900 dark:text-white">
              {exploreSection === 'worlds' ? 'Explore Community Worlds' : 'Explore Community Maps'}
            </h1>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-2xl backdrop-blur-xl bg-white/65 dark:bg-white/10 border border-white dark:border-white/20 shadow-sm">
            <button
              type="button"
              onClick={() => {
                sounds.playClick();
                setExploreSection('maps');
              }}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 transition cursor-pointer ${
                exploreSection === 'maps'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-700 dark:text-slate-200 hover:bg-white/70 dark:hover:bg-white/10'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Maps</span>
            </button>
            <button
              type="button"
              onClick={() => {
                sounds.playClick();
                setExploreSection('worlds');
              }}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 transition cursor-pointer ${
                exploreSection === 'worlds'
                  ? 'bg-amber-500 text-white shadow-sm'
                  : 'text-slate-700 dark:text-slate-200 hover:bg-white/70 dark:hover:bg-white/10'
              }`}
            >
              <MapIcon className="w-3.5 h-3.5" />
              <span>Worlds ({visibleWorlds.length})</span>
            </button>
          </div>
        </div>

        {/* Jump Straight In Input */}
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={directId}
            onChange={(e) => setDirectId(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleDirectJump()}
            placeholder="Enter Map ID (e.g. CAG-XXXXX)..."
            className="bg-white/85 dark:bg-slate-900/60 border border-white dark:border-white/20 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white placeholder-slate-400 w-44 sm:w-56 font-mono focus:outline-none focus:border-indigo-500 shadow-sm"
          />
          <button
            onClick={handleDirectJump}
            disabled={!directId.trim()}
            className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-bold transition flex items-center gap-1 cursor-pointer shadow-sm"
          >
            <Play className="w-3 h-3 fill-current" />
            <span>Jump In</span>
          </button>

          <button
            onClick={() => {
              sounds.playClick();
              loadMaps(true);
            }}
            title="Refresh map list"
            className="p-2 rounded-xl bg-white/75 hover:bg-white dark:bg-white/10 dark:hover:bg-white/20 border border-white dark:border-white/20 text-slate-700 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white transition cursor-pointer shadow-sm"
          >
            <RotateCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <div className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 py-6 flex flex-col gap-4">
        {exploreSection === 'worlds' ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/70 dark:border-white/15">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    sounds.playClick();
                    setScopeFilter('all');
                  }}
                  className={`flex items-center gap-2 px-4 py-2 rounded-2xl text-xs font-bold transition cursor-pointer ${
                    scopeFilter === 'all'
                      ? 'bg-amber-500 text-white shadow-md'
                      : 'bg-white/65 hover:bg-white dark:bg-white/10 dark:hover:bg-white/20 text-slate-700 dark:text-slate-200 border border-white dark:border-white/20'
                  }`}
                >
                  <MapIcon className="w-3.5 h-3.5" />
                  <span>All Published Worlds ({visibleWorlds.length})</span>
                </button>
                <button
                  onClick={() => {
                    sounds.playClick();
                    setScopeFilter('mine');
                  }}
                  className={`flex items-center gap-2 px-4 py-2 rounded-2xl text-xs font-bold transition cursor-pointer ${
                    scopeFilter === 'mine'
                      ? 'bg-amber-500 text-white shadow-md'
                      : 'bg-white/65 hover:bg-white dark:bg-white/10 dark:hover:bg-white/20 text-slate-700 dark:text-slate-200 border border-white dark:border-white/20'
                  }`}
                >
                  <User className="w-3.5 h-3.5" />
                  <span>My Worlds ({myWorldsCount})</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search worlds, stages, or ID..."
                    className="bg-white/75 dark:bg-slate-900/60 border border-white dark:border-white/20 rounded-xl pl-8 pr-3 py-2 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-amber-500 shadow-sm w-48 sm:w-64"
                  />
                </div>
                {onCreateWorld && (
                  <button
                    type="button"
                    onClick={() => {
                      sounds.playClick();
                      onCreateWorld();
                    }}
                    className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-white text-xs font-black flex items-center gap-1.5 shadow-md transition cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Create World</span>
                  </button>
                )}
              </div>
            </div>

            {loading ? (
              <div className="py-24 text-center text-slate-600 dark:text-slate-300 text-sm">
                <RotateCw className="w-8 h-8 mx-auto animate-spin mb-3 text-amber-500" />
                Loading community worlds from cloud...
              </div>
            ) : filteredWorlds.length === 0 ? (
              <div className="py-20 text-center text-slate-600 dark:text-slate-300 text-sm backdrop-blur-2xl bg-white/60 dark:bg-white/[0.08] rounded-3xl border border-white dark:border-white/20 flex flex-col items-center gap-3 shadow-xl">
                <MapIcon className="w-10 h-10 text-amber-500" />
                <div>
                  {scopeFilter === 'mine'
                    ? 'You have not created or published any Worlds yet.'
                    : 'No Worlds published yet. Be the first to link your maps into a World timeline!'}
                </div>
                {onCreateWorld && (
                  <button
                    type="button"
                    onClick={() => {
                      sounds.playClick();
                      onCreateWorld();
                    }}
                    className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-white text-xs font-black transition cursor-pointer shadow-sm"
                  >
                    Create New World
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {filteredWorlds.map((worldItem) => {
                  const isMine = isUserWorld(worldItem);
                  const liked = hasLikedWorld(worldItem.id);
                  return (
                    <div
                      key={worldItem.id}
                      onClick={() => {
                        sounds.playClick();
                        onPlayWorld?.(worldItem);
                      }}
                      className={`backdrop-blur-2xl border rounded-3xl p-5 flex flex-col justify-between transition group hover:shadow-2xl cursor-pointer relative overflow-hidden ${
                        isMine
                          ? 'border-amber-400/75 bg-white/75 dark:bg-white/[0.12] shadow-lg'
                          : 'border-white/85 dark:border-white/20 bg-white/60 hover:bg-white/85 dark:bg-white/[0.08] dark:hover:bg-white/[0.14] shadow-md'
                      }`}
                    >
                      <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500" />
                      <div>
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <h3 className="font-black text-base text-slate-900 dark:text-white group-hover:text-amber-700 dark:group-hover:text-amber-300 transition truncate">
                            {worldItem.title}
                          </h3>
                          <span className="font-mono text-[11px] px-2 py-0.5 rounded-lg bg-amber-500/15 text-amber-800 dark:text-amber-200 border border-amber-400/40 shrink-0">
                            {worldItem.id}
                          </span>
                        </div>

                        <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 mb-3">
                          {worldItem.description || 'A multi-stage adventure timeline created in LevelCraft.'}
                        </p>

                        {/* Mini Mario-style Stage Timeline Preview */}
                        <div className="p-3 rounded-2xl bg-white/70 dark:bg-slate-950/45 border border-white dark:border-white/15 mb-4 overflow-x-auto">
                          <div className="inline-flex items-center gap-1 min-w-full">
                            {worldItem.levels.map((lvl, idx) => (
                              <React.Fragment key={lvl.id || `${lvl.mapId}-${idx}`}>
                                <div className="px-2.5 py-1 rounded-xl bg-white dark:bg-white/10 border border-slate-200 dark:border-white/15 text-[10px] font-bold text-slate-800 dark:text-slate-100 shrink-0 flex items-center gap-1.5">
                                  <span className="w-4 h-4 rounded-full bg-amber-500 text-white text-[9px] font-black flex items-center justify-center">
                                    {idx + 1}
                                  </span>
                                  <span className="max-w-[90px] truncate">{lvl.title}</span>
                                </div>
                                <div className="w-4 border-t-2 border-dotted border-amber-500/80 shrink-0" />
                              </React.Fragment>
                            ))}
                            <div className="px-2 py-1 rounded-xl bg-emerald-500/20 border border-emerald-400/50 text-emerald-700 dark:text-emerald-200 text-[10px] font-black flex items-center gap-1 shrink-0">
                              <Flag className="w-3 h-3" />
                              <span>Goal</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300 pt-3 border-t border-slate-200/70 dark:border-white/15 mb-3">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              sounds.playClick();
                              setSelectedProfile({
                                id: isMine ? myCreatorId : worldItem.authorId || '',
                                name: isMine ? avatar.name : worldItem.authorName,
                              });
                            }}
                            className="flex items-center gap-1 hover:text-slate-950 dark:hover:text-white font-semibold transition cursor-pointer"
                            title={`View ${worldItem.authorName || 'creator'}'s profile`}
                          >
                            <User className="w-3 h-3" />
                            <span>
                              {isMine
                                ? `Created by You (${avatar.name})`
                                : `By ${worldItem.authorName || 'Creator'}`}
                            </span>
                          </button>
                          <div className="flex items-center gap-3 tabular-nums">
                            <span>{worldItem.levels.length} Stages</span>
                            <span>Plays: {worldItem.playCount || 0}</span>
                            <span>Clears: {worldItem.clearCount || 0}</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              sounds.playClick();
                              onPlayWorld?.(worldItem);
                            }}
                            className="flex-1 py-2 px-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-white font-black text-xs flex items-center justify-center gap-1.5 transition shadow-sm cursor-pointer"
                          >
                            <Play className="w-3.5 h-3.5 fill-current" />
                            <span>Open World Timeline</span>
                          </button>

                          {isMine && onEditWorld && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                sounds.playClick();
                                onEditWorld(worldItem);
                              }}
                              className="px-2.5 py-2 rounded-xl bg-white/85 hover:bg-white dark:bg-white/10 dark:hover:bg-white/20 text-amber-700 dark:text-amber-300 border border-slate-200 dark:border-white/15 text-xs font-bold flex items-center gap-1 transition cursor-pointer"
                            >
                              <Pencil className="w-3 h-3" />
                              <span>Edit</span>
                            </button>
                          )}

                          {isMine && (
                            <button
                              type="button"
                              onClick={(e) => handleDeleteWorld(e, worldItem)}
                              className="p-2 rounded-xl bg-white/85 hover:bg-rose-500/15 dark:bg-white/10 dark:hover:bg-rose-500/25 text-slate-500 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-300 border border-slate-200 dark:border-white/15 transition cursor-pointer"
                              title="Delete World"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={(e) => handleLikeWorld(e, worldItem.id)}
                            className={`p-2 rounded-xl border text-xs font-semibold flex items-center gap-1 transition cursor-pointer ${
                              liked
                                ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-400/50'
                                : 'bg-white/85 dark:bg-white/10 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-white/15'
                            }`}
                          >
                            <Heart className={`w-3.5 h-3.5 ${liked ? 'fill-current' : ''}`} />
                            <span>{worldItem.likesCount || 0}</span>
                          </button>

                          <button
                            type="button"
                            onClick={(e) => handleCopyWorldLink(e, worldItem.id)}
                            className="p-2 rounded-xl bg-white/85 hover:bg-white dark:bg-white/10 dark:hover:bg-white/20 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-white/15 transition cursor-pointer"
                            title="Copy World share link"
                          >
                            {copiedId === worldItem.id ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-300" />
                            ) : (
                              <Share2 className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        ) : (
          <>
        {/* Scope Tabs + Human/AI Creator Filter */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/70 dark:border-white/15">
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                sounds.playClick();
                setScopeFilter('all');
              }}
              className={`flex items-center gap-2 px-4 py-2 rounded-2xl text-xs font-bold transition cursor-pointer ${
                scopeFilter === 'all'
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'bg-white/65 hover:bg-white dark:bg-white/10 dark:hover:bg-white/20 text-slate-700 dark:text-slate-200 border border-white dark:border-white/20'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>All Published Maps ({visibleMaps.length})</span>
            </button>

            <button
              onClick={() => {
                sounds.playClick();
                setScopeFilter('mine');
              }}
              className={`flex items-center gap-2 px-4 py-2 rounded-2xl text-xs font-bold transition cursor-pointer ${
                scopeFilter === 'mine'
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'bg-white/65 hover:bg-white dark:bg-white/10 dark:hover:bg-white/20 text-slate-700 dark:text-slate-200 border border-white dark:border-white/20'
              }`}
            >
              <User className="w-3.5 h-3.5 text-amber-500 dark:text-amber-300" />
              <span>My Created Maps ({myMapsCount})</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5 backdrop-blur-xl bg-white/60 dark:bg-white/10 border border-white dark:border-white/20 rounded-2xl p-1 shadow-sm">
            <button
              onClick={() => {
                sounds.playClick();
                setOriginFilter('all');
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                originFilter === 'all'
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              All ({scopedMaps.length})
            </button>
            <button
              onClick={() => {
                sounds.playClick();
                setOriginFilter('human');
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                originFilter === 'human'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              <span>Human Made ({humanMapsCount})</span>
            </button>
            <button
              onClick={() => {
                sounds.playClick();
                setOriginFilter('ai');
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                originFilter === 'ai'
                  ? 'bg-violet-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Bot className="w-3.5 h-3.5" />
              <span>AI Made ({aiMapsCount})</span>
            </button>
          </div>
        </div>

        {/* Filter and Search Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 items-center">
          <div className="sm:col-span-2 lg:col-span-4 relative">
            <Search className="w-4 h-4 text-slate-500 dark:text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by map name, creator, or ID..."
              className="w-full bg-white/75 dark:bg-slate-900/60 border border-white dark:border-white/20 rounded-xl pl-9 pr-4 py-2.5 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-indigo-500 transition shadow-sm"
            />
          </div>

          <div className="lg:col-span-2">
            <select
              value={themeFilter}
              onChange={(e) => setThemeFilter(e.target.value)}
              className="w-full bg-white/75 dark:bg-slate-900/75 border border-white dark:border-white/20 rounded-xl px-3 py-2.5 text-xs font-semibold text-slate-800 dark:text-white focus:outline-none focus:border-indigo-500 cursor-pointer shadow-sm"
            >
              <option value="All">All Themes</option>
              {THEMES_LIST.map((t) => (
                <option key={t.name} value={t.name}>
                  Theme: {t.name}
                </option>
              ))}
              <option value="Custom">Theme: Custom Themes</option>
            </select>
          </div>

          <div className="lg:col-span-2">
            <select
              value={gameModeFilter}
              onChange={(e) => setGameModeFilter(e.target.value as 'All' | MapGameMode)}
              className="w-full bg-white/75 dark:bg-slate-900/75 border border-white dark:border-white/20 rounded-xl px-3 py-2.5 text-xs font-semibold text-slate-800 dark:text-white focus:outline-none focus:border-indigo-500 cursor-pointer shadow-sm"
            >
              <option value="All">All Game Modes</option>
              <option value="classic">Mode: Classic Flag</option>
              <option value="coin_hunt">Mode: Find All Coins</option>
              <option value="speed_trial">Mode: Speed Trial</option>
              <option value="hardcore">Mode: One-Life Hardcore</option>
              <option value="low_gravity">Mode: Low Gravity</option>
            </select>
          </div>

          <div className="lg:col-span-1">
            <select
              value={difficultyFilter}
              onChange={(e) => setDifficultyFilter(e.target.value)}
              className="w-full bg-white/75 dark:bg-slate-900/75 border border-white dark:border-white/20 rounded-xl px-2.5 py-2.5 text-xs font-semibold text-slate-800 dark:text-white focus:outline-none focus:border-indigo-500 cursor-pointer shadow-sm"
            >
              <option value="All">All Diff.</option>
              <option value="Easy">Easy</option>
              <option value="Normal">Normal</option>
              <option value="Hard">Hard</option>
              <option value="Insane">Insane</option>
            </select>
          </div>

          <div className="lg:col-span-1">
            <select
              value={timeFilter}
              onChange={(e) =>
                setTimeFilter(e.target.value as 'all' | 'today' | 'week' | 'month')
              }
              className="w-full bg-white/75 dark:bg-slate-900/75 border border-white dark:border-white/20 rounded-xl px-2.5 py-2.5 text-xs font-semibold text-slate-800 dark:text-white focus:outline-none focus:border-indigo-500 cursor-pointer shadow-sm"
            >
              <option value="all">Any Time</option>
              <option value="today">Today (24h)</option>
              <option value="week">Past 7d</option>
              <option value="month">Past 30d</option>
            </select>
          </div>

          <div className="lg:col-span-2">
            <select
              value={sortBy}
              onChange={(e) =>
                setSortBy(
                  e.target.value as
                    | 'newest'
                    | 'oldest'
                    | 'plays'
                    | 'likes'
                    | 'ai_first'
                    | 'human_first'
                    | 'theme'
                )
              }
              className="w-full bg-white/75 dark:bg-slate-900/75 border border-white dark:border-white/20 rounded-xl px-3 py-2.5 text-xs font-semibold text-slate-800 dark:text-white focus:outline-none focus:border-indigo-500 cursor-pointer shadow-sm"
            >
              <option value="newest">Sort: Newest First</option>
              <option value="oldest">Sort: Oldest First</option>
              <option value="plays">Sort: Most Played</option>
              <option value="likes">Sort: Most Liked</option>
              <option value="ai_first">Sort: AI Made First</option>
              <option value="human_first">Sort: Human Made First</option>
              <option value="theme">Sort: By Theme (A-Z)</option>
            </select>
          </div>
        </div>

        {/* Quick Theme Switcher */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => {
              sounds.playClick();
              setThemeFilter('All');
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
              themeFilter === 'All'
                ? 'bg-slate-900 dark:bg-white border-slate-900 dark:border-white text-white dark:text-slate-900 shadow-sm'
                : 'bg-white/65 dark:bg-white/10 border-white dark:border-white/15 text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-white/20'
            }`}
          >
            All Themes ({scopedMaps.length})
          </button>
          {THEMES_LIST.map((t) => {
            const count = scopedMaps.filter((m) => m.theme === t.name).length;
            const active = themeFilter === t.name;
            return (
              <button
                key={t.name}
                onClick={() => {
                  sounds.playClick();
                  setThemeFilter(t.name);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition cursor-pointer ${
                  active
                    ? 'bg-white dark:bg-white/20 border-indigo-400 text-slate-900 dark:text-white shadow-sm'
                    : 'bg-white/65 dark:bg-white/10 border-white dark:border-white/15 text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-white/20'
                }`}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: t.dot }}
                />
                <span>{t.name}</span>
                <span className="text-[10px] text-slate-500 dark:text-slate-400">({count})</span>
              </button>
            );
          })}
          <button
            onClick={() => {
              sounds.playClick();
              setThemeFilter('Custom');
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition cursor-pointer ${
              themeFilter === 'Custom'
                ? 'bg-violet-600 border-violet-600 text-white shadow-sm'
                : 'bg-white/65 dark:bg-white/10 border-white dark:border-white/15 text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-white/20'
            }`}
          >
            <span className="w-2.5 h-2.5 rounded-full shrink-0 bg-gradient-to-tr from-violet-500 to-cyan-400" />
            <span>Custom Themes</span>
            <span className="text-[10px] opacity-80">
              ({scopedMaps.filter(isCustomMapTheme).length})
            </span>
          </button>
        </div>

        {/* Cloud / Quota Notice */}
        {cloudError && (
          <div className="p-3.5 rounded-2xl backdrop-blur-xl bg-amber-500/15 border border-amber-400/50 text-amber-900 dark:text-amber-200 text-xs font-semibold flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-300 shrink-0" />
              <span>{cloudError}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                sounds.playClick();
                loadMaps(true);
              }}
              className="px-3 py-1 rounded-xl backdrop-blur-md bg-white/75 hover:bg-white dark:bg-white/10 dark:hover:bg-white/20 border border-white/85 dark:border-white/20 text-slate-800 dark:text-white font-bold transition cursor-pointer shrink-0"
            >
              Retry
            </button>
          </div>
        )}

        {/* Results Counter */}
        <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300 pt-2 border-t border-white/70 dark:border-white/15">
          <span>
            Showing <strong className="text-slate-900 dark:text-white">{filteredMaps.length}</strong> maps
            {scopeFilter === 'mine' ? ' created by you' : ''}
          </span>
          <span className="text-slate-500 dark:text-slate-400">Live plays and clears</span>
        </div>

        {/* Maps Grid */}
        {loading ? (
          <div className="py-24 text-center text-slate-600 dark:text-slate-300 text-sm">
            <RotateCw className="w-8 h-8 mx-auto animate-spin mb-3 text-indigo-600 dark:text-indigo-300" />
            Loading community maps from cloud...
          </div>
        ) : filteredMaps.length === 0 ? (
          <div className="py-20 text-center text-slate-600 dark:text-slate-300 text-sm backdrop-blur-2xl bg-white/60 dark:bg-white/[0.08] rounded-3xl border border-white dark:border-white/20 flex flex-col items-center gap-3 shadow-xl">
            <div className="w-12 h-12 rounded-full bg-indigo-500/15 flex items-center justify-center text-indigo-600 dark:text-indigo-300 text-xl font-bold">
              ?
            </div>
            <div>
              {scopeFilter === 'mine'
                ? "You haven't created or published any maps yet. Open the Map Editor to build and beat your first course!"
                : 'No maps found matching your filters.'}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredMaps.map((mapItem) => {
              const liked = hasLikedMap(mapItem.id);
              const isMine = isUserMap(mapItem);
              const clearPercent =
                mapItem.playCount && mapItem.playCount > 0
                  ? Math.round(((mapItem.clearCount || 0) / mapItem.playCount) * 100)
                  : 0;

              return (
                <div
                  key={mapItem.id}
                  onClick={() => {
                    sounds.playClick();
                    onPlayMap(mapItem);
                  }}
                  className={`backdrop-blur-2xl border rounded-3xl p-5 flex flex-col justify-between transition group hover:shadow-2xl cursor-pointer relative overflow-hidden ${
                    isMine
                      ? 'border-indigo-400/70 bg-white/75 dark:bg-white/[0.12] shadow-lg'
                      : 'border-white/85 dark:border-white/20 bg-white/60 hover:bg-white/85 dark:bg-white/[0.08] dark:hover:bg-white/[0.14] shadow-md'
                  }`}
                >
                  <div
                    className="absolute top-0 inset-x-0 h-1.5"
                    style={{
                      backgroundColor:
                        mapItem.customTheme?.accentColor
                          ? mapItem.customTheme.accentColor
                          : mapItem.theme === 'Volcano'
                          ? '#ef4444'
                          : mapItem.theme === 'Cyber'
                          ? '#06b6d4'
                          : mapItem.theme === 'Underground'
                          ? '#64748b'
                          : mapItem.theme === 'Halloween'
                          ? '#f97316'
                          : mapItem.theme === 'Christmas'
                          ? '#38bdf8'
                          : mapItem.theme === 'Thanksgiving'
                          ? '#b45309'
                          : '#22c55e',
                    }}
                  />

                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="flex flex-col min-w-0">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <h3 className="font-black text-base text-slate-900 dark:text-white group-hover:text-indigo-700 dark:group-hover:text-indigo-300 transition line-clamp-1">
                            {mapItem.title}
                          </h3>
                          {mapItem.isAiGenerated && (
                            <span className="px-2 py-0.5 rounded-full bg-violet-500/15 border border-violet-400/40 text-violet-700 dark:text-violet-300 text-[10px] font-black tracking-wider uppercase shrink-0 flex items-center gap-1">
                              <Sparkles className="w-2.5 h-2.5" />
                              AI
                            </span>
                          )}
                        </div>
                      </div>
                      <span className="font-mono text-[11px] px-2 py-0.5 rounded-lg bg-indigo-500/10 text-indigo-700 dark:text-indigo-200 border border-indigo-200 dark:border-indigo-400/35 shrink-0">
                        {mapItem.id}
                      </span>
                    </div>

                    <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 mb-4">
                      {mapItem.description || 'A platformer challenge crafted in LevelCraft.'}
                    </p>

                    <div className="flex flex-wrap items-center gap-1.5 mb-4">
                      {isMine && (
                        <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-800 dark:text-amber-200 border border-amber-400/50 text-[11px] font-extrabold flex items-center gap-1">
                          <Sparkles className="w-3 h-3 text-amber-600 dark:text-amber-300" />
                          YOUR MAP
                        </span>
                      )}
                      {mapItem.remixedFrom && (
                        <button
                          type="button"
                          onClick={(e) => handleOpenRemixInfo(e, mapItem)}
                          title={`Remixed from ${mapItem.remixedFrom.title} — click to view and play original`}
                          className="flex items-center gap-1 px-2.5 py-0.5 rounded-full backdrop-blur-md bg-amber-500/20 hover:bg-amber-500/35 text-amber-800 dark:text-amber-200 border border-amber-400/50 text-[11px] font-black transition cursor-pointer"
                        >
                          <GitFork className="w-3 h-3" />
                          <span>Remix</span>
                        </button>
                      )}
                      <span className="px-2 py-0.5 rounded-full bg-white/85 dark:bg-white/10 border border-slate-200 dark:border-white/15 text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                        {mapItem.difficulty}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-white/85 dark:bg-white/10 border border-slate-200 dark:border-white/15 text-[11px] font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                        {mapItem.customTheme && (
                          <span
                            className="w-2 h-2 rounded-full inline-block shrink-0"
                            style={{ backgroundColor: mapItem.customTheme.accentColor }}
                          />
                        )}
                        <span>
                          {mapItem.theme}
                          {(mapItem.themeZones?.length || 0) > 0
                            ? ` + ${mapItem.themeZones!.length}`
                            : ''}
                        </span>
                      </span>
                      {(mapItem.gameMode === 'coin_hunt' ||
                        (!mapItem.gameMode && mapItem.elements?.some((el) => el.type === 'coinvault'))) && (
                        <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-800 dark:text-amber-200 border border-amber-400/40 text-[11px] font-bold">
                          <Lock className="w-3 h-3" />
                          Coin Vault
                        </span>
                      )}
                      {mapItem.gameMode === 'speed_trial' && (
                        <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-800 dark:text-sky-200 border border-sky-400/40 text-[11px] font-bold">
                          <Timer className="w-3 h-3" />
                          Speed Trial ({mapItem.timeLimitSec || 45}s)
                        </span>
                      )}
                      {mapItem.gameMode === 'hardcore' && (
                        <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-800 dark:text-rose-200 border border-rose-400/40 text-[11px] font-bold">
                          <Flame className="w-3 h-3" />
                          One-Life
                        </span>
                      )}
                      {mapItem.gameMode === 'low_gravity' && (
                        <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-violet-500/15 text-violet-800 dark:text-violet-200 border border-violet-400/40 text-[11px] font-bold">
                          <Orbit className="w-3 h-3" />
                          Low Gravity
                        </span>
                      )}
                      <span
                        className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/85 dark:bg-white/10 border border-slate-200 dark:border-white/15 text-[11px] font-medium text-slate-600 dark:text-slate-300"
                        title={mapItem.createdAt ? new Date(mapItem.createdAt).toLocaleString() : undefined}
                      >
                        <Clock className="w-3 h-3" />
                        {formatMapDate(mapItem.createdAt)}
                      </span>
                      {mapItem.verified ? (
                        <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-800 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-400/40 text-[11px] font-semibold">
                          <CheckCircle2 className="w-3 h-3" />
                          Verified
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-800 dark:text-amber-200 border border-amber-300 dark:border-amber-400/40 text-[11px] font-semibold">
                          Draft / Unverified
                        </span>
                      )}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300 pt-3 border-t border-slate-200/70 dark:border-white/15 mb-3">
                      <div>
                        {isMine ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              sounds.playClick();
                              setSelectedProfile({ id: myCreatorId, name: avatar.name });
                            }}
                            className="text-indigo-700 dark:text-indigo-300 hover:text-indigo-900 dark:hover:text-indigo-200 font-semibold flex items-center gap-1 cursor-pointer transition"
                            title="View your profile"
                          >
                            <User className="w-3 h-3" />
                            <span>Created by You ({avatar.name})</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              sounds.playClick();
                              setSelectedProfile({
                                id: mapItem.authorId || '',
                                name: mapItem.authorName,
                              });
                            }}
                            className="text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white flex items-center gap-1 cursor-pointer transition"
                            title={`View ${mapItem.authorName || 'creator'}'s public profile`}
                          >
                            <User className="w-3 h-3 text-slate-500 dark:text-slate-400" />
                            <span>By {mapItem.authorName || 'Community Creator'}</span>
                          </button>
                        )}
                      </div>
                      <div className="flex items-center gap-3 tabular-nums">
                        <span title="Actual plays">Plays: {mapItem.playCount || 0}</span>
                        <span title="Actual clears">
                          Clears: {mapItem.clearCount || 0}
                          {mapItem.playCount && mapItem.playCount > 0 ? ` (${clearPercent}%)` : ''}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          sounds.playClick();
                          onPlayMap(mapItem);
                        }}
                        className="flex-1 py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition shadow-sm cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>Play Challenge</span>
                      </button>

                      {onRemixMap && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            sounds.playClick();
                            onRemixMap(mapItem);
                          }}
                          title="Remix this map in the Editor"
                          className="px-2.5 py-2 rounded-xl backdrop-blur-md bg-white/85 hover:bg-amber-500/20 dark:bg-white/10 dark:hover:bg-amber-500/25 text-amber-700 dark:text-amber-300 border border-slate-200 dark:border-white/15 hover:border-amber-400/50 text-xs font-bold flex items-center gap-1 transition cursor-pointer"
                        >
                          <GitFork className="w-3.5 h-3.5" />
                          <span>Remix</span>
                        </button>
                      )}

                      {isMine && onEditMap && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            sounds.playClick();
                            onEditMap(mapItem);
                          }}
                          title="Open in Map Editor"
                          className="px-2.5 py-2 rounded-xl bg-white/85 hover:bg-white dark:bg-white/10 dark:hover:bg-white/20 text-amber-700 dark:text-amber-300 border border-slate-200 dark:border-white/15 text-xs font-bold transition cursor-pointer"
                        >
                          Edit
                        </button>
                      )}

                      {isMine && (
                        <button
                          onClick={(e) => handleDeleteMap(e, mapItem)}
                          title="Delete your map permanently"
                          className="p-2 rounded-xl bg-white/85 hover:bg-rose-500/15 dark:bg-white/10 dark:hover:bg-rose-500/25 text-slate-500 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-300 border border-slate-200 dark:border-white/15 hover:border-rose-300 transition cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}

                      <button
                        onClick={(e) => handleLike(e, mapItem.id)}
                        title="Star / Like this level"
                        className={`p-2 rounded-xl border text-xs font-semibold flex items-center gap-1 transition cursor-pointer ${
                          liked
                            ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-400/50'
                            : 'bg-white/85 dark:bg-white/10 text-slate-700 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white border-slate-200 dark:border-white/15'
                        }`}
                      >
                        <Heart className={`w-3.5 h-3.5 ${liked ? 'fill-current' : ''}`} />
                        <span>{mapItem.likesCount || 0}</span>
                      </button>

                      <button
                        onClick={(e) => handleCopyLink(e, mapItem.id)}
                        title="Copy direct share link"
                        className="p-2 rounded-xl bg-white/85 hover:bg-white dark:bg-white/10 dark:hover:bg-white/20 text-slate-700 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white border border-slate-200 dark:border-white/15 transition cursor-pointer"
                      >
                        {copiedId === mapItem.id ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-300" />
                        ) : (
                          <Share2 className="w-3.5 h-3.5" />
                        )}
                      </button>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          sounds.playCoin();
                          exportMapToCagFile(mapItem);
                        }}
                        title="Download .cag file"
                        className="p-2 rounded-xl bg-white/85 hover:bg-white dark:bg-white/10 dark:hover:bg-white/20 text-slate-700 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white border border-slate-200 dark:border-white/15 transition cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
          </>
        )}
      </div>

      {/* Full-Screen Delete Map Confirmation Menu */}
      {mapToDelete && (
        <FullScreenGlassShell
          title="Delete Map"
          subtitle="Permanent removal confirmation"
          icon={<Trash2 className="w-5 h-5 text-rose-600 dark:text-rose-300" />}
          onBack={() => setMapToDelete(null)}
          backLabel="Cancel"
          maxWidthClass="max-w-lg"
        >
          <div className="p-8 rounded-3xl backdrop-blur-2xl bg-white/65 dark:bg-white/[0.08] border border-white/85 dark:border-white/20 shadow-2xl text-center flex flex-col items-center space-y-4">
            <div className="w-16 h-16 rounded-3xl bg-rose-500/15 text-rose-600 dark:text-rose-300 flex items-center justify-center border border-rose-300 dark:border-rose-400/40">
              <Trash2 className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-black text-slate-900 dark:text-white">Delete This Map?</h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Are you sure you want to permanently delete <strong className="text-slate-900 dark:text-white">"{mapToDelete.title}"</strong>? This will remove it from Explore and delete it from cloud storage.
            </p>
            <div className="flex gap-3 w-full pt-2">
              <button
                onClick={() => setMapToDelete(null)}
                className="flex-1 py-3 rounded-2xl bg-white/85 hover:bg-white dark:bg-white/10 dark:hover:bg-white/20 border border-slate-200 dark:border-white/20 text-slate-700 dark:text-white font-bold text-xs transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                disabled={isDeleting}
                className="flex-1 py-3 rounded-2xl bg-rose-600 hover:bg-rose-500 text-white font-black text-xs transition shadow-md cursor-pointer"
              >
                {isDeleting ? 'Deleting...' : 'Delete Map'}
              </button>
            </div>
          </div>
        </FullScreenGlassShell>
      )}

      {/* Full-Screen Delete World Confirmation Menu */}
      {worldToDelete && (
        <FullScreenGlassShell
          title="Delete World"
          subtitle="Permanent removal confirmation"
          icon={<Trash2 className="w-5 h-5 text-rose-600 dark:text-rose-300" />}
          onBack={() => setWorldToDelete(null)}
          backLabel="Cancel"
          maxWidthClass="max-w-lg"
        >
          <div className="p-8 rounded-3xl backdrop-blur-2xl bg-white/65 dark:bg-white/[0.08] border border-white/85 dark:border-white/20 shadow-2xl text-center flex flex-col items-center space-y-4">
            <div className="w-16 h-16 rounded-3xl bg-rose-500/15 text-rose-600 dark:text-rose-300 flex items-center justify-center border border-rose-300 dark:border-rose-400/40">
              <Trash2 className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-black text-slate-900 dark:text-white">Delete This World?</h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Are you sure you want to permanently delete <strong className="text-slate-900 dark:text-white">"{worldToDelete.title}"</strong>? This will remove it from Explore Worlds.
            </p>
            <div className="flex gap-3 w-full pt-2">
              <button
                onClick={() => setWorldToDelete(null)}
                className="flex-1 py-3 rounded-2xl bg-white/85 hover:bg-white dark:bg-white/10 dark:hover:bg-white/20 border border-slate-200 dark:border-white/20 text-slate-700 dark:text-white font-bold text-xs transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={confirmDeleteWorld}
                disabled={isDeleting}
                className="flex-1 py-3 rounded-2xl bg-rose-600 hover:bg-rose-500 text-white font-black text-xs transition shadow-md cursor-pointer"
              >
                {isDeleting ? 'Deleting...' : 'Delete World'}
              </button>
            </div>
          </div>
        </FullScreenGlassShell>
      )}

      {/* Full-Screen Player Profile */}
      {selectedProfile && (
        <ProfileModal
          targetProfileId={selectedProfile.id}
          targetAuthorName={selectedProfile.name}
          currentAvatar={avatar}
          onUpdateAvatar={onUpdateAvatar}
          onClose={() => setSelectedProfile(null)}
          onPlayMap={(m) => {
            setSelectedProfile(null);
            onPlayMap(m);
          }}
          onPlayWorld={
            onPlayWorld
              ? (w) => {
                  setSelectedProfile(null);
                  onPlayWorld(w);
                }
              : undefined
          }
        />
      )}

      {/* Full-Screen Blurred Glass Remixed From Attribution Modal */}
      {remixModalInfo && remixModalInfo.remixedMap.remixedFrom && (
        <FullScreenGlassShell
          title="Remixed Map Attribution"
          subtitle={`Original source for "${remixModalInfo.remixedMap.title}"`}
          icon={<GitFork className="w-5 h-5 text-amber-600 dark:text-amber-300" />}
          onBack={() => setRemixModalInfo(null)}
          backLabel="Close"
          maxWidthClass="max-w-lg"
        >
          <div className="p-7 rounded-3xl backdrop-blur-2xl bg-white/65 dark:bg-white/[0.08] border border-white/85 dark:border-white/20 shadow-2xl space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-[11px] font-black uppercase tracking-wider text-amber-700 dark:text-amber-300">
                  Remixed From
                </div>
                <h3 className="text-xl font-black text-slate-900 dark:text-white mt-0.5">
                  {remixModalInfo.originalMap?.title || remixModalInfo.remixedMap.remixedFrom.title}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                  Created by{' '}
                  <strong className="text-slate-900 dark:text-white">
                    {remixModalInfo.originalMap?.authorName || remixModalInfo.remixedMap.remixedFrom.authorName}
                  </strong>
                </p>
              </div>
              <span className="font-mono text-xs px-2.5 py-1 rounded-xl backdrop-blur-md bg-indigo-500/15 text-indigo-800 dark:text-indigo-200 border border-indigo-400/35 shrink-0">
                {remixModalInfo.remixedMap.remixedFrom.id}
              </span>
            </div>

            {remixModalInfo.loading ? (
              <div className="py-6 text-center text-xs text-slate-600 dark:text-slate-300 flex flex-col items-center gap-2">
                <RotateCw className="w-5 h-5 animate-spin text-amber-500" />
                <span>Loading original map details...</span>
              </div>
            ) : remixModalInfo.originalMap ? (
              <div className="p-4 rounded-2xl backdrop-blur-xl bg-white/60 dark:bg-white/[0.06] border border-white/75 dark:border-white/15 space-y-2">
                {remixModalInfo.originalMap.description && (
                  <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                    {remixModalInfo.originalMap.description}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                  <span className="px-2.5 py-0.5 rounded-full bg-white/80 dark:bg-white/10 border border-slate-200 dark:border-white/15 text-slate-700 dark:text-slate-200">
                    {remixModalInfo.originalMap.difficulty}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-white/80 dark:bg-white/10 border border-slate-200 dark:border-white/15 text-slate-700 dark:text-slate-200">
                    {remixModalInfo.originalMap.theme}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-white/80 dark:bg-white/10 border border-slate-200 dark:border-white/15 text-slate-600 dark:text-slate-300 tabular-nums">
                    Plays: {remixModalInfo.originalMap.playCount || 0}
                  </span>
                </div>
              </div>
            ) : (
              <div className="p-4 rounded-2xl backdrop-blur-xl bg-white/55 dark:bg-white/[0.06] border border-white/70 dark:border-white/15 text-xs text-slate-600 dark:text-slate-300">
                The original map could not be fetched from cloud or local storage right now, or may have been deleted by its creator.
              </div>
            )}

            <div className="flex items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => setRemixModalInfo(null)}
                className="flex-1 py-3 rounded-2xl backdrop-blur-md bg-white/80 hover:bg-white dark:bg-white/10 dark:hover:bg-white/20 border border-slate-200 dark:border-white/20 text-slate-800 dark:text-white font-bold text-xs transition cursor-pointer"
              >
                Close
              </button>
              {remixModalInfo.originalMap && (
                <button
                  type="button"
                  onClick={() => {
                    const target = remixModalInfo.originalMap!;
                    sounds.playClick();
                    setRemixModalInfo(null);
                    onPlayMap(target);
                  }}
                  className="flex-1 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs flex items-center justify-center gap-1.5 transition shadow-lg cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Play Original Map</span>
                </button>
              )}
            </div>
          </div>
        </FullScreenGlassShell>
      )}
    </div>
  );
};
