import React, { useState, useEffect, useCallback, useRef } from 'react';
import { GameMap, GameWorld, AvatarConfig, AppView } from './types';
import { TitleScreen } from './components/TitleScreen';
import { LevelEditor } from './components/LevelEditor';
import { GameCanvas } from './components/GameCanvas';
import { ExploreView } from './components/ExploreView';
import { AddonView } from './components/AddonView';
import { PluginsView } from './components/PluginsView';
import { WorldEditor } from './components/WorldEditor';
import { WorldPlayView } from './components/WorldPlayView';
import { VictoryModal } from './components/VictoryModal';
import { AddonRequirementModal } from './components/AddonRequirementModal';
import { AuthModal } from './components/AuthModal';
import { TutorialModal } from './components/TutorialModal';
import { WifiPartyModal } from './components/WifiPartyModal';
import { ConsoleSidebar } from './components/ConsoleSidebar';
import { PartyPickerModal } from './components/PartyPickerModal';
import {
  PartyData,
  subscribeActiveParty,
  leaveParty,
  returnPartyToLobby,
  startPartyGame,
  getPartyPlayerId,
} from './services/partyService';
import { startGlobalGamepadNavigator, useConsoleMode } from './services/gamepadService';
import {
  isHalloweenEnabled,
  isChristmasEnabled,
  isThanksgivingEnabled,
} from './services/addonService';
import { DEFAULT_MAPS } from './services/defaultMaps';
import {
  fetchMapById,
  incrementMapPlays,
  incrementMapClears,
  saveLocalMap,
  getRandomMap,
  generateMapId,
  getMyCreatorId,
} from './services/mapStorage';
import {
  fetchWorldById,
  resolveWorldStageMap,
  incrementWorldPlays,
  incrementWorldClears,
  markWorldStageCleared,
} from './services/worldStorage';
import { checkCurrentAccountHasPassword } from './services/authService';
import { incrementProfileStat, saveMyProfile } from './services/profileService';
import { updateFaviconFromAvatar } from './services/faviconService';
import { testConnection } from './firebase';

const AVATAR_STORAGE_KEY = 'cag_player_avatar';

