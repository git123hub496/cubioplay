import React, { useState, useEffect, useMemo } from 'react';
import {
  ArrowLeft,
  Blocks,
  Plus,
  Trash2,
  Pencil,
  CheckCircle2,
  Download,
  Globe,
  Loader2,
  Power,
  RotateCw,
  AlertCircle,
  User,
} from 'lucide-react';
import { AvatarConfig, GameMap, GameWorld, PublishedPlugin } from '../types';
import {
  deleteLocalPlugin,
  fetchCommunityPlugins,
  getInstalledPlugins,
  getLastPluginsCloudError,
  getYourPlugins,
  installPlugin,
  isPluginEnabled,
  isPluginInstalled,
  publishCommunityPlugin,
  setAdvancedPluginsEnabled,
  togglePluginEnabled,
  uninstallPlugin,
} from '../services/pluginService';
import { PluginDesignStudio } from './PluginDesignStudio';
import { ProfileModal } from './ProfileModal';
import { sounds } from '../services/sound';

interface PluginsViewProps {
  avatar: AvatarConfig;
  initialStudioMode?: boolean;
  onUpdateAvatar?: (updated: AvatarConfig) => void;
  onPlayMap?: (map: GameMap) => void;
  onPlayWorld?: (world: GameWorld) => void;
  onBack: () => void;
  onNavigateToStudio?: () => void;
  onNavigateToBrowse?: () => void;
}

