import React, { useState, useEffect, useRef } from 'react';
import {
  Package,
  Plus,
  ArrowLeft,
  Trash2,
  Palette,
  Box,
  Sparkles,
  Loader2,
  Image as ImageIcon,
  CheckCircle2,
  Sliders,
  User,
} from 'lucide-react';
import {
  PublishedAddon,
  CustomAddonElement,
  CustomAddonHat,
  CustomAddonColor,
  CustomTheme,
  AvatarConfig,
  GameMap,
  GameWorld,
} from '../types';
import {
  fetchCommunityAddons,
  publishCommunityAddon,
  getInstalledAddons,
  installAddon,
  uninstallAddon,
  isAddonInstalled,
  isAddonEnabled,
  toggleAddonEnabled,
  getOfficialAddonMeta,
} from '../services/addonService';
import { ElementThumbnail } from './ElementThumbnail';
import { ThemeEditorModal } from './ThemeEditorModal';
import { ProfileModal } from './ProfileModal';
import { sounds } from '../services/sound';
import { incrementProfileStat } from '../services/profileService';
import { getMyCreatorId } from '../services/mapStorage';

interface AddonViewProps {
  avatar: AvatarConfig;
  initialStudioMode?: boolean;
  onUpdateAvatar?: (updated: AvatarConfig) => void;
  onPlayMap?: (map: GameMap) => void;
  onPlayWorld?: (world: GameWorld) => void;
  onBack: () => void;
  onNavigateToStudio?: () => void;
  onNavigateToBrowse?: () => void;
}