export default function App() {
  // Player avatar state (White square by default)
  const [avatar, setAvatar] = useState<AvatarConfig>(() => {
    try {
      const saved = localStorage.getItem(AVATAR_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {}
    return {
      name: 'White Square',
      color: '#ffffff',
      eyeStyle: 'normal',
      hat: 'none',
      trail: 'none',
    };
  });

  // App navigation state
  const [currentView, setCurrentView] = useState<AppView>('title');
  const [exploreSection, setExploreSection] = useState<'maps' | 'worlds'>('maps');
  const [activeMap, setActiveMap] = useState<GameMap>(DEFAULT_MAPS[0]);
  const [editorMap, setEditorMap] = useState<GameMap | null>(null);
  const [isVerificationMode, setIsVerificationMode] = useState(false);
  const [requiredAddonMap, setRequiredAddonMap] = useState<GameMap | null>(null);

  // Worlds state
  const [activeWorld, setActiveWorld] = useState<GameWorld | null>(null);
  const [worldEditorInitial, setWorldEditorInitial] = useState<GameWorld | null>(null);
  const [worldStageIndex, setWorldStageIndex] = useState<number | null>(null);

  // Party live state (in-memory only, zero cloud storage)
  const [activeParty, setActiveParty] = useState<PartyData | null>(null);
  const [partyScope, setPartyScope] = useState<'wifi' | 'online'>('wifi');
  const [showConsolePartyPicker, setShowConsolePartyPicker] = useState(false);

  // Automatic Console Mode when a controller is detected
  const consoleMode = useConsoleMode();

  // Replay key: increments to cleanly re-instantiate GameCanvas
  const [gameRunId, setGameRunId] = useState(0);

  // Victory modal state
  const [victoryData, setVictoryData] = useState<{
    show: boolean;
    clearTimeMs: number;
    deaths: number;
  } | null>(null);

  // Authentication & Password Enforcement State
  const [showForcedPasswordModal, setShowForcedPasswordModal] = useState(false);

  // First time login prompt state
  const [showFirstTimeLoginModal, setShowFirstTimeLoginModal] = useState(() => {
    try {
      const authSession = localStorage.getItem('cag_account_auth');
      const seen = localStorage.getItem('cag_first_login_seen');
      return !authSession && !seen;
    } catch {
      return false;
    }
  });

  // Skippable Tutorial that plays right away
  const [showInitialTutorial, setShowInitialTutorial] = useState(() => {
    try {
      return !localStorage.getItem('cag_tutorial_seen');
    } catch {
      return false;
    }
  });

  // Sync dynamic profile favicon whenever avatar loads or changes
  useEffect(() => {
    updateFaviconFromAvatar(avatar);
  }, [avatar]);

  // Global controller / D-pad button navigation across all screens and modals
  useEffect(() => {
    return startGlobalGamepadNavigator();
  }, []);

  // Subscribe to active Wi-Fi Party updates (auto-launches / switches maps / returns to lobby)
  useEffect(() => {
    let prevStatus: string | null = null;
    let prevMapId: string | null = null;
    return subscribeActiveParty((nextParty) => {
      setActiveParty(nextParty);
      if (!nextParty) {
        prevStatus = null;
        prevMapId = null;
        return;
      }
      const nextMapId = nextParty.mapData?.id || nextParty.mapId;
      if (nextParty.status === 'playing' && nextParty.mapData) {
        const shouldLaunch =
          prevStatus !== 'playing' || (prevMapId !== null && prevMapId !== nextMapId);
        if (shouldLaunch) {
          setWorldStageIndex(null);
          setActiveWorld(null);
          setActiveMap(nextParty.mapData);
          setIsVerificationMode(false);
          setVictoryData(null);
          setGameRunId((prev) => prev + 1);
          setCurrentView('play');
        }
      } else if (nextParty.status === 'waiting' && prevStatus === 'playing') {
        setVictoryData(null);
        setCurrentView((curr) => (curr === 'play' ? 'wifi-party' : curr));
      }
      prevStatus = nextParty.status;
      prevMapId = nextMapId;
    });
  }, []);

  const avatarCloudSyncTimerRef = useRef<number | null>(null);

  // Save avatar changes to localStorage and sync to Firestore under user account/name
  const handleUpdateAvatar = (updated: AvatarConfig) => {
    setAvatar(updated);
    updateFaviconFromAvatar(updated);
    try {
      localStorage.setItem(AVATAR_STORAGE_KEY, JSON.stringify(updated));
    } catch {}

    if (avatarCloudSyncTimerRef.current !== null) {
      window.clearTimeout(avatarCloudSyncTimerRef.current);
    }
    avatarCloudSyncTimerRef.current = window.setTimeout(() => {
      avatarCloudSyncTimerRef.current = null;
      saveMyProfile(
        { name: updated.name?.trim() || undefined },
        updated
      ).catch(() => {});
    }, 400);
  };

  // Navigate helper that updates view and browser URL history
  const navigateTo = useCallback((view: AppView, path?: string) => {
    setCurrentView(view);
    if (path) {
      try {
        window.history.pushState(null, '', path);
      } catch {
        window.location.hash = path;
      }
    }
  }, []);

  const mapNeedsAddon = useCallback((map: GameMap): boolean => {
    const requiresHalloween =
      map.theme === 'Halloween' ||
      Boolean(map.themeZones?.some((z) => z.theme === 'Halloween')) ||
      (map.elements &&
        map.elements.some((e) => e.type === 'pumpkin' || e.type === 'jackolantern'));

    const requiresChristmas =
      map.theme === 'Christmas' ||
      Boolean(map.themeZones?.some((z) => z.theme === 'Christmas')) ||
      (map.elements &&
        map.elements.some(
          (e) =>
            e.type === 'snowman' ||
            e.type === 'present' ||
            e.type === 'christmastree' ||
            e.type === 'candycane'
        ));

    const requiresThanksgiving =
      map.theme === 'Thanksgiving' ||
      Boolean(map.themeZones?.some((z) => z.theme === 'Thanksgiving')) ||
      (map.elements &&
        map.elements.some(
          (e) =>
            e.type === 'turkey' ||
            e.type === 'cornucopia' ||
            e.type === 'pumpkinpie' ||
            e.type === 'haybale'
        ));

    return (
      (requiresHalloween && !isHalloweenEnabled()) ||
      (requiresChristmas && !isChristmasEnabled()) ||
      (requiresThanksgiving && !isThanksgivingEnabled())
    );
  }, []);

  // Start playing a map cleanly
  const startPlaying = useCallback((map: GameMap, preserveWorldContext = false) => {
    if (!preserveWorldContext) {
      setWorldStageIndex(null);
      setActiveWorld(null);
    }
    setActiveMap(map);
    setIsVerificationMode(false);
    setVictoryData(null);
    setGameRunId((prev) => prev + 1);
    setCurrentView('play');
    if (!preserveWorldContext) {
      try {
        window.history.pushState(null, '', `#/play/${map.id}`);
      } catch {
        window.location.hash = `/play/${map.id}`;
      }
    }
    incrementMapPlays(map.id);
  }, []);

  // Launch Map in Play mode with Addon requirement verification
  const handlePlayMap = useCallback(
    (map: GameMap) => {
      if (mapNeedsAddon(map)) {
        setWorldStageIndex(null);
        setActiveWorld(null);
        setRequiredAddonMap(map);
        return;
      }
      startPlaying(map, false);
    },
    [mapNeedsAddon, startPlaying]
  );

  // Open a World timeline
  const handleOpenWorld = useCallback(
    (world: GameWorld) => {
      setActiveWorld(world);
      setWorldStageIndex(null);
      setVictoryData(null);
      navigateTo('world-play', `#/world/${world.id}`);
    },
    [navigateTo]
  );

  // Start a specific stage inside the active World
  const handlePlayWorldStage = useCallback(
    async (stageIdx: number, worldOverride?: GameWorld) => {
      const world = worldOverride || activeWorld;
      if (!world || !world.levels[stageIdx]) return;
      const entry = world.levels[stageIdx];
      const stageMap = await resolveWorldStageMap(entry);
      if (!stageMap) return;

      setActiveWorld(world);
      setWorldStageIndex(stageIdx);
      if (stageIdx === 0) {
        incrementWorldPlays(world.id);
      }

      if (mapNeedsAddon(stageMap)) {
        setRequiredAddonMap(stageMap);
        return;
      }
      startPlaying(stageMap, true);
    },
    [activeWorld, mapNeedsAddon, startPlaying]
  );

  // Handle URL navigation: /explore, /explore/worlds, /Addon, /Addon/studio, /play/:id, /world/:id
  const syncRouteFromLocation = useCallback(async () => {
    const path = window.location.pathname;
    const hash = window.location.hash;
    const urlParams = new URLSearchParams(window.location.search);

    if (
      path === '/explore/worlds' ||
      hash === '#explore/worlds' ||
      hash === '#/explore/worlds'
    ) {
      setExploreSection('worlds');
      setCurrentView('explore');
      return;
    }

    if (path === '/explore' || hash === '#explore' || hash === '#/explore') {
      setExploreSection('maps');
      setCurrentView('explore');
      return;
    }

    if (
      path === '/Addon/studio' ||
      hash === '#Addon/studio' ||
      hash === '#/Addon/studio' ||
      hash === '#/addon/studio' ||
      path.toLowerCase() === '/addon/studio'
    ) {
      setCurrentView('addon-studio');
      return;
    }

    if (
      path === '/Addon' ||
      hash === '#Addon' ||
      hash === '#/Addon' ||
      hash === '#/addon' ||
      path.toLowerCase() === '/addon'
    ) {
      setCurrentView('addon');
      return;
    }

    if (
      path === '/Plugins/studio' ||
      hash === '#Plugins/studio' ||
      hash === '#/Plugins/studio' ||
      hash.toLowerCase() === '#/plugins/studio' ||
      path.toLowerCase() === '/plugins/studio'
    ) {
      setCurrentView('plugin-studio');
      return;
    }

    if (
      path === '/Plugins' ||
      hash === '#Plugins' ||
      hash === '#/Plugins' ||
      hash.toLowerCase() === '#/plugins' ||
      path.toLowerCase() === '/plugins'
    ) {
      setCurrentView('plugins');
      return;
    }

    let worldTargetId: string | null = null;
    if (path.startsWith('/world/')) {
      worldTargetId = path.replace('/world/', '').trim();
    } else if (hash.startsWith('#/world/')) {
      worldTargetId = hash.replace('#/world/', '').trim();
    } else if (hash.startsWith('#world/')) {
      worldTargetId = hash.replace('#world/', '').trim();
    } else if (urlParams.get('world')) {
      worldTargetId = urlParams.get('world')!.trim();
    }

    if (worldTargetId) {
      const world = await fetchWorldById(worldTargetId);
      if (world) {
        setActiveWorld(world);
        setWorldStageIndex(null);
        setCurrentView('world-play');
      }
      return;
    }

    let targetId: string | null = null;
    if (path.startsWith('/play/')) {
      targetId = path.replace('/play/', '').trim();
    } else if (hash.startsWith('#/play/')) {
      targetId = hash.replace('#/play/', '').trim();
    } else if (hash.startsWith('#play/')) {
      targetId = hash.replace('#play/', '').trim();
    } else if (urlParams.get('play')) {
      targetId = urlParams.get('play')!.trim();
    }

    if (targetId) {
      const map = await fetchMapById(targetId);
      if (map) {
        handlePlayMap(map);
      }
    }
  }, [handlePlayMap]);

  useEffect(() => {
    syncRouteFromLocation();
    window.addEventListener('popstate', syncRouteFromLocation);
    window.addEventListener('hashchange', syncRouteFromLocation);
    return () => {
      window.removeEventListener('popstate', syncRouteFromLocation);
      window.removeEventListener('hashchange', syncRouteFromLocation);
    };
  }, [syncRouteFromLocation]);

  // Test Firebase connection & check if password is required on initial mount
  useEffect(() => {
    testConnection().then((connected) => {
      if (connected) {
        console.log('Connected to Firebase Firestore successfully.');
      }
    });

    if (sessionStorage.getItem('cag_skip_secure_account') !== 'true') {
      checkCurrentAccountHasPassword().then((res) => {
        if (!res.hasPassword) {
          setShowForcedPasswordModal(true);
        }
      });
    }

    const handleAuthChange = () => {
      if (sessionStorage.getItem('cag_skip_secure_account') !== 'true') {
        checkCurrentAccountHasPassword().then((res) => {
          setShowForcedPasswordModal(!res.hasPassword);
        });
      }
    };

    window.addEventListener('cag_auth_changed', handleAuthChange);
    return () => window.removeEventListener('cag_auth_changed', handleAuthChange);
  }, []);

  // Play a random existing map
  const handlePlayRandomMap = useCallback(
    async (excludeId?: string) => {
      const randomMap = await getRandomMap(excludeId);
      handlePlayMap(randomMap);
    },
    [handlePlayMap]
  );

  const handlePlayAnotherInGame = useCallback(() => {
    handlePlayRandomMap(activeMap.id);
  }, [handlePlayRandomMap, activeMap.id]);

  // Clean Replay current map
  const handleReplayCurrentMap = useCallback(() => {
    setVictoryData(null);
    setGameRunId((prev) => prev + 1);
  }, []);

  // Remix an existing community map into a fresh editable copy with attribution
  const handleRemixMap = useCallback(
    (sourceMap: GameMap) => {
      const baseTitle = sourceMap.title.replace(/\s*\(Remix\)$/i, '').trim();
      const remixed: GameMap = {
        ...JSON.parse(JSON.stringify(sourceMap)),
        id: generateMapId(),
        title: `${baseTitle} (Remix)`.slice(0, 40),
        authorName: avatar.name || 'Creator',
        authorId: getMyCreatorId(),
        verified: false,
        verifiedTimeMs: undefined,
        playCount: 0,
        clearCount: 0,
        likesCount: 0,
        createdAt: new Date().toISOString(),
        remixedFrom: {
          id: sourceMap.id,
          title: sourceMap.title,
          authorName: sourceMap.authorName || 'Creator',
        },
      };
      setEditorMap(remixed);
      setCurrentView('editor');
    },
    [avatar.name]
  );

  const handleExitGame = useCallback(() => {
    if (isVerificationMode) {
      setCurrentView('editor');
    } else if (activeParty) {
      if (activeParty.hostId === getPartyPlayerId()) {
        returnPartyToLobby(activeParty.id);
      }
      setCurrentView('wifi-party');
    } else if (worldStageIndex !== null && activeWorld) {
      setWorldStageIndex(null);
      navigateTo('world-play', `#/world/${activeWorld.id}`);
    } else {
      navigateTo('title', '/');
    }
  }, [isVerificationMode, activeParty, worldStageIndex, activeWorld, navigateTo]);

  // Keyboard shortcut: 'k' plays random map
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }
      if (e.key === 'k' || e.key === 'K') {
        if (currentView === 'title') {
          e.preventDefault();
          handlePlayRandomMap();
        } else if (currentView === 'play' && !isVerificationMode && worldStageIndex === null) {
          e.preventDefault();
          handlePlayRandomMap(activeMap.id);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentView, isVerificationMode, worldStageIndex, activeMap.id, handlePlayRandomMap]);

  // Launch Map in Verification mode from Editor
  const handleTestPlayFromEditor = (map: GameMap, verification: boolean) => {
    setWorldStageIndex(null);
    setActiveWorld(null);
    setEditorMap(map);
    setActiveMap(map);
    setIsVerificationMode(verification);
    setVictoryData(null);
    setGameRunId((prev) => prev + 1);
    setCurrentView('play');
  };

  // Level Cleared Handler
  const handleVictory = useCallback(
    (clearTimeMs: number, deaths: number) => {
      if (isVerificationMode && editorMap) {
        const verifiedMap: GameMap = {
          ...editorMap,
          verified: true,
          verifiedTimeMs: clearTimeMs,
        };
        setEditorMap(verifiedMap);
        saveLocalMap(verifiedMap);
      } else if (!isVerificationMode) {
        incrementMapClears(activeMap.id);
        incrementProfileStat('mapsCleared');
        if (activeParty && activeParty.gameMode !== 'free') {
          incrementProfileStat('partiesPlayed');
          if (
            activeParty.gameMode === 'race' &&
            activeParty.results?.winnerId === getPartyPlayerId()
          ) {
            incrementProfileStat('partiesWon');
          }
        }
        if (worldStageIndex !== null && activeWorld) {
          const clearedList = markWorldStageCleared(activeWorld.id, worldStageIndex);
          if (clearedList.length >= activeWorld.levels.length) {
            incrementWorldClears(activeWorld.id);
          }
        }
      }

      setVictoryData({
        show: true,
        clearTimeMs,
        deaths,
      });
    },
    [isVerificationMode, editorMap, activeMap.id, activeParty, worldStageIndex, activeWorld]
  );

  const isScrollableView =
    currentView === 'explore' ||
    currentView === 'addon' ||
    currentView === 'addon-studio' ||
    currentView === 'plugins' ||
    currentView === 'plugin-studio' ||
    currentView === 'world-editor' ||
    currentView === 'world-play';

  return (
    <div className="w-screen h-screen flex overflow-hidden bg-gradient-to-br from-sky-200 via-indigo-100 to-rose-100 dark:from-slate-900 dark:via-indigo-950 dark:to-purple-950 font-sans">
      {consoleMode && (
        <ConsoleSidebar
          currentView={currentView}
          party={activeParty}
          onOpenParty={() => {
            if (activeParty) {
              setCurrentView('wifi-party');
            } else {
              setShowConsolePartyPicker(true);
            }
          }}
        />
      )}
      <div
        className={`flex-1 min-w-0 h-full relative ${
          isScrollableView ? 'overflow-y-auto' : 'overflow-hidden'
        }`}
      >
      {/* 1. Title / Home Screen */}
      {currentView === 'title' && (
        <TitleScreen
          avatar={avatar}
          onUpdateAvatar={handleUpdateAvatar}
          onStartEditor={(mapToOpen?: GameMap | null) => {
            setEditorMap(mapToOpen || null);
            setCurrentView('editor');
          }}
          onExplore={() => {
            setExploreSection('maps');
            navigateTo('explore', '/explore');
          }}
          onExploreWorlds={() => {
            setExploreSection('worlds');
            navigateTo('explore', '/explore/worlds');
          }}
          onCreateWorld={() => {
            setWorldEditorInitial(null);
            navigateTo('world-editor', '#/world/create');
          }}
          onOpenAddon={(studio) => {
            navigateTo(studio ? 'addon-studio' : 'addon', studio ? '/Addon/studio' : '/Addon');
          }}
          onOpenPlugins={(studio) => {
            navigateTo(studio ? 'plugin-studio' : 'plugins', studio ? '/Plugins/studio' : '/Plugins');
          }}
          onPlayRandom={() => {
            handlePlayRandomMap();
          }}
          onPlayMap={handlePlayMap}
          onPlayWorld={handleOpenWorld}
          onOpenWifiParty={(scope) => {
            if (scope) setPartyScope(scope);
            setCurrentView('wifi-party');
          }}
          activePartyCode={activeParty?.id || null}
        />
      )}

      {/* 2. Map Editor */}
      {currentView === 'editor' && (
        <LevelEditor
          initialMap={editorMap}
          avatar={avatar}
          onExit={() => {
            navigateTo('title', '/');
          }}
          onTestPlay={(mapToTest, verification) => {
            handleTestPlayFromEditor(mapToTest, verification);
          }}
        />
      )}

      {/* 3. Game Play Screen */}
      {currentView === 'play' && (
        <GameCanvas
          key={`${activeMap.id}-${gameRunId}`}
          map={activeMap}
          avatar={avatar}
          isVerificationMode={isVerificationMode}
          party={activeParty}
          onLeaveParty={() => {
            leaveParty(activeParty?.id);
            setActiveParty(null);
            navigateTo('title', '/');
          }}
          onSelectPartyMap={() => {
            setCurrentView('wifi-party');
          }}
          onVictory={handleVictory}
          onPlayAnother={worldStageIndex === null && !activeParty ? handlePlayAnotherInGame : undefined}
          onExit={handleExitGame}
        />
      )}

      {/* 4. Explore Community Maps & Worlds */}
      {currentView === 'explore' && (
        <ExploreView
          avatar={avatar}
          initialSection={exploreSection}
          onUpdateAvatar={handleUpdateAvatar}
          onPlayMap={handlePlayMap}
          onPlayWorld={handleOpenWorld}
          onEditWorld={(worldToEdit) => {
            setWorldEditorInitial(worldToEdit);
            navigateTo('world-editor', `#/world/edit/${worldToEdit.id}`);
          }}
          onCreateWorld={() => {
            setWorldEditorInitial(null);
            navigateTo('world-editor', '#/world/create');
          }}
          onBack={() => {
            navigateTo('title', '/');
          }}
          onEditMap={(mapToEdit) => {
            setEditorMap(mapToEdit);
            setCurrentView('editor');
          }}
          onRemixMap={handleRemixMap}
        />
      )}

      {/* 5. Add-on Studio & Catalog */}
      {(currentView === 'addon' || currentView === 'addon-studio') && (
        <AddonView
          avatar={avatar}
          initialStudioMode={currentView === 'addon-studio'}
          onUpdateAvatar={handleUpdateAvatar}
          onPlayMap={handlePlayMap}
          onPlayWorld={handleOpenWorld}
          onBack={() => {
            navigateTo('title', '/');
          }}
          onNavigateToStudio={() => {
            navigateTo('addon-studio', '/Addon/studio');
          }}
          onNavigateToBrowse={() => {
            navigateTo('addon', '/Addon');
          }}
        />
      )}

      {/* 5B. Advanced Plugins Hub & Design Studio */}
      {(currentView === 'plugins' || currentView === 'plugin-studio') && (
        <PluginsView
          avatar={avatar}
          initialStudioMode={currentView === 'plugin-studio'}
          onUpdateAvatar={handleUpdateAvatar}
          onPlayMap={handlePlayMap}
          onPlayWorld={handleOpenWorld}
          onBack={() => {
            navigateTo('title', '/');
          }}
          onNavigateToStudio={() => {
            navigateTo('plugin-studio', '/Plugins/studio');
          }}
          onNavigateToBrowse={() => {
            navigateTo('plugins', '/Plugins');
          }}
        />
      )}

      {/* 6. World Builder */}
      {currentView === 'world-editor' && (
        <WorldEditor
          initialWorld={worldEditorInitial}
          avatar={avatar}
          onBack={() => {
            navigateTo('title', '/');
          }}
          onPlayWorld={handleOpenWorld}
          onEditMap={(mapToEdit) => {
            setEditorMap(mapToEdit);
            setCurrentView('editor');
          }}
        />
      )}

      {/* 7. World Timeline Play Screen */}
      {currentView === 'world-play' && activeWorld && (
        <WorldPlayView
          world={activeWorld}
          avatar={avatar}
          onPlayStage={(idx) => handlePlayWorldStage(idx)}
          onEditWorld={(w) => {
            setWorldEditorInitial(w);
            navigateTo('world-editor', `#/world/edit/${w.id}`);
          }}
          onBack={() => {
            setExploreSection('worlds');
            navigateTo('explore', '/explore/worlds');
          }}
        />
      )}

      {/* 8. Party Lobby (Wi-Fi or Online, Zero Cloud Storage) */}
      {currentView === 'wifi-party' && (
        <WifiPartyModal
          avatar={avatar}
          party={activeParty}
          initialScope={activeParty?.scope || partyScope}
          onEnterGame={() => {
            if (activeParty?.mapData) {
              setActiveMap(activeParty.mapData);
              setIsVerificationMode(false);
              setVictoryData(null);
              setGameRunId((prev) => prev + 1);
              setCurrentView('play');
            }
          }}
          onClose={() => {
            navigateTo('title', '/');
          }}
        />
      )}

      {/* Victory Modal Overlay with Replay & World Stage Progression */}
      {victoryData?.show && (
        <VictoryModal
          map={activeMap}
          clearTimeMs={victoryData.clearTimeMs}
          deaths={victoryData.deaths}
          isVerificationMode={isVerificationMode}
          worldProgress={
            worldStageIndex !== null && activeWorld
              ? {
                  worldTitle: activeWorld.title,
                  currentStageIndex: worldStageIndex,
                  totalStages: activeWorld.levels.length,
                  hasNextStage: worldStageIndex + 1 < activeWorld.levels.length,
                }
              : null
          }
          onNextWorldStage={
            worldStageIndex !== null && activeWorld && worldStageIndex + 1 < activeWorld.levels.length
              ? () => {
                  const nextIdx = worldStageIndex + 1;
                  setVictoryData(null);
                  handlePlayWorldStage(nextIdx);
                }
              : undefined
          }
          onReturnToWorldTimeline={
            worldStageIndex !== null && activeWorld
              ? () => {
                  setVictoryData(null);
                  setWorldStageIndex(null);
                  navigateTo('world-play', `#/world/${activeWorld.id}`);
                }
              : undefined
          }
          onReplay={() => {
            if (activeParty && activeParty.hostId === getPartyPlayerId()) {
              setVictoryData(null);
              startPartyGame(activeParty.id, activeParty.mapData);
            } else {
              handleReplayCurrentMap();
            }
          }}
          onPlayAnother={
            worldStageIndex === null && !activeParty
              ? () => {
                  setVictoryData(null);
                  handlePlayRandomMap(activeMap.id);
                }
              : undefined
          }
          onBackToMenu={() => {
            setVictoryData(null);
            if (activeParty) {
              if (activeParty.hostId === getPartyPlayerId()) {
                returnPartyToLobby(activeParty.id);
              }
              setCurrentView('wifi-party');
            } else if (worldStageIndex !== null && activeWorld) {
              setWorldStageIndex(null);
              navigateTo('world-play', `#/world/${activeWorld.id}`);
            } else {
              navigateTo('explore', '/explore');
            }
          }}
          onContinueToPublish={() => {
            setVictoryData(null);
            setCurrentView('editor');
          }}
        />
      )}

      {/* Required Addon Intercept Modal */}
      {requiredAddonMap && (
        <AddonRequirementModal
          map={requiredAddonMap}
          onProceed={() => {
            const target = requiredAddonMap;
            const inWorld = worldStageIndex !== null && activeWorld !== null;
            setRequiredAddonMap(null);
            startPlaying(target, inWorld);
          }}
          onClose={() => setRequiredAddonMap(null)}
        />
      )}

      {/* First Time Login / Create Account Modal */}
      {showFirstTimeLoginModal && (
        <AuthModal
          initialMode="login"
          forcedSecure={false}
          onClose={() => {
            setShowFirstTimeLoginModal(false);
            try {
              localStorage.setItem('cag_first_login_seen', 'true');
            } catch {}
          }}
          onAuthenticated={(newAvatar) => {
            setShowFirstTimeLoginModal(false);
            try {
              localStorage.setItem('cag_first_login_seen', 'true');
            } catch {}
            if (newAvatar) {
              handleUpdateAvatar(newAvatar);
            }
          }}
        />
      )}

      {/* Immediate Skippable Tutorial on First Boot */}
      {showInitialTutorial && !showFirstTimeLoginModal && (
        <TutorialModal onClose={() => setShowInitialTutorial(false)} />
      )}

      {/* Password Requirement with Skippable X */}
      {showForcedPasswordModal && (
        <AuthModal
          initialMode="secure"
          forcedSecure={false}
          onClose={() => {
            setShowForcedPasswordModal(false);
            sessionStorage.setItem('cag_skip_secure_account', 'true');
          }}
          onAuthenticated={() => {
            setShowForcedPasswordModal(false);
          }}
        />
      )}
      {/* Console Sidebar Party Picker Modal */}
      {showConsolePartyPicker && (
        <PartyPickerModal
          onSelectOnline={() => {
            setShowConsolePartyPicker(false);
            setPartyScope('online');
            setCurrentView('wifi-party');
          }}
          onSelectWifi={() => {
            setShowConsolePartyPicker(false);
            setPartyScope('wifi');
            setCurrentView('wifi-party');
          }}
          onClose={() => setShowConsolePartyPicker(false)}
        />
      )}
      </div>
    </div>
  );
}