export const PluginsView: React.FC<PluginsViewProps> = ({
  avatar,
  initialStudioMode = false,
  onUpdateAvatar,
  onPlayMap,
  onPlayWorld,
  onBack,
  onNavigateToStudio,
  onNavigateToBrowse,
}) => {
  const [isStudioMode, setIsStudioMode] = useState(initialStudioMode);
  const [editingPlugin, setEditingPlugin] = useState<PublishedPlugin | null>(null);
  const [activeTab, setActiveTab] = useState<'all' | 'community' | 'yours'>('all');
  const [selectedProfile, setSelectedProfile] = useState<{ id: string; name?: string } | null>(null);

  const [yourPlugins, setYourPlugins] = useState<PublishedPlugin[]>([]);
  const [communityPlugins, setCommunityPlugins] = useState<PublishedPlugin[]>([]);
  const [loadingCommunity, setLoadingCommunity] = useState(false);
  const [cloudError, setCloudError] = useState<string | null>(null);

  useEffect(() => {
    setIsStudioMode(initialStudioMode);
  }, [initialStudioMode]);

  // Visiting /Plugins or /Plugins/studio activates Advanced Plugins so items work in editor & play
  useEffect(() => {
    setAdvancedPluginsEnabled(true);
  }, []);

  const reloadData = (forceRefresh = false) => {
    setYourPlugins(getYourPlugins());
    setLoadingCommunity(true);
    fetchCommunityPlugins(forceRefresh)
      .then((list) => {
        setCommunityPlugins(list);
        setCloudError(getLastPluginsCloudError());
      })
      .finally(() => setLoadingCommunity(false));
  };

  useEffect(() => {
    reloadData(false);
    const onUpdate = () => setYourPlugins(getYourPlugins());
    window.addEventListener('cag_plugin_update', onUpdate);
    return () => window.removeEventListener('cag_plugin_update', onUpdate);
  }, []);

  const yourPluginIds = useMemo(() => new Set(yourPlugins.map((p) => p.id)), [yourPlugins]);

  const allPlugins = useMemo(() => {
    const byId = new Map<string, PublishedPlugin>();
    communityPlugins.forEach((p) => byId.set(p.id, p));
    yourPlugins.forEach((p) => {
      const existing = byId.get(p.id);
      byId.set(p.id, {
        ...p,
        installCount: Math.max(p.installCount || 0, existing?.installCount || 0),
        likesCount: Math.max(p.likesCount || 0, existing?.likesCount || 0),
      });
    });
    return Array.from(byId.values()).sort(
      (a, b) =>
        new Date(b.updatedAt || b.createdAt || 0).getTime() -
        new Date(a.updatedAt || a.createdAt || 0).getTime()
    );
  }, [communityPlugins, yourPlugins]);

  const installedCount = getInstalledPlugins().length;

  const openStudioWithPlugin = (plugin: PublishedPlugin | null) => {
    sounds.playClick();
    setEditingPlugin(plugin);
    if (onNavigateToStudio) onNavigateToStudio();
    else setIsStudioMode(true);
  };

  const displayedPlugins =
    activeTab === 'yours'
      ? yourPlugins
      : activeTab === 'community'
        ? communityPlugins
        : allPlugins;

  return (
    <div className="relative w-full h-full min-h-screen overflow-y-auto bg-gradient-to-br from-sky-200 via-indigo-100 to-rose-100 dark:from-slate-900 dark:via-indigo-950 dark:to-purple-950 text-slate-900 dark:text-slate-100 flex flex-col pb-24">
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-cyan-300/50 dark:bg-cyan-500/20 blur-3xl" />
        <div className="absolute top-1/3 -right-24 w-[28rem] h-[28rem] rounded-full bg-violet-300/45 dark:bg-violet-500/25 blur-3xl" />
        <div className="absolute -bottom-24 left-1/3 w-96 h-96 rounded-full bg-amber-200/55 dark:bg-fuchsia-500/20 blur-3xl" />
      </div>

      {/* Top Sticky Frosted Glass Header */}
      <header className="border-b border-white/80 dark:border-white/15 bg-white/55 dark:bg-white/[0.08] backdrop-blur-2xl px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 sticky top-0 z-30 shadow-sm">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              sounds.playClick();
              if (isStudioMode) {
                setEditingPlugin(null);
                if (onNavigateToBrowse) onNavigateToBrowse();
                else setIsStudioMode(false);
              } else {
                onBack();
              }
            }}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-2xl backdrop-blur-xl bg-white/75 hover:bg-white dark:bg-white/10 dark:hover:bg-white/20 text-slate-800 dark:text-white text-xs font-bold border border-white dark:border-white/20 transition cursor-pointer shadow-sm"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{isStudioMode ? 'Back to Plugins' : 'Home'}</span>
          </button>

          <div className="flex items-center gap-2">
            <div className="p-2 rounded-2xl backdrop-blur-xl bg-white/75 dark:bg-white/10 border border-white dark:border-white/20 shadow-sm">
              <Blocks className="w-5 h-5 text-sky-600 dark:text-sky-300" />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-black tracking-tight text-slate-900 dark:text-white">
                {isStudioMode ? 'Plugins Studio (/Plugins/studio)' : 'Plugins'}
              </h1>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isStudioMode ? (
            <>
              <div className="flex items-center gap-1 p-1 rounded-2xl backdrop-blur-xl bg-white/60 dark:bg-white/10 border border-white dark:border-white/20 shadow-sm">
                <button
                  type="button"
                  onClick={() => {
                    sounds.playClick();
                    setActiveTab('all');
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                    activeTab === 'all'
                      ? 'bg-sky-600 text-white shadow'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                  }`}
                >
                  All ({allPlugins.length})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sounds.playClick();
                    setActiveTab('community');
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                    activeTab === 'community'
                      ? 'bg-sky-600 text-white shadow'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                  }`}
                >
                  Community ({communityPlugins.length})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sounds.playClick();
                    setActiveTab('yours');
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                    activeTab === 'yours'
                      ? 'bg-sky-600 text-white shadow'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                  }`}
                >
                  Your Plugins ({yourPlugins.length})
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  sounds.playClick();
                  reloadData(true);
                }}
                title="Refresh plugins"
                className="p-2 rounded-2xl backdrop-blur-xl bg-white/75 hover:bg-white dark:bg-white/10 dark:hover:bg-white/20 border border-white dark:border-white/20 text-slate-700 dark:text-slate-200 transition cursor-pointer shadow-sm"
              >
                <RotateCw className={`w-4 h-4 ${loadingCommunity ? 'animate-spin' : ''}`} />
              </button>

              <button
                type="button"
                onClick={() => openStudioWithPlugin(null)}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-500 hover:to-indigo-500 text-white font-bold text-xs shadow-md transition cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Open Plugin Studio</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => {
                sounds.playClick();
                setEditingPlugin(null);
                if (onNavigateToBrowse) onNavigateToBrowse();
                else setIsStudioMode(false);
              }}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-2xl backdrop-blur-xl bg-white/75 hover:bg-white dark:bg-white/10 dark:hover:bg-white/20 text-slate-800 dark:text-white text-xs font-bold border border-white dark:border-white/20 transition cursor-pointer shadow-sm"
            >
              <span>View Plugins</span>
            </button>
          )}
        </div>
      </header>

      <main
        className={`relative z-10 w-full mx-auto px-3 sm:px-5 pt-4 flex-1 ${
          isStudioMode ? 'max-w-[1440px]' : 'max-w-7xl'
        }`}
      >
        {isStudioMode ? (
          <PluginDesignStudio
            avatar={avatar}
            initialPlugin={editingPlugin}
            onSaved={() => reloadData(true)}
          />
        ) : (
          <div className="space-y-5">
            <div className="p-5 rounded-3xl backdrop-blur-2xl bg-white/55 dark:bg-white/[0.08] border border-white/85 dark:border-white/20 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-black text-slate-900 dark:text-white">
                  Advanced Codeable Plugins
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                  Build interactive items using Word Blocks, Design Studio shapes &amp; custom icons, and live Flag preview. {installedCount} plugin(s) currently installed.
                </p>
              </div>
              <button
                type="button"
                onClick={() => openStudioWithPlugin(null)}
                className="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-500 hover:to-indigo-500 text-white text-xs font-black flex items-center gap-1.5 shadow-md transition cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>New Plugin in Studio</span>
              </button>
            </div>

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
                    reloadData(true);
                  }}
                  className="px-3 py-1 rounded-xl backdrop-blur-md bg-white/75 hover:bg-white dark:bg-white/10 dark:hover:bg-white/20 border border-white/85 dark:border-white/20 text-slate-800 dark:text-white font-bold transition cursor-pointer shrink-0"
                >
                  Retry
                </button>
              </div>
            )}

            {loadingCommunity && displayedPlugins.length === 0 ? (
              <div className="p-12 text-center flex flex-col items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                <Loader2 className="w-5 h-5 animate-spin text-sky-600" />
                <span>Loading plugins...</span>
              </div>
            ) : displayedPlugins.length === 0 ? (
              <div className="p-10 rounded-3xl backdrop-blur-2xl bg-white/55 dark:bg-white/[0.08] border border-white/85 dark:border-white/20 text-center space-y-3 shadow-lg">
                <div className="text-sm font-black text-slate-900 dark:text-white">
                  {activeTab === 'yours'
                    ? 'No plugins in Your Plugins yet.'
                    : activeTab === 'community'
                      ? 'No community plugins published yet.'
                      : 'No plugins available yet.'}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 max-w-md mx-auto">
                  Open /Plugins/studio to snap custom Word Blocks, test live with the Green Flag, drag shapes &amp; custom icons in Design Studio, or generate one with Game.ai.
                </p>
                <button
                  type="button"
                  onClick={() => openStudioWithPlugin(null)}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-2xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-black cursor-pointer shadow-md"
                >
                  <Plus className="w-4 h-4" />
                  <span>Open /Plugins/studio</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {displayedPlugins.map((plg) => {
                  const isMine = yourPluginIds.has(plg.id);
                  const installed = isPluginInstalled(plg.id);
                  const enabled = isPluginEnabled(plg.id);
                  return (
                    <div
                      key={plg.id}
                      className="p-5 rounded-3xl backdrop-blur-2xl bg-white/60 dark:bg-white/[0.08] border border-white/85 dark:border-white/20 shadow-lg flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <h3 className="text-sm font-black text-slate-900 dark:text-white truncate">
                              {plg.title}
                            </h3>
                            <div className="text-[11px] text-slate-600 dark:text-slate-300 flex items-center flex-wrap gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  sounds.playClick();
                                  setSelectedProfile({
                                    id: plg.authorId || '',
                                    name: plg.authorName,
                                  });
                                }}
                                className="inline-flex items-center gap-1 hover:text-slate-950 dark:hover:text-white font-semibold cursor-pointer transition"
                                title={`View ${plg.authorName || 'creator'}'s profile`}
                              >
                                <User className="w-3 h-3" />
                                <span>By {plg.authorName}</span>
                              </button>
                              <span>· {plg.items.length} item(s)</span>
                              {!isMine ? <span>· {plg.installCount} installs</span> : null}
                            </div>
                          </div>
                          {installed && (
                            <button
                              type="button"
                              onClick={() => {
                                sounds.playClick();
                                togglePluginEnabled(plg.id);
                                reloadData(false);
                              }}
                              className={`px-2.5 py-1 rounded-xl text-[11px] font-black flex items-center gap-1 cursor-pointer border transition shrink-0 ${
                                enabled
                                  ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-800 dark:text-emerald-200'
                                  : 'bg-white/60 dark:bg-white/10 border-white/80 dark:border-white/20 text-slate-600 dark:text-slate-300'
                              }`}
                            >
                              <Power className="w-3 h-3" />
                              <span>{enabled ? 'Enabled' : 'Disabled'}</span>
                            </button>
                          )}
                        </div>

                        <p className="text-xs text-slate-700 dark:text-slate-300 line-clamp-2">
                          {plg.description}
                        </p>

                        <div className="flex flex-wrap gap-2">
                          {plg.items.map((item) => (
                            <div
                              key={item.id}
                              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl backdrop-blur-md bg-white/75 dark:bg-white/10 border border-white/85 dark:border-white/20 text-[11px] font-bold"
                            >
                              {item.imageDataUrl && (
                                <img
                                  src={item.imageDataUrl}
                                  alt={item.name}
                                  className="w-5 h-5 object-contain"
                                />
                              )}
                              <span>{item.name}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {isMine ? (
                        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-white/60 dark:border-white/15">
                          <button
                            type="button"
                            onClick={() => openStudioWithPlugin(plg)}
                            className="flex-1 py-2 px-3 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>Edit in Studio</span>
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              sounds.playClick();
                              await publishCommunityPlugin(plg);
                              reloadData(true);
                            }}
                            className="py-2 px-3 rounded-xl backdrop-blur-md bg-white/75 hover:bg-white dark:bg-white/10 dark:hover:bg-white/20 border border-white/85 dark:border-white/20 text-xs font-bold flex items-center gap-1 cursor-pointer"
                            title="Publish to Community"
                          >
                            <Globe className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-300" />
                            <span>Publish</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              sounds.playErase();
                              deleteLocalPlugin(plg.id);
                              reloadData(false);
                            }}
                            className="p-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-700 dark:text-rose-200 cursor-pointer"
                            title="Delete plugin"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 pt-2 border-t border-white/60 dark:border-white/15">
                          <button
                            type="button"
                            onClick={() => {
                              sounds.playClick();
                              if (installed) uninstallPlugin(plg.id);
                              else installPlugin(plg);
                              reloadData(false);
                            }}
                            className={`flex-1 py-2 px-3 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer transition ${
                              installed
                                ? 'bg-emerald-500/20 border border-emerald-400/50 text-emerald-800 dark:text-emerald-200'
                                : 'bg-sky-600 hover:bg-sky-500 text-white'
                            }`}
                          >
                            {installed ? (
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            ) : (
                              <Download className="w-3.5 h-3.5" />
                            )}
                            <span>{installed ? 'Installed' : 'Install'}</span>
                          </button>
                          {installed && (
                            <button
                              type="button"
                              onClick={() => {
                                sounds.playClick();
                                togglePluginEnabled(plg.id);
                                reloadData(false);
                              }}
                              className="py-2 px-3 rounded-xl backdrop-blur-md bg-white/75 dark:bg-white/10 border border-white/80 dark:border-white/20 text-xs font-bold cursor-pointer"
                            >
                              {enabled ? 'Disable' : 'Enable'}
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </main>

      {selectedProfile && (
        <ProfileModal
          targetProfileId={selectedProfile.id}
          targetAuthorName={selectedProfile.name}
          currentAvatar={avatar}
          onUpdateAvatar={onUpdateAvatar}
          onClose={() => setSelectedProfile(null)}
          onPlayMap={
            onPlayMap
              ? (m) => {
                  setSelectedProfile(null);
                  onPlayMap(m);
                }
              : undefined
          }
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
    </div>
  );
};

