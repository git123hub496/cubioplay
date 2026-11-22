import React, { useState, useEffect, useRef } from 'react';
import {
  CustomAddonColor,
  CustomAddonElement,
  CustomTheme,
  DifficultyType,
  GameMap,
  MapGameMode,
  PublishedAddon,
  ThemeType,
} from '../types';
import {
  getLocalMaps,
  deleteMapFromEverywhere,
  fetchUserMaps,
  getCurrentUsername,
  getMyCreatorId,
  importMapFromCagFile,
  saveLocalMap,
} from '../services/mapStorage';
import {
  BUILTIN_CHRISTMAS_ADDON,
  BUILTIN_HALLOWEEN_ADDON,
  fetchCommunityAddons,
  getAllActiveAddonThemes,
  getInstalledAddons,
  isAddonInstalled,
  isAddonEnabled,
} from '../services/addonService';
import {
  AiProviderId,
  extractPackagableContentFromMap,
  generateMapWithGameAi,
  getSavedAiProvider,
  packageAiPropsIntoAddon,
} from '../services/gameAiService';
import { GameAiSettingsPanel } from './GameAiSettingsPanel';
import { ElementThumbnail } from './ElementThumbnail';
import { FullScreenGlassShell } from './FullScreenGlassShell';
import { sounds } from '../services/sound';
import {
  FilePlus,
  FolderOpen,
  Trash2,
  ChevronRight,
  Layers,
  RefreshCw,
  Cloud,
  Bot,
  Sparkles,
  Check,
  Palette,
  Package,
  AlertCircle,
  Pencil,
  Wand2,
  CheckCircle2,
  Gamepad2,
  SlidersHorizontal,
  Copy,
  Upload,
} from 'lucide-react';

interface MapEditorChoiceModalProps {
  onNewMap: () => void;
  onOpenMap: (map: GameMap) => void;
  onClose: () => void;
  initialView?: 'choice' | 'open' | 'gameai' | 'ai-options';
}

const THEME_OPTIONS: Array<{ value: ThemeType | 'Auto' | 'Custom'; label: string }> = [
  { value: 'Auto', label: 'Auto (Match Prompt)' },
  { value: 'Custom', label: 'Custom (AI Designs New Theme)' },
  { value: 'Grassland', label: 'Grassland' },
  { value: 'Volcano', label: 'Volcano' },
  { value: 'Cyber', label: 'Cyber' },
  { value: 'Underground', label: 'Underground' },
  { value: 'Halloween', label: 'Halloween' },
  { value: 'Christmas', label: 'Christmas' },
  { value: 'Thanksgiving', label: 'Thanksgiving' },
];

const DIFFICULTY_OPTIONS: Array<DifficultyType | 'Auto'> = [
  'Auto',
  'Easy',
  'Normal',
  'Hard',
  'Insane',
];

const GAME_MODE_OPTIONS: Array<{ value: MapGameMode | 'Auto'; label: string }> = [
  { value: 'Auto', label: 'Auto (Match Prompt)' },
  { value: 'classic', label: 'Classic Flag Goal' },
  { value: 'coin_hunt', label: 'Find All Coins (Coin Vault)' },
  { value: 'speed_trial', label: 'Speed Trial (Timed)' },
  { value: 'hardcore', label: 'One-Life Hardcore' },
  { value: 'low_gravity', label: 'Low Gravity' },
];

const GAME_MODE_LABELS: Record<MapGameMode, string> = {
  classic: 'Classic Flag',
  coin_hunt: 'Coin Vault Hunt',
  speed_trial: 'Speed Trial',
  hardcore: 'One-Life Hardcore',
  low_gravity: 'Low Gravity',
};

function buildExternalAiCagPrompt(
  userIdea: string,
  theme: ThemeType | 'Auto' | 'Custom',
  difficulty: DifficultyType | 'Auto',
  gameMode: MapGameMode | 'Auto'
): string {
  const ideaText = userIdea.trim() || '[TYPE WHAT YOU WANT HERE]';
  const themeLine =
    theme === 'Auto'
      ? 'Auto (choose Grassland, Volcano, Cyber, Underground, Halloween, Christmas, Thanksgiving, or set customTheme)'
      : theme === 'Custom'
      ? 'Invent a new customTheme object and set "theme" to customTheme.name'
      : theme;
  const difficultyLine =
    difficulty === 'Auto' ? 'Auto (Easy, Normal, Hard, or Insane)' : difficulty;
  const modeLine =
    gameMode === 'Auto'
      ? 'Auto (classic, coin_hunt, speed_trial, hardcore, or low_gravity)'
      : gameMode;

  return `You are a level generator for the 2D platformer game LevelCraft.
Read the user's request at the bottom under MY LEVEL IDEA and create a complete, 100% beatable level in LevelCraft's .cag file format.

OUTPUT FORMAT RULES:
- Output ONLY raw valid JSON (or provide a downloadable .cag file) matching the exact schema below. Do not include markdown commentary or emojis.
- Save/format the JSON as a .cag file:
{
  "cagFormatVersion": "1.0",
  "app": "LevelCraft",
  "map": {
    "title": "Level Title",
    "description": "Short 1-sentence description",
    "authorName": "AI Architect",
    "difficulty": "Easy" | "Normal" | "Hard" | "Insane",
    "theme": "Grassland" | "Volcano" | "Cyber" | "Underground" | "Halloween" | "Christmas" | "Thanksgiving" | "<customTheme.name>",
    "gameMode": "classic" | "coin_hunt" | "speed_trial" | "hardcore" | "low_gravity",
    "timeLimitSec": 60,
    "customTheme": {
      "id": "custom_theme_1",
      "name": "Theme Name",
      "skyTop": "#0f172a",
      "skyMid": "#1e293b",
      "skyBottom": "#334155",
      "cloudColor": "#cbd5e1",
      "groundColor": "#475569",
      "grassTopColor": "#22c55e",
      "grassHighlight": "#4ade80",
      "platformColor": "#64748b",
      "platformHighlight": "#94a3b8",
      "accentColor": "#38bdf8",
      "celestialType": "sun" | "moon" | "ringed_planet" | "star" | "aurora" | "none",
      "celestialColor": "#fde047",
      "silhouetteType": "hills" | "mountains" | "spires" | "city" | "dunes" | "none",
      "silhouetteColor": "#1e293b",
      "particleType": "snow" | "embers" | "stars" | "spores" | "rain" | "leaves" | "none",
      "particleColor": "#ffffff"
    },
    "elements": [
      { "type": "grass", "x": 32, "y": 448, "width": 256, "height": 160 }
    ]
  }
}
(Note: omit "customTheme" if using a built-in theme; omit "timeLimitSec" unless gameMode is "speed_trial".)

COORDINATES & JUMP PHYSICS:
- Player size is 30x30. X increases right, Y increases down (smaller Y = higher up).
- Main floor surface is Y = 448 (width 192..320, height 160). Keep all elements inside X: [0, 3000], Y: [80, 640].
- Normal max jump height is 120px: keep vertical step-ups between 48px and 96px (never over 96px without a "spring").
- Normal max horizontal jump is 200px: keep gaps between 64px and 160px.
- Use multiples of 16 when possible and build 22 to 45 elements spanning X = 32 to X = 1800..2600.

VALID ELEMENT TYPES & SIZES:
- Solid terrain: "grass", "ground", "platform" (platform height ~24; optional moving: true, moveAxis: "horizontal"|"vertical", moveRange: 96, moveSpeed: 2)
- Start & Goal: "spawn" (32x32, place safely on start block at x=80, y=400 with NO nearby hazards), "flag" (40x80, y = finalBlock.y - 80, X >= 1600), "coinvault" (48x64, y = finalBlock.y - 64; use instead of flag for "coin_hunt" with 5-8 reachable coins)
- Checkpoints & Items: "checkpoint" (32x60, y = block.y - 60), "coin" (24x24), "spring" (32x32, boosts ~250px high, y = block.y - 32)
- Hazards: "spike" (32x32, spikeDir: "up"|"down"|"left"|"right"), "lava" (width 96..352, height 96), "spikeball" (32x32, y = block.y - 32)
- Enemies (stompable on top): "chaser" (30x30, y = block.y - 30, chaseSpeed: 2.4, patrolRange: 120, detectionRange: 340), "hopper" (30x30, y = block.y - 30), "flyer" (34x26, place 70-120px above platforms), "turret" (32x34, y = block.y - 34, fireIntervalMs: 1800)
- Signs & Seasonal Decor: "text" (width 120, height 32, text: "Sign Text"), "arrow" (32x32, rotation: 0|90|180|270), "pumpkin" (24x24), "jackolantern" (26x26), "snowman" (32x48), "present" (26x26), "christmastree" (40x56), "candycane" (24x36), "turkey" (32x32), "cornucopia" (36x28), "pumpkinpie" (28x24), "haybale" (40x32)

REQUESTED SETTINGS:
- Theme: ${themeLine}
- Difficulty: ${difficultyLine}
- Game Mode: ${modeLine}

MY LEVEL IDEA:
${ideaText}`;
}

