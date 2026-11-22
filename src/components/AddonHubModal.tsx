import React, { useState, useEffect, useRef } from 'react';
import {
  Package,
  Plus,
  Check,
  Download,
  Trash2,
  Palette,
  Crown,
  Box,
  Share2,
  Sparkles,
  Loader2,
  Image as ImageIcon,
  CheckCircle2,
} from 'lucide-react';
import {
  PublishedAddon,
  CustomAddonElement,
  CustomAddonHat,
  CustomAddonColor,
  CustomTheme,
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
import { FullScreenGlassShell } from './FullScreenGlassShell';
import { ThemeEditorModal } from './ThemeEditorModal';
import { sounds } from '../services/sound';
import { incrementProfileStat } from '../services/profileService';

interface AddonHubModalProps {
  onClose: () => void;
  creatorName?: string;
  creatorId?: string;
  onAddonUpdated?: () => void;
}

export const AddonHubModal: React.FC<AddonHubModalProps> = ({
  onClose,
  creatorName = 'Creator',
  creatorId = 'player',
  onAddonUpdated,
}) => {
  const [activeTab, setActiveTab] = useState<'browse' | 'create' | 'installed'>('browse');

  const [communityAddons, setCommunityAddons] = useState<PublishedAddon[]>([]);
  const [loadingCommunity, setLoadingCommunity] = useState(true);
  const [installedList, setInstalledList] = useState<PublishedAddon[]>([]);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [authorName, setAuthorName] = useState(creatorName);

  const [elements, setElements] = useState<CustomAddonElement[]>([]);
  const [elemName, setElemName] = useState('');
  const [elemDesc, setElemDesc] = useState('');
  const [elemBehavior, setElemBehavior] = useState<'solid' | 'hazard' | 'spring' | 'decor' | 'coin'>('solid');
  const [elemImg, setElemImg] = useState<string>('');
  const [elemImgScale] = useState(1);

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

  const handleElemImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      if (dataUrl) {
        setElemImg(dataUrl);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleHatImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      if (dataUrl) {
        setHatImg(dataUrl);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAddElement = () => {
    if (!elemName.trim()) {
      setErrorMessage('Please enter an element name.');
      return;
    }
    const finalImg = elemImg || generateDefaultIcon(elemBehavior, elemName);

    const newElem: CustomAddonElement = {
      id: `elem_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      name: elemName.trim(),
      desc: elemDesc.trim() || `${elemBehavior} add-on element`,
      imageDataUrl: finalImg,
      behavior: elemBehavior,
      defaultW: 32,
      defaultH: 32,
    };

    setElements([...elements, newElem]);
    setElemName('');
    setElemDesc('');
    setElemImg('');
    setErrorMessage(null);
    sounds.playClick();
  };

  const handleAddHat = () => {
    if (!hatName.trim()) {
      setErrorMessage('Please enter a hat name.');
      return;
    }
    const finalHatImg = hatImg || generateDefaultHatIcon(hatName);

    const newHat: CustomAddonHat = {
      id: `hat_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      name: hatName.trim(),
      imageDataUrl: finalHatImg,
    };

    setHats([...hats, newHat]);
    setHatName('');
    setHatImg('');
    setErrorMessage(null);
    sounds.playClick();
  };

  const handleAddColor = () => {
    if (!colorName.trim()) {
      setErrorMessage('Please enter a color name.');
      return;
    }
    const newColor: CustomAddonColor = {
      id: `col_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      name: colorName.trim(),
      hex: colorHex,
    };

    setColors([...colors, newColor]);
    setColorName('');
    setErrorMessage(null);
    sounds.playClick();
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

  const handlePublish = async () => {
    if (!title.trim()) {
      setErrorMessage('Please provide a title for your add-on.');
      return;
    }
    if (elements.length === 0 && hats.length === 0 && colors.length === 0 && themes.length === 0) {
      setErrorMessage('Add at least one block, hat, color, or theme to publish your add-on.');
      return;
    }

    setIsPublishing(true);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      sounds.playClick();
      const published = await publishCommunityAddon({
        title: title.trim(),
        description: description.trim(),
        authorName: authorName.trim() || 'Creator',
        authorId: creatorId,
        elements,
        hats,
        colors,
        themes,
      });

      incrementProfileStat('addonsCreated');
      setStatusMessage(`Add-on "${published.title}" published! Anyone can now get it.`);
      sounds.playVictory();

      setTitle('');
      setDescription('');
      setElements([]);
      setHats([]);
      setColors([]);
      setThemes([]);

      reloadData();
      onAddonUpdated?.();

      setTimeout(() => {
        setActiveTab('browse');
        setStatusMessage(null);
      }, 1500);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to publish add-on.');
    } finally {
      setIsPublishing(false);
    }
  };

  const handleToggleInstall = (addon: PublishedAddon) => {
    sounds.playClick();
    if (isAddonInstalled(addon.id)) {
      uninstallAddon(addon.id);
    } else {
      installAddon(addon);
    }
    reloadData();
    onAddonUpdated?.();
  };

  const handleToggleActive = (addonId: string) => {
    sounds.playClick();
    toggleAddonEnabled(addonId);
    reloadData();
    onAddonUpdated?.();
  };

  return (
    <FullScreenGlassShell
      title="Add-on Studio"
      subtitle="Create, publish, and install community add-ons"
      icon={<Package className="w-5 h-5 text-fuchsia-600 dark:text-fuchsia-300" />}
      onBack={onClose}
      backLabel="Back"
      maxWidthClass="max-w-5xl"
      headerRight={
        <div className="flex items-center gap-1 p-1 rounded-2xl bg-white/65 dark:bg-white/10 border border-white dark:border-white/20 shadow-sm">
          <button
            onClick={() => {
              sounds.playClick();
              setActiveTab('browse');
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
              activeTab === 'browse'
                ? 'bg-indigo-600 text-white shadow'
                : 'text-slate-700 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white'
            }`}
          >
            Browse ({communityAddons.length})
          </button>
          <button
            onClick={() => {
              sounds.playClick();
              setActiveTab('create');
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
              activeTab === 'create'
                ? 'bg-indigo-600 text-white shadow'
                : 'text-slate-700 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white'
            }`}
          >
            Create
          </button>
          <button
            onClick={() => {
              sounds.playClick();
              setActiveTab('installed');
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
              activeTab === 'installed'
                ? 'bg-indigo-600 text-white shadow'
                : 'text-slate-700 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white'
            }`}
          >
            Installed ({installedList.length})
          </button>
        </div>
      }
    >
      <div className="space-y-6">
        {activeTab === 'browse' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div>
                <h3 className="text-lg font-black text-slate-900 dark:text-white">Community Add-ons</h3>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Discover and install user-created packs with blocks, hats, and colors
                </p>
              </div>
              <button
                onClick={() => {
                  sounds.playClick();
                  setActiveTab('create');
                }}
                className="px-4 py-2 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-md transition cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create Add-on</span>
              </button>
            </div>

            {loadingCommunity ? (
              <div className="flex flex-col items-center justify-center py-16 gap-3 text-slate-600 dark:text-slate-300">
                <Loader2 className="w-6 h-6 animate-spin text-indigo-600 dark:text-indigo-300" />
                <span className="text-xs">Loading community add-ons...</span>
              </div>
            ) : communityAddons.length === 0 ? (
              <div className="text-center py-12 text-slate-600 dark:text-slate-300 text-xs backdrop-blur-2xl bg-white/60 dark:bg-white/[0.08] rounded-3xl border border-white dark:border-white/20 p-8 shadow-xl">
                No community add-ons found yet. Be the first to create one!
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {communityAddons.map((addon) => {
                  const installed = isAddonInstalled(addon.id);
                  const enabled = isAddonEnabled(addon.id);
                  const officialMeta = getOfficialAddonMeta(addon.id);
                  return (
                    <div
                      key={addon.id}
                      className={`rounded-3xl backdrop-blur-2xl bg-white/65 dark:bg-white/[0.08] p-5 flex flex-col justify-between hover:bg-white/85 dark:hover:bg-white/[0.14] transition shadow-lg space-y-3 ${
                        officialMeta.isOfficial
                          ? officialMeta.cardOutlineClass
                          : 'border border-white/85 dark:border-white/20'
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <h4 className="text-sm font-black text-slate-900 dark:text-white">{addon.title}</h4>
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
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                              By {addon.authorName} · {addon.installCount} installs
                            </div>
                          </div>
                          {installed && (
                            <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-800 dark:text-emerald-200 border border-emerald-400/40 text-[10px] font-bold">
                              {enabled ? 'Enabled' : 'Disabled'}
                            </span>
                          )}
                        </div>

                        <p className="text-xs text-slate-700 dark:text-slate-200 mt-2 line-clamp-2 leading-relaxed">
                          {addon.description || 'Custom add-on elements and accessories.'}
                        </p>

                        <div className="mt-3 flex flex-wrap items-center gap-1.5">
                          {addon.elements?.length > 0 && (
                            <span className="px-2 py-0.5 rounded-lg bg-white/85 dark:bg-white/10 border border-slate-200 dark:border-white/15 text-[10px] font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1">
                              <Box className="w-3 h-3 text-emerald-600 dark:text-emerald-300" />
                              <span>{addon.elements.length} Blocks</span>
                            </span>
                          )}
                          {addon.hats?.length > 0 && (
                            <span className="px-2 py-0.5 rounded-lg bg-white/85 dark:bg-white/10 border border-slate-200 dark:border-white/15 text-[10px] font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1">
                              <Crown className="w-3 h-3 text-amber-600 dark:text-amber-300" />
                              <span>{addon.hats.length} Hats</span>
                            </span>
                          )}
                          {addon.colors?.length > 0 && (
                            <span className="px-2 py-0.5 rounded-lg bg-white/85 dark:bg-white/10 border border-slate-200 dark:border-white/15 text-[10px] font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1">
                              <Palette className="w-3 h-3 text-fuchsia-600 dark:text-fuchsia-300" />
                              <span>{addon.colors.length} Colors</span>
                            </span>
                          )}
                          {addon.themes && addon.themes.length > 0 && (
                            <span className="px-2 py-0.5 rounded-lg bg-white/85 dark:bg-white/10 border border-slate-200 dark:border-white/15 text-[10px] font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1">
                              <span
                                className="w-2.5 h-2.5 rounded-full border border-slate-300 dark:border-white/25"
                                style={{ backgroundColor: addon.themes[0].accentColor }}
                              />
                              <span>{addon.themes.length} {addon.themes.length === 1 ? 'Theme' : 'Themes'}</span>
                            </span>
                          )}
                        </div>

                        {addon.elements?.length > 0 && (
                          <div className="mt-3 flex items-center gap-1.5 overflow-x-auto py-1">
                            {addon.elements.slice(0, 5).map((el) => (
                              <div key={el.id} title={el.name} className="shrink-0">
                                <ElementThumbnail type={el.behavior} customImg={el.imageDataUrl} size={28} />
                              </div>
                            ))}
                            {addon.elements.length > 5 && (
                              <span className="text-[10px] text-slate-500 dark:text-slate-400 font-bold shrink-0">
                                +{addon.elements.length - 5}
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="pt-2 border-t border-slate-200/70 dark:border-white/10">
                        <button
                          onClick={() => handleToggleInstall(addon)}
                          className={`w-full py-2.5 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer ${
                            installed
                              ? 'bg-rose-500/15 hover:bg-rose-500/25 border border-rose-300 dark:border-rose-400/40 text-rose-700 dark:text-rose-300'
                              : 'bg-emerald-500 hover:bg-emerald-400 text-white shadow-sm'
                          }`}
                        >
                          {installed ? (
                            <>
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Uninstall</span>
                            </>
                          ) : (
                            <>
                              <Download className="w-3.5 h-3.5" />
                              <span>Get Add-on</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'create' && (
          <div className="space-y-5">
            {errorMessage && (
              <div className="p-3.5 rounded-2xl bg-rose-500/15 border border-rose-400/50 text-rose-800 dark:text-rose-200 text-xs font-bold">
                {errorMessage}
              </div>
            )}

            {statusMessage && (
              <div className="p-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-400/50 text-emerald-900 dark:text-emerald-200 text-xs font-bold flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-300" />
                <span>{statusMessage}</span>
              </div>
            )}

            <div className="p-5 rounded-3xl backdrop-blur-2xl bg-white/60 dark:bg-white/[0.08] border border-white/85 dark:border-white/20 shadow-xl space-y-3">
              <div className="text-xs font-black text-slate-700 dark:text-slate-200 uppercase tracking-wider">
                Pack Details
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] text-slate-700 dark:text-slate-200 font-bold block mb-1">Add-on Title *</label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Candy Land Pack"
                    className="w-full px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-900/60 border border-slate-200 dark:border-white/20 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-700 dark:text-slate-200 font-bold block mb-1">Creator Name</label>
                  <input
                    type="text"
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    placeholder="Your Nickname"
                    className="w-full px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-900/60 border border-slate-200 dark:border-white/20 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>
              <div>
                <label className="text-[11px] text-slate-700 dark:text-slate-200 font-bold block mb-1">Description</label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Brief description of included blocks, hats, and themes..."
                  className="w-full px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-900/60 border border-slate-200 dark:border-white/20 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div className="p-5 rounded-3xl backdrop-blur-2xl bg-white/60 dark:bg-white/[0.08] border border-white/85 dark:border-white/20 shadow-xl space-y-4">
              <div className="flex items-center gap-2">
                <Box className="w-4 h-4 text-emerald-600 dark:text-emerald-300" />
                <span className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider">
                  Custom Blocks & Elements ({elements.length})
                </span>
              </div>

              <div className="p-4 rounded-2xl bg-white/75 dark:bg-white/10 border border-white dark:border-white/15 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] text-slate-700 dark:text-slate-200 font-bold block mb-1">Block Name</label>
                    <input
                      type="text"
                      value={elemName}
                      onChange={(e) => setElemName(e.target.value)}
                      placeholder="e.g. Candy Cane"
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-white/20 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-700 dark:text-slate-200 font-bold block mb-1">Behavior / Physics</label>
                    <select
                      value={elemBehavior}
                      onChange={(e) => setElemBehavior(e.target.value as any)}
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900/75 border border-slate-200 dark:border-white/20 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500 cursor-pointer"
                    >
                      <option value="solid">Solid Block (Walkable Terrain)</option>
                      <option value="hazard">Hazard (Dangerous Spikes/Lava)</option>
                      <option value="spring">Spring Pad (Super Bounce)</option>
                      <option value="coin">Collectible Star/Coin</option>
                      <option value="decor">Pass-through Decor</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="text-[11px] text-slate-700 dark:text-slate-200 font-bold block mb-1">
                    Transparent Background Image (Centered on Square)
                  </label>
                  <div className="flex items-center gap-4">
                    <div
                      className="w-16 h-16 rounded-xl border-2 border-dashed border-emerald-400 bg-white dark:bg-slate-900/60 flex items-center justify-center overflow-hidden shrink-0 shadow-inner"
                      title="Centered Square Preview"
                    >
                      {elemImg ? (
                        <img
                          src={elemImg}
                          alt="Centered preview"
                          className="object-contain"
                          style={{
                            width: `${Math.round(48 * elemImgScale)}px`,
                            height: `${Math.round(48 * elemImgScale)}px`,
                          }}
                        />
                      ) : (
                        <span className="text-[9px] text-slate-400 text-center px-1">Preview</span>
                      )}
                    </div>

                    <div className="flex-1 space-y-2">
                      <input
                        ref={fileInputElemRef}
                        type="file"
                        accept="image/png, image/webp"
                        onChange={handleElemImageUpload}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => fileInputElemRef.current?.click()}
                        className="px-3 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/50 text-emerald-800 dark:text-emerald-200 font-bold text-xs flex items-center gap-1.5 transition cursor-pointer"
                      >
                        <ImageIcon className="w-3.5 h-3.5" />
                        <span>{elemImg ? 'Change Image' : 'Upload PNG (Transparent Background)'}</span>
                      </button>
                      <div className="text-[10px] text-slate-600 dark:text-slate-300">
                        Upload transparent PNG or leave blank for automatic styled shape.
                      </div>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleAddElement}
                  className="w-full py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer shadow-sm"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Block to Add-on</span>
                </button>
              </div>

              {elements.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {elements.map((el, idx) => (
                    <div
                      key={el.id}
                      className="p-2.5 rounded-xl bg-white/80 dark:bg-white/10 border border-white dark:border-white/15 flex items-center justify-between"
                    >
                      <div className="flex items-center gap-2.5">
                        <ElementThumbnail type={el.behavior} customImg={el.imageDataUrl} size={32} />
                        <div>
                          <div className="text-xs font-bold text-slate-900 dark:text-white">{el.name}</div>
                          <div className="text-[10px] text-slate-500 dark:text-slate-400 capitalize">{el.behavior}</div>
                        </div>
                      </div>
                      <button
                        onClick={() => setElements(elements.filter((_, i) => i !== idx))}
                        className="p-1 rounded-lg hover:bg-rose-500/15 text-rose-600 dark:text-rose-300 transition cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="p-5 rounded-3xl backdrop-blur-2xl bg-white/60 dark:bg-white/[0.08] border border-white/85 dark:border-white/20 shadow-xl space-y-4">
              <div className="flex items-center gap-2">
                <Crown className="w-4 h-4 text-amber-600 dark:text-amber-300" />
                <span className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider">
                  Custom Hats & Accessories ({hats.length})
                </span>
              </div>

              <div className="p-4 rounded-2xl bg-white/75 dark:bg-white/10 border border-white dark:border-white/15 space-y-3">
                <div>
                  <label className="text-[11px] text-slate-700 dark:text-slate-200 font-bold block mb-1">Hat Name</label>
                  <input
                    type="text"
                    value={hatName}
                    onChange={(e) => setHatName(e.target.value)}
                    placeholder="e.g. Wizard Hat"
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-white/20 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-xl border border-slate-200 dark:border-white/20 bg-white dark:bg-slate-900/60 flex flex-col items-center justify-end pb-1 overflow-hidden shrink-0">
                    {hatImg ? (
                      <img src={hatImg} alt="Hat" className="w-8 h-8 object-contain -mb-1" />
                    ) : (
                      <Crown className="w-5 h-5 text-amber-500 -mb-1" />
                    )}
                    <div className="w-7 h-7 rounded-sm bg-sky-400 border border-slate-300 dark:border-white/25" />
                  </div>

                  <div className="flex-1 space-y-1.5">
                    <input
                      ref={fileInputHatRef}
                      type="file"
                      accept="image/png, image/webp"
                      onChange={handleHatImageUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputHatRef.current?.click()}
                      className="px-3 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/50 text-amber-800 dark:text-amber-200 font-bold text-xs flex items-center gap-1.5 transition cursor-pointer"
                    >
                      <ImageIcon className="w-3.5 h-3.5" />
                      <span>{hatImg ? 'Change Hat Image' : 'Upload Hat Image (PNG)'}</span>
                    </button>
                    <div className="text-[10px] text-slate-600 dark:text-slate-300">
                      Upload transparent PNG placed on top of the player square head.
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleAddHat}
                  className="w-full py-2.5 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer shadow-sm"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Hat to Add-on</span>
                </button>
              </div>

              {hats.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {hats.map((ht, idx) => (
                    <div
                      key={ht.id}
                      className="p-2.5 rounded-xl bg-white/80 dark:bg-white/10 border border-white dark:border-white/15 flex items-center justify-between"
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-900/60 border border-slate-200 dark:border-white/20 flex items-center justify-center p-0.5">
                          <img src={ht.imageDataUrl} alt={ht.name} className="w-full h-full object-contain" />
                        </div>
                        <div className="text-xs font-bold text-slate-900 dark:text-white">{ht.name}</div>
                      </div>
                      <button
                        onClick={() => setHats(hats.filter((_, i) => i !== idx))}
                        className="p-1 rounded-lg hover:bg-rose-500/15 text-rose-600 dark:text-rose-300 transition cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="p-5 rounded-3xl backdrop-blur-2xl bg-white/60 dark:bg-white/[0.08] border border-white/85 dark:border-white/20 shadow-xl space-y-4">
              <div className="flex items-center gap-2">
                <Palette className="w-4 h-4 text-fuchsia-600 dark:text-fuchsia-300" />
                <span className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider">
                  Custom Character Colors ({colors.length})
                </span>
              </div>

              <div className="p-4 rounded-2xl bg-white/75 dark:bg-white/10 border border-white dark:border-white/15 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] text-slate-700 dark:text-slate-200 font-bold block mb-1">Color Name</label>
                    <input
                      type="text"
                      value={colorName}
                      onChange={(e) => setColorName(e.target.value)}
                      placeholder="e.g. Cyber Neon"
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-white/20 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-fuchsia-500"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-700 dark:text-slate-200 font-bold block mb-1">Pick Color</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={colorHex}
                        onChange={(e) => setColorHex(e.target.value)}
                        className="w-9 h-9 rounded-lg border border-slate-200 dark:border-white/20 bg-transparent cursor-pointer"
                      />
                      <input
                        type="text"
                        value={colorHex}
                        onChange={(e) => setColorHex(e.target.value)}
                        className="flex-1 px-3 py-2 rounded-xl bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-white/20 text-xs text-slate-900 dark:text-white font-mono uppercase"
                      />
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleAddColor}
                  className="w-full py-2.5 px-3 rounded-xl bg-fuchsia-600 hover:bg-fuchsia-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer shadow-sm"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Color to Add-on</span>
                </button>
              </div>

              {colors.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {colors.map((col, idx) => (
                    <div
                      key={col.id}
                      className="p-2 rounded-xl bg-white/80 dark:bg-white/10 border border-white dark:border-white/15 flex items-center gap-2"
                    >
                      <div
                        className="w-5 h-5 rounded-md border border-slate-300 dark:border-white/25 shrink-0"
                        style={{ backgroundColor: col.hex }}
                      />
                      <span className="text-xs font-bold text-slate-900 dark:text-white">{col.name}</span>
                      <button
                        onClick={() => setColors(colors.filter((_, i) => i !== idx))}
                        className="p-1 rounded hover:bg-rose-500/15 text-rose-600 dark:text-rose-300 transition cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="p-5 rounded-3xl backdrop-blur-2xl bg-white/60 dark:bg-white/[0.08] border border-white/85 dark:border-white/20 shadow-xl space-y-4">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-300" />
                  <span className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider">
                    Custom Level Themes ({themes.length})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    sounds.playClick();
                    setEditingThemeIndex(null);
                    setShowThemeEditor(true);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-fuchsia-600 hover:from-indigo-500 hover:to-fuchsia-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm transition cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Open Theme Editor</span>
                </button>
              </div>

              {themes.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {themes.map((th, idx) => (
                    <div
                      key={`${th.name}-${idx}`}
                      onClick={() => {
                        sounds.playClick();
                        setEditingThemeIndex(idx);
                        setShowThemeEditor(true);
                      }}
                      className="p-2.5 rounded-xl bg-white/80 dark:bg-white/10 border border-white dark:border-white/15 flex items-center justify-between cursor-pointer hover:border-indigo-400 transition"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className="w-7 h-7 rounded-lg border border-slate-300 dark:border-white/25 shrink-0"
                          style={{
                            background: `linear-gradient(180deg, ${th.skyTop}, ${th.skyMid}, ${th.grassTopColor})`,
                          }}
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-900 dark:text-white truncate">{th.name}</div>
                          <div className="text-[10px] text-slate-500 dark:text-slate-400 capitalize">{th.particleType}</div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setThemes(themes.filter((_, i) => i !== idx));
                        }}
                        className="p-1 rounded-lg hover:bg-rose-500/15 text-rose-600 dark:text-rose-300 transition cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              disabled={isPublishing}
              onClick={handlePublish}
              className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-indigo-600 to-fuchsia-600 hover:from-indigo-500 hover:to-fuchsia-500 disabled:opacity-50 text-white font-black text-sm flex items-center justify-center gap-2 shadow-xl transition cursor-pointer"
            >
              {isPublishing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Publishing Add-on to Community...</span>
                </>
              ) : (
                <>
                  <Share2 className="w-4 h-4" />
                  <span>Publish Add-on to Community</span>
                </>
              )}
            </button>
          </div>
        )}

        {activeTab === 'installed' && (
          <div className="space-y-4">
            <div>
              <h3 className="text-lg font-black text-slate-900 dark:text-white">Installed Add-ons</h3>
              <p className="text-xs text-slate-600 dark:text-slate-300">Manage your active add-on packages</p>
            </div>

            {installedList.length === 0 ? (
              <div className="text-center py-12 text-slate-600 dark:text-slate-300 text-xs backdrop-blur-2xl bg-white/60 dark:bg-white/[0.08] rounded-3xl border border-white dark:border-white/20 p-8 shadow-xl">
                No add-ons installed. Browse the community tab to add packs!
              </div>
            ) : (
              <div className="space-y-3">
                {installedList.map((addon) => {
                  const enabled = isAddonEnabled(addon.id);
                  const officialMeta = getOfficialAddonMeta(addon.id);
                  return (
                    <div
                      key={addon.id}
                      className={`p-4 rounded-3xl backdrop-blur-2xl bg-white/65 dark:bg-white/[0.08] flex items-center justify-between shadow-lg ${
                        officialMeta.isOfficial
                          ? officialMeta.cardOutlineClass
                          : 'border border-white/85 dark:border-white/20'
                      }`}
                    >
                      <div className="flex items-center gap-3.5">
                        <div
                          className={`p-2.5 rounded-2xl border ${
                            enabled
                              ? 'bg-indigo-500/15 border-indigo-300 dark:border-indigo-400/40 text-indigo-700 dark:text-indigo-300'
                              : 'bg-slate-100 dark:bg-white/10 border-slate-200 dark:border-white/15 text-slate-400 dark:text-slate-500'
                          }`}
                        >
                          <Package className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-2 flex-wrap">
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
                            <span className="text-[10px] text-slate-500 dark:text-slate-400 font-normal">By {addon.authorName}</span>
                          </div>
                          <div className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
                            {addon.elements?.length || 0} blocks · {addon.hats?.length || 0} hats · {addon.colors?.length || 0} colors{addon.themes && addon.themes.length > 0 ? ` · ${addon.themes.length} theme${addon.themes.length > 1 ? 's' : ''}` : ''}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleToggleActive(addon.id)}
                          className={`px-3 py-1.5 rounded-xl font-bold text-xs transition cursor-pointer border ${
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
                            className="p-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-300 dark:border-rose-400/40 text-rose-700 dark:text-rose-300 transition cursor-pointer"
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
    </FullScreenGlassShell>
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
