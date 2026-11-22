import React, { useState, useEffect, useRef, useCallback } from 'react';
import { AvatarConfig, GameMap, GameWorld } from '../types';
import { AvatarRenderer } from './AvatarRenderer';
import { AvatarCustomizer } from './AvatarCustomizer';
import { AddonHubModal } from './AddonHubModal';
import { ProfileModal } from './ProfileModal';
import { MapEditorChoiceModal } from './MapEditorChoiceModal';
import { VersionLogModal } from './VersionLogModal';
import { AuthModal } from './AuthModal';
import { TutorialModal } from './TutorialModal';
import { SettingsModal } from './SettingsModal';
import { CreatePickerModal } from './CreatePickerModal';
import { ExplorePickerModal } from './ExplorePickerModal';
import { PartyPickerModal } from './PartyPickerModal';
import { PWAInstallButton } from './PWAInstallButton';
import { PartyScope } from '../services/partyService';
import { useAdvancedPluginsEnabled } from '../services/pluginService';
import {
  useConsoleMode,
  focusFirstInActiveScope,
} from '../services/gamepadService';
import { isHalloweenEnabled, isChristmasEnabled, isThanksgivingEnabled } from '../services/addonService';
import {
  fetchUserMaps,
  fetchAllExploreMaps,
  getLocalMaps,
  deleteMapFromEverywhere,
  getCurrentUsername,
  getMyCreatorId,
} from '../services/mapStorage';
import { DEFAULT_MAPS } from '../services/defaultMaps';
import { sounds } from '../services/sound';
import {
  Play,
  Hammer,
  Compass,
  Volume2,
  VolumeX,
  Package,
  User,
  Plus,
  Lock,
  HelpCircle,
  Snowflake,
  Sparkles,
  Bot,
  Menu,
  Settings,
  X,
  Trash2,
  Pencil,
  RefreshCw,
  Search,
  Layers,
  Shuffle,
  Users,
  Blocks,
} from 'lucide-react';

interface TitleScreenProps {
  avatar: AvatarConfig;
  onUpdateAvatar: (updated: AvatarConfig) => void;
  onStartEditor: (mapToOpen?: GameMap | null) => void;
  onExplore: () => void;
  onExploreWorlds?: () => void;
  onCreateWorld?: () => void;
  onPlayRandom: () => void;
  onOpenAddon?: (studio?: boolean) => void;
  onOpenPlugins?: (studio?: boolean) => void;
  onPlayMap?: (map: GameMap) => void;
  onPlayWorld?: (world: GameWorld) => void;
  onOpenWifiParty?: (scope?: PartyScope) => void;
  activePartyCode?: string | null;
}

const HomescreenPumpkin: React.FC<{ size?: number; isJackOLantern?: boolean }> = ({
  size = 44,
  isJackOLantern = false,
}) => (
  <div className="relative inline-block select-none pointer-events-none">
    {isJackOLantern && (
      <div className="absolute inset-0 rounded-full bg-orange-400/40 blur-xl animate-pulse" />
    )}
    <svg width={size} height={size * 0.9} viewBox="0 0 40 36" className="relative z-10 drop-shadow-lg">
      <path d="M 19 8 C 19 3, 23 2, 25 4" fill="none" stroke="#15803d" strokeWidth="2.5" strokeLinecap="round" />
      <ellipse cx="11" cy="22" rx="9" ry="12" fill="#c2410c" />
      <ellipse cx="29" cy="22" rx="9" ry="12" fill="#c2410c" />
      <ellipse cx="15" cy="22" rx="8" ry="13" fill="#ea580c" />
      <ellipse cx="25" cy="22" rx="8" ry="13" fill="#ea580c" />
      <ellipse cx="20" cy="22" rx="7" ry="13.5" fill="#f97316" />
      {isJackOLantern && (
        <>
          <polygon points="12,19 16,19 14,15" fill="#fef08a" />
          <polygon points="24,19 28,19 26,15" fill="#fef08a" />
          <polygon points="19,21 21,21 20,19" fill="#fef08a" />
          <path d="M 12 25 L 15 28 L 17 26 L 20 28.5 L 23 26 L 25 28 L 28 25 L 26 29 L 14 29 Z" fill="#fef08a" />
        </>
      )}
    </svg>
  </div>
);

const HomescreenSnowman: React.FC<{ size?: number }> = ({ size = 58 }) => (
  <div className="relative inline-block select-none pointer-events-none">
    <div className="absolute inset-0 rounded-full bg-cyan-300/30 blur-xl" />
    <svg width={size} height={size * 1.3} viewBox="0 0 50 65" className="relative z-10 drop-shadow-lg">
      <circle cx="25" cy="48" r="15" fill="#f8fafc" stroke="#94a3b8" strokeWidth="1.5" />
      <circle cx="25" cy="30" r="11" fill="#f8fafc" stroke="#94a3b8" strokeWidth="1.5" />
      <circle cx="25" cy="27" r="1.5" fill="#0f172a" />
      <circle cx="25" cy="33" r="1.5" fill="#0f172a" />
      <circle cx="25" cy="15" r="8" fill="#ffffff" stroke="#94a3b8" strokeWidth="1.5" />
      <circle cx="22" cy="14" r="1.2" fill="#0f172a" />
      <circle cx="28" cy="14" r="1.2" fill="#0f172a" />
      <polygon points="25,16 32,17 25,18.5" fill="#ea580c" />
      <circle cx="22" cy="20" r="0.7" fill="#0f172a" />
      <circle cx="24" cy="21" r="0.7" fill="#0f172a" />
      <circle cx="26" cy="21" r="0.7" fill="#0f172a" />
      <circle cx="28" cy="20" r="0.7" fill="#0f172a" />
      <rect x="17" y="21" width="16" height="3" rx="1.5" fill="#dc2626" />
      <rect x="27" y="22" width="3" height="7" rx="1" fill="#16a34a" />
      <line x1="14" y1="30" x2="6" y2="24" stroke="#78350f" strokeWidth="2" strokeLinecap="round" />
      <line x1="36" y1="30" x2="44" y2="24" stroke="#78350f" strokeWidth="2" strokeLinecap="round" />
      <rect x="18" y="7" width="14" height="2" fill="#1e293b" />
      <rect x="20" y="0" width="10" height="7.5" fill="#1e293b" />
      <rect x="20" y="5.5" width="10" height="2" fill="#dc2626" />
    </svg>
  </div>
);

const HomescreenPresent: React.FC<{ size?: number; color?: string; ribbonColor?: string }> = ({
  size = 44,
  color = '#dc2626',
  ribbonColor = '#facc15',
}) => (
  <div className="relative inline-block select-none pointer-events-none">
    <div className="absolute inset-0 rounded-xl bg-red-400/25 blur-lg" />
    <svg width={size} height={size} viewBox="0 0 40 40" className="relative z-10 drop-shadow-lg">
      <rect x="4" y="10" width="32" height="26" rx="3" fill={color} stroke="#991b1b" strokeWidth="1" />
      <rect x="16" y="10" width="8" height="26" fill={ribbonColor} />
      <rect x="4" y="20" width="32" height="6" fill={ribbonColor} />
      <ellipse cx="14" cy="7" rx="5" ry="3.5" transform="rotate(-25 14 7)" fill={ribbonColor} />
      <ellipse cx="26" cy="7" rx="5" ry="3.5" transform="rotate(25 26 7)" fill={ribbonColor} />
      <circle cx="20" cy="8" r="3" fill="#eab308" />
    </svg>
  </div>
);

const HomeScreenSnowCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let isRunning = true;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const flakes = Array.from({ length: 70 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: 1.4 + Math.random() * 2.6,
      vy: 0.6 + Math.random() * 1.4,
      vx: (Math.random() - 0.5) * 0.7,
      a: 0.45 + Math.random() * 0.5,
    }));

    const render = () => {
      if (!isRunning) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const f of flakes) {
        f.y += f.vy;
        f.x += f.vx + Math.sin(f.y * 0.02) * 0.3;
        if (f.y > canvas.height) {
          f.y = -5;
          f.x = Math.random() * canvas.width;
        }
        if (f.x < -10) f.x = canvas.width + 5;
        if (f.x > canvas.width + 10) f.x = -5;

        ctx.fillStyle = `rgba(255, 255, 255, ${f.a})`;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);

    return () => {
      isRunning = false;
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return <canvas ref={canvasRef} className="absolute inset-0 pointer-events-none z-10 w-full h-full" />;
};

export const TitleScreen: React.FC<TitleScreenProps> = ({
  avatar,
  onUpdateAvatar,
  onStartEditor,
  onExplore,
  onExploreWorlds,
  onCreateWorld,
  onPlayRandom,
  onOpenAddon,
  onOpenPlugins,
  onPlayMap,
  onPlayWorld,
  onOpenWifiParty,
  activePartyCode,
}) => {
  const advancedPluginsEnabled = useAdvancedPluginsEnabled();
  const [showMenuDrawer, setShowMenuDrawer] = useState(false);
  const [showCreatePicker, setShowCreatePicker] = useState(false);
  const [showExplorePicker, setShowExplorePicker] = useState(false);
  const [showPartyPicker, setShowPartyPicker] = useState(false);
  const [showCustomizer, setShowCustomizer] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [showAddonHub, setShowAddonHub] = useState(false);
  const [showEditorChoice, setShowEditorChoice] = useState(false);
  const [editorInitialView, setEditorInitialView] = useState<'choice' | 'open' | 'gameai' | 'ai-options'>('choice');
  const [showVersionLog, setShowVersionLog] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showTutorialModal, setShowTutorialModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [settingsInitialTab, setSettingsInitialTab] = useState<'general' | 'gameai'>('general');
  const [isMuted, setIsMuted] = useState(sounds.getMuted());
  const [halloweenActive, setHalloweenActive] = useState(isHalloweenEnabled());
  const [christmasActive, setChristmasActive] = useState(isChristmasEnabled());
  const [thanksgivingActive, setThanksgivingActive] = useState(isThanksgivingEnabled());
  const consoleMode = useConsoleMode();

  const hasSubModalOpen = Boolean(
    showCreatePicker ||
      showExplorePicker ||
      showPartyPicker ||
      showCustomizer ||
      showProfile ||
      showAddonHub ||
      showEditorChoice ||
      showVersionLog ||
      showAuthModal ||
      showTutorialModal ||
      showSettingsModal
  );

  useEffect(() => {
    const handleConsoleMenuToggle = () => {
      if (hasSubModalOpen) return;
      sounds.playClick();
      setShowMenuDrawer((prev) => !prev);
    };
    window.addEventListener('cag_console_menu_toggle', handleConsoleMenuToggle);
    return () => {
      window.removeEventListener('cag_console_menu_toggle', handleConsoleMenuToggle);
    };
  }, [hasSubModalOpen]);

  useEffect(() => {
    if (showMenuDrawer && consoleMode) {
      const id = requestAnimationFrame(() => {
        focusFirstInActiveScope();
      });
      return () => cancelAnimationFrame(id);
    }
  }, [showMenuDrawer, consoleMode]);

  const [userMaps, setUserMaps] = useState<GameMap[]>(() => getLocalMaps());
  const [loadingMaps, setLoadingMaps] = useState(false);
  const [mapQuery, setMapQuery] = useState('');

  const [explorePool, setExplorePool] = useState<GameMap[]>(() => DEFAULT_MAPS);
  const [randomFiveMaps, setRandomFiveMaps] = useState<GameMap[]>(() => DEFAULT_MAPS.slice(0, 5));
  const [loadingRandomMaps, setLoadingRandomMaps] = useState(false);

  const pickFiveRandomMaps = useCallback((pool: GameMap[]): GameMap[] => {
    const source = pool.length > 0 ? pool : DEFAULT_MAPS;
    const copy = [...source];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy.slice(0, 5);
  }, []);

  const loadUserMaps = useCallback(async () => {
    setLoadingMaps(true);
    try {
      const maps = await fetchUserMaps(getCurrentUsername(), getMyCreatorId());
      setUserMaps(maps);
    } catch {
      setUserMaps(getLocalMaps());
    } finally {
      setLoadingMaps(false);
    }
  }, []);

  const loadRandomFiveMaps = useCallback(async () => {
    setLoadingRandomMaps(true);
    try {
      const allMaps = await fetchAllExploreMaps();
      const verifiedOrDefault = allMaps.filter((m) => m.verified);
      const pool = verifiedOrDefault.length >= 5 ? verifiedOrDefault : [...verifiedOrDefault, ...DEFAULT_MAPS];
      const deduped = Array.from(new Map(pool.map((m) => [m.id, m])).values());
      setExplorePool(deduped);
      setRandomFiveMaps(pickFiveRandomMaps(deduped));
    } catch {
      setExplorePool(DEFAULT_MAPS);
      setRandomFiveMaps(pickFiveRandomMaps(DEFAULT_MAPS));
    } finally {
      setLoadingRandomMaps(false);
    }
  }, [pickFiveRandomMaps]);

  useEffect(() => {
    loadUserMaps();
    loadRandomFiveMaps();
  }, [loadUserMaps, loadRandomFiveMaps]);

  useEffect(() => {
    const handleAddonUpdate = () => {
      setHalloweenActive(isHalloweenEnabled());
      setChristmasActive(isChristmasEnabled());
      setThanksgivingActive(isThanksgivingEnabled());
    };
    const handleAuthOrMapUpdate = () => {
      loadUserMaps();
    };
    window.addEventListener('cag_addon_update', handleAddonUpdate);
    window.addEventListener('cag_auth_update', handleAuthOrMapUpdate);
    window.addEventListener('storage', handleAuthOrMapUpdate);
    return () => {
      window.removeEventListener('cag_addon_update', handleAddonUpdate);
      window.removeEventListener('cag_auth_update', handleAuthOrMapUpdate);
      window.removeEventListener('storage', handleAuthOrMapUpdate);
    };
  }, [loadUserMaps]);

  const handleToggleMute = () => {
    const muted = sounds.toggleMute();
    setIsMuted(muted);
  };

  const handleDeleteMap = async (e: React.MouseEvent, mapId: string) => {
    e.stopPropagation();
    sounds.playErase();
    await deleteMapFromEverywhere(mapId);
    setUserMaps((prev) => prev.filter((m) => m.id !== mapId));
  };

  const filteredMaps = userMaps.filter((m) => {
    const q = mapQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      (m.title || '').toLowerCase().includes(q) ||
      (m.theme || '').toLowerCase().includes(q) ||
      (m.difficulty || '').toLowerCase().includes(q) ||
      (m.id || '').toLowerCase().includes(q)
    );
  });

  const openSettingsTab = (tab: 'general' | 'gameai') => {
    sounds.playClick();
    setShowMenuDrawer(false);
    setSettingsInitialTab(tab);
    setShowSettingsModal(true);
  };

  const handleShuffleFive = () => {
    sounds.playClick();
    if (explorePool.length > 0) {
      setRandomFiveMaps(pickFiveRandomMaps(explorePool));
    } else {
      loadRandomFiveMaps();
    }
  };

  return (
    <div
      className={`relative w-full h-full overflow-hidden flex flex-col items-center justify-between p-4 sm:p-6 select-none text-slate-900 dark:text-slate-100 ${
        christmasActive
          ? 'bg-gradient-to-br from-sky-200 via-cyan-100 to-emerald-200 dark:from-slate-900 dark:via-cyan-950 dark:to-emerald-950'
          : halloweenActive
          ? 'bg-gradient-to-br from-amber-200 via-orange-100 to-purple-200 dark:from-slate-900 dark:via-purple-950 dark:to-orange-950'
          : thanksgivingActive
          ? 'bg-gradient-to-br from-amber-100 via-orange-100 to-yellow-100 dark:from-stone-950 dark:via-amber-950 dark:to-orange-950'
          : 'bg-gradient-to-br from-sky-200 via-indigo-100 to-rose-100 dark:from-slate-900 dark:via-indigo-950 dark:to-purple-950'
      }`}
    >
      {/* Playful Blurred Ambient Orbs */}
      {!halloweenActive && !christmasActive && (
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-cyan-300/55 dark:bg-cyan-500/20 blur-3xl" />
          <div className="absolute top-1/3 -right-24 w-[28rem] h-[28rem] rounded-full bg-violet-300/50 dark:bg-violet-500/25 blur-3xl" />
          <div className="absolute -bottom-24 left-1/3 w-96 h-96 rounded-full bg-amber-200/60 dark:bg-fuchsia-500/20 blur-3xl" />
        </div>
      )}

      {christmasActive && <HomeScreenSnowCanvas />}

      {christmasActive && (
        <>
          <div className="absolute top-1/6 right-1/4 w-96 h-96 rounded-full bg-cyan-300/45 dark:bg-cyan-500/20 blur-3xl pointer-events-none" />
          <div className="absolute bottom-1/6 left-1/4 w-96 h-96 rounded-full bg-emerald-300/45 dark:bg-emerald-500/20 blur-3xl pointer-events-none" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full bg-rose-300/35 dark:bg-rose-500/15 blur-3xl pointer-events-none" />
        </>
      )}

      {halloweenActive && !christmasActive && (
        <>
          <div className="absolute top-1/6 left-1/5 w-96 h-96 rounded-full bg-purple-300/50 dark:bg-purple-500/25 blur-3xl pointer-events-none" />
          <div className="absolute bottom-1/6 right-1/5 w-96 h-96 rounded-full bg-orange-300/55 dark:bg-orange-500/20 blur-3xl pointer-events-none" />
        </>
      )}

      {/* Decorative Geometric Dot Grid */}
      <div
        className="absolute inset-0 opacity-35 dark:opacity-25 pointer-events-none"
        style={{
          backgroundImage: christmasActive
            ? 'radial-gradient(rgba(14,165,233,0.28) 1px, transparent 1px), radial-gradient(rgba(16,185,129,0.25) 1px, transparent 1px)'
            : halloweenActive
            ? 'radial-gradient(rgba(234,88,12,0.25) 1px, transparent 1px), radial-gradient(rgba(147,51,234,0.22) 1px, transparent 1px)'
            : 'radial-gradient(rgba(99,102,241,0.24) 1px, transparent 1px), radial-gradient(rgba(14,165,233,0.24) 1px, transparent 1px)',
          backgroundSize: '32px 32px',
          backgroundPosition: '0 0, 16px 16px',
        }}
      />

      {/* Top Header Row: 3-Line Menu Trigger + Title on Left, Avatar & Sound on Right */}
      <header
        className={`relative z-30 w-full max-w-6xl flex items-center justify-between gap-3 shrink-0 transition-all duration-300 ${
          showMenuDrawer ? 'blur-md opacity-60 pointer-events-none' : ''
        }`}
      >
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              sounds.playClick();
              setShowMenuDrawer(true);
            }}
            className={`rounded-2xl backdrop-blur-2xl bg-white/60 hover:bg-white/85 dark:bg-white/10 dark:hover:bg-white/20 border border-white/85 dark:border-white/20 text-slate-800 dark:text-white shadow-sm transition cursor-pointer shrink-0 flex items-center gap-2 ${
              consoleMode ? 'px-3.5 py-2.5 text-sm font-black' : 'p-2.5'
            }`}
            aria-label="Open menu"
            title="Menu"
          >
            <Menu className="w-5 h-5" />
            {consoleMode && <span>Menu</span>}
          </button>

          <div className="flex items-center gap-2.5">
            <span
              className={`text-xl sm:text-2xl font-black tracking-tight bg-clip-text text-transparent ${
                christmasActive
                  ? 'bg-gradient-to-r from-rose-600 via-sky-600 to-emerald-600 dark:from-rose-300 dark:via-sky-300 dark:to-emerald-300'
                  : halloweenActive
                  ? 'bg-gradient-to-r from-orange-600 via-amber-600 to-purple-700 dark:from-orange-300 dark:via-amber-300 dark:to-purple-300'
                  : 'bg-gradient-to-r from-sky-600 via-indigo-600 to-fuchsia-600 dark:from-sky-300 dark:via-indigo-300 dark:to-fuchsia-300'
              }`}
            >
              LevelCraft
            </span>
            {christmasActive && (
              <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-white/65 dark:bg-white/10 border border-white/85 dark:border-white/20">
                <Snowflake className="w-3.5 h-3.5 text-sky-600 dark:text-sky-300" />
                <span>Winter Edition</span>
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!consoleMode && <PWAInstallButton variant="compact" />}
          {onOpenWifiParty && !consoleMode && (
            <button
              type="button"
              onClick={() => {
                sounds.playClick();
                if (activePartyCode) {
                  onOpenWifiParty();
                } else {
                  setShowPartyPicker(true);
                }
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-2xl backdrop-blur-2xl border text-xs font-bold shadow-sm transition cursor-pointer whitespace-nowrap shrink-0 ${
                activePartyCode
                  ? 'bg-emerald-500/20 hover:bg-emerald-500/30 border-emerald-400/50 text-emerald-800 dark:text-emerald-200'
                  : 'bg-white/60 hover:bg-white/85 dark:bg-white/10 dark:hover:bg-white/20 border-white/85 dark:border-white/20 text-slate-900 dark:text-white'
              }`}
              title="Open Party"
            >
              <Users className={`w-4 h-4 ${activePartyCode ? 'text-emerald-600 dark:text-emerald-300' : 'text-sky-600 dark:text-sky-300'}`} />
              <span className="hidden sm:inline">
                {activePartyCode ? `Party: ${activePartyCode}` : 'Party'}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              sounds.playClick();
              setShowProfile(true);
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-2xl backdrop-blur-2xl bg-white/60 hover:bg-white/85 dark:bg-white/10 dark:hover:bg-white/20 border border-white/85 dark:border-white/20 text-xs font-bold text-slate-900 dark:text-white shadow-sm transition cursor-pointer whitespace-nowrap shrink-0"
            title="View Your Profile"
          >
            <User className="w-4 h-4 text-indigo-600 dark:text-indigo-300" />
            <span className="hidden sm:inline">Profile</span>
          </button>

          <button
            type="button"
            onClick={() => {
              sounds.playClick();
              setShowCustomizer(true);
            }}
            className="flex items-center gap-2 px-3 py-1.5 rounded-2xl backdrop-blur-2xl bg-white/60 hover:bg-white/85 dark:bg-white/10 dark:hover:bg-white/20 border border-white/85 dark:border-white/20 text-xs font-bold text-slate-900 dark:text-white shadow-sm transition cursor-pointer whitespace-nowrap shrink-0"
            title="Customize Avatar"
          >
            <AvatarRenderer avatar={avatar} size={22} />
            <span className="hidden sm:inline max-w-[110px] truncate">{avatar.name || 'White Square'}</span>
          </button>

          <button
            type="button"
            onClick={handleToggleMute}
            className="p-2.5 rounded-2xl backdrop-blur-2xl bg-white/60 hover:bg-white/85 dark:bg-white/10 dark:hover:bg-white/20 text-slate-800 dark:text-white border border-white/85 dark:border-white/20 shadow-sm transition cursor-pointer shrink-0"
            title={isMuted ? 'Unmute Sound' : 'Mute Sound'}
          >
            {isMuted ? (
              <VolumeX className="w-4 h-4 text-rose-600 dark:text-rose-300" />
            ) : (
              <Volume2 className="w-4 h-4 text-emerald-600 dark:text-emerald-300" />
            )}
          </button>
        </div>
      </header>

      {/* Main Home Content: Random 5 Maps + All Maps You Made */}
      <main
        className={`relative z-10 w-full max-w-6xl flex-1 min-h-0 my-3 sm:my-4 grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-stretch overflow-y-auto lg:overflow-hidden pr-0.5 transition-all duration-300 ${
          showMenuDrawer ? 'blur-md scale-[0.99] pointer-events-none' : ''
        }`}
      >
        {/* Left Column: Random 5 Maps */}
        <section className="lg:col-span-5 flex flex-col min-h-[260px] lg:min-h-0 rounded-3xl backdrop-blur-2xl bg-white/55 dark:bg-white/[0.08] border border-white/85 dark:border-white/20 shadow-xl overflow-hidden">
          <div className="p-4 border-b border-white/70 dark:border-white/15 flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="p-2 rounded-xl bg-emerald-500/15 border border-emerald-400/35 text-emerald-600 dark:text-emerald-300 shrink-0">
                <Compass className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-black text-slate-900 dark:text-white tracking-tight truncate">
                  Random 5 Maps
                </h2>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 truncate">
                  Jump right into 5 random levels
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleShuffleFive}
              disabled={loadingRandomMaps}
              className="px-3 py-2 rounded-xl bg-white/75 hover:bg-white dark:bg-white/10 dark:hover:bg-white/20 border border-white dark:border-white/20 text-slate-800 dark:text-white text-xs font-bold flex items-center gap-1.5 transition cursor-pointer shrink-0 shadow-sm"
              title="Pick 5 new random maps"
            >
              <Shuffle className={`w-3.5 h-3.5 ${loadingRandomMaps ? 'animate-spin' : ''}`} />
              <span>Shuffle</span>
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {randomFiveMaps.map((m) => (
              <div
                key={m.id}
                onClick={() => {
                  sounds.playClick();
                  if (onPlayMap) onPlayMap(m);
                  else onPlayRandom();
                }}
                className="p-3.5 rounded-2xl backdrop-blur-xl bg-white/75 hover:bg-white dark:bg-white/[0.09] dark:hover:bg-white/[0.16] border border-white dark:border-white/15 hover:border-emerald-300 dark:hover:border-emerald-400/50 flex items-center justify-between gap-3 transition cursor-pointer group shadow-sm"
              >
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-emerald-700 dark:group-hover:text-emerald-300 transition truncate">
                    {m.title || 'Untitled Map'}
                  </div>
                  <div className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                    <span>{m.theme || 'Grassland'}</span>
                    <span>·</span>
                    <span>{m.difficulty || 'Normal'}</span>
                    <span>·</span>
                    <span className="truncate max-w-[110px]">By {m.authorName || 'Creator'}</span>
                    {m.isAiGenerated && (
                      <>
                        <span>·</span>
                        <span className="text-violet-700 dark:text-violet-300 font-bold">AI</span>
                      </>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    sounds.playClick();
                    if (onPlayMap) onPlayMap(m);
                    else onPlayRandom();
                  }}
                  className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white text-xs font-black flex items-center gap-1 transition cursor-pointer whitespace-nowrap shrink-0 shadow-sm"
                  title="Play map"
                >
                  <Play className="w-3 h-3 fill-current" />
                  <span>Play</span>
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Right Column: All Maps You Made */}
        <section className="lg:col-span-7 flex flex-col min-h-[280px] lg:min-h-0 rounded-3xl backdrop-blur-2xl bg-white/55 dark:bg-white/[0.08] border border-white/85 dark:border-white/20 shadow-xl overflow-hidden">
          <div className="p-4 border-b border-white/70 dark:border-white/15 flex flex-wrap items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-sky-500/15 border border-sky-300/60 text-sky-600 dark:text-sky-300">
                <Layers className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-black text-slate-900 dark:text-white tracking-tight">Your Maps</h2>
                  <span className="text-xs font-black text-sky-700 dark:text-sky-300 tabular-nums">
                    ({userMaps.length})
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-300">
                  All the maps you made
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {!consoleMode && (
                <button
                  type="button"
                  onClick={() => {
                    sounds.playClick();
                    loadUserMaps();
                  }}
                  disabled={loadingMaps}
                  className="p-2 rounded-xl bg-white/75 hover:bg-white dark:bg-white/10 dark:hover:bg-white/20 border border-white dark:border-white/20 text-slate-700 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white transition cursor-pointer shrink-0 shadow-sm"
                  title="Refresh maps"
                >
                  <RefreshCw className={`w-4 h-4 ${loadingMaps ? 'animate-spin' : ''}`} />
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  sounds.playClick();
                  setShowCreatePicker(true);
                }}
                className={`rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap shrink-0 shadow-sm ${
                  consoleMode ? 'px-4 py-2.5 text-sm' : 'px-3 py-2 text-xs'
                }`}
              >
                <Plus className="w-4 h-4" />
                <span>Create</span>
              </button>
            </div>
          </div>

          {/* Search Filter Bar (hidden in Console Mode) */}
          {!consoleMode && (
            <div className="px-4 py-2.5 border-b border-white/70 dark:border-white/15 bg-white/35 dark:bg-white/[0.04] shrink-0">
              <div className="relative flex items-center">
                <Search className="w-4 h-4 text-slate-500 dark:text-slate-400 absolute left-3 pointer-events-none" />
                <input
                  type="text"
                  value={mapQuery}
                  onChange={(e) => setMapQuery(e.target.value)}
                  placeholder="Search your maps by title, theme, or difficulty..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-white/85 dark:bg-slate-900/50 border border-white dark:border-white/15 focus:border-indigo-400 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none transition"
                />
              </div>
            </div>
          )}

          {/* Scrollable Map Rows */}
          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {loadingMaps && userMaps.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-600 dark:text-slate-300 flex flex-col items-center gap-2">
                <RefreshCw className="w-5 h-5 text-sky-600 dark:text-sky-300 animate-spin" />
                <span>Loading your maps...</span>
              </div>
            ) : filteredMaps.length === 0 ? (
              <div className="py-12 px-4 text-center space-y-3">
                <div className="text-sm font-bold text-slate-800 dark:text-white">
                  {mapQuery.trim()
                    ? 'No maps match that search.'
                    : 'You have not saved any maps yet.'}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 max-w-sm mx-auto">
                  {mapQuery.trim()
                    ? 'Try clearing the search box to see all your saved maps.'
                    : 'Open the 3-line menu or click New Map to build your first level.'}
                </p>
                {!mapQuery.trim() && (
                  <button
                    type="button"
                    onClick={() => {
                      sounds.playClick();
                      setShowCreatePicker(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition cursor-pointer shadow-sm"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Create</span>
                  </button>
                )}
              </div>
            ) : (
              filteredMaps.map((m) => (
                <div
                  key={m.id}
                  onClick={() => {
                    sounds.playClick();
                    onStartEditor(m);
                  }}
                  className="p-3.5 rounded-2xl backdrop-blur-xl bg-white/75 hover:bg-white dark:bg-white/[0.09] dark:hover:bg-white/[0.16] border border-white dark:border-white/15 hover:border-sky-300 dark:hover:border-sky-400/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition cursor-pointer group shadow-sm"
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-indigo-700 dark:group-hover:text-sky-300 transition truncate">
                      {m.title || 'Untitled Map'}
                    </div>
                    <div className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                      <span>{m.theme}</span>
                      <span>·</span>
                      <span>{m.difficulty}</span>
                      <span>·</span>
                      <span className="tabular-nums">{m.elements.length} elements</span>
                      <span>·</span>
                      <span className={m.verified ? 'text-emerald-700 dark:text-emerald-300 font-semibold' : 'text-amber-700 dark:text-amber-300 font-semibold'}>
                        {m.verified ? 'Verified' : 'Draft'}
                      </span>
                      {m.isAiGenerated && (
                        <>
                          <span>·</span>
                          <span className="text-violet-700 dark:text-violet-300 font-bold">AI</span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {onPlayMap && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          sounds.playClick();
                          onPlayMap(m);
                        }}
                        className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white text-xs font-black flex items-center gap-1 transition cursor-pointer whitespace-nowrap shrink-0 shadow-sm"
                        title="Play map"
                      >
                        <Play className="w-3 h-3 fill-current" />
                        <span>Play</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        sounds.playClick();
                        onStartEditor(m);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1 transition cursor-pointer whitespace-nowrap shrink-0 shadow-sm"
                      title="Edit map"
                    >
                      <Pencil className="w-3 h-3" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => handleDeleteMap(e, m.id)}
                      className="p-1.5 rounded-xl bg-white hover:bg-rose-500/15 dark:bg-white/10 dark:hover:bg-rose-500/25 text-slate-500 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-300 border border-slate-200 dark:border-white/15 hover:border-rose-300 transition cursor-pointer shrink-0"
                      title="Delete map"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </main>

      {!consoleMode && christmasActive && (
        <div className="fixed bottom-4 left-4 z-0 hidden xl:flex items-end gap-3 pointer-events-none opacity-90">
          <HomescreenSnowman size={56} />
          <HomescreenPresent size={36} />
          <HomescreenPresent size={28} color="#16a34a" ribbonColor="#fef08a" />
        </div>
      )}

      {!consoleMode && christmasActive && (
        <div className="fixed bottom-4 right-4 z-0 hidden xl:flex items-end gap-2 pointer-events-none opacity-90">
          <HomescreenPresent size={34} color="#2563eb" ribbonColor="#facc15" />
          <HomescreenPresent size={42} color="#dc2626" ribbonColor="#fef08a" />
        </div>
      )}

      {!consoleMode && halloweenActive && !christmasActive && (
        <div className="fixed bottom-4 left-4 z-0 hidden xl:flex items-end gap-2 pointer-events-none opacity-90">
          <HomescreenPumpkin size={44} />
          <HomescreenPumpkin size={56} isJackOLantern={true} />
        </div>
      )}

      {/* Control Hints Footer (removed in Console Mode since controls live in left 1/7th rail) */}
      {!consoleMode && (
        <footer
          className={`relative z-10 w-full max-w-6xl text-center py-2 px-4 rounded-2xl backdrop-blur-2xl bg-white/55 dark:bg-white/[0.08] border border-white/85 dark:border-white/20 text-slate-700 dark:text-slate-200 font-medium text-[11px] shrink-0 transition-all duration-300 shadow-sm ${
            showMenuDrawer ? 'blur-md opacity-60 pointer-events-none' : ''
          }`}
        >
          WASD or Arrow Keys to Move · Space or Up to Jump · On-Screen Touch Controls on Mobile
        </footer>
      )}

      {/* Full-Screen Console Menu (when controller/Console Mode is active) OR 3-Line Slide-In Drawer */}
      {consoleMode ? (
        showMenuDrawer && (
          <div
            data-console-menu-open="true"
            className="fixed inset-0 z-50 backdrop-blur-3xl bg-sky-950/35 dark:bg-slate-950/75 p-5 sm:p-8 flex flex-col justify-between text-slate-900 dark:text-white overflow-y-auto"
            onClick={() => setShowMenuDrawer(false)}
          >
            <div
              className="w-full max-w-5xl mx-auto flex-1 flex flex-col justify-between gap-5"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="flex items-center justify-between gap-4 px-5 py-4 rounded-3xl backdrop-blur-2xl bg-white/75 dark:bg-white/10 border border-white/90 dark:border-white/20 shadow-xl shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="p-2.5 rounded-2xl bg-sky-500/15 border border-sky-400/35 text-sky-600 dark:text-sky-300 shrink-0">
                    <Menu className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-xl font-black tracking-tight text-slate-900 dark:text-white truncate">
                      LevelCraft Menu
                    </h2>
                    <p className="text-xs text-slate-600 dark:text-slate-300 truncate">
                      D-Pad / L-Stick to Choose · A to Open · B, Menu, X, or Y to Close
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-2xl backdrop-blur-md bg-white/75 dark:bg-white/10 border border-white/80 dark:border-white/20 text-xs font-bold">
                    <AvatarRenderer avatar={avatar} size={22} />
                    <span className="max-w-[140px] truncate">
                      {getCurrentUsername() || avatar.name || 'Player'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      sounds.playClick();
                      setShowMenuDrawer(false);
                    }}
                    className="px-4 py-2.5 rounded-2xl backdrop-blur-md bg-white/80 hover:bg-white dark:bg-white/15 dark:hover:bg-white/25 border border-white dark:border-white/20 text-slate-800 dark:text-white text-xs font-black flex items-center gap-1.5 transition cursor-pointer"
                    aria-label="Close menu"
                  >
                    <X className="w-4 h-4" />
                    <span>Close</span>
                  </button>
                </div>
              </div>

              {/* Large Controller-Friendly Tile Grid */}
              <nav
                aria-label="Console full-screen menu"
                className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 my-auto"
              >
                <button
                  type="button"
                  data-console-menu-primary="true"
                  onClick={() => {
                    sounds.playClick();
                    setShowMenuDrawer(false);
                    onPlayRandom();
                  }}
                  className="p-5 rounded-3xl backdrop-blur-2xl bg-gradient-to-br from-emerald-500/90 to-teal-600/90 hover:from-emerald-400 hover:to-teal-500 border border-white/35 text-left text-white flex flex-col justify-between gap-4 shadow-lg transition cursor-pointer min-h-[120px]"
                >
                  <div className="p-2.5 rounded-2xl bg-white/20 w-fit">
                    <Play className="w-5 h-5 fill-current" />
                  </div>
                  <div>
                    <div className="text-base font-black leading-tight">Play Random Map</div>
                    <div className="text-xs text-white/85 mt-0.5">Jump right into a random level</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    sounds.playClick();
                    setShowMenuDrawer(false);
                    setShowCreatePicker(true);
                  }}
                  className="p-5 rounded-3xl backdrop-blur-2xl bg-gradient-to-br from-indigo-600/90 to-sky-600/90 hover:from-indigo-500 hover:to-sky-500 border border-white/35 text-left text-white flex flex-col justify-between gap-4 shadow-lg transition cursor-pointer min-h-[120px]"
                >
                  <div className="p-2.5 rounded-2xl bg-white/20 w-fit">
                    <Hammer className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-base font-black leading-tight">Create</div>
                    <div className="text-xs text-white/85 mt-0.5">Map, Add-on, World, or .cag</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    sounds.playClick();
                    setShowMenuDrawer(false);
                    setShowExplorePicker(true);
                  }}
                  className="p-5 rounded-3xl backdrop-blur-2xl bg-white/75 hover:bg-white/95 dark:bg-white/10 dark:hover:bg-white/20 border border-white/85 dark:border-white/20 text-left flex flex-col justify-between gap-4 shadow-md transition cursor-pointer min-h-[120px]"
                >
                  <div className="p-2.5 rounded-2xl bg-sky-500/15 border border-sky-400/35 text-sky-600 dark:text-sky-300 w-fit">
                    <Compass className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-base font-black text-slate-900 dark:text-white leading-tight">Explore</div>
                    <div className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">Maps, Add-ons, and Worlds</div>
                  </div>
                </button>

                {onOpenWifiParty && (
                  <button
                    type="button"
                    onClick={() => {
                      sounds.playClick();
                      setShowMenuDrawer(false);
                      if (activePartyCode) {
                        onOpenWifiParty();
                      } else {
                        setShowPartyPicker(true);
                      }
                    }}
                    className="p-5 rounded-3xl backdrop-blur-2xl bg-sky-500/15 hover:bg-sky-500/25 dark:bg-sky-500/20 dark:hover:bg-sky-500/30 border border-sky-300/80 dark:border-sky-400/40 text-left flex flex-col justify-between gap-4 shadow-md transition cursor-pointer min-h-[120px]"
                  >
                    <div className="flex items-center justify-between gap-2 w-full">
                      <div className="p-2.5 rounded-2xl bg-sky-500/20 border border-sky-400/40 text-sky-700 dark:text-sky-300">
                        <Users className="w-5 h-5" />
                      </div>
                      {activePartyCode && (
                        <span className="text-[11px] font-mono font-black px-2.5 py-1 rounded-xl bg-emerald-500/25 text-emerald-800 dark:text-emerald-200">
                          {activePartyCode}
                        </span>
                      )}
                    </div>
                    <div>
                      <div className="text-base font-black text-slate-900 dark:text-white leading-tight">Party</div>
                      <div className="text-xs text-slate-700 dark:text-slate-300 mt-0.5">Online or Wi-Fi multiplayer</div>
                    </div>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    sounds.playClick();
                    setShowMenuDrawer(false);
                    setEditorInitialView('gameai');
                    setShowEditorChoice(true);
                  }}
                  className="p-5 rounded-3xl backdrop-blur-2xl bg-violet-500/15 hover:bg-violet-500/25 dark:bg-violet-500/25 dark:hover:bg-violet-500/35 border border-violet-300/80 dark:border-violet-400/40 text-left flex flex-col justify-between gap-4 shadow-md transition cursor-pointer min-h-[120px]"
                >
                  <div className="p-2.5 rounded-2xl bg-violet-500/20 border border-violet-400/40 text-violet-700 dark:text-violet-300 w-fit">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-base font-black text-violet-950 dark:text-violet-100 leading-tight">Game.ai</div>
                    <div className="text-xs text-violet-800 dark:text-violet-200 mt-0.5">Generate levels or .cag prompt</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    sounds.playClick();
                    setShowMenuDrawer(false);
                    if (onOpenAddon) onOpenAddon(false);
                    else setShowAddonHub(true);
                  }}
                  className="p-5 rounded-3xl backdrop-blur-2xl bg-white/75 hover:bg-white/95 dark:bg-white/10 dark:hover:bg-white/20 border border-white/85 dark:border-white/20 text-left flex flex-col justify-between gap-4 shadow-md transition cursor-pointer min-h-[120px]"
                >
                  <div className="p-2.5 rounded-2xl bg-fuchsia-500/15 border border-fuchsia-400/35 text-fuchsia-600 dark:text-fuchsia-300 w-fit">
                    <Package className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-base font-black text-slate-900 dark:text-white leading-tight">Add-on</div>
                    <div className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">Custom blocks, hats, and themes</div>
                  </div>
                </button>

                {advancedPluginsEnabled && onOpenPlugins && (
                  <button
                    type="button"
                    onClick={() => {
                      sounds.playClick();
                      setShowMenuDrawer(false);
                      onOpenPlugins(false);
                    }}
                    className="p-5 rounded-3xl backdrop-blur-2xl bg-sky-500/15 hover:bg-sky-500/25 dark:bg-sky-500/20 dark:hover:bg-sky-500/30 border border-sky-300/80 dark:border-sky-400/40 text-left flex flex-col justify-between gap-4 shadow-md transition cursor-pointer min-h-[120px]"
                  >
                    <div className="p-2.5 rounded-2xl bg-sky-500/20 border border-sky-400/40 text-sky-700 dark:text-sky-300 w-fit">
                      <Blocks className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-base font-black text-slate-900 dark:text-white leading-tight">Plugins</div>
                      <div className="text-xs text-slate-700 dark:text-slate-300 mt-0.5">Word blocks &amp; Design Studio</div>
                    </div>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    sounds.playClick();
                    setShowMenuDrawer(false);
                    setShowCustomizer(true);
                  }}
                  className="p-5 rounded-3xl backdrop-blur-2xl bg-white/75 hover:bg-white/95 dark:bg-white/10 dark:hover:bg-white/20 border border-white/85 dark:border-white/20 text-left flex flex-col justify-between gap-4 shadow-md transition cursor-pointer min-h-[120px]"
                >
                  <div className="p-2 rounded-2xl bg-white/80 dark:bg-white/10 border border-white dark:border-white/20 w-fit">
                    <AvatarRenderer avatar={avatar} size={22} />
                  </div>
                  <div>
                    <div className="text-base font-black text-slate-900 dark:text-white leading-tight">Avatar</div>
                    <div className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">Colors, eyes, hats, and trails</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    sounds.playClick();
                    setShowMenuDrawer(false);
                    setShowProfile(true);
                  }}
                  className="p-5 rounded-3xl backdrop-blur-2xl bg-white/75 hover:bg-white/95 dark:bg-white/10 dark:hover:bg-white/20 border border-white/85 dark:border-white/20 text-left flex flex-col justify-between gap-4 shadow-md transition cursor-pointer min-h-[120px]"
                >
                  <div className="p-2.5 rounded-2xl bg-indigo-500/15 border border-indigo-400/35 text-indigo-600 dark:text-indigo-300 w-fit">
                    <User className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-base font-black text-slate-900 dark:text-white leading-tight">Profile</div>
                    <div className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">Stats and your levels</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => openSettingsTab('gameai')}
                  className="p-5 rounded-3xl backdrop-blur-2xl bg-white/75 hover:bg-white/95 dark:bg-white/10 dark:hover:bg-white/20 border border-white/85 dark:border-white/20 text-left flex flex-col justify-between gap-4 shadow-md transition cursor-pointer min-h-[120px]"
                >
                  <div className="p-2.5 rounded-2xl bg-violet-500/15 border border-violet-400/35 text-violet-600 dark:text-violet-300 w-fit">
                    <Bot className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-base font-black text-slate-900 dark:text-white leading-tight">Game.ai Settings</div>
                    <div className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">Provider and quota</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    sounds.playClick();
                    setShowMenuDrawer(false);
                    setShowAuthModal(true);
                  }}
                  className="p-5 rounded-3xl backdrop-blur-2xl bg-white/75 hover:bg-white/95 dark:bg-white/10 dark:hover:bg-white/20 border border-white/85 dark:border-white/20 text-left flex flex-col justify-between gap-4 shadow-md transition cursor-pointer min-h-[120px]"
                >
                  <div className="p-2.5 rounded-2xl bg-emerald-500/15 border border-emerald-400/35 text-emerald-600 dark:text-emerald-300 w-fit">
                    <Lock className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-base font-black text-slate-900 dark:text-white leading-tight">Account</div>
                    <div className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">Sign in or secure account</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    sounds.playClick();
                    setShowMenuDrawer(false);
                    setShowTutorialModal(true);
                  }}
                  className="p-5 rounded-3xl backdrop-blur-2xl bg-white/75 hover:bg-white/95 dark:bg-white/10 dark:hover:bg-white/20 border border-white/85 dark:border-white/20 text-left flex flex-col justify-between gap-4 shadow-md transition cursor-pointer min-h-[120px]"
                >
                  <div className="p-2.5 rounded-2xl bg-sky-500/15 border border-sky-400/35 text-sky-600 dark:text-sky-300 w-fit">
                    <HelpCircle className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-base font-black text-slate-900 dark:text-white leading-tight">Tutorial</div>
                    <div className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">How to play and build</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => openSettingsTab('general')}
                  className="p-5 rounded-3xl backdrop-blur-2xl bg-white/75 hover:bg-white/95 dark:bg-white/10 dark:hover:bg-white/20 border border-white/85 dark:border-white/20 text-left flex flex-col justify-between gap-4 shadow-md transition cursor-pointer min-h-[120px]"
                >
                  <div className="p-2.5 rounded-2xl bg-slate-500/15 border border-slate-400/35 text-slate-700 dark:text-slate-200 w-fit">
                    <Settings className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-base font-black text-slate-900 dark:text-white leading-tight">Settings</div>
                    <div className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">Sound and preferences</div>
                  </div>
                </button>
              </nav>
            </div>
          </div>
        )
      ) : (
        <div
          className={`fixed inset-0 z-50 flex transition-all duration-300 ease-out ${
            showMenuDrawer
              ? 'bg-sky-900/20 dark:bg-slate-950/55 backdrop-blur-2xl opacity-100 pointer-events-auto'
              : 'bg-sky-900/0 backdrop-blur-none opacity-0 pointer-events-none'
          }`}
          aria-hidden={!showMenuDrawer}
          onClick={() => setShowMenuDrawer(false)}
        >
          <aside
            className={`w-72 max-w-[85vw] h-full backdrop-blur-3xl bg-white/75 dark:bg-slate-900/75 border-r border-white/90 dark:border-white/20 shadow-2xl p-5 flex flex-col justify-between text-slate-900 dark:text-slate-100 transform transition-transform duration-300 ease-out ${
              showMenuDrawer ? 'translate-x-0' : '-translate-x-full'
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-col min-h-0 flex-1">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200/80 dark:border-white/15 shrink-0">
                <div className="flex items-center gap-2">
                  <Menu className="w-4 h-4 text-sky-600 dark:text-sky-300" />
                  <span className="text-sm font-black tracking-tight text-slate-900 dark:text-white">LevelCraft</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    sounds.playClick();
                    setShowMenuDrawer(false);
                  }}
                  className="p-1.5 rounded-xl bg-white/80 hover:bg-white dark:bg-white/10 dark:hover:bg-white/20 border border-white dark:border-white/20 text-slate-600 hover:text-slate-950 dark:text-slate-200 dark:hover:text-white transition cursor-pointer"
                  aria-label="Close menu"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <nav aria-label="Menu navigation" className="mt-4 space-y-1.5 overflow-y-auto pr-1 flex-1">
                <button
                  type="button"
                  onClick={() => {
                    sounds.playClick();
                    setShowMenuDrawer(false);
                    onPlayRandom();
                  }}
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-left text-xs font-black text-white flex items-center gap-3 transition cursor-pointer shadow-sm"
                >
                  <Play className="w-4 h-4 fill-current shrink-0" />
                  <span>Play Random Map</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    sounds.playClick();
                    setShowMenuDrawer(false);
                    setShowCreatePicker(true);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-gradient-to-r from-indigo-600 to-sky-600 hover:from-indigo-500 hover:to-sky-500 text-left text-xs font-black text-white flex items-center gap-3 transition cursor-pointer shadow-sm"
                >
                  <Hammer className="w-4 h-4 shrink-0" />
                  <span>Create</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    sounds.playClick();
                    setShowMenuDrawer(false);
                    setShowExplorePicker(true);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-2xl backdrop-blur-xl bg-white/75 hover:bg-white dark:bg-white/10 dark:hover:bg-white/20 border border-white dark:border-white/15 text-left text-xs font-bold text-slate-900 dark:text-white flex items-center gap-3 transition cursor-pointer shadow-sm"
                >
                  <Compass className="w-4 h-4 text-sky-600 dark:text-sky-300 shrink-0" />
                  <span>Explore</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    sounds.playClick();
                    setShowMenuDrawer(false);
                    if (onOpenAddon) onOpenAddon(false);
                    else setShowAddonHub(true);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-2xl backdrop-blur-xl bg-white/75 hover:bg-white dark:bg-white/10 dark:hover:bg-white/20 border border-white dark:border-white/15 text-left text-xs font-bold text-slate-900 dark:text-white flex items-center gap-3 transition cursor-pointer shadow-sm"
                >
                  <Package className="w-4 h-4 text-fuchsia-600 dark:text-fuchsia-300 shrink-0" />
                  <span>Add-on</span>
                </button>

                {advancedPluginsEnabled && onOpenPlugins && (
                  <button
                    type="button"
                    onClick={() => {
                      sounds.playClick();
                      setShowMenuDrawer(false);
                      onOpenPlugins(false);
                    }}
                    className="w-full px-3.5 py-2.5 rounded-2xl backdrop-blur-xl bg-sky-500/15 hover:bg-sky-500/25 dark:bg-sky-500/20 dark:hover:bg-sky-500/30 border border-sky-300/80 dark:border-sky-400/40 text-left text-xs font-bold text-slate-900 dark:text-white flex items-center gap-3 transition cursor-pointer shadow-sm"
                  >
                    <Blocks className="w-4 h-4 text-sky-600 dark:text-sky-300 shrink-0" />
                    <span>Plugins</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    sounds.playClick();
                    setShowMenuDrawer(false);
                    setEditorInitialView('gameai');
                    setShowEditorChoice(true);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-2xl backdrop-blur-xl bg-violet-500/15 hover:bg-violet-500/25 dark:bg-violet-500/25 dark:hover:bg-violet-500/35 border border-violet-300 dark:border-violet-400/40 text-left text-xs font-bold text-violet-950 dark:text-violet-100 flex items-center gap-3 transition cursor-pointer shadow-sm"
                >
                  <Sparkles className="w-4 h-4 text-violet-600 dark:text-violet-300 shrink-0" />
                  <span>Game.ai</span>
                </button>

                {onOpenWifiParty && (
                  <button
                    type="button"
                    onClick={() => {
                      sounds.playClick();
                      setShowMenuDrawer(false);
                      if (activePartyCode) {
                        onOpenWifiParty();
                      } else {
                        setShowPartyPicker(true);
                      }
                    }}
                    className="w-full px-3.5 py-2.5 rounded-2xl backdrop-blur-xl bg-sky-500/15 hover:bg-sky-500/25 dark:bg-sky-500/20 dark:hover:bg-sky-500/30 border border-sky-300 dark:border-sky-400/40 text-left text-xs font-bold text-sky-950 dark:text-sky-100 flex items-center justify-between gap-3 transition cursor-pointer shadow-sm"
                  >
                    <span className="flex items-center gap-3">
                      <Users className="w-4 h-4 text-sky-600 dark:text-sky-300 shrink-0" />
                      <span>Party</span>
                    </span>
                    {activePartyCode && (
                      <span className="text-[10px] font-mono font-black px-2 py-0.5 rounded-lg bg-emerald-500/20 text-emerald-700 dark:text-emerald-300">
                        {activePartyCode}
                      </span>
                    )}
                  </button>
                )}

                <div className="my-2 border-t border-slate-200/70 dark:border-white/15" />

                <button
                  type="button"
                  onClick={() => openSettingsTab('gameai')}
                  className="w-full px-3.5 py-2.5 rounded-2xl backdrop-blur-xl bg-violet-500/15 hover:bg-violet-500/25 dark:bg-violet-500/20 dark:hover:bg-violet-500/30 border border-violet-300 dark:border-violet-400/35 text-left text-xs font-bold text-violet-950 dark:text-violet-100 flex items-center gap-3 transition cursor-pointer shadow-sm"
                >
                  <Bot className="w-4 h-4 text-violet-600 dark:text-violet-300 shrink-0" />
                  <span>Game.ai Settings</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    sounds.playClick();
                    setShowMenuDrawer(false);
                    setShowProfile(true);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-2xl backdrop-blur-xl bg-white/75 hover:bg-white dark:bg-white/10 dark:hover:bg-white/20 border border-white dark:border-white/15 text-left text-xs font-bold text-slate-900 dark:text-white flex items-center gap-3 transition cursor-pointer shadow-sm"
                >
                  <User className="w-4 h-4 text-indigo-600 dark:text-indigo-300 shrink-0" />
                  <span>Profile</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    sounds.playClick();
                    setShowMenuDrawer(false);
                    setShowAuthModal(true);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-2xl backdrop-blur-xl bg-white/75 hover:bg-white dark:bg-white/10 dark:hover:bg-white/20 border border-white dark:border-white/15 text-left text-xs font-bold text-slate-900 dark:text-white flex items-center gap-3 transition cursor-pointer shadow-sm"
                >
                  <Lock className="w-4 h-4 text-emerald-600 dark:text-emerald-300 shrink-0" />
                  <span>Account</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    sounds.playClick();
                    setShowMenuDrawer(false);
                    setShowTutorialModal(true);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-2xl backdrop-blur-xl bg-white/75 hover:bg-white dark:bg-white/10 dark:hover:bg-white/20 border border-white dark:border-white/15 text-left text-xs font-bold text-slate-900 dark:text-white flex items-center gap-3 transition cursor-pointer shadow-sm"
                >
                  <HelpCircle className="w-4 h-4 text-sky-600 dark:text-sky-300 shrink-0" />
                  <span>Tutorial</span>
                </button>

                <button
                  type="button"
                  onClick={() => openSettingsTab('general')}
                  className="w-full px-3.5 py-2.5 rounded-2xl backdrop-blur-xl bg-white/75 hover:bg-white dark:bg-white/10 dark:hover:bg-white/20 border border-white dark:border-white/15 text-left text-xs font-bold text-slate-900 dark:text-white flex items-center gap-3 transition cursor-pointer shadow-sm"
                >
                  <Settings className="w-4 h-4 text-sky-600 dark:text-sky-300 shrink-0" />
                  <span>Settings</span>
                </button>

                <PWAInstallButton variant="full" />
              </nav>
            </div>

            <div className="pt-3 mt-3 border-t border-slate-200/80 dark:border-white/15 text-[11px] text-slate-600 dark:text-slate-300 flex items-center justify-between shrink-0">
              <span>Signed in as</span>
              <span className="font-bold text-slate-900 dark:text-white truncate max-w-[140px]">
                {getCurrentUsername() || avatar.name || 'Player'}
              </span>
            </div>
          </aside>
        </div>
      )}

      {/* Full-Screen Settings Menu */}
      {showSettingsModal && (
        <SettingsModal
          initialTab={settingsInitialTab}
          isMuted={isMuted}
          onToggleMute={handleToggleMute}
          onOpenAccount={() => {
            setShowSettingsModal(false);
            setShowAuthModal(true);
          }}
          onOpenTutorial={() => {
            setShowSettingsModal(false);
            setShowTutorialModal(true);
          }}
          onOpenVersionLog={() => {
            setShowSettingsModal(false);
            setShowVersionLog(true);
          }}
          onClose={() => setShowSettingsModal(false)}
        />
      )}

      {/* Full-Screen Version Log */}
      {showVersionLog && (
        <VersionLogModal onClose={() => setShowVersionLog(false)} />
      )}

      {/* Full-Screen Map Editor Options / Game.ai */}
      {showEditorChoice && (
        <MapEditorChoiceModal
          initialView={editorInitialView}
          onNewMap={() => {
            setShowEditorChoice(false);
            onStartEditor(null);
          }}
          onOpenMap={(savedMap) => {
            setShowEditorChoice(false);
            onStartEditor(savedMap);
          }}
          onClose={() => {
            setShowEditorChoice(false);
            loadUserMaps();
          }}
        />
      )}

      {/* Add-on Hub Fallback */}
      {showAddonHub && (
        <AddonHubModal
          onClose={() => setShowAddonHub(false)}
          creatorName={avatar.name}
          creatorId={getMyCreatorId()}
        />
      )}

      {/* Full-Screen Player Profile */}
      {showProfile && (
        <ProfileModal
          onClose={() => setShowProfile(false)}
          currentAvatar={avatar}
          onUpdateAvatar={onUpdateAvatar}
          onPlayMap={onPlayMap}
          onPlayWorld={onPlayWorld}
          onOpenAddonStudio={() => {
            setShowProfile(false);
            if (onOpenAddon) onOpenAddon(true);
            else setShowAddonHub(true);
          }}
          onOpenPlugins={
            onOpenPlugins
              ? () => {
                  setShowProfile(false);
                  onOpenPlugins(false);
                }
              : undefined
          }
        />
      )}

      {/* Full-Screen Avatar Studio (Direct, No Popup Wrapper) */}
      {showCustomizer && (
        <AvatarCustomizer
          avatar={avatar}
          onChange={onUpdateAvatar}
          onClose={() => setShowCustomizer(false)}
        />
      )}

      {/* Full-Screen Account Menu */}
      {showAuthModal && (
        <AuthModal
          initialMode="login"
          forcedSecure={false}
          onClose={() => setShowAuthModal(false)}
          onAuthenticated={(newAvatar) => {
            if (newAvatar) {
              onUpdateAvatar(newAvatar);
            }
            loadUserMaps();
          }}
        />
      )}

      {/* Full-Screen Tutorial Menu */}
      {showTutorialModal && (
        <TutorialModal onClose={() => setShowTutorialModal(false)} />
      )}

      {/* Create Pop-up: Map, Add-on, World, Upload .cag */}
      {showCreatePicker && (
        <CreatePickerModal
          onCreateMap={() => onStartEditor(null)}
          onCreateAddon={() => {
            if (onOpenAddon) onOpenAddon(true);
            else setShowAddonHub(true);
          }}
          onCreateWorld={() => {
            if (onCreateWorld) onCreateWorld();
          }}
          onUploadCag={(importedMap) => {
            loadUserMaps();
            onStartEditor(importedMap);
          }}
          showPlugins={advancedPluginsEnabled}
          onCreatePlugin={() => onOpenPlugins?.(true)}
          onClose={() => setShowCreatePicker(false)}
        />
      )}

      {/* Explore Pop-up: Maps, Add-ons, Worlds */}
      {showExplorePicker && (
        <ExplorePickerModal
          onExploreMaps={onExplore}
          onExploreAddons={() => {
            if (onOpenAddon) onOpenAddon(false);
            else setShowAddonHub(true);
          }}
          onExploreWorlds={() => {
            if (onExploreWorlds) onExploreWorlds();
            else onExplore();
          }}
          showPlugins={advancedPluginsEnabled}
          onExplorePlugins={() => onOpenPlugins?.(false)}
          onClose={() => setShowExplorePicker(false)}
        />
      )}

      {/* Party Pop-up: Online Party or Wi-Fi Party */}
      {showPartyPicker && (
        <PartyPickerModal
          onSelectOnline={() => onOpenWifiParty?.('online')}
          onSelectWifi={() => onOpenWifiParty?.('wifi')}
          onClose={() => setShowPartyPicker(false)}
        />
      )}
    </div>
  );
};