export const AddonView: React.FC<AddonViewProps> = ({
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
  const [activeTab, setActiveTab] = useState<'browse' | 'installed'>('browse');
  const [selectedProfile, setSelectedProfile] = useState<{ id: string; name?: string } | null>(null);

  useEffect(() => {
    setIsStudioMode(initialStudioMode);
  }, [initialStudioMode]);

  const [communityAddons, setCommunityAddons] = useState<PublishedAddon[]>([]);
  const [loadingCommunity, setLoadingCommunity] = useState(true);
  const [installedList, setInstalledList] = useState<PublishedAddon[]>([]);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [authorName, setAuthorName] = useState(avatar.name || 'Creator');

  const [elements, setElements] = useState<CustomAddonElement[]>([]);
  const [elemName, setElemName] = useState('');
  const [elemDesc, setElemDesc] = useState('');
  const [elemBehavior, setElemBehavior] = useState<
    'solid' | 'hazard' | 'spring' | 'decor' | 'coin'
  >('solid');
  const [elemImg, setElemImg] = useState<string>('');

  const [hats, setHats] = useState<CustomAddonHat[]>([]);
  const [hatName, setHatName] = useState('');
  const [hatImg, setHatImg] = useState<string>('');

  const [colors, setColors] = useState<CustomAddonColor[]>([]);
  const [colorName, setColorName] = useState('');
  const [colorHex, setColorHex] = useState('#38bdf8');

  const [themes, setThemes] = useState<CustomTheme[]>([]);
  const [editingThemeIndex, setEditingThemeIndex] = useState<number | null>(null);
  const [showThemeEditor, setShowThemeEditor] = useState(false);

  const [isPublishing, setIsPublishing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fileInputElemRef = useRef<HTMLInputElement | null>(null);
  const fileInputHatRef = useRef<HTMLInputElement | null>(null);

  const reloadData = () => {
    setInstalledList(getInstalledAddons());
    setLoadingCommunity(true);
    fetchCommunityAddons()
      .then((list) => {
        setCommunityAddons(list);
      })
      .finally(() => setLoadingCommunity(false));
  };

  useEffect(() => {
    reloadData();
  }, []);

  const handleToggleInstall = (addon: PublishedAddon) => {
    sounds.playClick();
    if (isAddonInstalled(addon.id)) {
      uninstallAddon(addon.id);
    } else {
      installAddon(addon);
    }
    reloadData();
  };

  const handleToggleActive = (addonId: string) => {
    sounds.playClick();
    toggleAddonEnabled(addonId);
    reloadData();
  };

  const handleImageUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    type: 'elem' | 'hat'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 800 * 1024) {
      setErrorMessage('Image size must be under 800KB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      if (type === 'elem') {
        setElemImg(result);
      } else {
        setHatImg(result);
      }
      setErrorMessage(null);
    };
    reader.readAsDataURL(file);
  };

  const handleAddElement = () => {
    if (!elemName.trim()) {
      setErrorMessage('Please enter a name for the block.');
      return;
    }

    sounds.playPlace();
    const finalImage =
      elemImg || generateDefaultIcon(elemBehavior, elemName.trim());

    const newElement: CustomAddonElement = {
      id: `elem_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      name: elemName.trim(),
      desc: elemDesc.trim() || undefined,
      imageDataUrl: finalImage,
      behavior: elemBehavior,
      defaultW: 40,
      defaultH: 40,
    };

    setElements([...elements, newElement]);
    setElemName('');
    setElemDesc('');
    setElemImg('');
    setErrorMessage(null);
  };

  const handleRemoveElement = (id: string) => {
    sounds.playErase();
    setElements(elements.filter((e) => e.id !== id));
  };

  const handleAddHat = () => {
    if (!hatName.trim()) {
      setErrorMessage('Please enter a name for the hat.');
      return;
    }

    sounds.playPlace();
    const finalImage = hatImg || generateDefaultHatIcon(hatName.trim());

    const newHat: CustomAddonHat = {
      id: `hat_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      name: hatName.trim(),
      imageDataUrl: finalImage,
    };

    setHats([...hats, newHat]);
    setHatName('');
    setHatImg('');
    setErrorMessage(null);
  };

  const handleRemoveHat = (id: string) => {
    sounds.playErase();
    setHats(hats.filter((h) => h.id !== id));
  };

  const handleAddColor = () => {
    if (!colorName.trim()) {
      setErrorMessage('Please enter a color name.');
      return;
    }

    sounds.playPlace();
    const newColor: CustomAddonColor = {
      id: `col_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      name: colorName.trim(),
      hex: colorHex,
    };

    setColors([...colors, newColor]);
    setColorName('');
    setErrorMessage(null);
  };

  const handleRemoveColor = (id: string) => {
    sounds.playErase();
    setColors(colors.filter((c) => c.id !== id));
  };

  const handleSaveTheme = (savedTheme: CustomTheme) => {
    if (editingThemeIndex !== null && editingThemeIndex >= 0 && editingThemeIndex < themes.length) {
      const next = [...themes];
      next[editingThemeIndex] = savedTheme;
      setThemes(next);
    } else {
      setThemes([...themes, savedTheme]);
    }
    setShowThemeEditor(false);
    setEditingThemeIndex(null);
    setErrorMessage(null);
  };

  const handleRemoveTheme = (index: number) => {
    sounds.playErase();
    setThemes(themes.filter((_, i) => i !== index));
  };

  const handlePublishAddon = async () => {
    if (!title.trim()) {
      setErrorMessage('Please give your add-on package a title.');
      return;
    }

    if (elements.length === 0 && hats.length === 0 && colors.length === 0 && themes.length === 0) {
      setErrorMessage(
        'Please add at least 1 custom block, hat, color, or theme before publishing.'
      );
      return;
    }

    setIsPublishing(true);
    setErrorMessage(null);
    setStatusMessage('Compiling and publishing add-on to community...');
    sounds.playClick();

    const addonPayload: PublishedAddon = {
      id: `addon_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      title: title.trim(),
      description: description.trim(),
      authorName: authorName.trim() || 'Anonymous',
      authorId: getMyCreatorId(),
      elements,
      hats,
      colors,
      themes,
      installCount: 1,
      likesCount: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    try {
      await publishCommunityAddon(addonPayload);
      setIsPublishing(false);
      sounds.playVictory();
      setStatusMessage('Add-on published successfully! Installed and ready to use.');
      installAddon(addonPayload);
      incrementProfileStat('addonsCreated');

      setTimeout(() => {
        setTitle('');
        setDescription('');
        setElements([]);
        setHats([]);
        setColors([]);
        setThemes([]);
        setStatusMessage(null);
        if (onNavigateToBrowse) {
          onNavigateToBrowse();
        } else {
          setIsStudioMode(false);
          setActiveTab('browse');
        }
        reloadData();
      }, 1500);
    } catch (err) {
      setIsPublishing(false);
      setErrorMessage(err instanceof Error ? err.message : 'Failed to publish add-on.');
      setStatusMessage(null);
    }
  };

  return (
    <div className="relative w-full h-full min-h-screen overflow-y-auto bg-gradient-to-br from-sky-200 via-indigo-100 to-rose-100 dark:from-slate-900 dark:via-indigo-950 dark:to-purple-950 text-slate-900 dark:text-slate-100 flex flex-col pb-24">
      {/* Ambient Orbs */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-cyan-300/50 dark:bg-cyan-500/20 blur-3xl" />
        <div className="absolute top-1/3 -right-24 w-[28rem] h-[28rem] rounded-full bg-violet-300/45 dark:bg-violet-500/25 blur-3xl" />
        <div className="absolute -bottom-24 left-1/3 w-96 h-96 rounded-full bg-amber-200/55 dark:bg-fuchsia-500/20 blur-3xl" />
      </div>

      {/* Top Sticky Frosted Header */}
      <header className="border-b border-white/80 dark:border-white/15 bg-white/55 dark:bg-white/[0.08] backdrop-blur-2xl px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 sticky top-0 z-30 shadow-sm">
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              sounds.playClick();
              if (isStudioMode) {
                if (onNavigateToBrowse) onNavigateToBrowse();
                else setIsStudioMode(false);
              } else {
                onBack();
              }
            }}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-white/75 hover:bg-white dark:bg-white/10 dark:hover:bg-white/20 text-slate-800 dark:text-white text-xs font-bold border border-white dark:border-white/20 transition cursor-pointer shadow-sm"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{isStudioMode ? 'Back to Add-ons' : 'Home'}</span>
          </button>
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-2xl bg-white/75 dark:bg-white/10 border border-white dark:border-white/20 shadow-sm">
              <Package className="w-5 h-5 text-fuchsia-600 dark:text-fuchsia-300" />
            </div>
            <h1 className="text-base sm:text-lg font-black tracking-tight text-slate-900 dark:text-white">
              {isStudioMode ? 'Add-on Studio' : 'Community Add-ons'}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {!isStudioMode ? (
            <>
              <div className="flex items-center gap-1 p-1 rounded-2xl backdrop-blur-xl bg-white/60 dark:bg-white/10 border border-white dark:border-white/20 shadow-sm">
                <button
                  onClick={() => {
                    sounds.playClick();
                    setActiveTab('browse');
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                    activeTab === 'browse'
                      ? 'bg-fuchsia-600 text-white shadow'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                  }`}
                >
                  Browse Packs
                </button>
                <button
                  onClick={() => {
                    sounds.playClick();
                    setActiveTab('installed');
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                    activeTab === 'installed'
                      ? 'bg-fuchsia-600 text-white shadow'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                  }`}
                >
                  Installed ({installedList.length})
                </button>
              </div>

              <button
                onClick={() => {
                  sounds.playClick();
                  if (onNavigateToStudio) onNavigateToStudio();
                  else setIsStudioMode(true);
                }}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-gradient-to-r from-fuchsia-600 to-indigo-600 hover:from-fuchsia-500 hover:to-indigo-500 text-white font-bold text-xs shadow-md transition cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Open Add-on Studio</span>
              </button>
            </>
          ) : (
            <button
              onClick={() => {
                sounds.playClick();
                if (onNavigateToBrowse) onNavigateToBrowse();
                else setIsStudioMode(false);
              }}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-white/75 hover:bg-white dark:bg-white/10 dark:hover:bg-white/20 text-slate-800 dark:text-white text-xs font-bold border border-white dark:border-white/20 transition cursor-pointer shadow-sm"
            >
              <span>View All Add-ons</span>
            </button>
          )}
        </div>
      </header>

      <main className="relative z-10 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-6 flex-1">
        {isStudioMode ? (
          <div className="space-y-6">
            <div className="p-6 rounded-3xl backdrop-blur-2xl bg-white/60 dark:bg-white/[0.08] border border-white/85 dark:border-white/20 shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-black text-slate-900 dark:text-white">
                  Create Custom Add-on Package
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 max-w-xl">
                  Build custom terrain blocks, deadly hazards, bouncy springs,
                  custom wearable hats, and avatar color palettes. Once
                  published, anyone can play maps using your custom blocks.
                </p>
              </div>
              <button
                onClick={handlePublishAddon}
                disabled={isPublishing}
                className="px-6 py-3 rounded-2xl bg-gradient-to-r from-fuchsia-600 to-indigo-600 hover:from-fuchsia-500 hover:to-indigo-500 text-white font-black text-sm shadow-lg transition transform active:scale-95 cursor-pointer flex items-center gap-2 shrink-0 disabled:opacity-50"
              >
                {isPublishing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Publishing...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Publish Add-on</span>
                  </>
                )}
              </button>
            </div>

            {errorMessage && (
              <div className="p-4 rounded-2xl bg-rose-500/15 border border-rose-400/50 text-rose-800 dark:text-rose-200 text-xs font-bold">
                {errorMessage}
              </div>
            )}
            {statusMessage && (
              <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-400/50 text-emerald-900 dark:text-emerald-200 text-xs font-bold">
                {statusMessage}
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-6">
                {/* 1. Package Details */}
                <div className="p-6 rounded-3xl backdrop-blur-2xl bg-white/60 dark:bg-white/[0.08] border border-white/85 dark:border-white/20 shadow-xl space-y-4">
                  <div className="flex items-center gap-2 text-fuchsia-600 dark:text-fuchsia-300">
                    <Sliders className="w-4 h-4" />
                    <h3 className="text-sm font-black uppercase tracking-wider text-slate-900 dark:text-white">
                      1. Package Details
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                        Add-on Title *
                      </label>
                      <input
                        type="text"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="e.g. Neon City Pack"
                        className="w-full px-4 py-2.5 rounded-xl bg-white/85 dark:bg-slate-900/60 border border-slate-200 dark:border-white/20 text-slate-900 dark:text-white placeholder-slate-400 text-xs focus:outline-none focus:border-fuchsia-500 transition"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                        Creator Name
                      </label>
                      <input
                        type="text"
                        value={authorName}
                        onChange={(e) => setAuthorName(e.target.value)}
                        placeholder="Your display name"
                        className="w-full px-4 py-2.5 rounded-xl bg-white/85 dark:bg-slate-900/60 border border-slate-200 dark:border-white/20 text-slate-900 dark:text-white placeholder-slate-400 text-xs focus:outline-none focus:border-fuchsia-500 transition"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                      Description
                    </label>
                    <textarea
                      rows={2}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Tell creators what blocks and hats are included..."
                      className="w-full px-4 py-2.5 rounded-xl bg-white/85 dark:bg-slate-900/60 border border-slate-200 dark:border-white/20 text-slate-900 dark:text-white placeholder-slate-400 text-xs focus:outline-none focus:border-fuchsia-500 transition resize-none"
                    />
                  </div>
                </div>

                {/* 2. Custom Map Blocks */}
                <div className="p-6 rounded-3xl backdrop-blur-2xl bg-white/60 dark:bg-white/[0.08] border border-white/85 dark:border-white/20 shadow-xl space-y-4">
                  <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-300">
                    <Box className="w-4 h-4" />
                    <h3 className="text-sm font-black uppercase tracking-wider text-slate-900 dark:text-white">
                      2. Custom Map Blocks ({elements.length})
                    </h3>
                  </div>

                  <div className="p-4 rounded-2xl bg-white/75 dark:bg-white/[0.08] border border-white dark:border-white/15 space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                          Block Name
                        </label>
                        <input
                          type="text"
                          value={elemName}
                          onChange={(e) => setElemName(e.target.value)}
                          placeholder="e.g. Neon Brick"
                          className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-white/20 text-slate-900 dark:text-white placeholder-slate-400 text-xs focus:outline-none focus:border-indigo-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                          Block Behavior
                        </label>
                        <select
                          value={elemBehavior}
                          onChange={(e) => setElemBehavior(e.target.value as any)}
                          className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900/75 border border-slate-200 dark:border-white/20 text-slate-900 dark:text-white text-xs focus:outline-none focus:border-indigo-500"
                        >
                          <option value="solid">Solid Terrain (Walkable)</option>
                          <option value="hazard">Deadly Hazard (Spike/Trap)</option>
                          <option value="spring">Bouncy Spring (High Jump)</option>
                          <option value="coin">Collectible Item (Coin)</option>
                          <option value="decor">Pass-through Decor</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                        Block Texture / Icon (Optional Upload or Auto-Generated)
                      </label>
                      <div className="flex items-center gap-3">
                        <input
                          type="file"
                          accept="image/*"
                          ref={fileInputElemRef}
                          onChange={(e) => handleImageUpload(e, 'elem')}
                          className="hidden"
                        />
                        <button
                          type="button"
                          onClick={() => fileInputElemRef.current?.click()}
                          className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 dark:bg-white/10 dark:hover:bg-white/20 border border-slate-200 dark:border-white/20 text-xs font-bold text-slate-800 dark:text-white transition cursor-pointer flex items-center gap-1.5 shadow-sm"
                        >
                          <ImageIcon className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-300" />
                          <span>{elemImg ? 'Replace Image' : 'Upload PNG/SVG'}</span>
                        </button>
                        {elemImg && (
                          <div className="flex items-center gap-2">
                            <img
                              src={elemImg}
                              alt="preview"
                              className="w-8 h-8 rounded-lg object-contain bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/20 p-0.5"
                            />
                            <button
                              type="button"
                              onClick={() => setElemImg('')}
                              className="text-xs text-rose-600 dark:text-rose-300 hover:text-rose-700 font-semibold cursor-pointer"
                            >
                              Clear
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleAddElement}
                      className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1.5 shadow-sm"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Block to Package</span>
                    </button>
                  </div>

                  {elements.length > 0 && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-2">
                      {elements.map((el) => (
                        <div
                          key={el.id}
                          className="p-3 rounded-2xl bg-white/80 dark:bg-white/10 border border-white dark:border-white/15 flex items-center justify-between shadow-sm"
                        >
                          <div className="flex items-center gap-2">
                            <ElementThumbnail
                              type={el.behavior}
                              customImg={el.imageDataUrl}
                              size={32}
                            />
                            <div>
                              <div className="text-xs font-bold text-slate-900 dark:text-white truncate max-w-[90px]">
                                {el.name}
                              </div>
                              <div className="text-[10px] text-slate-500 dark:text-slate-400 capitalize">
                                {el.behavior}
                              </div>
                            </div>
                          </div>
                          <button
                            onClick={() => handleRemoveElement(el.id)}
                            className="p-1 rounded-lg hover:bg-rose-500/15 text-slate-500 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-300 transition cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* 3. Custom Avatar Hats */}
                <div className="p-6 rounded-3xl backdrop-blur-2xl bg-white/60 dark:bg-white/[0.08] border border-white/85 dark:border-white/20 shadow-xl space-y-4">
                  <div className="flex items-center gap-2 text-amber-600 dark:text-amber-300">
                    <Sparkles className="w-4 h-4" />
                    <h3 className="text-sm font-black uppercase tracking-wider text-slate-900 dark:text-white">
                      3. Custom Avatar Hats ({hats.length})
                    </h3>
                  </div>

                  <div className="p-4 rounded-2xl bg-white/75 dark:bg-white/10 border border-white dark:border-white/15 space-y-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                        Hat Name
                      </label>
                      <input
                        type="text"
                        value={hatName}
                        onChange={(e) => setHatName(e.target.value)}
                        placeholder="e.g. Wizard Hat"
                        className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-white/20 text-slate-900 dark:text-white placeholder-slate-400 text-xs focus:outline-none focus:border-amber-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                        Hat Image (PNG / SVG with transparency)
                      </label>
                      <div className="flex items-center gap-3">
                        <input
                          type="file"
                          accept="image/*"
                          ref={fileInputHatRef}
                          onChange={(e) => handleImageUpload(e, 'hat')}
                          className="hidden"
                        />
                        <button
                          type="button"
                          onClick={() => fileInputHatRef.current?.click()}
                          className="px-3.5 py-2 rounded-xl bg-white dark:bg-white/10 hover:bg-slate-50 dark:hover:bg-white/20 border border-slate-200 dark:border-white/20 text-xs font-bold text-slate-800 dark:text-slate-100 transition cursor-pointer flex items-center gap-1.5 shadow-sm"
                        >
                          <ImageIcon className="w-3.5 h-3.5 text-amber-600 dark:text-amber-300" />
                          <span>{hatImg ? 'Replace Hat Image' : 'Upload Hat Image'}</span>
                        </button>
                        {hatImg && (
                          <div className="flex items-center gap-2">
                            <img
                              src={hatImg}
                              alt="preview"
                              className="w-8 h-8 rounded-lg object-contain bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-white/20 p-0.5"
                            />
                            <button
                              type="button"
                              onClick={() => setHatImg('')}
                              className="text-xs text-rose-600 dark:text-rose-300 hover:text-rose-700 dark:hover:text-rose-200 font-semibold cursor-pointer"
                            >
                              Clear
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleAddHat}
                      className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-white text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1.5 shadow-sm"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Hat to Package</span>
                    </button>
                  </div>

                  {hats.length > 0 && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-2">
                      {hats.map((h) => (
                        <div
                          key={h.id}
                          className="p-3 rounded-2xl bg-white/80 dark:bg-white/10 border border-white dark:border-white/15 flex items-center justify-between shadow-sm"
                        >
                          <div className="flex items-center gap-2">
                            <img
                              src={h.imageDataUrl}
                              alt={h.name}
                              className="w-7 h-7 object-contain rounded bg-slate-100 dark:bg-slate-900/60"
                            />
                            <span className="text-xs font-bold text-slate-900 dark:text-white truncate max-w-[90px]">
                              {h.name}
                            </span>
                          </div>
                          <button
                            onClick={() => handleRemoveHat(h.id)}
                            className="p-1 rounded-lg hover:bg-rose-500/15 text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-300 transition cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* 4. Custom Avatar Colors */}
                <div className="p-6 rounded-3xl backdrop-blur-2xl bg-white/60 dark:bg-white/[0.08] border border-white/85 dark:border-white/20 shadow-xl space-y-4">
                  <div className="flex items-center gap-2 text-sky-600 dark:text-sky-300">
                    <Palette className="w-4 h-4" />
                    <h3 className="text-sm font-black uppercase tracking-wider text-slate-900 dark:text-white">
                      4. Custom Colors ({colors.length})
                    </h3>
                  </div>

                  <div className="p-4 rounded-2xl bg-white/75 dark:bg-white/10 border border-white dark:border-white/15 flex items-center gap-3">
                    <input
                      type="color"
                      value={colorHex}
                      onChange={(e) => setColorHex(e.target.value)}
                      className="w-10 h-10 rounded-xl bg-transparent border-0 cursor-pointer"
                    />
                    <input
                      type="text"
                      value={colorName}
                      onChange={(e) => setColorName(e.target.value)}
                      placeholder="Color Name (e.g. Midnight Blue)"
                      className="flex-1 px-3 py-2 rounded-xl bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-white/20 text-slate-900 dark:text-white placeholder-slate-400 text-xs focus:outline-none focus:border-sky-500"
                    />
                    <button
                      type="button"
                      onClick={handleAddColor}
                      className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold transition cursor-pointer"
                    >
                      Add Color
                    </button>
                  </div>

                  {colors.length > 0 && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-2">
                      {colors.map((c) => (
                        <div
                          key={c.id}
                          className="p-3 rounded-2xl bg-white/80 dark:bg-white/10 border border-white dark:border-white/15 flex items-center justify-between shadow-sm"
                        >
                          <div className="flex items-center gap-2">
                            <div
                              className="w-5 h-5 rounded-md border border-slate-300 dark:border-white/25"
                              style={{ backgroundColor: c.hex }}
                            />
                            <span className="text-xs font-bold text-slate-900 dark:text-white truncate max-w-[90px]">
                              {c.name}
                            </span>
                          </div>
                          <button
                            onClick={() => handleRemoveColor(c.id)}
                            className="p-1 rounded-lg hover:bg-rose-500/15 text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-300 transition cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* 5. Custom Map Themes */}
                <div className="p-6 rounded-3xl backdrop-blur-2xl bg-white/60 dark:bg-white/[0.08] border border-white/85 dark:border-white/20 shadow-xl space-y-4">
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <div className="flex items-center gap-2 text-fuchsia-600 dark:text-fuchsia-300">
                      <Sparkles className="w-4 h-4" />
                      <h3 className="text-sm font-black uppercase tracking-wider text-slate-900 dark:text-white">
                        5. Custom Level Themes ({themes.length})
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        sounds.playClick();
                        setEditingThemeIndex(null);
                        setShowThemeEditor(true);
                      }}
                      className="px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-fuchsia-600 hover:from-indigo-500 hover:to-fuchsia-500 text-white text-xs font-black flex items-center gap-1.5 shadow-md transition cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Custom Theme</span>
                    </button>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    Open the interactive Theme Editor to preview a basic map and customize cloud colors, falling particles, sky gradients, and terrain colors.
                  </p>

                  {themes.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                      {themes.map((th, idx) => (
                        <div
                          key={`${th.name}-${idx}`}
                          onClick={() => {
                            sounds.playClick();
                            setEditingThemeIndex(idx);
                            setShowThemeEditor(true);
                          }}
                          className="p-3.5 rounded-2xl bg-white/80 dark:bg-white/10 border border-white dark:border-white/15 flex items-center justify-between gap-2 shadow-sm cursor-pointer hover:border-fuchsia-400 transition"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div
                              className="w-8 h-8 rounded-xl border border-slate-300 dark:border-white/25 shrink-0"
                              style={{
                                background: `linear-gradient(180deg, ${th.skyTop}, ${th.skyMid}, ${th.grassTopColor})`,
                              }}
                            />
                            <div className="min-w-0">
                              <div className="text-xs font-black text-slate-900 dark:text-white truncate">
                                {th.name}
                              </div>
                              <div className="text-[10px] text-slate-500 dark:text-slate-400 capitalize truncate">
                                {th.particleType === 'none' ? 'No effects' : th.particleType} · Click to edit
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRemoveTheme(idx);
                            }}
                            className="p-1.5 rounded-lg hover:bg-rose-500/15 text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-300 transition cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Right Column: Manifest */}
              <div className="space-y-6">
                <div className="p-6 rounded-3xl backdrop-blur-2xl bg-white/65 dark:bg-white/[0.08] border border-white/85 dark:border-white/20 shadow-xl sticky top-24 space-y-4">
                  <div className="flex items-center gap-2 text-fuchsia-600 dark:text-fuchsia-300">
                    <Package className="w-4 h-4" />
                    <h3 className="text-sm font-black text-slate-900 dark:text-white">Package Manifest</h3>
                  </div>

                  <div className="p-4 rounded-2xl bg-white/80 dark:bg-white/10 border border-white dark:border-white/15 space-y-2">
                    <div className="text-sm font-black text-slate-900 dark:text-white">
                      {title.trim() || 'Untitled Package'}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      By {authorName.trim() || 'Anonymous'}
                    </div>
                    <div className="text-xs text-slate-600 dark:text-slate-300 pt-1 border-t border-slate-200/70 dark:border-white/10">
                      {description.trim() || 'No description provided.'}
                    </div>
                  </div>

                  <div className="space-y-2 text-xs">
                    <div className="flex items-center justify-between py-1.5 border-b border-slate-200/70 dark:border-white/10">
                      <span className="text-slate-600 dark:text-slate-300">Custom Blocks</span>
                      <span className="font-bold text-slate-900 dark:text-white">{elements.length}</span>
                    </div>
                    <div className="flex items-center justify-between py-1.5 border-b border-slate-200/70 dark:border-white/10">
                      <span className="text-slate-600 dark:text-slate-300">Custom Hats</span>
                      <span className="font-bold text-slate-900 dark:text-white">{hats.length}</span>
                    </div>
                    <div className="flex items-center justify-between py-1.5 border-b border-slate-200/70 dark:border-white/10">
                      <span className="text-slate-600 dark:text-slate-300">Custom Colors</span>
                      <span className="font-bold text-slate-900 dark:text-white">{colors.length}</span>
                    </div>
                    <div className="flex items-center justify-between py-1.5 border-b border-slate-200/70 dark:border-white/10">
                      <span className="text-slate-600 dark:text-slate-300">Custom Themes</span>
                      <span className="font-bold text-slate-900 dark:text-white">{themes.length}</span>
                    </div>
                  </div>

                  <button
                    onClick={handlePublishAddon}
                    disabled={isPublishing}
                    className="w-full py-3 rounded-2xl bg-gradient-to-r from-fuchsia-600 to-indigo-600 hover:from-fuchsia-500 hover:to-indigo-500 text-white font-black text-xs shadow-lg transition cursor-pointer flex items-center justify-center gap-2"
                  >
                    {isPublishing ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Publishing to Cloud...</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Publish & Install Package</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div>
            {activeTab === 'browse' && (
              <div className="space-y-4">
                <div>
                  <h2 className="text-xl font-black text-slate-900 dark:text-white">Community Add-ons</h2>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    Discover custom block packs, cosmetic items, and seasonal themes
                  </p>
                </div>

                {loadingCommunity ? (
                  <div className="py-20 flex flex-col items-center justify-center gap-3 text-slate-600 dark:text-slate-300 text-xs">
                    <Loader2 className="w-6 h-6 animate-spin text-fuchsia-600 dark:text-fuchsia-400" />
                    <span>Loading add-ons...</span>
                  </div>
                ) : communityAddons.length === 0 ? (
                  <div className="py-20 text-center text-slate-600 dark:text-slate-300 text-xs rounded-3xl backdrop-blur-2xl bg-white/60 dark:bg-white/[0.08] border border-white dark:border-white/20 p-8 shadow-xl">
                    No community add-ons published yet. Be the first to publish one using Add-on Studio!
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {communityAddons.map((addon) => {
                      const installed = isAddonInstalled(addon.id);
                      const officialMeta = getOfficialAddonMeta(addon.id);
                      return (
                        <div
                          key={addon.id}
                          className={`p-5 rounded-3xl backdrop-blur-2xl bg-white/60 dark:bg-white/[0.08] hover:bg-white/80 dark:hover:bg-white/[0.14] shadow-lg transition flex flex-col justify-between gap-4 ${
                            officialMeta.isOfficial
                              ? officialMeta.cardOutlineClass
                              : 'border border-white/85 dark:border-white/20 hover:border-fuchsia-300 dark:hover:border-fuchsia-400/50'
                          }`}
                        >
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2 flex-wrap">
                                  <span>{addon.title}</span>
                                  {addon.isAiGenerated && (
                                    <span className="px-2 py-0.5 rounded-full bg-violet-500/15 border border-violet-400/40 text-violet-700 dark:text-violet-300 text-[10px] font-black tracking-wider uppercase flex items-center gap-1">
                                      <Sparkles className="w-2.5 h-2.5" />
                                      AI
                                    </span>
                                  )}
                                  {officialMeta.isOfficial && (
                                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${officialMeta.badgeClass}`}>
                                      {officialMeta.label}
                                    </span>
                                  )}
                                </h3>
                                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                  {officialMeta.isOfficial ? (
                                    <span>By {addon.authorName}</span>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        sounds.playClick();
                                        setSelectedProfile({
                                          id: addon.authorId || '',
                                          name: addon.authorName,
                                        });
                                      }}
                                      className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white font-semibold transition cursor-pointer"
                                      title={`View ${addon.authorName}'s profile`}
                                    >
                                      <User className="w-3 h-3" />
                                      <span>By {addon.authorName}</span>
                                    </button>
                                  )}
                                </div>
                              </div>

                              <button
                                onClick={() => handleToggleInstall(addon)}
                                className={`px-3.5 py-1.5 rounded-xl font-bold text-xs transition cursor-pointer border ${
                                  installed
                                    ? 'bg-white/85 dark:bg-white/10 hover:bg-rose-500/15 text-slate-700 dark:text-slate-200 hover:text-rose-700 dark:hover:text-rose-300 border-slate-200 dark:border-white/20 hover:border-rose-300 dark:hover:border-rose-400/50'
                                    : 'bg-fuchsia-600 hover:bg-fuchsia-500 text-white border-fuchsia-600 shadow-sm'
                                }`}
                              >
                                {installed ? 'Installed' : 'Install'}
                              </button>
                            </div>

                            <p className="text-xs text-slate-700 dark:text-slate-200 mt-2.5 leading-relaxed">
                              {addon.description || 'Custom expansion pack for LevelCraft.'}
                            </p>
                          </div>

                          <div className="pt-3 border-t border-slate-200/70 dark:border-white/10 flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-300">
                            <div>
                              {addon.elements?.length || 0} blocks · {addon.hats?.length || 0} hats · {addon.colors?.length || 0} colors{addon.themes && addon.themes.length > 0 ? ` · ${addon.themes.length} theme${addon.themes.length > 1 ? 's' : ''}` : ''}
                            </div>
                            <div className="font-mono">{addon.installCount || 0} installs</div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'installed' && (
              <div className="space-y-4">
                <div>
                  <h2 className="text-xl font-black text-slate-900 dark:text-white">Installed Add-ons</h2>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    Enable or disable content in your level editor and wardrobe
                  </p>
                </div>

                {installedList.length === 0 ? (
                  <div className="py-20 text-center text-slate-600 dark:text-slate-300 text-xs rounded-3xl backdrop-blur-2xl bg-white/60 dark:bg-white/[0.08] border border-white dark:border-white/20 p-8 shadow-xl">
                    No add-ons installed. Browse community packs to install additions!
                  </div>
                ) : (
                  <div className="space-y-3">
                    {installedList.map((addon) => {
                      const enabled = isAddonEnabled(addon.id);
                      const officialMeta = getOfficialAddonMeta(addon.id);
                      return (
                        <div
                          key={addon.id}
                          className={`p-5 rounded-3xl backdrop-blur-2xl bg-white/65 dark:bg-white/[0.08] flex items-center justify-between shadow-lg ${
                            officialMeta.isOfficial
                              ? officialMeta.cardOutlineClass
                              : 'border border-white/85 dark:border-white/20'
                          }`}
                        >
                          <div className="flex items-center gap-3.5">
                            <div
                              className={`p-3 rounded-2xl border ${
                                enabled
                                  ? 'bg-fuchsia-500/15 border-fuchsia-300 dark:border-fuchsia-400/40 text-fuchsia-700 dark:text-fuchsia-300'
                                  : 'bg-slate-100 dark:bg-white/10 border-slate-200 dark:border-white/15 text-slate-400 dark:text-slate-500'
                              }`}
                            >
                              <Package className="w-5 h-5" />
                            </div>
                            <div>
                              <div className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2 flex-wrap">
                                <span>{addon.title}</span>
                                {addon.isAiGenerated && (
                                  <span className="px-2 py-0.5 rounded-full bg-violet-500/15 border border-violet-400/40 text-violet-700 dark:text-violet-300 text-[10px] font-black tracking-wider uppercase flex items-center gap-1">
                                    <Sparkles className="w-2.5 h-2.5" />
                                    AI
                                  </span>
                                )}
                                {officialMeta.isOfficial && (
                                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${officialMeta.badgeClass}`}>
                                    {officialMeta.label}
                                  </span>
                                )}
                                {officialMeta.isOfficial ? (
                                  <span className="text-xs text-slate-500 dark:text-slate-400 font-normal">
                                    By {addon.authorName}
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      sounds.playClick();
                                      setSelectedProfile({
                                        id: addon.authorId || '',
                                        name: addon.authorName,
                                      });
                                    }}
                                    className="text-xs text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white font-semibold inline-flex items-center gap-1 transition cursor-pointer"
                                    title={`View ${addon.authorName}'s profile`}
                                  >
                                    <User className="w-3 h-3" />
                                    <span>By {addon.authorName}</span>
                                  </button>
                                )}
                              </div>
                              <div className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                                {addon.elements?.length || 0} blocks · {addon.hats?.length || 0} hats · {addon.colors?.length || 0} colors{addon.themes && addon.themes.length > 0 ? ` · ${addon.themes.length} theme${addon.themes.length > 1 ? 's' : ''}` : ''}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => handleToggleActive(addon.id)}
                              className={`px-4 py-2 rounded-xl font-bold text-xs transition cursor-pointer border ${
                                enabled
                                  ? 'bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-800 dark:text-emerald-200 border-emerald-400/50'
                                  : 'bg-white/80 dark:bg-white/10 hover:bg-white dark:hover:bg-white/20 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/20'
                              }`}
                            >
                              {enabled ? 'Active' : 'Disabled'}
                            </button>

                            {!officialMeta.isOfficial && (
                              <button
                                onClick={() => handleToggleInstall(addon)}
                                title="Uninstall Add-on"
                                className="p-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-300 dark:border-rose-400/40 text-rose-700 dark:text-rose-300 transition cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </main>

      {showThemeEditor && (
        <ThemeEditorModal
          initialTheme={
            editingThemeIndex !== null ? themes[editingThemeIndex] : null
          }
          onSave={handleSaveTheme}
          onClose={() => {
            setShowThemeEditor(false);
            setEditingThemeIndex(null);
          }}
        />
      )}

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

function generateDefaultIcon(behavior: string, name: string): string {
  const color =
    behavior === 'hazard'
      ? '#ef4444'
      : behavior === 'spring'
      ? '#ec4899'
      : behavior === 'coin'
      ? '#eab308'
      : behavior === 'decor'
      ? '#a855f7'
      : '#10b981';

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
    <rect x="4" y="4" width="56" height="56" rx="8" fill="${color}" stroke="#ffffff" stroke-width="3" stroke-opacity="0.3"/>
    <text x="32" y="38" font-family="sans-serif" font-size="22" font-weight="bold" fill="#ffffff" text-anchor="middle">${name.slice(0, 2).toUpperCase()}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function generateDefaultHatIcon(name: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 36" width="64" height="36">
    <polygon points="12,32 52,32 32,4" fill="#fbbf24" stroke="#d97706" stroke-width="2"/>
    <circle cx="32" cy="4" r="3" fill="#ef4444"/>
    <text x="32" y="26" font-family="sans-serif" font-size="10" font-weight="bold" fill="#1f2937" text-anchor="middle">${name.slice(0, 3).toUpperCase()}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