export const MapEditorChoiceModal: React.FC<MapEditorChoiceModalProps> = ({
  onNewMap,
  onOpenMap,
  onClose,
  initialView = 'choice',
}) => {
  const currentUsername = getCurrentUsername();
  const creatorId = getMyCreatorId();
  const [localMaps, setLocalMaps] = useState<GameMap[]>(() => getLocalMaps());
  const [viewMode, setViewMode] = useState<'choice' | 'open' | 'gameai' | 'ai-options'>(initialView);
  const [isLoading, setIsLoading] = useState(false);

  const [aiPrompt, setAiPrompt] = useState('');
  const [selectedTheme, setSelectedTheme] = useState<ThemeType | 'Auto' | 'Custom'>('Auto');
  const [selectedDifficulty, setSelectedDifficulty] = useState<DifficultyType | 'Auto'>('Auto');
  const [selectedGameMode, setSelectedGameMode] = useState<MapGameMode | 'Auto'>('Auto');

  const [activeProvider, setActiveProvider] = useState<AiProviderId>(() => getSavedAiProvider());
  const [addonThemes, setAddonThemes] = useState<CustomTheme[]>(() => getAllActiveAddonThemes());
  const [availableAddons, setAvailableAddons] = useState<PublishedAddon[]>(() => {
    const installed = getInstalledAddons();
    const byId = new Map<string, PublishedAddon>();
    byId.set(BUILTIN_CHRISTMAS_ADDON.id, BUILTIN_CHRISTMAS_ADDON);
    byId.set(BUILTIN_HALLOWEEN_ADDON.id, BUILTIN_HALLOWEEN_ADDON);
    installed.forEach((a) => byId.set(a.id, a));
    return Array.from(byId.values());
  });
  const [selectedAddonIds, setSelectedAddonIds] = useState<string[]>(() => {
    const installed = getInstalledAddons();
    const defaults: string[] = [];
    if (isAddonEnabled(BUILTIN_CHRISTMAS_ADDON.id)) defaults.push(BUILTIN_CHRISTMAS_ADDON.id);
    if (isAddonEnabled(BUILTIN_HALLOWEEN_ADDON.id)) defaults.push(BUILTIN_HALLOWEEN_ADDON.id);
    installed.forEach((a) => {
      if (isAddonEnabled(a.id) && !defaults.includes(a.id)) {
        defaults.push(a.id);
      }
    });
    return defaults;
  });
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [generatedProject, setGeneratedProject] = useState<GameMap | null>(null);
  const [allowCustomProps, setAllowCustomProps] = useState(false);
  const [generatedCustomObjects, setGeneratedCustomObjects] = useState<CustomAddonElement[]>([]);
  const [generatedCustomTheme, setGeneratedCustomTheme] = useState<CustomTheme | null>(null);
  const [generatedCustomColors, setGeneratedCustomColors] = useState<CustomAddonColor[]>([]);
  const [addonTitleInput, setAddonTitleInput] = useState('');
  const [isPackagingAddon, setIsPackagingAddon] = useState(false);
  const [packagedAddon, setPackagedAddon] = useState<PublishedAddon | null>(null);
  const [packageError, setPackageError] = useState<string | null>(null);

  const [packagingMapTarget, setPackagingMapTarget] = useState<GameMap | null>(null);
  const [openMapPackageTitle, setOpenMapPackageTitle] = useState('');
  const [openMapPackageDesc, setOpenMapPackageDesc] = useState('');
  const [isPackagingOpenMap, setIsPackagingOpenMap] = useState(false);
  const [openMapPackagedAddon, setOpenMapPackagedAddon] = useState<PublishedAddon | null>(null);
  const [openMapPackageError, setOpenMapPackageError] = useState<string | null>(null);

  const [useExternalAiPrompt, setUseExternalAiPrompt] = useState(false);
  const [copiedExternalPrompt, setCopiedExternalPrompt] = useState(false);
  const [externalCagError, setExternalCagError] = useState<string | null>(null);
  const [isImportingCag, setIsImportingCag] = useState(false);
  const externalPromptTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const externalCagInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setIsLoading(true);
    fetchUserMaps(currentUsername, creatorId)
      .then((maps) => {
        setLocalMaps(maps);
      })
      .catch(() => {
        setLocalMaps(getLocalMaps());
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, [currentUsername, creatorId]);

  useEffect(() => {
    if (viewMode !== 'gameai') return;
    setActiveProvider(getSavedAiProvider());
    let active = true;
    fetchCommunityAddons()
      .then((community) => {
        if (!active) return;
        const installed = getInstalledAddons();
        const byId = new Map<string, PublishedAddon>();
        byId.set(BUILTIN_CHRISTMAS_ADDON.id, BUILTIN_CHRISTMAS_ADDON);
        byId.set(BUILTIN_HALLOWEEN_ADDON.id, BUILTIN_HALLOWEEN_ADDON);
        installed.forEach((a) => byId.set(a.id, a));
        community.forEach((a) => byId.set(a.id, a));
        const list = Array.from(byId.values()).sort((a, b) => {
          const aInst = isAddonInstalled(a.id) ? 1 : 0;
          const bInst = isAddonInstalled(b.id) ? 1 : 0;
          return bInst - aInst;
        });
        setAvailableAddons(list);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [viewMode]);

  const handleDeleteSavedMap = async (e: React.MouseEvent, mapId: string) => {
    e.stopPropagation();
    sounds.playErase();
    await deleteMapFromEverywhere(mapId);
    setLocalMaps((prev) => prev.filter((m) => m.id !== mapId));
  };

  const handleSelectMap = (map: GameMap) => {
    sounds.playClick();
    onOpenMap(map);
  };

  const toggleAddonSelection = (addonId: string) => {
    sounds.playClick();
    setSelectedAddonIds((prev) =>
      prev.includes(addonId)
        ? prev.filter((id) => id !== addonId)
        : [...prev, addonId]
    );
  };

  const handleGenerateWithAi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (generatedProject || isGeneratingAi) return;

    setAiError(null);
    if (!aiPrompt.trim()) {
      setAiError('Tell Game.ai what kind of map you want first.');
      return;
    }

    setIsGeneratingAi(true);
    sounds.playClick();

    try {
      const chosenAddons = availableAddons.filter((a) =>
        selectedAddonIds.includes(a.id)
      );
      const allCandidateThemes = [
        ...addonThemes,
        ...chosenAddons.flatMap((a) => a.themes || []),
      ];
      const matchedAddonTheme = allCandidateThemes.find(
        (t) => t.name === selectedTheme
      );

      const {
        map: createdMap,
        customObjects,
        customTheme,
        customColors,
      } = await generateMapWithGameAi({
        prompt: aiPrompt,
        theme: selectedTheme,
        difficulty: selectedDifficulty,
        gameMode: selectedGameMode,
        selectedAddons: chosenAddons,
        allowCustomProps,
        ...(matchedAddonTheme ? { customTheme: matchedAddonTheme } : {}),
      });

      setGeneratedProject(createdMap);
      setGeneratedCustomObjects(customObjects);
      setGeneratedCustomTheme(customTheme || null);
      setGeneratedCustomColors(customColors || []);
      setAddonTitleInput(`${createdMap.title} Add-on`);
      setPackagedAddon(null);
      setPackageError(null);
      setLocalMaps((prev) => [
        createdMap,
        ...prev.filter((m) => m.id !== createdMap.id),
      ]);
      sounds.playCoin();
    } catch (err: any) {
      setAiError(
        err?.message || 'Game.ai could not generate the map. Please try again.'
      );
    } finally {
      setIsGeneratingAi(false);
    }
  };

  const handlePackageIntoAddon = async () => {
    if (
      !generatedProject ||
      (generatedCustomObjects.length === 0 &&
        !generatedCustomTheme &&
        generatedCustomColors.length === 0) ||
      isPackagingAddon ||
      packagedAddon
    ) {
      return;
    }

    setIsPackagingAddon(true);
    setPackageError(null);
    sounds.playClick();

    try {
      const published = await packageAiPropsIntoAddon({
        title: addonTitleInput.trim() || `${generatedProject.title} Add-on`,
        description: `Custom props, theme, and colors coded by Game.ai for "${generatedProject.title}".`,
        customObjects: generatedCustomObjects,
        customTheme: generatedCustomTheme || undefined,
        customColors: generatedCustomColors,
        isAiGenerated: true,
      });
      setPackagedAddon(published);
      setAddonThemes(getAllActiveAddonThemes());
      setAvailableAddons((prev) => [
        published,
        ...prev.filter((a) => a.id !== published.id),
      ]);
      sounds.playVictory();
    } catch (err: any) {
      setPackageError(
        err?.message || 'Could not package into add-on. Please try again.'
      );
    } finally {
      setIsPackagingAddon(false);
    }
  };

  const handleStartOpenMapPackage = (e: React.MouseEvent, targetMap: GameMap) => {
    e.stopPropagation();
    sounds.playClick();
    setPackagingMapTarget(targetMap);
    setOpenMapPackageTitle(`${targetMap.title || 'Custom Map'} Add-on`);
    setOpenMapPackageDesc(
      targetMap.isAiGenerated
        ? `Custom props and theme coded by Game.ai for "${targetMap.title || 'AI Map'}".`
        : `Custom props and theme packaged from "${targetMap.title || 'My Map'}".`
    );
    setOpenMapPackagedAddon(null);
    setOpenMapPackageError(null);
  };

  const handleConfirmOpenMapPackage = async () => {
    if (!packagingMapTarget || isPackagingOpenMap || openMapPackagedAddon) return;
    const extracted = extractPackagableContentFromMap(packagingMapTarget);
    if (!extracted.hasContent) return;

    setIsPackagingOpenMap(true);
    setOpenMapPackageError(null);
    sounds.playClick();

    try {
      const published = await packageAiPropsIntoAddon({
        title: openMapPackageTitle.trim() || `${packagingMapTarget.title || 'Map'} Add-on`,
        description: openMapPackageDesc.trim(),
        customObjects: extracted.elements,
        customTheme: extracted.themes[0],
        isAiGenerated: Boolean(packagingMapTarget.isAiGenerated),
      });
      setOpenMapPackagedAddon(published);
      setAddonThemes(getAllActiveAddonThemes());
      setAvailableAddons((prev) => [
        published,
        ...prev.filter((a) => a.id !== published.id),
      ]);
      sounds.playVictory();
    } catch (err: any) {
      setOpenMapPackageError(
        err?.message || 'Could not package map content into add-on.'
      );
    } finally {
      setIsPackagingOpenMap(false);
    }
  };

  const handleShellBack = () => {
    if (viewMode === 'open' && packagingMapTarget) {
      setPackagingMapTarget(null);
      return;
    }
    if (viewMode === 'ai-options') {
      setViewMode('gameai');
      return;
    }
    onClose();
  };

  const shellTitle =
    viewMode === 'ai-options'
      ? 'Game.ai Settings'
      : viewMode === 'gameai'
      ? 'Game.ai Studio'
      : viewMode === 'open'
      ? 'Saved Maps'
      : 'Map Editor';

  const shellSubtitle =
    viewMode === 'ai-options'
      ? 'Switch AI engine (GAME.AI, Groq, ChatGPT) and inspect live server quota'
      : viewMode === 'gameai'
      ? 'Describe your map once, pick theme and add-ons, then edit your project'
      : viewMode === 'open'
      ? 'Open a saved level or package its custom props into an add-on'
      : 'Choose how you want to build';

  return (
    <FullScreenGlassShell
      title={shellTitle}
      subtitle={shellSubtitle}
      badge={viewMode === 'gameai' || viewMode === 'ai-options' ? 'AI' : undefined}
      icon={
        viewMode === 'gameai' || viewMode === 'ai-options' ? (
          <Bot className="w-5 h-5 text-violet-600 dark:text-violet-300" />
        ) : (
          <Layers className="w-5 h-5 text-indigo-600 dark:text-indigo-300" />
        )
      }
      onBack={handleShellBack}
      backLabel={
        viewMode === 'open' && packagingMapTarget
          ? 'Saved Maps'
          : viewMode === 'ai-options'
          ? 'Back to Game.ai'
          : 'Home'
      }
      maxWidthClass="max-w-4xl"
      headerRight={
        viewMode === 'gameai' ? (
          <button
            type="button"
            onClick={() => {
              sounds.playClick();
              setViewMode('ai-options');
            }}
            className="px-3.5 py-2 rounded-2xl backdrop-blur-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition cursor-pointer"
            title="Open Game.ai Settings & Quota"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Options</span>
          </button>
        ) : undefined
      }
    >
      {/* View 1: Choice Grid */}
      {viewMode === 'choice' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button
              onClick={() => {
                sounds.playClick();
                onNewMap();
              }}
              className="p-6 rounded-3xl backdrop-blur-2xl bg-white/60 hover:bg-white/80 dark:bg-white/[0.08] dark:hover:bg-white/[0.14] border border-white/85 dark:border-white/20 hover:border-indigo-400 flex flex-col items-center text-center transition group shadow-xl cursor-pointer"
            >
              <div className="w-16 h-16 rounded-2xl bg-indigo-500/15 border border-indigo-300 dark:border-indigo-400/40 flex items-center justify-center text-indigo-600 dark:text-indigo-300 mb-4 group-hover:scale-105 transition">
                <FilePlus className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-black text-slate-900 dark:text-white">New Map</h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
                Start from scratch with a fresh canvas, place platforms, hazards, and goal flag.
              </p>
              <div className="mt-5 px-4 py-2.5 rounded-2xl bg-indigo-600 group-hover:bg-indigo-500 text-white text-xs font-black w-full transition shadow-md">
                Create New
              </div>
            </button>

            <button
              onClick={() => {
                sounds.playClick();
                setViewMode('open');
              }}
              className="p-6 rounded-3xl backdrop-blur-2xl bg-white/60 hover:bg-white/80 dark:bg-white/[0.08] dark:hover:bg-white/[0.14] border border-white/85 dark:border-white/20 hover:border-sky-400 flex flex-col items-center text-center transition group shadow-xl cursor-pointer"
            >
              <div className="w-16 h-16 rounded-2xl bg-sky-500/15 border border-sky-300 dark:border-sky-400/40 flex items-center justify-center text-sky-600 dark:text-sky-300 mb-4 group-hover:scale-105 transition">
                <FolderOpen className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-black text-slate-900 dark:text-white">Open Map</h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
                Open and continue editing a map you have already made in your storage.
              </p>
              <div className="mt-5 px-4 py-2.5 rounded-2xl bg-sky-600 group-hover:bg-sky-500 text-white text-xs font-black w-full flex items-center justify-center gap-1.5 transition shadow-md">
                <span>Browse Saved ({localMaps.length})</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </div>
            </button>
          </div>

          {/* Game.ai Card */}
          <div className="w-full p-6 rounded-3xl backdrop-blur-2xl bg-white/60 hover:bg-white/75 dark:bg-white/[0.08] dark:hover:bg-white/[0.12] border border-white/85 dark:border-white/20 flex flex-col sm:flex-row items-center justify-between gap-4 text-left transition group shadow-xl">
            <div
              onClick={() => {
                sounds.playClick();
                setAiError(null);
                setGeneratedProject(null);
                setGeneratedCustomObjects([]);
                setGeneratedCustomTheme(null);
                setGeneratedCustomColors([]);
                setPackagedAddon(null);
                setPackageError(null);
                setAddonTitleInput('');
                setAiPrompt('');
                setSelectedGameMode('Auto');
                setViewMode('gameai');
              }}
              className="flex items-center gap-4 flex-1 cursor-pointer"
            >
              <div className="w-14 h-14 rounded-2xl bg-violet-500/15 border border-violet-300 dark:border-violet-400/40 flex items-center justify-center text-violet-600 dark:text-violet-300 shrink-0 group-hover:scale-105 transition">
                <Bot className="w-7 h-7" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-lg font-black text-slate-900 dark:text-white">Game.ai</h3>
                  <span className="px-2 py-0.5 rounded-full bg-violet-500/15 border border-violet-400/40 text-violet-700 dark:text-violet-300 text-[10px] font-black tracking-wider uppercase flex items-center gap-1">
                    <Sparkles className="w-2.5 h-2.5" />
                    AI
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                  Tell Game.ai what you want with any theme and add-ons, or switch AI engines and check quota in Options.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => {
                  sounds.playClick();
                  setViewMode('ai-options');
                }}
                className="px-4 py-2.5 rounded-2xl bg-white/80 hover:bg-white dark:bg-white/10 dark:hover:bg-white/20 border border-slate-200 dark:border-white/20 text-slate-800 dark:text-white text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer shadow-sm"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-violet-600 dark:text-violet-300" />
                <span>Options</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  sounds.playClick();
                  setAiError(null);
                  setGeneratedProject(null);
                  setGeneratedCustomObjects([]);
                  setGeneratedCustomTheme(null);
                  setGeneratedCustomColors([]);
                  setPackagedAddon(null);
                  setPackageError(null);
                  setAddonTitleInput('');
                  setAiPrompt('');
                  setSelectedGameMode('Auto');
                  setViewMode('gameai');
                }}
                className="flex-1 sm:flex-initial px-4 py-2.5 rounded-2xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-black flex items-center gap-1.5 transition justify-center cursor-pointer shadow-md"
              >
                <span>Use Game.ai</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* View 2: Open Saved Map List */}
      {viewMode === 'open' && (
        <div className="p-6 rounded-3xl backdrop-blur-2xl bg-white/60 dark:bg-white/[0.08] border border-white/85 dark:border-white/20 shadow-xl">
          {packagingMapTarget ? (() => {
            const extracted = extractPackagableContentFromMap(packagingMapTarget);
            return (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Package className="w-4 h-4 text-violet-600 dark:text-violet-300" />
                    <span className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider">
                      Package "{packagingMapTarget.title || 'Map'}" into Add-on
                    </span>
                    {packagingMapTarget.isAiGenerated && (
                      <span className="px-2 py-0.5 rounded-full bg-violet-500/15 border border-violet-400/40 text-violet-700 dark:text-violet-300 text-[10px] font-black uppercase">
                        AI
                      </span>
                    )}
                  </div>
                  <button
                    onClick={() => {
                      sounds.playClick();
                      setPackagingMapTarget(null);
                    }}
                    className="text-xs text-indigo-600 dark:text-indigo-300 hover:text-indigo-800 dark:hover:text-indigo-200 font-bold transition cursor-pointer"
                  >
                    Back to Saved Maps
                  </button>
                </div>

                {extracted.themes.length > 0 && (
                  <div className="p-4 rounded-2xl backdrop-blur-xl bg-white/75 dark:bg-white/10 border border-white dark:border-white/15 space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-900 dark:text-white">
                      <span className="flex items-center gap-1.5">
                        <Palette className="w-3.5 h-3.5 text-sky-600 dark:text-sky-300" />
                        <span>Theme: {extracted.themes[0].name}</span>
                      </span>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase">
                        {extracted.themes[0].celestialType} · {extracted.themes[0].particleType}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {[
                        extracted.themes[0].skyTop,
                        extracted.themes[0].skyBottom,
                        extracted.themes[0].grassTopColor,
                        extracted.themes[0].platformColor,
                        extracted.themes[0].accentColor,
                      ].map((hex, idx) => (
                        <span
                          key={`${hex}_${idx}`}
                          className="w-5 h-5 rounded-md border border-slate-300"
                          style={{ backgroundColor: hex }}
                          title={hex}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {extracted.elements.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-xs font-bold text-slate-700 dark:text-slate-200">
                      Custom Props & Objects ({extracted.elements.length})
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1">
                      {extracted.elements.map((obj) => (
                        <div
                          key={obj.id}
                          className="p-2.5 rounded-xl bg-white/80 dark:bg-white/10 border border-white dark:border-white/15 flex items-center gap-2.5 min-w-0"
                        >
                          <ElementThumbnail type={obj.behavior} customImg={obj.imageDataUrl} size={28} />
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-slate-900 dark:text-white truncate">{obj.name}</div>
                            <div className="text-[10px] text-slate-500 dark:text-slate-400 capitalize">{obj.behavior}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {openMapPackagedAddon ? (
                  <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-400/50 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs text-emerald-900 dark:text-emerald-200 font-bold">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-300 shrink-0" />
                        <span>Packaged "{openMapPackagedAddon.title}" into Add-ons!</span>
                      </div>
                      {openMapPackagedAddon.isAiGenerated && (
                        <span className="px-2 py-0.5 rounded-full bg-violet-500/15 border border-violet-400/40 text-violet-700 dark:text-violet-300 text-[10px] font-black uppercase">
                          AI
                        </span>
                      )}
                    </div>
                    <button
                      onClick={() => setPackagingMapTarget(null)}
                      className="w-full py-2.5 rounded-xl bg-white/85 hover:bg-white dark:bg-white/15 dark:hover:bg-white/25 text-slate-900 dark:text-white text-xs font-bold transition cursor-pointer"
                    >
                      Back to Saved Maps
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <input
                      type="text"
                      maxLength={56}
                      value={openMapPackageTitle}
                      onChange={(e) => setOpenMapPackageTitle(e.target.value)}
                      disabled={isPackagingOpenMap}
                      placeholder="Add-on pack name..."
                      className="w-full rounded-xl bg-white/85 dark:bg-slate-900/60 border border-slate-200 dark:border-white/20 focus:border-violet-500 px-3 py-2 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none"
                    />
                    <input
                      type="text"
                      maxLength={180}
                      value={openMapPackageDesc}
                      onChange={(e) => setOpenMapPackageDesc(e.target.value)}
                      disabled={isPackagingOpenMap}
                      placeholder="Add-on description..."
                      className="w-full rounded-xl bg-white/85 dark:bg-slate-900/60 border border-slate-200 dark:border-white/20 focus:border-violet-500 px-3 py-2 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none"
                    />
                    {openMapPackageError && (
                      <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-400/50 text-xs text-rose-800 dark:text-rose-200 flex items-center gap-1.5">
                        <AlertCircle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-300 shrink-0" />
                        <span>{openMapPackageError}</span>
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={handleConfirmOpenMapPackage}
                      disabled={isPackagingOpenMap}
                      className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white text-xs font-black flex items-center justify-center gap-1.5 shadow-md transition cursor-pointer"
                    >
                      {isPackagingOpenMap ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          <span>Packaging...</span>
                        </>
                      ) : (
                        <>
                          <Package className="w-3.5 h-3.5" />
                          <span>Package into Add-on</span>
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            );
          })() : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-black text-slate-700 dark:text-slate-200 uppercase tracking-wider">
                    Your Saved Maps ({localMaps.length})
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/15 border border-indigo-400/40 text-indigo-700 dark:text-indigo-300 text-[10px] font-mono flex items-center gap-1">
                    <Cloud className="w-3 h-3" />
                    <span>Synced to {currentUsername}</span>
                  </span>
                </div>
                <button
                  onClick={() => {
                    sounds.playClick();
                    setViewMode('choice');
                  }}
                  className="text-xs text-indigo-600 dark:text-indigo-300 hover:text-indigo-800 dark:hover:text-indigo-200 font-bold transition cursor-pointer"
                >
                  All Editor Options
                </button>
              </div>

              {isLoading ? (
                <div className="p-10 rounded-2xl bg-white/55 dark:bg-white/10 border border-white dark:border-white/15 text-center flex flex-col items-center justify-center space-y-2">
                  <RefreshCw className="w-6 h-6 text-indigo-600 dark:text-indigo-300 animate-spin" />
                  <p className="text-xs text-slate-700 dark:text-slate-200 font-bold">Syncing maps to {currentUsername}...</p>
                </div>
              ) : localMaps.length === 0 ? (
                <div className="p-10 rounded-2xl bg-white/55 dark:bg-white/10 border border-white dark:border-white/15 text-center flex flex-col items-center">
                  <div className="p-3 rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-300 mb-3">
                    <FolderOpen className="w-6 h-6" />
                  </div>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">No maps found for {currentUsername}</p>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 mb-4">
                    Create a map now and it will automatically sync to your username.
                  </p>
                  <button
                    onClick={() => {
                      sounds.playClick();
                      onNewMap();
                    }}
                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition cursor-pointer"
                  >
                    Create New Map
                  </button>
                </div>
              ) : (
                <div className="space-y-2.5 max-h-[60vh] overflow-y-auto pr-1">
                  {localMaps.map((m) => {
                    const canPackage = extractPackagableContentFromMap(m).hasContent;
                    return (
                      <div
                        key={m.id}
                        onClick={() => handleSelectMap(m)}
                        className="p-3.5 rounded-2xl backdrop-blur-xl bg-white/75 hover:bg-white dark:bg-white/[0.09] dark:hover:bg-white/[0.15] border border-white dark:border-white/15 hover:border-indigo-300 dark:hover:border-indigo-400/50 flex items-center justify-between gap-3 transition cursor-pointer group shadow-sm"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="p-2.5 rounded-xl bg-indigo-500/15 border border-indigo-200 dark:border-indigo-400/40 text-indigo-600 dark:text-indigo-300 shrink-0">
                            {m.isAiGenerated ? (
                              <Bot className="w-5 h-5 text-violet-600 dark:text-violet-300" />
                            ) : (
                              <Layers className="w-5 h-5" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 min-w-0">
                              <h4 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                                {m.title || 'Untitled Map'}
                              </h4>
                              {m.isAiGenerated && (
                                <span className="px-2 py-0.5 rounded-full bg-violet-500/15 border border-violet-400/40 text-violet-700 dark:text-violet-300 text-[10px] font-black tracking-wider uppercase shrink-0 flex items-center gap-1">
                                  <Sparkles className="w-2.5 h-2.5" />
                                  AI
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-2 text-[11px] text-slate-600 dark:text-slate-300 mt-0.5 flex-wrap">
                              <span>{m.elements.length} elements</span>
                              <span>·</span>
                              <span className="flex items-center gap-1">
                                {m.customTheme && (
                                  <span
                                    className="w-2 h-2 rounded-full inline-block"
                                    style={{ backgroundColor: m.customTheme.accentColor }}
                                  />
                                )}
                                {m.theme || 'Grassland'}
                              </span>
                              {m.gameMode && m.gameMode !== 'classic' && (
                                <>
                                  <span>·</span>
                                  <span className="text-amber-700 dark:text-amber-300 font-semibold">
                                    {GAME_MODE_LABELS[m.gameMode]}
                                  </span>
                                </>
                              )}
                              <span>·</span>
                              <span className="font-mono text-slate-500 dark:text-slate-400">{m.id}</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {canPackage && (
                            <button
                              onClick={(e) => handleStartOpenMapPackage(e, m)}
                              className="px-2.5 py-1.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-[11px] font-bold flex items-center gap-1 transition cursor-pointer"
                              title="Package custom props and theme into an add-on"
                            >
                              <Package className="w-3.5 h-3.5" />
                              <span className="hidden sm:inline">Package</span>
                            </button>
                          )}
                          <button
                            onClick={(e) => handleDeleteSavedMap(e, m.id)}
                            className="p-2 rounded-xl bg-white/80 hover:bg-rose-500/15 dark:bg-white/10 dark:hover:bg-rose-500/25 text-slate-500 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-300 border border-slate-200 dark:border-white/15 hover:border-rose-300 transition cursor-pointer"
                            title="Delete from storage"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                          <button className="px-3 py-1.5 rounded-xl bg-indigo-600 group-hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1 transition">
                            <span>Open</span>
                            <ChevronRight className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* View 3: Game.ai Creation & One-Time Generated Project */}
      {viewMode === 'gameai' && (
        <div className="p-6 rounded-3xl backdrop-blur-2xl bg-white/60 dark:bg-white/[0.08] border border-white/85 dark:border-white/20 shadow-xl space-y-5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-black text-violet-700 dark:text-violet-300 uppercase tracking-wider flex items-center gap-1.5">
                <Bot className="w-4 h-4" />
                <span>{generatedProject ? 'Project Created' : 'New Game.ai Project'}</span>
              </span>
              <button
                type="button"
                onClick={() => {
                  sounds.playClick();
                  setViewMode('ai-options');
                }}
                className="px-2.5 py-0.5 rounded-full bg-white/80 hover:bg-white dark:bg-white/10 dark:hover:bg-white/20 border border-slate-200 dark:border-white/20 text-[11px] font-bold text-indigo-700 dark:text-indigo-200 transition cursor-pointer"
                title="Change AI engine or open Options"
              >
                Engine: {activeProvider === 'groq' ? 'Groq' : activeProvider === 'chatgpt' ? 'ChatGPT' : 'GAME.AI'}
              </button>
            </div>
            <button
              onClick={() => {
                sounds.playClick();
                setViewMode('choice');
              }}
              className="text-xs text-indigo-600 dark:text-indigo-300 hover:text-indigo-800 dark:hover:text-indigo-200 font-bold transition cursor-pointer"
            >
              All Editor Options
            </button>
          </div>

          {generatedProject ? (
            <div className="space-y-4">
              <div className="p-5 rounded-2xl backdrop-blur-xl bg-white/80 dark:bg-white/10 border border-violet-300 dark:border-violet-400/40 shadow-md space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="p-3 rounded-2xl bg-violet-500/15 border border-violet-300 dark:border-violet-400/40 text-violet-600 dark:text-violet-300 shrink-0">
                      <Bot className="w-6 h-6" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-base font-black text-slate-900 dark:text-white truncate">
                          {generatedProject.title}
                        </h3>
                        <span className="px-2 py-0.5 rounded-full bg-violet-500/15 border border-violet-400/40 text-violet-700 dark:text-violet-300 text-[10px] font-black tracking-wider uppercase flex items-center gap-1 shrink-0">
                          <Sparkles className="w-2.5 h-2.5" />
                          AI
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                        {generatedProject.description}
                      </p>
                    </div>
                  </div>
                  <span className="font-mono text-[11px] px-2.5 py-1 rounded-lg bg-indigo-500/10 border border-indigo-200 dark:border-indigo-400/40 text-indigo-700 dark:text-indigo-200 shrink-0">
                    {generatedProject.id}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="px-2.5 py-1 rounded-full bg-white dark:bg-white/10 border border-slate-200 dark:border-white/15 text-slate-700 dark:text-slate-200 font-semibold">
                    Theme: {generatedProject.theme}
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-white dark:bg-white/10 border border-slate-200 dark:border-white/15 text-slate-700 dark:text-slate-200 font-semibold">
                    Difficulty: {generatedProject.difficulty}
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-400/40 text-amber-800 dark:text-amber-200 font-semibold">
                    Mode: {GAME_MODE_LABELS[generatedProject.gameMode || 'classic']}
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-white dark:bg-white/10 border border-slate-200 dark:border-white/15 text-slate-700 dark:text-slate-200 font-semibold">
                    {generatedProject.elements.length} elements
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-sky-500/10 border border-sky-300/60 dark:border-sky-400/35 text-[11px] text-slate-700 dark:text-slate-200 font-medium">
                  Game.ai created this project once and saved it to your maps with an AI tag. Open it now to edit and verify it.
                </div>

                {(generatedCustomObjects.length > 0 || generatedCustomTheme || generatedCustomColors.length > 0) && (
                  <div className="p-4 rounded-2xl bg-violet-500/10 border border-violet-300/70 dark:border-violet-400/40 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Wand2 className="w-4 h-4 text-violet-600 dark:text-violet-300" />
                        <span className="text-xs font-black text-slate-900 dark:text-white">
                          AI-Coded Theme, Colors & Custom Objects
                        </span>
                      </div>
                      <span className="px-2 py-0.5 rounded-full bg-violet-500/15 border border-violet-400/40 text-violet-700 dark:text-violet-300 text-[10px] font-black tracking-wider uppercase flex items-center gap-1">
                        <Sparkles className="w-2.5 h-2.5" />
                        AI
                      </span>
                    </div>

                    {generatedCustomTheme && (
                      <div className="p-3 rounded-xl bg-white/85 dark:bg-white/10 border border-white dark:border-white/15 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                            <Palette className="w-3.5 h-3.5 text-sky-600 dark:text-sky-300" />
                            <span>Theme: {generatedCustomTheme.name}</span>
                          </span>
                          <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase">
                            {generatedCustomTheme.celestialType} · {generatedCustomTheme.particleType}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {[
                            generatedCustomTheme.skyTop,
                            generatedCustomTheme.skyBottom,
                            generatedCustomTheme.grassTopColor,
                            generatedCustomTheme.platformColor,
                            generatedCustomTheme.accentColor,
                          ].map((hex, i) => (
                            <span
                              key={`${hex}_${i}`}
                              className="w-4 h-4 rounded border border-slate-300 dark:border-white/25"
                              style={{ backgroundColor: hex }}
                              title={hex}
                            />
                          ))}
                          {generatedCustomColors.map((c) => (
                            <span
                              key={c.id}
                              className="px-1.5 py-0.5 rounded bg-white dark:bg-white/15 border border-slate-200 dark:border-white/20 text-[10px] text-slate-700 dark:text-slate-200 flex items-center gap-1"
                            >
                              <span
                                className="w-2.5 h-2.5 rounded-full inline-block"
                                style={{ backgroundColor: c.hex }}
                              />
                              {c.name}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {generatedCustomObjects.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {generatedCustomObjects.map((obj) => (
                          <div
                            key={obj.id}
                            className="p-2.5 rounded-xl bg-white/85 dark:bg-white/10 border border-white dark:border-white/15 flex items-center gap-2.5 min-w-0"
                          >
                            <ElementThumbnail
                              type={obj.behavior}
                              customImg={obj.imageDataUrl}
                              size={32}
                            />
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                {obj.name}
                              </div>
                              <div className="text-[10px] text-slate-500 dark:text-slate-400 capitalize">
                                {obj.behavior} · {obj.defaultW}x{obj.defaultH}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {packagedAddon ? (
                      <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-400/50 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-xs text-emerald-900 dark:text-emerald-200 font-bold">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-300 shrink-0" />
                          <span>Packaged "{packagedAddon.title}" into Add-ons</span>
                        </div>
                        <span className="px-2 py-0.5 rounded-full bg-violet-500/15 border border-violet-400/40 text-violet-700 dark:text-violet-300 text-[10px] font-black tracking-wider uppercase flex items-center gap-1">
                          <Sparkles className="w-2.5 h-2.5" />
                          AI
                        </span>
                      </div>
                    ) : (
                      <div className="space-y-2 pt-1">
                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            type="text"
                            maxLength={56}
                            value={addonTitleInput}
                            onChange={(e) => setAddonTitleInput(e.target.value)}
                            disabled={isPackagingAddon}
                            placeholder="Add-on pack name..."
                            className="flex-1 rounded-xl bg-white/90 dark:bg-slate-900/60 border border-slate-200 dark:border-white/20 focus:border-violet-500 px-3 py-2 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={handlePackageIntoAddon}
                            disabled={isPackagingAddon}
                            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white text-xs font-black flex items-center justify-center gap-1.5 shadow-md transition cursor-pointer shrink-0"
                          >
                            {isPackagingAddon ? (
                              <>
                                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                <span>Packaging...</span>
                              </>
                            ) : (
                              <>
                                <Package className="w-3.5 h-3.5" />
                                <span>Package into Add-on</span>
                              </>
                            )}
                          </button>
                        </div>
                        {packageError && (
                          <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-400/50 text-[11px] text-rose-800 dark:text-rose-200 flex items-center gap-1.5">
                            <AlertCircle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-300 shrink-0" />
                            <span>{packageError}</span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                  <button
                    onClick={() => handleSelectMap(generatedProject)}
                    className="flex-1 py-3 px-4 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-black flex items-center justify-center gap-2 shadow-md transition cursor-pointer"
                  >
                    <Pencil className="w-4 h-4" />
                    <span>Open & Edit Project</span>
                  </button>
                  <button
                    onClick={() => {
                      sounds.playClick();
                      setViewMode('open');
                    }}
                    className="py-3 px-4 rounded-xl bg-white/85 hover:bg-white dark:bg-white/10 dark:hover:bg-white/20 border border-slate-200 dark:border-white/20 text-slate-800 dark:text-white text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
                  >
                    <FolderOpen className="w-4 h-4 text-sky-600 dark:text-sky-300" />
                    <span>View in Open Map</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <form onSubmit={handleGenerateWithAi} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-800 dark:text-slate-200 block mb-1.5">
                  What do you want Game.ai to make?
                </label>
                <textarea
                  rows={3}
                  maxLength={500}
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  disabled={isGeneratingAi}
                  placeholder="Describe your map idea: terrain, jumps, chaser enemies, traps, secrets, or boss climb..."
                  className="w-full rounded-2xl backdrop-blur-md bg-white/80 dark:bg-slate-900/60 border border-white/80 dark:border-white/20 focus:border-violet-500 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none resize-none transition"
                />
              </div>

              {/* Selectable Copy-Paste Prompt for Another AI (.cag) */}
              <div className="rounded-2xl backdrop-blur-xl bg-white/60 dark:bg-white/10 border border-white/80 dark:border-white/20 p-3.5 space-y-3">
                <button
                  type="button"
                  onClick={() => {
                    sounds.playClick();
                    setExternalCagError(null);
                    setUseExternalAiPrompt((prev) => !prev);
                  }}
                  className="w-full flex items-center justify-between gap-3 text-left cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`p-2 rounded-xl border transition shrink-0 ${
                        useExternalAiPrompt
                          ? 'bg-sky-500/20 border-sky-400/60 text-sky-700 dark:text-sky-300'
                          : 'bg-white/70 dark:bg-white/10 border-white/80 dark:border-white/20 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      <Copy className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-black text-slate-900 dark:text-white">
                        Copy Prompt for Another AI (.cag)
                      </div>
                      <div className="text-[11px] text-slate-600 dark:text-slate-300">
                        Select to paste into any AI, type what you want, and generate a .cag file to upload
                      </div>
                    </div>
                  </div>
                  <div
                    className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition ${
                      useExternalAiPrompt
                        ? 'bg-sky-600 border-sky-500 text-white'
                        : 'bg-white/80 dark:bg-white/10 border-slate-300 dark:border-white/25 text-transparent'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5" />
                  </div>
                </button>

                {useExternalAiPrompt && (
                  <div className="space-y-2.5 pt-1 border-t border-white/70 dark:border-white/15">
                    <textarea
                      ref={externalPromptTextareaRef}
                      readOnly
                      rows={7}
                      onFocus={(e) => e.currentTarget.select()}
                      onClick={(e) => e.currentTarget.select()}
                      value={buildExternalAiCagPrompt(
                        aiPrompt,
                        selectedTheme,
                        selectedDifficulty,
                        selectedGameMode
                      )}
                      className="w-full rounded-xl backdrop-blur-md bg-white/75 dark:bg-slate-950/60 border border-white/80 dark:border-white/20 px-3 py-2 text-[11px] font-mono text-slate-800 dark:text-slate-100 focus:outline-none focus:border-sky-500 resize-y"
                    />

                    <input
                      ref={externalCagInputRef}
                      type="file"
                      accept=".cag,.json"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (!file) return;
                        setExternalCagError(null);
                        setIsImportingCag(true);
                        try {
                          const imported = await importMapFromCagFile(file);
                          saveLocalMap(imported);
                          setLocalMaps((prev) => [
                            imported,
                            ...prev.filter((m) => m.id !== imported.id),
                          ]);
                          sounds.playClick();
                          onOpenMap(imported);
                        } catch (err) {
                          setExternalCagError(
                            err instanceof Error
                              ? err.message
                              : 'Could not read that .cag file.'
                          );
                        } finally {
                          setIsImportingCag(false);
                        }
                      }}
                      className="hidden"
                    />

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          sounds.playClick();
                          const text = buildExternalAiCagPrompt(
                            aiPrompt,
                            selectedTheme,
                            selectedDifficulty,
                            selectedGameMode
                          );
                          try {
                            await navigator.clipboard.writeText(text);
                            setCopiedExternalPrompt(true);
                            setTimeout(() => setCopiedExternalPrompt(false), 2000);
                          } catch {
                            externalPromptTextareaRef.current?.focus();
                            externalPromptTextareaRef.current?.select();
                          }
                        }}
                        className="px-3.5 py-2 rounded-xl backdrop-blur-md bg-sky-600/90 hover:bg-sky-500 text-white text-xs font-black flex items-center gap-1.5 shadow-sm transition cursor-pointer"
                      >
                        {copiedExternalPrompt ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>Copied Prompt</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copy Prompt</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          sounds.playClick();
                          externalPromptTextareaRef.current?.focus();
                          externalPromptTextareaRef.current?.select();
                        }}
                        className="px-3 py-2 rounded-xl backdrop-blur-md bg-white/80 hover:bg-white dark:bg-white/10 dark:hover:bg-white/20 border border-white/80 dark:border-white/20 text-slate-800 dark:text-white text-xs font-bold transition cursor-pointer"
                      >
                        Select Text
                      </button>

                      <button
                        type="button"
                        disabled={isImportingCag}
                        onClick={() => {
                          sounds.playClick();
                          setExternalCagError(null);
                          externalCagInputRef.current?.click();
                        }}
                        className="px-3 py-2 rounded-xl backdrop-blur-md bg-emerald-600/90 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-black flex items-center gap-1.5 shadow-sm transition cursor-pointer ml-auto"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>{isImportingCag ? 'Uploading...' : 'Upload .cag'}</span>
                      </button>
                    </div>

                    {externalCagError && (
                      <div className="p-2.5 rounded-xl backdrop-blur-md bg-rose-500/15 border border-rose-400/50 text-[11px] text-rose-800 dark:text-rose-200 font-semibold flex items-center gap-1.5">
                        <AlertCircle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-300 shrink-0" />
                        <span>{externalCagError}</span>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-800 dark:text-slate-200 mb-1.5 flex items-center gap-1.5">
                    <Palette className="w-3.5 h-3.5 text-sky-600 dark:text-sky-300" />
                    <span>Theme</span>
                  </label>
                  <select
                    value={selectedTheme}
                    onChange={(e) => setSelectedTheme(e.target.value as ThemeType | 'Auto' | 'Custom')}
                    disabled={isGeneratingAi}
                    className="w-full rounded-xl bg-white/85 dark:bg-slate-900/75 border border-slate-200 dark:border-white/20 focus:border-violet-500 px-3 py-2 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none cursor-pointer"
                  >
                    {THEME_OPTIONS.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                    {addonThemes.map((at) => (
                      <option key={at.id} value={at.name}>
                        {at.name} (Add-on Theme)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-800 dark:text-slate-200 mb-1.5 flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-300" />
                    <span>Difficulty</span>
                  </label>
                  <select
                    value={selectedDifficulty}
                    onChange={(e) =>
                      setSelectedDifficulty(e.target.value as DifficultyType | 'Auto')
                    }
                    disabled={isGeneratingAi}
                    className="w-full rounded-xl bg-white/85 dark:bg-slate-900/75 border border-slate-200 dark:border-white/20 focus:border-violet-500 px-3 py-2 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none cursor-pointer"
                  >
                    {DIFFICULTY_OPTIONS.map((d) => (
                      <option key={d} value={d}>
                        {d === 'Auto' ? 'Auto (Match Prompt)' : d}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-800 dark:text-slate-200 mb-1.5 flex items-center gap-1.5">
                    <Gamepad2 className="w-3.5 h-3.5 text-amber-600 dark:text-amber-300" />
                    <span>Game Mode</span>
                  </label>
                  <select
                    value={selectedGameMode}
                    onChange={(e) =>
                      setSelectedGameMode(e.target.value as MapGameMode | 'Auto')
                    }
                    disabled={isGeneratingAi}
                    className="w-full rounded-xl bg-white/85 dark:bg-slate-900/75 border border-slate-200 dark:border-white/20 focus:border-violet-500 px-3 py-2 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none cursor-pointer"
                  >
                    {GAME_MODE_OPTIONS.map((gm) => (
                      <option key={gm.value} value={gm.value}>
                        {gm.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-800 dark:text-slate-200 mb-1.5 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Package className="w-3.5 h-3.5 text-violet-600 dark:text-violet-300" />
                    <span>Select Add-ons for Game.ai</span>
                  </span>
                  <span className="text-[11px] font-normal text-slate-500 dark:text-slate-400">
                    {selectedAddonIds.length} selected
                  </span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-44 overflow-y-auto pr-1">
                  {availableAddons.map((addon) => {
                    const isSelected = selectedAddonIds.includes(addon.id);
                    const elementCount = addon.elements?.length || 0;
                    return (
                      <button
                        key={addon.id}
                        type="button"
                        disabled={isGeneratingAi}
                        onClick={() => toggleAddonSelection(addon.id)}
                        className={`p-2.5 rounded-xl border text-left flex items-center justify-between gap-2 transition cursor-pointer ${
                          isSelected
                            ? 'bg-violet-500/15 dark:bg-violet-500/25 border-violet-400 text-slate-900 dark:text-white'
                            : 'bg-white/75 hover:bg-white dark:bg-white/10 dark:hover:bg-white/15 border-white dark:border-white/15 text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold truncate">
                              {addon.title}
                            </span>
                            {addon.isAiGenerated && (
                              <span className="px-1.5 py-0.2 rounded-full bg-violet-500/15 border border-violet-400/40 text-violet-700 dark:text-violet-300 text-[9px] font-black uppercase shrink-0 flex items-center gap-0.5">
                                <Sparkles className="w-2.5 h-2.5" />
                                AI
                              </span>
                            )}
                            {isAddonInstalled(addon.id) && (
                              <span className="px-1.5 py-0.2 rounded bg-emerald-500/15 border border-emerald-400/40 text-emerald-700 dark:text-emerald-300 text-[9px] font-bold uppercase shrink-0">
                                Installed
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                            {elementCount} element{elementCount === 1 ? '' : 's'}
                          </div>
                        </div>
                        <div
                          className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition ${
                            isSelected
                              ? 'bg-violet-600 border-violet-600 text-white'
                              : 'bg-white dark:bg-white/10 border-slate-300 dark:border-white/25 text-transparent'
                          }`}
                        >
                          <Check className="w-3.5 h-3.5" />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-white/75 dark:bg-white/10 border border-white dark:border-white/15 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`p-2 rounded-xl border transition shrink-0 ${
                      allowCustomProps
                        ? 'bg-violet-500/15 border-violet-400 text-violet-700 dark:text-violet-300'
                        : 'bg-slate-100 dark:bg-white/10 border-slate-200 dark:border-white/15 text-slate-500 dark:text-slate-300'
                    }`}
                  >
                    <Wand2 className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 dark:text-white">
                      Let Game.ai make props, themes, and custom objects.
                    </div>
                    <div className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
                      Game.ai will code custom themes, vector props, blocks, traps, and avatar colors you can package into an AI add-on.
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={allowCustomProps}
                  aria-label="Let Game.ai make props and custom objects."
                  disabled={isGeneratingAi}
                  onClick={() => {
                    sounds.playClick();
                    setAllowCustomProps((prev) => !prev);
                  }}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors duration-200 focus:outline-none disabled:opacity-60 ${
                    allowCustomProps
                      ? 'bg-violet-600 border-violet-600'
                      : 'bg-slate-300 dark:bg-slate-700 border-slate-300 dark:border-slate-600'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform duration-200 ${
                      allowCustomProps ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              {aiError && (
                <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-400/50 text-xs text-rose-800 dark:text-rose-200 font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-300 shrink-0" />
                  <span>{aiError}</span>
                </div>
              )}

              <div className="p-2.5 rounded-xl bg-white/70 dark:bg-white/10 border border-white dark:border-white/15 text-[11px] text-slate-600 dark:text-slate-300 text-center">
                Game.ai builds the map once as a new project with an AI tag, then you can edit it yourself.
              </div>

              <button
                type="submit"
                disabled={isGeneratingAi}
                className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 disabled:opacity-70 disabled:cursor-wait text-white text-xs font-black flex items-center justify-center gap-2 shadow-lg transition cursor-pointer"
              >
                {isGeneratingAi ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Game.ai is designing your 5-section level...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Make Map Project with Game.ai</span>
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      )}

      {/* View 4: Game.ai Settings */}
      {viewMode === 'ai-options' && (
        <GameAiSettingsPanel onProviderChange={(p) => setActiveProvider(p)} />
      )}
    </FullScreenGlassShell>
  );
};
