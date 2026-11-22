import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  GameMap,
  LevelElement,
  ElementType,
  SpikeDirection,
  ThemeType,
  DifficultyType,
  MapGameMode,
  AvatarConfig,
  CustomTheme,
  PublishedAddon,
  ThemeZone,
} from '../types';
import { sounds } from '../services/sound';
import {
  importMapFromCagFile,
  publishMapToCloud,
  saveLocalMap,
  deleteMapFromEverywhere,
  isForbiddenPlayerName,
  generateMapId,
  getMyCreatorId,
  getLocalMaps,
} from '../services/mapStorage';
import {
  Play,
  CheckCircle2,
  Upload,
  Cloud,
  Trash2,
  Copy,
  Plus,
  ArrowLeft,
  Settings,
  Grid,
  RotateCw,
  RotateCcw,
  Share2,
  Check,
  AlertCircle,
  Eye,
  X,
  Palette,
  Package,
  Sparkles,
  Wand2,
  RefreshCw,
  Gamepad2,
  ChevronDown,
} from 'lucide-react';
import { drawPumpkin, drawJackOLantern, getGrassHalloweenDecorations } from '../services/halloweenDecorations';
import { drawSnowman, drawChristmasPresent, drawChristmasTree, drawCandyCane } from '../services/christmasDecorations';
import { drawTurkey, drawCornucopia, drawPumpkinPie, drawHayBale } from '../services/thanksgivingDecorations';
import { drawChaserEnemy } from '../services/chaserRenderer';
import {
  drawHopperEnemy,
  drawFlyerEnemy,
  drawTurretEnemy,
  drawSpikeballEnemy,
  drawCoinVault,
} from '../services/enemyRenderer';
import {
  drawBlendedSkyAndScenery,
  getBlendedHorizontalFill,
  getThemePaletteAtX,
  getSortedThemeZones,
  drawPortalElement,
  drawGravityFlipElement,
  PORTAL_CHANNEL_COLORS,
} from '../services/themeRenderer';
import { ElementThumbnail } from './ElementThumbnail';
import { getAllActiveAddonElements, getAllActiveAddonThemes } from '../services/addonService';
import { getAllActivePluginItems, isAdvancedPluginsEnabled } from '../services/pluginService';
import { extractPackagableContentFromMap, packageAiPropsIntoAddon } from '../services/gameAiService';
import { getCachedImage } from '../services/imageCache';
import { CustomAddonElement, PluginItemDefinition, PluginWordBlock, PublishedPlugin } from '../types';
import { AddonHubModal } from './AddonHubModal';
import { FullScreenGlassShell } from './FullScreenGlassShell';
import {
  readGamepadSnapshot,
  registerEditorCanvasCheck,
  hasControllerFocus,
  clearControllerFocus,
  focusFirstEditorUiControl,
  setConsoleEditorStatus,
  useConsoleMode,
} from '../services/gamepadService';

interface LevelEditorProps {
  initialMap?: GameMap | null;
  avatar: AvatarConfig;
  onExit: () => void;
  onTestPlay: (map: GameMap, isVerification: boolean) => void;
}

export interface PaletteItem {
  type: ElementType;
  label: string;
  defaultW: number;
  defaultH: number;
  color: string;
  desc: string;
  customImg?: string;
  behavior?: 'solid' | 'hazard' | 'spring' | 'decor' | 'coin';
  pluginId?: string;
  pluginItemId?: string;
  pluginBlocks?: PluginWordBlock[];
  pluginCode?: string;
  pluginUseCustomCode?: boolean;
  pluginBaseBehavior?: 'solid' | 'hazard' | 'spring' | 'decor' | 'coin';
}

const ELEMENT_PALETTE: PaletteItem[] = [
  { type: 'grass', label: 'Grass Block', defaultW: 160, defaultH: 64, color: '#22c55e', desc: 'Solid terrain with grassy top' },
  { type: 'ground', label: 'Ground Block', defaultW: 160, defaultH: 64, color: '#78350f', desc: 'Solid dirt/stone block' },
  { type: 'platform', label: 'Floating Platform', defaultW: 120, defaultH: 24, color: '#b45309', desc: 'Pass through from below' },
  { type: 'spike', label: 'Spikes', defaultW: 96, defaultH: 32, color: '#ef4444', desc: 'Scalable sharp spikes hazard' },
  { type: 'lava', label: 'Lava Pool', defaultW: 192, defaultH: 64, color: '#f97316', desc: 'Scalable sizzling deadly magma' },
  { type: 'chaser', label: 'Chaser Enemy', defaultW: 30, defaultH: 30, color: '#dc2626', desc: 'Patrols and chases the player on sight' },
  { type: 'hopper', label: 'Hopper Enemy', defaultW: 30, defaultH: 30, color: '#10b981', desc: 'Leaps toward you; stomp top to defeat' },
  { type: 'flyer', label: 'Flyer Drone', defaultW: 34, defaultH: 26, color: '#9333ea', desc: 'Airborne swooper; stomp top to defeat' },
  { type: 'turret', label: 'Plasma Turret', defaultW: 32, defaultH: 34, color: '#ea580c', desc: 'Aims & shoots plasma bolts; stomp to disable' },
  { type: 'spikeball', label: 'Saw Spikeball', defaultW: 32, defaultH: 32, color: '#f43f5e', desc: 'Fast rolling saw hazard (do not stomp!)' },
  { type: 'flag', label: 'Checkered Flag', defaultW: 40, defaultH: 80, color: '#facc15', desc: 'The goal finish line' },
  { type: 'coinvault', label: 'Coin Vault', defaultW: 48, defaultH: 64, color: '#facc15', desc: 'Unlocks only once all coins are collected' },
  { type: 'spawn', label: 'Spawn Point', defaultW: 32, defaultH: 32, color: '#38bdf8', desc: 'Player start location' },
  { type: 'spring', label: 'Spring Pad', defaultW: 32, defaultH: 32, color: '#ec4899', desc: 'Super bounce launch' },
  { type: 'portal', label: 'Portal', defaultW: 36, defaultH: 56, color: '#06b6d4', desc: 'Teleports to matching channel portal' },
  { type: 'gravityflip', label: 'Gravity Flip', defaultW: 36, defaultH: 36, color: '#8b5cf6', desc: 'Flips player gravity upside-down or back' },
  { type: 'coin', label: 'Star Coin', defaultW: 24, defaultH: 24, color: '#eab308', desc: 'Collectible bonus' },
  { type: 'checkpoint', label: 'Checkpoint', defaultW: 32, defaultH: 60, color: '#10b981', desc: 'Mid-stage respawn point' },
  { type: 'text', label: 'Floating Text', defaultW: 140, defaultH: 40, color: '#38bdf8', desc: 'Rotatable pass-through text' },
  { type: 'arrow', label: 'Arrow', defaultW: 48, defaultH: 48, color: '#38bdf8', desc: 'Rotatable pass-through arrow' },
];


export const LevelEditor: React.FC<LevelEditorProps> = ({
  initialMap,
  avatar,
  onExit,
  onTestPlay,
}) => {
  // Map State (Always has a valid CAG-XXXXX ID so it appears in Explore)
  const [map, setMap] = useState<GameMap>(() => {
    if (initialMap) {
      return {
        ...JSON.parse(JSON.stringify(initialMap)),
        id: initialMap.id || generateMapId(),
        authorName: avatar.name || initialMap.authorName || 'Creator',
      };
    }
    const newId = generateMapId();
    const myCreatorId = getMyCreatorId();
    return {
      id: newId,
      title: '', // Require user to add their own custom map name!
      description: 'Can you beat this challenge?',
      authorName: avatar.name || 'Creator',
      authorId: myCreatorId,
      elements: [
        { id: 'spawn', type: 'spawn', x: 80, y: 380, width: 32, height: 32 },
        { id: 'start_grass', type: 'grass', x: 40, y: 440, width: 280, height: 160 },
        { id: 'end_grass', type: 'grass', x: 600, y: 440, width: 280, height: 160 },
        { id: 'goal_flag', type: 'flag', x: 740, y: 360, width: 40, height: 80 },
      ],
      verified: false,
      playCount: 0,
      clearCount: 0,
      likesCount: 0,
      difficulty: 'Normal',
      theme: 'Grassland',
      createdAt: new Date().toISOString(),
    };
  });

  // Editor interaction states
  const [selectedElemId, setSelectedElemId] = useState<string | null>(null);
  const [selectedTool, setSelectedTool] = useState<ElementType>('grass');
  const [activeTab, setActiveTab] = useState<'palette' | 'properties' | 'settings'>('palette');
  const [gridSnap, setGridSnap] = useState(true);
  const gridSize = 16;
  const [zoom, setZoom] = useState(() =>
    typeof window !== 'undefined' && window.innerWidth < 768 ? 0.65 : 1
  );
  const [pan, setPan] = useState({ x: 60, y: 40 });
  const [isPanning, setIsPanning] = useState(false);
  const panStartRef = useRef({ x: 0, y: 0 });

  // Dragging & Resizing elements
  const [isDraggingElem, setIsDraggingElem] = useState(false);
  const dragOffsetRef = useRef({ x: 0, y: 0 });

  // Customizable Prop Settings (Text & Arrow)
  const [propColor, setPropColor] = useState<string>('#38bdf8');
  const [propText, setPropText] = useState<string>('Text');
  const [propRotation, setPropRotation] = useState<number>(0);

  // Active custom add-on elements, themes, & advanced plugin items
  const [addonElements, setAddonElements] = useState<CustomAddonElement[]>(() => getAllActiveAddonElements());
  const [addonThemes, setAddonThemes] = useState<CustomTheme[]>(() => getAllActiveAddonThemes());
  const [pluginItems, setPluginItems] = useState<Array<{ plugin: PublishedPlugin; item: PluginItemDefinition }>>(() =>
    getAllActivePluginItems()
  );
  const [showAddonHub, setShowAddonHub] = useState(false);

  // Package Map into Add-on modal state
  const [showPackageAddonModal, setShowPackageAddonModal] = useState(false);
  const [packageAddonTitle, setPackageAddonTitle] = useState('');
  const [packageAddonDesc, setPackageAddonDesc] = useState('');
  const [isPackagingMapAddon, setIsPackagingMapAddon] = useState(false);
  const [packageMapError, setPackageMapError] = useState<string | null>(null);
  const [packagedMapAddonResult, setPackagedMapAddonResult] = useState<PublishedAddon | null>(null);

  useEffect(() => {
    const handleAddonUpdate = () => {
      setAddonElements(getAllActiveAddonElements());
      setAddonThemes(getAllActiveAddonThemes());
    };
    const handlePluginUpdate = () => {
      setPluginItems(getAllActivePluginItems());
    };
    window.addEventListener('cag_addon_update', handleAddonUpdate);
    window.addEventListener('cag_plugin_update', handlePluginUpdate);
    return () => {
      window.removeEventListener('cag_addon_update', handleAddonUpdate);
      window.removeEventListener('cag_plugin_update', handlePluginUpdate);
    };
  }, []);

  const rawCombinedPalette: PaletteItem[] = [
    ...ELEMENT_PALETTE,
    ...addonElements.map((ae) => ({
      type: ae.id,
      label: ae.name,
      defaultW: ae.defaultW || 32,
      defaultH: ae.defaultH || 32,
      color: '#6366f1',
      desc: ae.desc || `${ae.behavior} custom element`,
      customImg: ae.imageDataUrl,
      behavior: ae.behavior,
    })),
    ...(isAdvancedPluginsEnabled() || pluginItems.length > 0
      ? pluginItems.map(({ plugin, item }) => ({
          type: item.id,
          label: item.name,
          defaultW: item.defaultW || 40,
          defaultH: item.defaultH || 40,
          color: '#0ea5e9',
          desc: item.description || `${plugin.title} (${item.baseBehavior})`,
          customImg: item.imageDataUrl,
          behavior: item.baseBehavior,
          pluginId: plugin.id,
          pluginItemId: item.id,
          pluginBlocks: item.blocks,
          pluginCode: item.code,
          pluginUseCustomCode: item.useCustomCode,
          pluginBaseBehavior: item.baseBehavior,
        }))
      : []),
  ];

  // Deduplicate palette items by type so enabled add-ons/plugins never show duplicates
  const combinedPalette: PaletteItem[] = Array.from(
    new Map(rawCombinedPalette.map((item) => [item.type, item])).values()
  );

  // Circular resize handles state ('tl' | 'tr' | 'bl' | 'br' | 't' | 'b' | 'l' | 'r')
  type ResizeHandle = 'tl' | 'tr' | 'bl' | 'br' | 't' | 'b' | 'l' | 'r';
  const [activeHandle, setActiveHandle] = useState<ResizeHandle | null>(null);
  const [hoveredHandle, setHoveredHandle] = useState<ResizeHandle | null>(null);
  const [draggingZoneId, setDraggingZoneId] = useState<string | null>(null);
  const [hoveredZoneId, setHoveredZoneId] = useState<string | null>(null);
  const [canvasCursor, setCanvasCursor] = useState<string>('crosshair');
  const resizeStartRef = useRef<{
    startX: number;
    startY: number;
    startW: number;
    startH: number;
    mouseStartX: number;
    mouseStartY: number;
  }>({ startX: 0, startY: 0, startW: 0, startH: 0, mouseStartX: 0, mouseStartY: 0 });

  // Name Required & Delete Map Modals
  const [showNameModal, setShowNameModal] = useState(false);
  const [nameModalInput, setNameModalInput] = useState('');
  const [nameModalError, setNameModalError] = useState('');
  const [pendingActionAfterName, setPendingActionAfterName] = useState<'verify' | 'save' | 'publish' | null>(null);
  const [showDeleteMapModal, setShowDeleteMapModal] = useState(false);

  // Publishing & modal states
  const [isPublishing, setIsPublishing] = useState(false);
  const [publishedId, setPublishedId] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [publishNotice, setPublishNotice] = useState<string | null>(null);

  // Condensed Theme & Mode glass dropdown popovers
  const [openMenu, setOpenMenu] = useState<'theme' | 'mode' | null>(null);
  const [menuPos, setMenuPos] = useState<{ left: number; top: number }>({ left: 12, top: 56 });
  const themeBtnRef = useRef<HTMLButtonElement | null>(null);
  const modeBtnRef = useRef<HTMLButtonElement | null>(null);
  const toolbarScrollRef = useRef<HTMLDivElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const selectedElement = map.elements.find((e) => e.id === selectedElemId);
  const selectedElemIdRef = useRef<string | null>(selectedElemId);
  selectedElemIdRef.current = selectedElemId;
  const selectedElemRef = useRef<LevelElement | undefined>(selectedElement);
  selectedElemRef.current = selectedElement;
  const selectedToolRef = useRef<ElementType>(selectedTool);
  selectedToolRef.current = selectedTool;

  // Gamepad / Controller map editing states
  type ControllerEdgeKey = 'r' | 'b' | 'l' | 't';
  const [controllerConnected, setControllerConnected] = useState(false);
  const consoleMode = useConsoleMode();
  const [controllerEdge, setControllerEdge] = useState<ControllerEdgeKey | null>(null);
  const controllerEdgeRef = useRef<ControllerEdgeKey | null>(null);
  controllerEdgeRef.current = controllerEdge;

  const [cursorWorld, setCursorWorld] = useState<{ x: number; y: number }>({ x: 320, y: 380 });
  const cursorWorldRef = useRef<{ x: number; y: number }>({ x: 320, y: 380 });
  const panRef = useRef(pan);
  panRef.current = pan;
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;
  const gridSnapRef = useRef(gridSnap);
  gridSnapRef.current = gridSnap;
  const combinedPaletteRef = useRef(combinedPalette);
  combinedPaletteRef.current = combinedPalette;
  const elementsRef = useRef(map.elements);
  elementsRef.current = map.elements;
  const edgeScaleAccumRef = useRef(0);

  const isOverlayBlockingCanvas = Boolean(
    openMenu ||
      showAddonHub ||
      showPackageAddonModal ||
      showNameModal ||
      showDeleteMapModal ||
      publishedId
  );
  const isOverlayBlockingCanvasRef = useRef(isOverlayBlockingCanvas);
  isOverlayBlockingCanvasRef.current = isOverlayBlockingCanvas;

  useEffect(() => {
    setControllerEdge(null);
    edgeScaleAccumRef.current = 0;
  }, [selectedElemId]);

  useEffect(() => {
    const toolLabel =
      combinedPalette.find((p) => p.type === selectedTool)?.label || String(selectedTool);
    setConsoleEditorStatus({
      hasSelected: Boolean(selectedElemId),
      edge: controllerEdge,
      toolLabel,
      inUiMode: hasControllerFocus() || isOverlayBlockingCanvas,
    });
  }, [selectedElemId, controllerEdge, selectedTool, combinedPalette, isOverlayBlockingCanvas]);

  // Keep author synced with avatar name (always uses avatar name!)
  useEffect(() => {
    if (avatar.name && map.authorName !== avatar.name) {
      setMap((prev) => ({ ...prev, authorName: avatar.name }));
    }
  }, [avatar.name, map.authorName]);

  // Auto-save map locally so your map ALWAYS shows in Explore menu!
  useEffect(() => {
    if (!map.id) return;
    const timer = setTimeout(() => {
      saveLocalMap({
        ...map,
        authorName: avatar.name,
      });
    }, 400);
    return () => clearTimeout(timer);
  }, [map, avatar.name]);

  // Snap helper
  const snap = useCallback((val: number) => {
    if (!gridSnap) return Math.round(val);
    return Math.round(val / gridSize) * gridSize;
  }, [gridSnap]);

  // Add Element
  const addElementAt = (type: ElementType, worldX: number, worldY: number) => {
    sounds.playPlace();
    const preset = combinedPalette.find((p) => p.type === type) || {
      type,
      label: 'Custom Element',
      defaultW: 32,
      defaultH: 32,
      color: '#6366f1',
      desc: '',
    };

    // Only one spawn and flag allowed
    if (type === 'spawn') {
      const existingSpawn = map.elements.find((e) => e.type === 'spawn');
      if (existingSpawn) {
        setMap((prev) => ({
          ...prev,
          verified: false,
          elements: prev.elements.map((e) =>
            e.type === 'spawn' ? { ...e, x: snap(worldX), y: snap(worldY) } : e
          ),
        }));
        setSelectedElemId(existingSpawn.id);
        return;
      }
    }

    const newId = `elem_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    const isProp = type === 'text' || type === 'arrow';
    const newElement: LevelElement = {
      id: newId,
      type,
      x: snap(worldX - preset.defaultW / 2),
      y: snap(worldY - preset.defaultH / 2),
      width: preset.defaultW,
      height: preset.defaultH,
      spikeDir: type === 'spike' ? 'up' : undefined,
      customImg: preset.customImg,
      customName: preset.label,
      behavior: isProp ? 'decor' : preset.behavior,
      pluginId: preset.pluginId,
      pluginItemId: preset.pluginItemId,
      pluginBlocks: preset.pluginBlocks,
      pluginCode: preset.pluginCode,
      pluginUseCustomCode: preset.pluginUseCustomCode,
      pluginBaseBehavior: preset.pluginBaseBehavior,
      text: type === 'text' ? propText : undefined,
      color: isProp ? propColor : undefined,
      rotation: isProp ? propRotation : 0,
      fontSize: type === 'text' ? 22 : undefined,
      fireIntervalMs: type === 'turret' ? 1800 : undefined,
      portalChannel: type === 'portal' ? 'A' : undefined,
      flipDirection: type === 'gravityflip' ? 'toggle' : undefined,
    };

    setMap((prev) => ({
      ...prev,
      verified: false, // Invalidate verification when map changes
      elements: [...prev.elements, newElement],
    }));
    setSelectedElemId(newId);
    setActiveTab('properties');
  };

  // Delete Element
  const deleteSelected = () => {
    const targetId = selectedElemIdRef.current || selectedElemId;
    if (!targetId) return;
    sounds.playErase();
    setMap((prev) => ({
      ...prev,
      verified: false,
      elements: prev.elements.filter((e) => e.id !== targetId),
    }));
    setSelectedElemId(null);
  };

  // Duplicate Element
  const duplicateSelected = () => {
    const target = selectedElemRef.current || selectedElement;
    if (!target || target.type === 'spawn') return;
    sounds.playPlace();
    const dupId = `elem_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    const dup: LevelElement = {
      ...target,
      id: dupId,
      x: target.x + 32,
      y: target.y + 32,
    };
    setMap((prev) => ({
      ...prev,
      verified: false,
      elements: [...prev.elements, dup],
    }));
    setSelectedElemId(dupId);
  };

  // Update selected element property
  const updateSelected = (partial: Partial<LevelElement>) => {
    const targetId = selectedElemIdRef.current || selectedElemId;
    if (!targetId) return;
    setMap((prev) => ({
      ...prev,
      verified: false,
      elements: prev.elements.map((e) => (e.id === targetId ? { ...e, ...partial } : e)),
    }));
  };

  // Rotate spike direction
  const rotateSpike = () => {
    if (!selectedElement || selectedElement.type !== 'spike') return;
    sounds.playClick();
    const dirs: SpikeDirection[] = ['up', 'right', 'down', 'left'];
    const curIdx = dirs.indexOf(selectedElement.spikeDir || 'up');
    const nextDir = dirs[(curIdx + 1) % dirs.length];

    // Swap width and height if changing between vertical and horizontal
    const isCurVertical = selectedElement.spikeDir === 'up' || selectedElement.spikeDir === 'down';
    const isNextVertical = nextDir === 'up' || nextDir === 'down';
    let w = selectedElement.width;
    let h = selectedElement.height;
    if (isCurVertical !== isNextVertical) {
      w = selectedElement.height;
      h = selectedElement.width;
    }

    updateSelected({ spikeDir: nextDir, width: w, height: h });
  };

  // Circular resize handles definition
  const getResizeHandles = (elem: LevelElement) => {
    const x = elem.x;
    const y = elem.y;
    const w = elem.width;
    const h = elem.height;
    return [
      { key: 'tl' as const, x, y, cursor: 'nwse-resize' },
      { key: 't' as const, x: x + w / 2, y, cursor: 'ns-resize' },
      { key: 'tr' as const, x: x + w, y, cursor: 'nesw-resize' },
      { key: 'r' as const, x: x + w, y: y + h / 2, cursor: 'ew-resize' },
      { key: 'br' as const, x: x + w, y: y + h, cursor: 'nwse-resize' },
      { key: 'b' as const, x: x + w / 2, y: y + h, cursor: 'ns-resize' },
      { key: 'bl' as const, x, y: y + h, cursor: 'nesw-resize' },
      { key: 'l' as const, x, y: y + h / 2, cursor: 'ew-resize' },
    ];
  };

  const getHandleAt = (worldX: number, worldY: number, elem: LevelElement, currentZoom: number) => {
    if (elem.type === 'spawn') return null;
    const handles = getResizeHandles(elem);
    // Large, generous hit threshold so circles are easy to drag and expand
    const threshold = Math.max(16, 20 / currentZoom);
    for (const h of handles) {
      const dist = Math.hypot(worldX - h.x, worldY - h.y);
      if (dist <= threshold) {
        return h;
      }
    }
    return null;
  };

  // Hit-test Multi-Theme Divider Line & Yellow Handle
  const getThemeZoneAt = useCallback(
    (worldX: number, worldY: number): ThemeZone | null => {
      const zones = map.themeZones || [];
      if (zones.length === 0) return null;
      const canvasH = canvasRef.current?.height || 600;
      const handleWorldY = (-pan.y + canvasH * 0.5) / zoom;
      const handleRadiusWorld = Math.max(24, 28 / zoom);
      const lineHalfHit = Math.max(10, 12 / zoom);

      for (const z of zones) {
        const distToYellowHandle = Math.hypot(worldX - z.x, worldY - handleWorldY);
        if (distToYellowHandle <= handleRadiusWorld) {
          return z;
        }
        if (Math.abs(worldX - z.x) <= lineHalfHit) {
          return z;
        }
      }
      return null;
    },
    [map.themeZones, pan.y, zoom]
  );

  // Canvas Mouse / Touch Handlers for Editing & Selection
  const screenToWorld = useCallback((screenX: number, screenY: number) => {
    return {
      x: (screenX - pan.x) / zoom,
      y: (screenY - pan.y) / zoom,
    };
  }, [pan, zoom]);

  const handlePointerDown = (clientX: number, clientY: number, isRightOrMiddleClick: boolean) => {
    // Middle click or drag for Panning
    if (isRightOrMiddleClick) {
      setIsPanning(true);
      panStartRef.current = { x: clientX - pan.x, y: clientY - pan.y };
      return;
    }

    const world = screenToWorld(clientX, clientY);

    // 0. Check if user grabbed a Multi-Theme yellow handle / divider line
    const hitZone = getThemeZoneAt(world.x, world.y);
    if (hitZone) {
      sounds.playClick();
      setDraggingZoneId(hitZone.id);
      setCanvasCursor('ew-resize');
      return;
    }

    // 1. Check if user clicked directly on one of the CIRCLE HANDLES of the selected element!
    if (selectedElement) {
      const hitHandle = getHandleAt(world.x, world.y, selectedElement, zoom);
      if (hitHandle) {
        sounds.playClick();
        setActiveHandle(hitHandle.key);
        setCanvasCursor(hitHandle.cursor);
        resizeStartRef.current = {
          startX: selectedElement.x,
          startY: selectedElement.y,
          startW: selectedElement.width,
          startH: selectedElement.height,
          mouseStartX: world.x,
          mouseStartY: world.y,
        };
        return;
      }
    }

    // 2. Check if clicked an existing element (search top-to-bottom)
    let clickedId: string | null = null;
    for (let i = map.elements.length - 1; i >= 0; i--) {
      const el = map.elements[i];
      if (
        world.x >= el.x &&
        world.x <= el.x + el.width &&
        world.y >= el.y &&
        world.y <= el.y + el.height
      ) {
        clickedId = el.id;
        break;
      }
    }

    if (clickedId) {
      sounds.playClick();
      setSelectedElemId(clickedId);
      setIsDraggingElem(true);
      setCanvasCursor('move');
      const el = map.elements.find((e) => e.id === clickedId)!;
      dragOffsetRef.current = { x: world.x - el.x, y: world.y - el.y };
      setActiveTab('properties');
    } else {
      // Clicked on empty canvas space -> Place currently selected tool element!
      addElementAt(selectedTool, world.x, world.y);
    }
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const clientX = e.clientX - rect.left;
    const clientY = e.clientY - rect.top;
    handlePointerDown(clientX, clientY, e.button === 1 || e.altKey);
  };

  const handlePointerMove = (clientX: number, clientY: number) => {
    if (isPanning) {
      setPan({
        x: clientX - panStartRef.current.x,
        y: clientY - panStartRef.current.y,
      });
      return;
    }

    const world = screenToWorld(clientX, clientY);

    // 0. Actively dragging a Multi-Theme yellow divider handle!
    if (draggingZoneId) {
      const newZoneX = snap(world.x);
      setMap((prev) => ({
        ...prev,
        verified: false,
        themeZones: (prev.themeZones || []).map((z) =>
          z.id === draggingZoneId ? { ...z, x: newZoneX } : z
        ),
      }));
      return;
    }

    // 1. Actively dragging a CIRCLE RESIZE HANDLE to expand/shrink element!
    if (activeHandle && selectedElement) {
      const rawDx = world.x - resizeStartRef.current.mouseStartX;
      const rawDy = world.y - resizeStartRef.current.mouseStartY;
      const dx = snap(rawDx);
      const dy = snap(rawDy);

      let newX = resizeStartRef.current.startX;
      let newY = resizeStartRef.current.startY;
      let newW = resizeStartRef.current.startW;
      let newH = resizeStartRef.current.startH;
      const minSize = 16;

      if (activeHandle === 'r' || activeHandle === 'tr' || activeHandle === 'br') {
        newW = Math.max(minSize, resizeStartRef.current.startW + dx);
      }
      if (activeHandle === 'l' || activeHandle === 'tl' || activeHandle === 'bl') {
        const attemptedW = resizeStartRef.current.startW - dx;
        newW = Math.max(minSize, attemptedW);
        newX = resizeStartRef.current.startX + (resizeStartRef.current.startW - newW);
      }
      if (activeHandle === 'b' || activeHandle === 'bl' || activeHandle === 'br') {
        newH = Math.max(minSize, resizeStartRef.current.startH + dy);
      }
      if (activeHandle === 't' || activeHandle === 'tl' || activeHandle === 'tr') {
        const attemptedH = resizeStartRef.current.startH - dy;
        newH = Math.max(minSize, attemptedH);
        newY = resizeStartRef.current.startY + (resizeStartRef.current.startH - newH);
      }

      setMap((prev) => ({
        ...prev,
        verified: false,
        elements: prev.elements.map((el) =>
          el.id === selectedElemId
            ? { ...el, x: newX, y: newY, width: newW, height: newH }
            : el
        ),
      }));
      return;
    }

    // 2. Dragging whole element to move it
    if (isDraggingElem && selectedElemId) {
      const newX = snap(world.x - dragOffsetRef.current.x);
      const newY = snap(world.y - dragOffsetRef.current.y);

      setMap((prev) => ({
        ...prev,
        verified: false,
        elements: prev.elements.map((el) =>
          el.id === selectedElemId ? { ...el, x: newX, y: newY } : el
        ),
      }));
      return;
    }

    // 3. Hover detection for theme zone handle, dynamic circle handles, and cursor update
    const hoverZone = getThemeZoneAt(world.x, world.y);
    if (hoverZone) {
      setHoveredZoneId(hoverZone.id);
      setHoveredHandle(null);
      setCanvasCursor('ew-resize');
      return;
    } else if (hoveredZoneId) {
      setHoveredZoneId(null);
    }

    if (selectedElement) {
      const hitHandle = getHandleAt(world.x, world.y, selectedElement, zoom);
      if (hitHandle) {
        setHoveredHandle(hitHandle.key);
        setCanvasCursor(hitHandle.cursor);
        return;
      } else {
        setHoveredHandle(null);
      }

      // Check if hovering over element body
      if (
        world.x >= selectedElement.x &&
        world.x <= selectedElement.x + selectedElement.width &&
        world.y >= selectedElement.y &&
        world.y <= selectedElement.y + selectedElement.height
      ) {
        setCanvasCursor('move');
        return;
      }
    }

    // Check if hovering over another unselected element
    let hoveringElement = false;
    for (const el of map.elements) {
      if (
        world.x >= el.x &&
        world.x <= el.x + el.width &&
        world.y >= el.y &&
        world.y <= el.y + el.height
      ) {
        hoveringElement = true;
        break;
      }
    }

    setCanvasCursor(hoveringElement ? 'pointer' : 'crosshair');
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const clientX = e.clientX - rect.left;
    const clientY = e.clientY - rect.top;
    handlePointerMove(clientX, clientY);
  };

  const handlePointerUp = () => {
    setIsPanning(false);
    setIsDraggingElem(false);
    if (draggingZoneId) {
      sounds.playPlace();
      setDraggingZoneId(null);
    }
    if (activeHandle) {
      sounds.playPlace();
      setActiveHandle(null);
    }
  };

  const handleMouseUp = () => {
    handlePointerUp();
  };

  // Touch event handlers for mobile
  const handleTouchStart = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (e.touches.length === 1) {
      const rect = canvasRef.current?.getBoundingClientRect();
      if (!rect) return;
      const clientX = e.touches[0].clientX - rect.left;
      const clientY = e.touches[0].clientY - rect.top;
      handlePointerDown(clientX, clientY, false);
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (e.touches.length === 1) {
      const rect = canvasRef.current?.getBoundingClientRect();
      if (!rect) return;
      const clientX = e.touches[0].clientX - rect.left;
      const clientY = e.touches[0].clientY - rect.top;
      handlePointerMove(clientX, clientY);
    }
  };

  const handleTouchEnd = () => {
    handlePointerUp();
  };

  // Global pointer tracking when actively dragging a circle resize handle, element, pan, or theme zone divider
  useEffect(() => {
    if (!activeHandle && !isDraggingElem && !isPanning && !draggingZoneId) return;

    const onGlobalMouseMove = (e: MouseEvent) => {
      const rect = canvasRef.current?.getBoundingClientRect();
      if (!rect) return;
      handlePointerMove(e.clientX - rect.left, e.clientY - rect.top);
    };

    const onGlobalTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        const rect = canvasRef.current?.getBoundingClientRect();
        if (!rect) return;
        handlePointerMove(e.touches[0].clientX - rect.left, e.touches[0].clientY - rect.top);
      }
    };

    const onGlobalPointerEnd = () => {
      handlePointerUp();
    };

    window.addEventListener('mousemove', onGlobalMouseMove);
    window.addEventListener('mouseup', onGlobalPointerEnd);
    window.addEventListener('touchmove', onGlobalTouchMove, { passive: false });
    window.addEventListener('touchend', onGlobalPointerEnd);

    return () => {
      window.removeEventListener('mousemove', onGlobalMouseMove);
      window.removeEventListener('mouseup', onGlobalPointerEnd);
      window.removeEventListener('touchmove', onGlobalTouchMove);
      window.removeEventListener('touchend', onGlobalPointerEnd);
    };
  }, [activeHandle, isDraggingElem, isPanning, draggingZoneId, handlePointerMove, handlePointerUp]);

  // Wheel to Zoom
  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const zoomFactor = e.deltaY < 0 ? 1.1 : 0.9;
    setZoom((z) => Math.min(Math.max(z * zoomFactor, 0.4), 2.5));
  };

  // Continuous WASD and Arrow Keys Camera Panning in Editor
  const heldPanKeysRef = useRef<{ [key: string]: boolean }>({});

  useEffect(() => {
    let animId: number;

    const tickPan = () => {
      const keys = heldPanKeysRef.current;
      let dx = 0;
      let dy = 0;
      const speed = keys['Shift'] ? 22 : 12;

      // W / Up -> Move Camera Up (World moves down -> pan.y increases)
      if (keys['KeyW'] || keys['w'] || keys['W'] || keys['ArrowUp']) {
        dy += speed;
      }
      // S / Down -> Move Camera Down (World moves up -> pan.y decreases)
      if (keys['KeyS'] || keys['s'] || keys['S'] || keys['ArrowDown']) {
        dy -= speed;
      }
      // A / Left -> Move Camera Left (World moves right -> pan.x increases)
      if (keys['KeyA'] || keys['a'] || keys['A'] || keys['ArrowLeft']) {
        dx += speed;
      }
      // D / Right -> Move Camera Right (World moves left -> pan.x decreases)
      if ((keys['KeyD'] || keys['d'] || keys['D'] || keys['ArrowRight']) && !keys['Control'] && !keys['Meta']) {
        dx -= speed;
      }

      if (dx !== 0 || dy !== 0) {
        setPan((prev) => ({
          x: Math.round(prev.x + dx),
          y: Math.round(prev.y + dy),
        }));
      }

      animId = requestAnimationFrame(tickPan);
    };

    animId = requestAnimationFrame(tickPan);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      const code = e.code;
      const key = e.key;

      if (e.shiftKey) heldPanKeysRef.current['Shift'] = true;
      if (e.ctrlKey) heldPanKeysRef.current['Control'] = true;
      if (e.metaKey) heldPanKeysRef.current['Meta'] = true;

      // Duplicate shortcut (Ctrl+D / Cmd+D)
      if ((key === 'd' || key === 'D') && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        duplicateSelected();
        return;
      }

      // Delete shortcut
      if (key === 'Delete' || key === 'Backspace') {
        deleteSelected();
        return;
      }

      // Rotate Text & Arrow shortcut with Q and E (strictly for text and arrow ONLY)
      if (key === 'q' || key === 'Q' || code === 'KeyQ') {
        const curElem = selectedElemRef.current;
        if (curElem) {
          if (curElem.type === 'text' || curElem.type === 'arrow') {
            e.preventDefault();
            sounds.playClick();
            const curRot = curElem.rotation || 0;
            const nextRot = (curRot - 15 + 360) % 360;
            updateSelected({ rotation: nextRot });
          }
          return;
        } else if (selectedToolRef.current === 'text' || selectedToolRef.current === 'arrow') {
          e.preventDefault();
          sounds.playClick();
          setPropRotation((prev) => (prev - 15 + 360) % 360);
          return;
        }
      }

      if (key === 'e' || key === 'E' || code === 'KeyE') {
        const curElem = selectedElemRef.current;
        if (curElem) {
          if (curElem.type === 'text' || curElem.type === 'arrow') {
            e.preventDefault();
            sounds.playClick();
            const curRot = curElem.rotation || 0;
            const nextRot = (curRot + 15) % 360;
            updateSelected({ rotation: nextRot });
          }
          return;
        } else if (selectedToolRef.current === 'text' || selectedToolRef.current === 'arrow') {
          e.preventDefault();
          sounds.playClick();
          setPropRotation((prev) => (prev + 15) % 360);
          return;
        }
      }

      // WASD / Arrow keys camera panning
      if (
        code === 'KeyW' ||
        code === 'KeyA' ||
        code === 'KeyS' ||
        code === 'KeyD' ||
        key === 'ArrowUp' ||
        key === 'ArrowDown' ||
        key === 'ArrowLeft' ||
        key === 'ArrowRight'
      ) {
        e.preventDefault();
        heldPanKeysRef.current[code] = true;
        heldPanKeysRef.current[key] = true;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const code = e.code;
      const key = e.key;
      delete heldPanKeysRef.current[code];
      delete heldPanKeysRef.current[key];
      if (!e.shiftKey) delete heldPanKeysRef.current['Shift'];
      if (!e.ctrlKey) delete heldPanKeysRef.current['Control'];
      if (!e.metaKey) delete heldPanKeysRef.current['Meta'];
    };

    const onWindowBlur = () => {
      heldPanKeysRef.current = {};
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onWindowBlur);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onWindowBlur);
    };
  }, []);

  // Refs to keep controller actions fresh inside 60fps Gamepad loop
  const addElementAtRef = useRef(addElementAt);
  addElementAtRef.current = addElementAt;
  const deleteSelectedRef = useRef(deleteSelected);
  deleteSelectedRef.current = deleteSelected;

  // Gamepad / Controller Map Maker loop:
  // - Canvas Mode (!hasControllerFocus && no open overlay):
  //   * Left Stick moves placement reticle (auto-pans near canvas edges)
  //   * A places active tool or selects hovered element
  //   * D-pad moves selected element (or enters UI navigation when nothing is selected)
  //   * LT / RT cycles edge handle (Right / Bottom / Left / Top) on selected element
  //   * Right Stick scales selected edge (or pans camera when no edge is active)
  //   * LB / RB cycles palette tool, X deletes, B clears edge/selection, Y toggles UI Mode
  useEffect(() => {
    registerEditorCanvasCheck(() => !isOverlayBlockingCanvasRef.current && !hasControllerFocus());

    const EDGE_ORDER: Array<'r' | 'b' | 'l' | 't'> = ['r', 'b', 'l', 't'];
    let rafId = 0;
    let lastTime = performance.now();
    let prevConnected = false;
    let prevA = false;
    let prevB = false;
    let prevX = false;
    let prevY = false;
    let prevLB = false;
    let prevRB = false;
    let prevLT = false;
    let prevRT = false;
    let activeDpadDir: 'up' | 'down' | 'left' | 'right' | null = null;
    let dpadHeldSince = 0;
    let dpadLastRepeat = 0;

    const nudgeSelectedElement = (dir: 'up' | 'down' | 'left' | 'right') => {
      const target = selectedElemRef.current;
      if (!target) return;
      const step = gridSnapRef.current ? gridSize : 4;
      const dx = dir === 'left' ? -step : dir === 'right' ? step : 0;
      const dy = dir === 'up' ? -step : dir === 'down' ? step : 0;
      const snapVal = (v: number) =>
        gridSnapRef.current ? Math.round(v / gridSize) * gridSize : Math.round(v);

      setMap((prev) => ({
        ...prev,
        verified: false,
        elements: prev.elements.map((el) =>
          el.id === target.id
            ? { ...el, x: snapVal(el.x + dx), y: snapVal(el.y + dy) }
            : el
        ),
      }));
    };

    const tickController = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const snapPad = readGamepadSnapshot();
      if (snapPad.connected !== prevConnected) {
        prevConnected = snapPad.connected;
        setControllerConnected(snapPad.connected);
        if (snapPad.connected && canvasRef.current) {
          // Initialize reticle comfortably near center of visible viewport
          const rect = canvasRef.current.getBoundingClientRect();
          const curZoom = zoomRef.current;
          const curPan = panRef.current;
          const initWorld = {
            x: Math.round((rect.width / 2 - curPan.x) / curZoom),
            y: Math.round((rect.height / 2 - curPan.y) / curZoom),
          };
          cursorWorldRef.current = initWorld;
          setCursorWorld(initWorld);
        }
      }

      if (!snapPad.connected || isOverlayBlockingCanvasRef.current || hasControllerFocus()) {
        prevA = snapPad.jumpA;
        prevB = snapPad.backB;
        prevX = snapPad.buttonX;
        prevY = snapPad.buttonY;
        prevLB = snapPad.lb;
        prevRB = snapPad.rb;
        prevLT = snapPad.lt;
        prevRT = snapPad.rt;
        activeDpadDir = null;
        edgeScaleAccumRef.current = 0;
        rafId = requestAnimationFrame(tickController);
        return;
      }

      // 1. Left Stick -> Move Controller Cursor Reticle (with automatic edge camera panning)
      if (Math.abs(snapPad.leftX) > 0 || Math.abs(snapPad.leftY) > 0) {
        const curZoom = zoomRef.current;
        const speed = 420 / curZoom;
        let nextX = cursorWorldRef.current.x + snapPad.leftX * speed * dt;
        let nextY = cursorWorldRef.current.y + snapPad.leftY * speed * dt;

        const canvasEl = canvasRef.current;
        if (canvasEl) {
          const margin = 56;
          const w = canvasEl.width || 800;
          const h = canvasEl.height || 600;
          let pX = panRef.current.x;
          let pY = panRef.current.y;
          const sx = nextX * curZoom + pX;
          const sy = nextY * curZoom + pY;
          let panChanged = false;

          if (sx < margin) {
            pX += margin - sx;
            panChanged = true;
          } else if (sx > w - margin) {
            pX -= sx - (w - margin);
            panChanged = true;
          }
          if (sy < margin) {
            pY += margin - sy;
            panChanged = true;
          } else if (sy > h - margin) {
            pY -= sy - (h - margin);
            panChanged = true;
          }
          if (panChanged) {
            const nextPan = { x: Math.round(pX), y: Math.round(pY) };
            panRef.current = nextPan;
            setPan(nextPan);
          }
        }

        const updatedCursor = { x: Math.round(nextX), y: Math.round(nextY) };
        cursorWorldRef.current = updatedCursor;
        setCursorWorld(updatedCursor);
      }

      // 2. LT / RT -> Select or cycle edge on currently selected element
      const selElem = selectedElemRef.current;
      if (selElem && selElem.type !== 'spawn') {
        if (snapPad.rt && !prevRT) {
          sounds.playClick();
          edgeScaleAccumRef.current = 0;
          setControllerEdge((cur) => {
            if (!cur) return 'r';
            return EDGE_ORDER[(EDGE_ORDER.indexOf(cur) + 1) % EDGE_ORDER.length];
          });
        } else if (snapPad.lt && !prevLT) {
          sounds.playClick();
          edgeScaleAccumRef.current = 0;
          setControllerEdge((cur) => {
            if (!cur) return 'l';
            return EDGE_ORDER[(EDGE_ORDER.indexOf(cur) + EDGE_ORDER.length - 1) % EDGE_ORDER.length];
          });
        }
      }

      // 3. Right Stick -> Scale active edge if edge is selected, otherwise pan camera
      const activeEdge = controllerEdgeRef.current;
      if (selElem && selElem.type !== 'spawn' && activeEdge) {
        const axisVal =
          activeEdge === 'l' || activeEdge === 'r' ? snapPad.rightX : snapPad.rightY;
        if (Math.abs(axisVal) > 0) {
          const SCALE_SPEED = 260;
          edgeScaleAccumRef.current += axisVal * SCALE_SPEED * dt;
          const step = gridSnapRef.current ? gridSize : 2;
          if (Math.abs(edgeScaleAccumRef.current) >= step) {
            const steps = Math.trunc(edgeScaleAccumRef.current / step);
            const deltaPx = steps * step;
            edgeScaleAccumRef.current -= deltaPx;
            const minSize = 16;

            setMap((prev) => ({
              ...prev,
              verified: false,
              elements: prev.elements.map((el) => {
                if (el.id !== selElem.id) return el;
                let newX = el.x;
                let newY = el.y;
                let newW = el.width;
                let newH = el.height;

                if (activeEdge === 'r') {
                  newW = Math.max(minSize, el.width + deltaPx);
                } else if (activeEdge === 'l') {
                  newW = Math.max(minSize, el.width - deltaPx);
                  newX = el.x + (el.width - newW);
                } else if (activeEdge === 'b') {
                  newH = Math.max(minSize, el.height + deltaPx);
                } else if (activeEdge === 't') {
                  newH = Math.max(minSize, el.height - deltaPx);
                  newY = el.y + (el.height - newH);
                }

                return { ...el, x: newX, y: newY, width: newW, height: newH };
              }),
            }));
          }
        } else {
          edgeScaleAccumRef.current = 0;
        }
      } else if (Math.abs(snapPad.rightX) > 0 || Math.abs(snapPad.rightY) > 0) {
        const panSpeed = 520 * dt;
        setPan((prev) => ({
          x: Math.round(prev.x - snapPad.rightX * panSpeed),
          y: Math.round(prev.y - snapPad.rightY * panSpeed),
        }));
      }

      // 4. D-Pad -> Move selected element (if one is selected), or focus UI buttons (if nothing selected)
      let reqDpad: 'up' | 'down' | 'left' | 'right' | null = null;
      if (snapPad.dpadUp) reqDpad = 'up';
      else if (snapPad.dpadDown) reqDpad = 'down';
      else if (snapPad.dpadLeft) reqDpad = 'left';
      else if (snapPad.dpadRight) reqDpad = 'right';

      if (reqDpad) {
        if (selElem) {
          if (reqDpad !== activeDpadDir) {
            activeDpadDir = reqDpad;
            dpadHeldSince = now;
            dpadLastRepeat = now;
            sounds.playClick();
            nudgeSelectedElement(reqDpad);
          } else if (now - dpadHeldSince >= 280 && now - dpadLastRepeat >= 90) {
            dpadLastRepeat = now;
            nudgeSelectedElement(reqDpad);
          }
        } else if (reqDpad !== activeDpadDir) {
          activeDpadDir = reqDpad;
          sounds.playClick();
          focusFirstEditorUiControl();
        }
      } else {
        activeDpadDir = null;
      }

      // 5. LB / RB -> Quick-switch active palette block/item
      if ((snapPad.lb && !prevLB) || (snapPad.rb && !prevRB)) {
        const list = combinedPaletteRef.current;
        if (list.length > 0) {
          const curIdx = list.findIndex((p) => p.type === selectedToolRef.current);
          const dir = snapPad.rb && !prevRB ? 1 : -1;
          const nextIdx = curIdx === -1 ? 0 : (curIdx + dir + list.length) % list.length;
          sounds.playClick();
          setSelectedTool(list[nextIdx].type);
        }
      }

      // 6. A Button -> Select hovered element or place currently selected tool
      if (snapPad.jumpA && !prevA) {
        const { x: cx, y: cy } = cursorWorldRef.current;
        const elems = elementsRef.current;
        let hitElem: LevelElement | null = null;
        for (let i = elems.length - 1; i >= 0; i--) {
          const el = elems[i];
          if (cx >= el.x && cx <= el.x + el.width && cy >= el.y && cy <= el.y + el.height) {
            hitElem = el;
            break;
          }
        }

        if (hitElem) {
          if (hitElem.id !== selectedElemIdRef.current) {
            sounds.playClick();
            setSelectedElemId(hitElem.id);
            setActiveTab('properties');
            setControllerEdge(null);
          }
        } else {
          addElementAtRef.current(selectedToolRef.current, cx, cy);
        }
      }

      // 7. X Button -> Delete selected (or element under cursor)
      if (snapPad.buttonX && !prevX) {
        if (selectedElemIdRef.current) {
          deleteSelectedRef.current();
        } else {
          const { x: cx, y: cy } = cursorWorldRef.current;
          const elems = elementsRef.current;
          let hitElem: LevelElement | null = null;
          for (let i = elems.length - 1; i >= 0; i--) {
            const el = elems[i];
            if (cx >= el.x && cx <= el.x + el.width && cy >= el.y && cy <= el.y + el.height) {
              hitElem = el;
              break;
            }
          }
          if (hitElem) {
            sounds.playErase();
            setMap((prev) => ({
              ...prev,
              verified: false,
              elements: prev.elements.filter((e) => e.id !== hitElem!.id),
            }));
          }
        }
      }

      // 8. B Button -> Clear edge selection -> deselect element -> enter UI focus
      if (snapPad.backB && !prevB) {
        if (controllerEdgeRef.current) {
          sounds.playClick();
          setControllerEdge(null);
        } else if (selectedElemIdRef.current) {
          sounds.playClick();
          setSelectedElemId(null);
        } else {
          sounds.playClick();
          focusFirstEditorUiControl();
        }
      }

      // 9. Y Button -> Jump to UI button focus (Palette / Toolbar)
      if (snapPad.buttonY && !prevY) {
        sounds.playClick();
        focusFirstEditorUiControl();
      }

      prevA = snapPad.jumpA;
      prevB = snapPad.backB;
      prevX = snapPad.buttonX;
      prevY = snapPad.buttonY;
      prevLB = snapPad.lb;
      prevRB = snapPad.rb;
      prevLT = snapPad.lt;
      prevRT = snapPad.rt;

      rafId = requestAnimationFrame(tickController);
    };

    rafId = requestAnimationFrame(tickController);

    return () => {
      cancelAnimationFrame(rafId);
      registerEditorCanvasCheck(null);
    };
  }, []);

  // Render Editor Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Sizing
    canvas.width = canvas.parentElement?.clientWidth || 800;
    canvas.height = canvas.parentElement?.clientHeight || 600;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // 1. Theme-Aware Blended Multi-Theme Live Background Sky & Scenery
    const theme = map.theme || 'Grassland';
    const activeCustomTheme =
      map.customTheme &&
      (!['Grassland', 'Volcano', 'Cyber', 'Underground', 'Halloween', 'Christmas', 'Thanksgiving'].includes(theme) ||
        theme === map.customTheme.name)
        ? map.customTheme
        : undefined;

    drawBlendedSkyAndScenery(
      ctx,
      canvas.width,
      canvas.height,
      -pan.x / zoom,
      zoom,
      pan.x * 0.2,
      theme,
      activeCustomTheme,
      map.themeZones,
      addonThemes
    );


    // Pan & Zoom
    ctx.translate(pan.x, pan.y);
    ctx.scale(zoom, zoom);

    // Draw Grid
    if (gridSnap) {
      const startX = -pan.x / zoom;
      const startY = -pan.y / zoom;
      const endX = startX + canvas.width / zoom;
      const endY = startY + canvas.height / zoom;

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.lineWidth = 1;
      const step = 32;

      for (let x = Math.floor(startX / step) * step; x < endX; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, startY);
        ctx.lineTo(x, endY);
        ctx.stroke();
      }
      for (let y = Math.floor(startY / step) * step; y < endY; y += step) {
        ctx.beginPath();
        ctx.moveTo(startX, y);
        ctx.lineTo(endX, y);
        ctx.stroke();
      }
    }

    // World floor indicator
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.3)';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.moveTo(-1000, 1800);
    ctx.lineTo(5000, 1800);
    ctx.stroke();
    ctx.setLineDash([]);

    const editorGameMode = map.gameMode || 'classic';
    const editorTotalCoins = map.elements.filter(
      (e) => e.type === 'coin' || e.type === 'present' || e.type === 'pumpkinpie' || e.behavior === 'coin'
    ).length;

    // Draw Map Elements
    for (const elem of map.elements) {
      const isSelected = elem.id === selectedElemId;

      // Draw each element type cleanly with blended multi-theme awareness
      if (elem.type === 'grass' || elem.type === 'ground') {
        ctx.fillStyle = getBlendedHorizontalFill(
          ctx,
          elem.x,
          elem.width,
          theme,
          activeCustomTheme,
          map.themeZones,
          (p) => p.groundColor,
          addonThemes
        );
        ctx.fillRect(elem.x, elem.y, elem.width, elem.height);

        if (elem.type === 'grass') {
          ctx.fillStyle = getBlendedHorizontalFill(
            ctx,
            elem.x,
            elem.width,
            theme,
            activeCustomTheme,
            map.themeZones,
            (p) => p.grassTopColor,
            addonThemes
          );
          ctx.fillRect(elem.x, elem.y, elem.width, 14);
          ctx.fillStyle = getBlendedHorizontalFill(
            ctx,
            elem.x,
            elem.width,
            theme,
            activeCustomTheme,
            map.themeZones,
            (p) => p.grassHighlight,
            addonThemes
          );
          ctx.fillRect(elem.x, elem.y, elem.width, 5);
        }
      } else if (elem.type === 'platform') {
        ctx.fillStyle = getBlendedHorizontalFill(
          ctx,
          elem.x,
          elem.width,
          theme,
          activeCustomTheme,
          map.themeZones,
          (p) => p.platformColor,
          addonThemes
        );
        ctx.fillRect(elem.x, elem.y, elem.width, elem.height);
        ctx.fillStyle = getBlendedHorizontalFill(
          ctx,
          elem.x,
          elem.width,
          theme,
          activeCustomTheme,
          map.themeZones,
          (p) => p.platformHighlight,
          addonThemes
        );
        ctx.fillRect(elem.x, elem.y, elem.width, 4);
      } else if (elem.type === 'spike') {

        const dir = elem.spikeDir || 'up';
        const count = Math.max(1, Math.round(dir === 'up' || dir === 'down' ? elem.width / 16 : elem.height / 16));
        const step = (dir === 'up' || dir === 'down' ? elem.width : elem.height) / count;

        ctx.fillStyle = '#cbd5e1';
        for (let i = 0; i < count; i++) {
          ctx.beginPath();
          if (dir === 'up') {
            const sx = elem.x + i * step;
            ctx.moveTo(sx, elem.y + elem.height);
            ctx.lineTo(sx + step / 2, elem.y);
            ctx.lineTo(sx + step, elem.y + elem.height);
          } else if (dir === 'down') {
            const sx = elem.x + i * step;
            ctx.moveTo(sx, elem.y);
            ctx.lineTo(sx + step / 2, elem.y + elem.height);
            ctx.lineTo(sx + step, elem.y);
          } else if (dir === 'left') {
            const sy = elem.y + i * step;
            ctx.moveTo(elem.x + elem.width, sy);
            ctx.lineTo(elem.x, sy + step / 2);
            ctx.lineTo(elem.x + elem.width, sy + step);
          } else {
            const sy = elem.y + i * step;
            ctx.moveTo(elem.x, sy);
            ctx.lineTo(elem.x + elem.width, sy + step / 2);
            ctx.lineTo(elem.x, sy + step);
          }
          ctx.closePath();
          ctx.fill();
        }
      } else if (elem.type === 'lava') {
        ctx.fillStyle = '#f97316';
        ctx.fillRect(elem.x, elem.y, elem.width, elem.height);
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(elem.x, elem.y, elem.width, 5);
      } else if (elem.type === 'spring') {
        ctx.fillStyle = '#475569';
        ctx.fillRect(elem.x + 2, elem.y + elem.height - 6, elem.width - 4, 6);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(elem.x + 4, elem.y + 2, elem.width - 8, 8);
      } else if (elem.type === 'portal') {
        drawPortalElement(ctx, elem.x, elem.y, elem.width, elem.height, elem.portalChannel || 'A', 0);
      } else if (elem.type === 'gravityflip') {
        drawGravityFlipElement(ctx, elem.x, elem.y, elem.width, elem.height, elem.flipDirection || 'toggle', 0);
      } else if (elem.type === 'coin') {
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(elem.x + elem.width / 2, elem.y + elem.height / 2, elem.width / 2, 0, Math.PI * 2);
        ctx.fill();
      } else if (elem.type === 'checkpoint') {
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(elem.x + 4, elem.y, 4, elem.height);
        ctx.fillStyle = '#10b981';
        ctx.beginPath();
        ctx.moveTo(elem.x + 8, elem.y + 4);
        ctx.lineTo(elem.x + elem.width, elem.y + 16);
        ctx.lineTo(elem.x + 8, elem.y + 28);
        ctx.closePath();
        ctx.fill();
      } else if (elem.type === 'flag') {
        if (editorGameMode === 'coin_hunt') {
          drawCoinVault(
            ctx,
            elem.x - 4,
            elem.y + elem.height - 64,
            48,
            64,
            0,
            editorTotalCoins,
            editorTotalCoins === 0,
            0
          );
        } else {
          ctx.fillStyle = '#e2e8f0';
          ctx.fillRect(elem.x + 4, elem.y, 4, elem.height);
          // Checkered pattern
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(elem.x + 8, elem.y + 4, elem.width - 8, 30);
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(elem.x + 8, elem.y + 4, (elem.width - 8) / 2, 15);
          ctx.fillRect(elem.x + 8 + (elem.width - 8) / 2, elem.y + 19, (elem.width - 8) / 2, 15);
        }
      } else if (elem.type === 'coinvault') {
        drawCoinVault(
          ctx,
          elem.x,
          elem.y,
          elem.width,
          elem.height,
          0,
          editorTotalCoins,
          editorTotalCoins === 0,
          0
        );
      } else if (elem.type === 'spawn') {
        // 3D Glossy Rounded-Square Player Spawn Preview
        const r = Math.max(5, Math.min(elem.width, elem.height) * 0.25);
        const faceH = elem.height * 0.87;
        ctx.fillStyle = '#cbd5e1';
        ctx.beginPath();
        ctx.roundRect(elem.x, elem.y, elem.width, elem.height, r);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.roundRect(elem.x, elem.y, elem.width, faceH, r);
        ctx.fill();
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Cute dome eyes & U-smile
        const fcx = elem.x + elem.width * 0.5;
        const fcy = elem.y + faceH * 0.55;
        const eyeSep = elem.width * 0.22;
        [fcx - eyeSep, fcx + eyeSep].forEach((ex) => {
          ctx.fillStyle = '#162436';
          ctx.beginPath();
          ctx.moveTo(ex - 3.2, fcy + 2);
          ctx.bezierCurveTo(ex - 3.2, fcy - 4.8, ex + 3.2, fcy - 4.8, ex + 3.2, fcy + 2);
          ctx.quadraticCurveTo(ex, fcy + 0.6, ex - 3.2, fcy + 2);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(ex - 1.1, fcy - 1.4, 1.1, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.strokeStyle = '#162436';
        ctx.lineWidth = 1.8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(fcx - 2.6, fcy + 1.2);
        ctx.bezierCurveTo(fcx - 1.8, fcy + 4.4, fcx + 1.8, fcy + 4.4, fcx + 2.6, fcy + 1.2);
        ctx.stroke();
      } else if (elem.type === 'snowman') {
        drawSnowman(ctx, elem.x + elem.width / 2, elem.y + elem.height, elem.width);
      } else if (elem.type === 'present') {
        drawChristmasPresent(ctx, elem.x + elem.width / 2, elem.y + elem.height, elem.width);
      } else if (elem.type === 'christmastree') {
        drawChristmasTree(ctx, elem.x + elem.width / 2, elem.y + elem.height, elem.height);
      } else if (elem.type === 'candycane') {
        drawCandyCane(ctx, elem.x + elem.width / 2, elem.y + elem.height, elem.height);
      } else if (elem.type === 'pumpkin') {
        drawPumpkin(ctx, elem.x + elem.width / 2, elem.y + elem.height, elem.width);
      } else if (elem.type === 'jackolantern') {
        drawJackOLantern(ctx, elem.x + elem.width / 2, elem.y + elem.height, elem.width, 0);
      } else if (elem.type === 'turkey') {
        drawTurkey(ctx, elem.x + elem.width / 2, elem.y + elem.height, elem.width);
      } else if (elem.type === 'cornucopia') {
        drawCornucopia(ctx, elem.x + elem.width / 2, elem.y + elem.height, elem.width);
      } else if (elem.type === 'pumpkinpie') {
        drawPumpkinPie(ctx, elem.x + elem.width / 2, elem.y + elem.height, elem.width);
      } else if (elem.type === 'haybale') {
        drawHayBale(ctx, elem.x + elem.width / 2, elem.y + elem.height, elem.width, elem.height);
      } else if (elem.type === 'chaser') {
        drawChaserEnemy(ctx, elem.x, elem.y, elem.width, elem.height, 'right', false, false, 1, 0);
      } else if (elem.type === 'hopper') {
        drawHopperEnemy(ctx, elem.x, elem.y, elem.width, elem.height, 'left', false, false, 1, 0);
      } else if (elem.type === 'flyer') {
        drawFlyerEnemy(ctx, elem.x, elem.y, elem.width, elem.height, 'left', false, false, 1, 0);
      } else if (elem.type === 'turret') {
        drawTurretEnemy(ctx, elem.x, elem.y, elem.width, elem.height, -0.35, false, false, 1);
      } else if (elem.type === 'spikeball') {
        drawSpikeballEnemy(ctx, elem.x, elem.y, elem.width, elem.height, 0);
      } else if (elem.type === 'text') {

        ctx.save();
        const cx = elem.x + elem.width / 2;
        const cy = elem.y + elem.height / 2;
        ctx.translate(cx, cy);
        ctx.rotate(((elem.rotation || 0) * Math.PI) / 180);
        const content = elem.text !== undefined ? elem.text : 'Text';
        const textColor = elem.color || '#38bdf8';
        const fontSize = elem.fontSize || Math.max(14, Math.floor(elem.height * 0.65));
        ctx.font = `bold ${fontSize}px sans-serif`;
        ctx.fillStyle = textColor;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.shadowColor = 'rgba(0, 0, 0, 0.8)';
        ctx.shadowBlur = 4;
        ctx.fillText(content, 0, 0);
        ctx.restore();
      } else if (elem.type === 'arrow') {
        ctx.save();
        const cx = elem.x + elem.width / 2;
        const cy = elem.y + elem.height / 2;
        ctx.translate(cx, cy);
        ctx.rotate(((elem.rotation || 0) * Math.PI) / 180);
        const arrowColor = elem.color || '#38bdf8';

        const hw = elem.width * 0.44;
        const hh = elem.height * 0.44;
        const shaftH = hh * 0.46;
        const headW = hw * 0.88;

        ctx.fillStyle = arrowColor;
        ctx.beginPath();
        ctx.moveTo(-hw, -shaftH / 2);
        ctx.lineTo(hw - headW, -shaftH / 2);
        ctx.lineTo(hw - headW, -hh);
        ctx.lineTo(hw, 0);
        ctx.lineTo(hw - headW, hh);
        ctx.lineTo(hw - headW, shaftH / 2);
        ctx.lineTo(-hw, shaftH / 2);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)';
        ctx.lineWidth = Math.max(1.5, 1.5 / zoom);
        ctx.stroke();
        ctx.restore();
      } else if (elem.customImg) {
        const imgObj = getCachedImage(elem.customImg);
        if (imgObj && imgObj.complete && imgObj.naturalWidth > 0) {
          ctx.drawImage(imgObj, elem.x, elem.y, elem.width, elem.height);
        } else {
          ctx.fillStyle = '#6366f1';
          ctx.fillRect(elem.x, elem.y, elem.width, elem.height);
        }
      }

      // Border outline for elements
      if (isSelected) {
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = Math.max(2, 2 / zoom);
        ctx.strokeRect(elem.x, elem.y, elem.width, elem.height);
      } else if (elem.type === 'text' || elem.type === 'arrow') {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 4]);
        ctx.strokeRect(elem.x, elem.y, elem.width, elem.height);
        ctx.setLineDash([]);
      } else {
        ctx.strokeStyle = 'rgba(0,0,0,0.3)';
        ctx.lineWidth = 1;
        ctx.strokeRect(elem.x, elem.y, elem.width, elem.height);
      }
    }

    // In Halloween theme zones: render decorative pumpkins and glowing jack-o'-lanterns on top of grass
    for (const elem of map.elements) {
      if (elem.type === 'grass') {
        const localPal = getThemePaletteAtX(theme, activeCustomTheme, map.themeZones, elem.x + elem.width * 0.5, addonThemes);
        if (localPal.name === 'Halloween') {
          const decors = getGrassHalloweenDecorations(elem);
          for (const dec of decors) {
            if (dec.type === 'jackolantern') {
              drawJackOLantern(ctx, dec.x, dec.y, 24, 0);
            } else {
              drawPumpkin(ctx, dec.x, dec.y, 22);
            }
          }
        }
      }
    }

    // CIRCULAR RESIZE HANDLES & DIMENSIONS PILL
    for (const elem of map.elements) {
      const isSelected = elem.id === selectedElemId;

      // CIRCULAR RESIZE HANDLES & DIMENSIONS PILL
      if (isSelected && elem.type !== 'spawn') {
        const handles = getResizeHandles(elem);
        const handleRadius = Math.max(6, 7.5 / zoom);

        // 1. Draw active selected edge highlight glow if controller edge is active
        if (controllerEdge) {
          ctx.save();
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = Math.max(4, 5 / zoom);
          ctx.shadowColor = 'rgba(250, 204, 21, 0.85)';
          ctx.shadowBlur = 10;
          ctx.beginPath();
          if (controllerEdge === 'r') {
            ctx.moveTo(elem.x + elem.width, elem.y);
            ctx.lineTo(elem.x + elem.width, elem.y + elem.height);
          } else if (controllerEdge === 'l') {
            ctx.moveTo(elem.x, elem.y);
            ctx.lineTo(elem.x, elem.y + elem.height);
          } else if (controllerEdge === 't') {
            ctx.moveTo(elem.x, elem.y);
            ctx.lineTo(elem.x + elem.width, elem.y);
          } else if (controllerEdge === 'b') {
            ctx.moveTo(elem.x, elem.y + elem.height);
            ctx.lineTo(elem.x + elem.width, elem.y + elem.height);
          }
          ctx.stroke();
          ctx.restore();
        }

        // 2. Draw all 8 circular handles around the element perimeter
        for (const h of handles) {
          const isCtrlEdge = controllerEdge === h.key;
          const isInteracting = activeHandle === h.key || hoveredHandle === h.key || isCtrlEdge;

          // Glowing aura ring around circle
          ctx.beginPath();
          ctx.arc(h.x, h.y, handleRadius + (isInteracting ? 6 : 2.5), 0, Math.PI * 2);
          ctx.fillStyle = isCtrlEdge
            ? 'rgba(250, 204, 21, 0.5)'
            : isInteracting
            ? 'rgba(56, 189, 248, 0.45)'
            : 'rgba(2, 132, 199, 0.25)';
          ctx.fill();

          // Main Circle Handle Body
          ctx.beginPath();
          ctx.arc(h.x, h.y, handleRadius, 0, Math.PI * 2);
          ctx.fillStyle = isCtrlEdge ? '#facc15' : isInteracting ? '#38bdf8' : '#ffffff';
          ctx.fill();

          // Crisp Circle Border
          ctx.lineWidth = Math.max(2, 2 / zoom);
          ctx.strokeStyle = isCtrlEdge ? '#b45309' : '#0284c7';
          ctx.stroke();

          // Inner bullseye center
          ctx.beginPath();
          ctx.arc(h.x, h.y, handleRadius * 0.35, 0, Math.PI * 2);
          ctx.fillStyle = isCtrlEdge ? '#0f172a' : isInteracting ? '#ffffff' : '#0284c7';
          ctx.fill();
        }

        // 3. Floating Dimensions & Drag Hint Badge above element
        ctx.save();
        const isRotatableProp = elem.type === 'text' || elem.type === 'arrow';
        const edgeLabelMap: Record<'r' | 'b' | 'l' | 't', string> = {
          r: 'Right',
          b: 'Bottom',
          l: 'Left',
          t: 'Top',
        };
        const badgeText = controllerEdge
          ? `${elem.width} × ${elem.height} px • ${edgeLabelMap[controllerEdge]} Edge • R-Stick: Scale`
          : isRotatableProp
          ? `${elem.width} × ${elem.height} px • ${elem.rotation || 0}° • [Q / E] Rotate`
          : `${elem.width} × ${elem.height} px • Drag circles to expand`;
        ctx.font = `bold ${Math.max(10, 11 / zoom)}px monospace`;
        const textMetrics = ctx.measureText(badgeText);
        const badgeW = textMetrics.width + 16;
        const badgeH = Math.max(18, 20 / zoom);
        const badgeX = elem.x + elem.width / 2 - badgeW / 2;
        const badgeY = elem.y - badgeH - 8;

        // Badge pill background
        ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
        ctx.beginPath();
        ctx.roundRect(badgeX, badgeY, badgeW, badgeH, 6);
        ctx.fill();
        ctx.strokeStyle = controllerEdge ? '#facc15' : '#38bdf8';
        ctx.lineWidth = 1;
        ctx.stroke();

        // Badge text
        ctx.fillStyle = controllerEdge ? '#fde047' : '#38bdf8';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(badgeText, elem.x + elem.width / 2, badgeY + badgeH / 2);
        ctx.restore();
      }
    }

    // Controller Placement / Selection Reticle & Tool Ghost Preview
    if (controllerConnected && !hasControllerFocus()) {
      const cx = cursorWorld.x;
      const cy = cursorWorld.y;
      const preset = combinedPalette.find((p) => p.type === selectedTool);
      const pw = preset?.defaultW || 32;
      const ph = preset?.defaultH || 32;
      const gx = snap(cx - pw / 2);
      const gy = snap(cy - ph / 2);

      const hoveredUnderCursor = [...map.elements]
        .reverse()
        .find((el) => cx >= el.x && cx <= el.x + el.width && cy >= el.y && cy <= el.y + el.height);

      if (!hoveredUnderCursor) {
        ctx.save();
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.75)';
        ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
        ctx.lineWidth = Math.max(1.5, 1.5 / zoom);
        ctx.setLineDash([5, 4]);
        ctx.fillRect(gx, gy, pw, ph);
        ctx.strokeRect(gx, gy, pw, ph);
        ctx.restore();
      }

      // Crisp Controller Crosshair Reticle
      ctx.save();
      const arm = Math.max(9, 10 / zoom);
      ctx.strokeStyle = hoveredUnderCursor ? '#facc15' : '#38bdf8';
      ctx.lineWidth = Math.max(2, 2 / zoom);
      ctx.shadowColor = 'rgba(15, 23, 42, 0.9)';
      ctx.shadowBlur = 4;
      ctx.beginPath();
      ctx.arc(cx, cy, arm * 0.55, 0, Math.PI * 2);
      ctx.moveTo(cx - arm, cy);
      ctx.lineTo(cx - arm * 0.35, cy);
      ctx.moveTo(cx + arm * 0.35, cy);
      ctx.lineTo(cx + arm, cy);
      ctx.moveTo(cx, cy - arm);
      ctx.lineTo(cx, cy - arm * 0.35);
      ctx.moveTo(cx, cy + arm * 0.35);
      ctx.lineTo(cx, cy + arm);
      ctx.stroke();

      ctx.fillStyle = hoveredUnderCursor ? '#facc15' : '#ffffff';
      ctx.beginPath();
      ctx.arc(cx, cy, Math.max(2, 2.2 / zoom), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Multi-Theme Divider Lines & Yellow Draggable Handles
    const sortedZones = getSortedThemeZones(map.themeZones);
    if (sortedZones.length > 0) {
      const viewTopY = -pan.y / zoom;
      const viewBottomY = viewTopY + canvas.height / zoom;
      const handleWorldY = viewTopY + (canvas.height / zoom) * 0.5;

      for (const z of sortedZones) {
        const isZoneActive = draggingZoneId === z.id || hoveredZoneId === z.id;
        const fadeW = Math.max(48, z.fadeWidth || 320);

        // Translucent yellow-tinted fade range band
        ctx.save();
        const bandGrad = ctx.createLinearGradient(z.x - fadeW / 2, 0, z.x + fadeW / 2, 0);
        bandGrad.addColorStop(0, 'rgba(250, 204, 21, 0)');
        bandGrad.addColorStop(0.5, isZoneActive ? 'rgba(250, 204, 21, 0.22)' : 'rgba(250, 204, 21, 0.12)');
        bandGrad.addColorStop(1, 'rgba(250, 204, 21, 0)');
        ctx.fillStyle = bandGrad;
        ctx.fillRect(z.x - fadeW / 2, viewTopY, fadeW, viewBottomY - viewTopY);

        // Vertical glowing yellow divider line
        ctx.strokeStyle = isZoneActive ? '#fef08a' : '#facc15';
        ctx.lineWidth = Math.max(2.5, (isZoneActive ? 3.5 : 2.5) / zoom);
        ctx.shadowColor = 'rgba(250, 204, 21, 0.85)';
        ctx.shadowBlur = isZoneActive ? 14 : 8;
        ctx.setLineDash([10 / zoom, 6 / zoom]);
        ctx.beginPath();
        ctx.moveTo(z.x, viewTopY);
        ctx.lineTo(z.x, viewBottomY);
        ctx.stroke();
        ctx.setLineDash([]);

        // Prominent Yellow Draggable Handle ("the yellow thing")
        const hr = Math.max(15, 18 / zoom);
        ctx.beginPath();
        ctx.arc(z.x, handleWorldY, hr + (isZoneActive ? 7 / zoom : 3.5 / zoom), 0, Math.PI * 2);
        ctx.fillStyle = isZoneActive ? 'rgba(250, 204, 21, 0.45)' : 'rgba(250, 204, 21, 0.28)';
        ctx.fill();

        ctx.beginPath();
        ctx.arc(z.x, handleWorldY, hr, 0, Math.PI * 2);
        ctx.fillStyle = '#facc15';
        ctx.fill();
        ctx.lineWidth = Math.max(2.5, 2.5 / zoom);
        ctx.strokeStyle = '#92400e';
        ctx.stroke();

        // Left-Right drag arrows inside yellow handle
        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = Math.max(2, 2.2 / zoom);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        const aOff = hr * 0.42;
        const aTip = hr * 0.24;
        ctx.beginPath();
        ctx.moveTo(z.x - aOff + aTip, handleWorldY - aTip);
        ctx.lineTo(z.x - aOff, handleWorldY);
        ctx.lineTo(z.x - aOff + aTip, handleWorldY + aTip);
        ctx.moveTo(z.x + aOff - aTip, handleWorldY - aTip);
        ctx.lineTo(z.x + aOff, handleWorldY);
        ctx.lineTo(z.x + aOff - aTip, handleWorldY + aTip);
        ctx.stroke();

        // Theme label pill above yellow handle
        const label = `${z.theme} • Fade ${fadeW}px`;
        ctx.font = `bold ${Math.max(10, 11 / zoom)}px sans-serif`;
        const lw = ctx.measureText(label).width + 16 / zoom;
        const lh = Math.max(20, 22 / zoom);
        const lx = z.x - lw / 2;
        const ly = handleWorldY - hr - lh - 8 / zoom;

        ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
        ctx.beginPath();
        ctx.roundRect(lx, ly, lw, lh, 8 / zoom);
        ctx.fill();
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = Math.max(1.2, 1.2 / zoom);
        ctx.stroke();

        ctx.fillStyle = '#fef08a';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, z.x, ly + lh / 2);
        ctx.restore();
      }
    }

    ctx.restore();
  }, [map, selectedElemId, selectedTool, pan, zoom, gridSnap, activeHandle, hoveredHandle, draggingZoneId, hoveredZoneId, addonThemes, controllerConnected, controllerEdge, cursorWorld, consoleMode]);

  useEffect(() => {
    if (!openMenu) return;
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        popoverRef.current?.contains(target) ||
        themeBtnRef.current?.contains(target) ||
        modeBtnRef.current?.contains(target)
      ) {
        return;
      }
      setOpenMenu(null);
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenu(null);
    };
    window.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      window.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [openMenu]);

  const toggleToolbarMenu = (kind: 'theme' | 'mode') => {
    sounds.playClick();
    if (openMenu === kind) {
      setOpenMenu(null);
      return;
    }
    const btn = kind === 'theme' ? themeBtnRef.current : modeBtnRef.current;
    if (btn) {
      const rect = btn.getBoundingClientRect();
      const menuWidth = Math.min(288, window.innerWidth - 16);
      const clampedLeft = Math.max(8, Math.min(rect.left, window.innerWidth - menuWidth - 8));
      setMenuPos({ left: clampedLeft, top: rect.bottom + 8 });
    }
    setOpenMenu(kind);
  };

  const handleConfirmDeleteMap = async () => {
    sounds.playErase();
    if (map.id) {
      await deleteMapFromEverywhere(map.id);
    }
    setShowDeleteMapModal(false);
    onExit();
  };

  // Handle Publish to Cloud
  const handlePublish = async () => {
    sounds.playClick();
    const cleanTitle = (map.title || '').trim() || 'My Platformer';

    // Verification check
    if (!map.verified) {
      setPublishNotice('Beat your map from start to goal before publishing! Click "Verify".');
      sounds.playSpikeDeath();
      return;
    }

    const hasFlag = map.elements.some((e) => e.type === 'flag' || e.type === 'coinvault');
    if (!hasFlag) {
      setPublishNotice('Your map needs a Checkered Flag or Coin Vault at the end so players can finish it!');
      sounds.playSpikeDeath();
      return;
    }

    setIsPublishing(true);
    setPublishNotice(null);

    try {
      const mapToPublish: GameMap = {
        ...map,
        id: map.id || generateMapId(),
        title: cleanTitle,
        authorName: avatar.name || 'White Square',
        authorId: getMyCreatorId(),
      };
      const newId = await publishMapToCloud(mapToPublish);
      setPublishedId(newId);
      setMap(mapToPublish);
      sounds.playVictory();
      setPublishNotice(`Published to cloud with ID: ${newId}`);
    } catch {
      setPublishNotice('Saved to your storage and synced!');
    } finally {
      setIsPublishing(false);
    }
  };

  const handleConfirmMapName = (e?: React.FormEvent) => {
    e?.preventDefault();
    const clean = nameModalInput.trim();
    if (!clean || clean.toLowerCase() === 'untitled map' || clean.toLowerCase() === 'my custom platformer') {
      setNameModalError('Please enter a valid name for your map!');
      sounds.playSpikeDeath();
      return;
    }
    sounds.playClick();
    const updatedMap = {
      ...map,
      id: map.id || generateMapId(),
      title: clean,
      authorName: avatar.name,
      authorId: getMyCreatorId(),
    };
    setMap(updatedMap);
    saveLocalMap(updatedMap);
    setShowNameModal(false);
    setNameModalError('');

    if (pendingActionAfterName === 'save') {
      sounds.playVictory();
      setPublishNotice(`Map "${clean}" saved! It is now listed in Explore.`);
    } else if (pendingActionAfterName === 'verify') {
      const hasFlag = updatedMap.elements.some((el) => el.type === 'flag' || el.type === 'coinvault');
      if (!hasFlag) {
        setPublishNotice('Your map needs a Checkered Flag or Coin Vault at the end so players can finish it!');
        sounds.playSpikeDeath();
        return;
      }
      onTestPlay(updatedMap, true);
    } else if (pendingActionAfterName === 'publish') {
      handlePublish();
    }
    setPendingActionAfterName(null);
  };

  // Handle Import .cag
  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const imported = await importMapFromCagFile(file);
      setMap(imported);
      setSelectedElemId(null);
      sounds.playVictory();
      setPublishNotice(`Loaded map: "${imported.title}" successfully!`);
    } catch (err) {
      setPublishNotice(err instanceof Error ? err.message : 'Invalid .cag file');
    }
  };

  const getShareLink = () => {
    const id = publishedId || map.id;
    return `${window.location.origin}${window.location.pathname}#/play/${id}`;
  };

  const copyShareLink = () => {
    navigator.clipboard.writeText(getShareLink());
    sounds.playCoin();
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const GAME_MODE_LIST: { id: MapGameMode; label: string; desc: string; dot: string }[] = [
    { id: 'classic', label: 'Classic Flag', desc: 'Reach the flag to clear', dot: 'bg-emerald-400' },
    { id: 'coin_hunt', label: 'Coin Vault Hunt', desc: 'Collect all coins to unlock vault', dot: 'bg-amber-400' },
    { id: 'speed_trial', label: 'Speed Trial', desc: 'Beat the level before time runs out', dot: 'bg-cyan-400' },
    { id: 'hardcore', label: 'One-Life Hardcore', desc: 'No checkpoints; death resets all', dot: 'bg-rose-400' },
    { id: 'low_gravity', label: 'Low Gravity', desc: 'Floatier moon-physics jumps', dot: 'bg-violet-400' },
  ];

  const BUILTIN_THEMES: { name: string; color: string }[] = [
    { name: 'Grassland', color: '#22c55e' },
    { name: 'Thanksgiving', color: '#b45309' },
    { name: 'Christmas', color: '#dc2626' },
    { name: 'Halloween', color: '#f97316' },
    { name: 'Volcano', color: '#ef4444' },
    { name: 'Cyber', color: '#22d3ee' },
    { name: 'Underground', color: '#a8a29e' },
  ];

  const activeModeObj = GAME_MODE_LIST.find((m) => m.id === (map.gameMode || 'classic')) || GAME_MODE_LIST[0];

  const selectTheme = (chosen: string) => {
    sounds.playClick();
    const isBuiltin = ['Grassland', 'Thanksgiving', 'Christmas', 'Halloween', 'Volcano', 'Cyber', 'Underground'].includes(chosen);
    if (isBuiltin) {
      setMap((prev) => ({ ...prev, theme: chosen as ThemeType, customTheme: undefined }));
    } else {
      const matchedAddonTheme = addonThemes.find((at) => at.name === chosen);
      setMap((prev) => ({
        ...prev,
        theme: chosen as ThemeType,
        customTheme: matchedAddonTheme || (prev.customTheme?.name === chosen ? prev.customTheme : undefined),
      }));
    }
    setOpenMenu(null);
  };

  const addThemeZone = () => {
    sounds.playClick();
    const canvasEl = canvasRef.current;
    const viewCenterX = canvasEl ? (canvasEl.width * 0.5 - pan.x) / zoom : 480;
    const existing = map.themeZones || [];
    const maxExistingX = existing.reduce((mx, z) => Math.max(mx, z.x), -Infinity);
    const nextX =
      existing.length === 0
        ? snap(viewCenterX)
        : snap(Math.max(viewCenterX, maxExistingX + 320));

    const currentPrimary = map.theme || 'Grassland';
    const nextDefaultTheme =
      currentPrimary === 'Grassland'
        ? 'Volcano'
        : currentPrimary === 'Volcano'
        ? 'Cyber'
        : 'Grassland';

    const newZone: ThemeZone = {
      id: `tz_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      x: nextX,
      fadeWidth: 320,
      theme: nextDefaultTheme,
    };

    setMap((prev) => ({
      ...prev,
      verified: false,
      themeZones: [...(prev.themeZones || []), newZone],
    }));
  };

  const updateThemeZone = (zoneId: string, partial: Partial<ThemeZone>) => {
    setMap((prev) => ({
      ...prev,
      verified: false,
      themeZones: (prev.themeZones || []).map((z) => {
        if (z.id !== zoneId) return z;
        const updated = { ...z, ...partial };
        if (partial.theme) {
          const isBuiltin = ['Grassland', 'Thanksgiving', 'Christmas', 'Halloween', 'Volcano', 'Cyber', 'Underground'].includes(partial.theme);
          if (isBuiltin) {
            updated.customTheme = undefined;
          } else {
            const matched = addonThemes.find((at) => at.name === partial.theme);
            updated.customTheme = matched || (map.customTheme?.name === partial.theme ? map.customTheme : undefined);
          }
        }
        return updated;
      }),
    }));
  };

  const removeThemeZone = (zoneId: string) => {
    sounds.playErase();
    setMap((prev) => ({
      ...prev,
      verified: false,
      themeZones: (prev.themeZones || []).filter((z) => z.id !== zoneId),
    }));
  };

  return (
    <div className="flex flex-col h-full w-full overflow-hidden bg-neutral-950 text-white select-none">
      {/* Condensed Adaptive Horizontally-Scrollable Top Bar */}
      <header className="w-full border-b border-white/15 backdrop-blur-2xl bg-slate-950/75 z-30 shrink-0">
        <div
          ref={toolbarScrollRef}
          onWheel={(e) => {
            if (toolbarScrollRef.current && Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
              toolbarScrollRef.current.scrollLeft += e.deltaY;
            }
          }}
          className="flex items-center gap-1.5 px-2.5 sm:px-3 py-2 overflow-x-auto"
        >
          <button
            onClick={() => {
              sounds.playClick();
              saveLocalMap(map);
              onExit();
            }}
            className="shrink-0 flex items-center gap-1 px-2.5 py-1.5 rounded-xl backdrop-blur-md bg-white/10 hover:bg-white/20 text-neutral-200 hover:text-white text-xs font-bold border border-white/15 transition cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Home</span>
          </button>

          <div className="h-4 w-px bg-white/15 shrink-0" />

          <input
            type="text"
            value={map.title}
            maxLength={40}
            onChange={(e) => setMap((prev) => ({ ...prev, title: e.target.value }))}
            placeholder="Map Name..."
            className={`shrink-0 w-28 sm:w-40 font-bold text-xs text-white px-2.5 py-1.5 rounded-xl backdrop-blur-md border transition focus:outline-none ${
              !map.title.trim() || map.title === 'My Custom Platformer'
                ? 'border-amber-400/70 bg-amber-950/30 placeholder-amber-300/70'
                : 'bg-white/10 border-white/15 focus:border-indigo-400'
            }`}
          />

          {map.isAiGenerated && (
            <span className="shrink-0 px-2 py-0.5 rounded-full backdrop-blur-md bg-violet-500/25 border border-violet-400/40 text-violet-200 text-[10px] font-black uppercase flex items-center gap-1">
              <Sparkles className="w-2.5 h-2.5" />
              AI
            </span>
          )}

          {map.remixedFrom && (
            <span
              title={`Remixed from ${map.remixedFrom.title} by ${map.remixedFrom.authorName}`}
              className="shrink-0 px-2 py-0.5 rounded-full backdrop-blur-md bg-amber-500/20 border border-amber-400/40 text-amber-200 text-[10px] font-black uppercase"
            >
              Remix
            </span>
          )}

          {map.verified && (
            <span
              title="Verified map"
              className="shrink-0 flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 text-[11px] font-bold"
            >
              <CheckCircle2 className="w-3 h-3" />
              <span className="hidden md:inline">Verified</span>
            </span>
          )}

          {/* Theme Button ("Theme" -> click to view active & switch) */}
          <button
            ref={themeBtnRef}
            onClick={() => toggleToolbarMenu('theme')}
            title={`Active Theme: ${map.theme || 'Grassland'}`}
            className={`shrink-0 flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl backdrop-blur-md border text-xs font-bold transition cursor-pointer ${
              openMenu === 'theme'
                ? 'bg-indigo-500/30 border-indigo-400 text-white'
                : 'bg-white/10 hover:bg-white/20 border-white/15 text-neutral-100'
            }`}
          >
            <Palette className="w-3.5 h-3.5 text-indigo-300" />
            <span>Theme</span>
            <ChevronDown className="w-3 h-3 opacity-75" />
          </button>

          {/* Mode Button ("Mode" -> click to view active & switch) */}
          <button
            ref={modeBtnRef}
            onClick={() => toggleToolbarMenu('mode')}
            title={`Active Mode: ${activeModeObj.label}`}
            className={`shrink-0 flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl backdrop-blur-md border text-xs font-bold transition cursor-pointer ${
              openMenu === 'mode'
                ? 'bg-amber-500/25 border-amber-400 text-white'
                : 'bg-white/10 hover:bg-white/20 border-white/15 text-neutral-100'
            }`}
          >
            <Gamepad2 className="w-3.5 h-3.5 text-amber-300" />
            <span>Mode</span>
            <ChevronDown className="w-3 h-3 opacity-75" />
          </button>

          <div className="h-4 w-px bg-white/15 shrink-0" />

          {/* Practice Play */}
          <button
            onClick={() => {
              sounds.playClick();
              onTestPlay({ ...map, authorName: avatar.name }, false);
            }}
            title="Quick Practice Test"
            className="shrink-0 flex items-center gap-1 px-2.5 py-1.5 rounded-xl backdrop-blur-md bg-white/10 hover:bg-white/20 text-neutral-100 text-xs font-bold border border-white/15 transition cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5 text-sky-300" />
            <span>Practice</span>
          </button>

          {/* Verify button ONLY shown when unverified (never Re-Verify Run) */}
          {!map.verified && (
            <button
              onClick={() => {
                const cleanTitle = (map.title || '').trim() || 'My Platformer';
                sounds.playClick();
                onTestPlay({ ...map, title: cleanTitle, authorName: avatar.name || 'White Square' }, true);
              }}
              title="Beat the map once to verify for publishing"
              className="shrink-0 flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-amber-500/90 hover:bg-amber-400 text-slate-950 text-xs font-black transition cursor-pointer shadow"
            >
              <Play className="w-3 h-3 fill-current" />
              <span>Verify</span>
            </button>
          )}

          {/* Publish to Cloud */}
          <button
            onClick={handlePublish}
            disabled={isPublishing}
            title={map.verified ? 'Publish map to community cloud' : 'Verify your map first to publish'}
            className={`shrink-0 flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold transition shadow cursor-pointer ${
              map.verified
                ? 'bg-indigo-600/90 hover:bg-indigo-500 text-white border border-indigo-400/40'
                : 'backdrop-blur-md bg-white/5 text-neutral-400 border border-white/10 cursor-not-allowed'
            }`}
          >
            <Cloud className="w-3.5 h-3.5" />
            <span>{isPublishing ? 'Publishing...' : 'Publish'}</span>
          </button>

          {/* Import .cag */}
          <button
            onClick={() => fileInputRef.current?.click()}
            title="Import an existing .cag map file"
            className="shrink-0 flex items-center gap-1 px-2.5 py-1.5 rounded-xl backdrop-blur-md bg-white/10 hover:bg-white/20 text-neutral-200 text-xs font-bold border border-white/15 transition cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 text-indigo-300" />
            <span>Import</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".cag,.json"
            onChange={handleImportFile}
            className="hidden"
          />

          {/* Package Custom Props & Theme into Add-on */}
          {extractPackagableContentFromMap(map).hasContent && (
            <button
              onClick={() => {
                sounds.playClick();
                setPackageAddonTitle(`${map.title.trim() || 'Custom Map'} Add-on`);
                setPackageAddonDesc(
                  map.isAiGenerated
                    ? `Custom objects and theme coded by Game.ai in "${map.title.trim() || 'AI Map'}".`
                    : `Custom blocks and theme packaged from "${map.title.trim() || 'My Map'}".`
                );
                setPackageMapError(null);
                setPackagedMapAddonResult(null);
                setShowPackageAddonModal(true);
              }}
              title="Package custom props and theme from this map into an add-on"
              className="shrink-0 flex items-center gap-1 px-2.5 py-1.5 rounded-xl backdrop-blur-md bg-violet-600/75 hover:bg-violet-500 text-white text-xs font-bold border border-violet-400/40 transition cursor-pointer"
            >
              <Package className="w-3.5 h-3.5" />
              <span>Add-on</span>
            </button>
          )}

          {/* Delete Map */}
          <button
            onClick={() => setShowDeleteMapModal(true)}
            title="Delete this map"
            className="shrink-0 p-1.5 rounded-xl backdrop-blur-md bg-white/10 hover:bg-rose-500/25 text-neutral-300 hover:text-rose-300 border border-white/15 hover:border-rose-400/40 transition cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* Blurred Transparent Glass Theme Popover */}
      {openMenu === 'theme' && (
        <div
          ref={popoverRef}
          data-gamepad-scope="true"
          style={{ left: menuPos.left, top: menuPos.top }}
          className="fixed z-50 w-72 max-w-[calc(100vw-16px)] rounded-2xl backdrop-blur-2xl bg-slate-900/80 border border-white/20 shadow-2xl p-2.5 text-white"
        >
          <div className="px-2 py-1.5 mb-1.5 rounded-xl bg-white/10 border border-white/10 flex items-center justify-between text-xs">
            <span className="text-neutral-300 font-semibold">Active Theme</span>
            <span className="font-black text-indigo-300 truncate max-w-[145px]">
              {map.theme || 'Grassland'}
            </span>
          </div>
          <div className="max-h-64 overflow-y-auto space-y-1 pr-0.5">
            {BUILTIN_THEMES.map((t) => {
              const isActive = (map.theme || 'Grassland') === t.name;
              return (
                <button
                  key={t.name}
                  onClick={() => selectTheme(t.name)}
                  className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                    isActive
                      ? 'bg-indigo-500/30 border border-indigo-400/60 text-white'
                      : 'hover:bg-white/10 border border-transparent text-neutral-200'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span
                      className="w-3 h-3 rounded-full border border-white/30 shrink-0"
                      style={{ backgroundColor: t.color }}
                    />
                    <span>{t.name}</span>
                  </span>
                  {isActive && <Check className="w-3.5 h-3.5 text-indigo-300 shrink-0" />}
                </button>
              );
            })}
            {map.customTheme &&
              !BUILTIN_THEMES.some((b) => b.name === map.customTheme?.name) && (
                <button
                  onClick={() => selectTheme(map.customTheme!.name)}
                  className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                    map.theme === map.customTheme.name
                      ? 'bg-violet-500/30 border border-violet-400/60 text-white'
                      : 'hover:bg-white/10 border border-transparent text-violet-200'
                  }`}
                >
                  <span className="flex items-center gap-2 truncate">
                    <span
                      className="w-3 h-3 rounded-full border border-white/30 shrink-0"
                      style={{ backgroundColor: map.customTheme.accentColor }}
                    />
                    <span className="truncate">{map.customTheme.name} (Custom)</span>
                  </span>
                  {map.theme === map.customTheme.name && (
                    <Check className="w-3.5 h-3.5 text-violet-300 shrink-0" />
                  )}
                </button>
              )}
            {addonThemes
              .filter((at) => at.name !== map.customTheme?.name)
              .map((at) => {
                const isActive = map.theme === at.name;
                return (
                  <button
                    key={at.id}
                    onClick={() => selectTheme(at.name)}
                    className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                      isActive
                        ? 'bg-cyan-500/30 border border-cyan-400/60 text-white'
                        : 'hover:bg-white/10 border border-transparent text-cyan-200'
                    }`}
                  >
                    <span className="flex items-center gap-2 truncate">
                      <span
                        className="w-3 h-3 rounded-full border border-white/30 shrink-0"
                        style={{ backgroundColor: at.accentColor }}
                      />
                      <span className="truncate">{at.name} (Add-on)</span>
                    </span>
                    {isActive && <Check className="w-3.5 h-3.5 text-cyan-300 shrink-0" />}
                  </button>
                );
              })}
          </div>

          {/* Multi-Theme Fade Divider Controls */}
          <div className="mt-2 pt-2 border-t border-white/15 space-y-2">
            <button
              type="button"
              onClick={addThemeZone}
              className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-amber-400/20 hover:bg-amber-400/30 border border-amber-400/50 text-amber-200 text-xs font-black transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-amber-300" />
              <span>
                {(map.themeZones?.length || 0) === 0 ? 'Add Second Theme' : 'Add Another Theme'}
              </span>
            </button>

            {map.themeZones && map.themeZones.length > 0 && (
              <div className="max-h-44 overflow-y-auto space-y-1.5 pr-0.5">
                {map.themeZones.map((zone, idx) => (
                  <div
                    key={zone.id}
                    className="p-2 rounded-xl bg-white/5 border border-amber-400/30 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-[10px] font-black text-amber-300 uppercase">
                        Zone {idx + 2} (X: {zone.x})
                      </span>
                      <button
                        type="button"
                        onClick={() => removeThemeZone(zone.id)}
                        title="Remove theme zone"
                        className="p-1 rounded-lg hover:bg-rose-500/20 text-neutral-400 hover:text-rose-300 transition cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                    <select
                      value={zone.theme}
                      onChange={(e) => updateThemeZone(zone.id, { theme: e.target.value })}
                      className="w-full bg-slate-950/75 border border-white/15 rounded-lg px-2 py-1 text-[11px] font-bold text-white focus:outline-none focus:border-amber-400"
                    >
                      {BUILTIN_THEMES.map((bt) => (
                        <option key={bt.name} value={bt.name}>
                          {bt.name}
                        </option>
                      ))}
                      {map.customTheme &&
                        !BUILTIN_THEMES.some((b) => b.name === map.customTheme?.name) && (
                          <option value={map.customTheme.name}>{map.customTheme.name}</option>
                        )}
                      {addonThemes.map((at) => (
                        <option key={at.id} value={at.name}>
                          {at.name} (Add-on)
                        </option>
                      ))}
                    </select>
                    <div>
                      <div className="flex items-center justify-between text-[10px] text-neutral-300">
                        <span>Fade Width</span>
                        <span className="font-mono text-amber-300">{zone.fadeWidth}px</span>
                      </div>
                      <input
                        type="range"
                        min={64}
                        max={720}
                        step={16}
                        value={zone.fadeWidth}
                        onChange={(e) =>
                          updateThemeZone(zone.id, { fadeWidth: Number(e.target.value) })
                        }
                        className="w-full accent-amber-400 cursor-pointer"
                      />
                    </div>
                  </div>
                ))}
                <div className="text-[10px] text-amber-200/80 text-center">
                  Drag the yellow handle on the canvas to slide the blend line!
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Blurred Transparent Glass Mode Popover */}
      {openMenu === 'mode' && (
        <div
          ref={popoverRef}
          data-gamepad-scope="true"
          style={{ left: menuPos.left, top: menuPos.top }}
          className="fixed z-50 w-72 max-w-[calc(100vw-16px)] rounded-2xl backdrop-blur-2xl bg-slate-900/80 border border-white/20 shadow-2xl p-2.5 text-white"
        >
          <div className="px-2 py-1.5 mb-1.5 rounded-xl bg-white/10 border border-white/10 flex items-center justify-between text-xs">
            <span className="text-neutral-300 font-semibold">Active Mode</span>
            <span className="font-black text-amber-300 truncate max-w-[145px]">
              {activeModeObj.label}
            </span>
          </div>
          <div className="space-y-1">
            {GAME_MODE_LIST.map((m) => {
              const isActive = (map.gameMode || 'classic') === m.id;
              return (
                <button
                  key={m.id}
                  onClick={() => {
                    sounds.playClick();
                    setMap((prev) => ({
                      ...prev,
                      verified: false,
                      gameMode: m.id,
                      ...(m.id === 'speed_trial' && !prev.timeLimitSec ? { timeLimitSec: 45 } : {}),
                    }));
                    if (m.id !== 'speed_trial') setOpenMenu(null);
                  }}
                  className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-left transition cursor-pointer ${
                    isActive
                      ? 'bg-amber-500/25 border border-amber-400/60 text-white'
                      : 'hover:bg-white/10 border border-transparent text-neutral-200'
                  }`}
                >
                  <div className="min-w-0 pr-2">
                    <div className="text-xs font-bold flex items-center gap-1.5">
                      <span className={`w-2 h-2 rounded-full shrink-0 ${m.dot}`} />
                      <span>{m.label}</span>
                    </div>
                    <div className="text-[10px] text-neutral-400 truncate pl-3.5">{m.desc}</div>
                  </div>
                  {isActive && <Check className="w-3.5 h-3.5 text-amber-300 shrink-0" />}
                </button>
              );
            })}
          </div>
          {map.gameMode === 'speed_trial' && (
            <div className="mt-2 pt-2 border-t border-white/15 px-1">
              <div className="flex items-center justify-between text-[11px] text-cyan-200 mb-1">
                <span>Time Limit</span>
                <span className="font-mono font-bold">{map.timeLimitSec || 45}s</span>
              </div>
              <input
                type="range"
                min={15}
                max={180}
                step={5}
                value={map.timeLimitSec || 45}
                onChange={(e) =>
                  setMap((prev) => ({
                    ...prev,
                    verified: false,
                    timeLimitSec: Number(e.target.value),
                  }))
                }
                className="w-full accent-cyan-400 cursor-pointer"
              />
            </div>
          )}
        </div>
      )}

      {/* Verification Notice banner if triggered */}
      {publishNotice && (
        <div className="bg-amber-950/80 border-b border-amber-800/80 px-4 py-2 flex items-center justify-between text-xs text-amber-200">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
            <span>{publishNotice}</span>
          </div>
          <button
            onClick={() => setPublishNotice(null)}
            className="text-amber-400 hover:text-white p-1 rounded"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex flex-1 overflow-hidden relative">
        {/* Left Side: Responsive Condensed Element Palette & Tools */}
        <div className="w-44 sm:w-56 md:w-64 border-r border-white/15 backdrop-blur-xl bg-black/60 flex flex-col shrink-0">
          {/* Tab buttons */}
          <div className="flex border-b border-white/10 backdrop-blur-md bg-white/5">
            <button
              onClick={() => setActiveTab('palette')}
              className={`flex-1 py-2 text-xs font-bold transition border-b-2 ${
                activeTab === 'palette'
                  ? 'border-indigo-500 text-white bg-white/10'
                  : 'border-transparent text-neutral-400 hover:text-white'
              }`}
            >
              Palette
            </button>
            <button
              onClick={() => setActiveTab('properties')}
              className={`flex-1 py-2 text-xs font-bold transition border-b-2 ${
                activeTab === 'properties'
                  ? 'border-indigo-500 text-white bg-neutral-800/50'
                  : 'border-transparent text-neutral-400 hover:text-white'
              }`}
            >
              Inspector
            </button>
            <button
              onClick={() => setActiveTab('settings')}
              className={`flex-1 py-2 text-xs font-bold transition border-b-2 ${
                activeTab === 'settings'
                  ? 'border-indigo-500 text-white bg-neutral-800/50'
                  : 'border-transparent text-neutral-400 hover:text-white'
              }`}
            >
              Settings
            </button>
          </div>

          {/* Tab 1: Condensed Palette */}
          {activeTab === 'palette' && (
            <div className="p-2 flex-1 overflow-y-auto flex flex-col gap-1.5">
              <div className="flex items-center justify-between px-1 mb-0.5">
                <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider">
                  Blocks &amp; Items
                </span>
                <button
                  onClick={() => setShowAddonHub(true)}
                  className="text-[10px] font-bold text-purple-400 hover:text-purple-300 flex items-center gap-1 cursor-pointer transition"
                  title="Open Add-on Studio (Create & Install custom blocks)"
                >
                  <Package className="w-3 h-3" />
                  <span>Add-on Studio</span>
                </button>
              </div>
              <div className="grid grid-cols-1 gap-1">
                {combinedPalette.map((item) => {
                  const isSelected = selectedTool === item.type;
                  return (
                    <button
                      key={item.type}
                      data-gamepad-editor-start={isSelected ? 'true' : undefined}
                      onClick={() => {
                        sounds.playClick();
                        setSelectedTool(item.type);
                        if (hasControllerFocus()) {
                          clearControllerFocus();
                        }
                      }}
                      title={item.desc}
                      className={`flex items-center gap-2 px-2 py-1.5 rounded-lg text-left transition border cursor-pointer ${
                        isSelected
                          ? 'border-indigo-500 bg-indigo-950/45 text-white'
                          : 'border-white/10 bg-white/[0.04] hover:bg-white/[0.09] text-neutral-300'
                      }`}
                    >
                      <ElementThumbnail type={item.type} customImg={item.customImg} size={22} />
                      <div className="flex-1 min-w-0">
                        <div className="text-[11px] font-bold truncate">{item.label}</div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Active Tool Setup Card when Text or Arrow is selected */}
              {(selectedTool === 'text' || selectedTool === 'arrow') && (
                <div className="backdrop-blur-md bg-white/5 border border-white/10 rounded-xl p-3 flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white uppercase tracking-wider">
                      {selectedTool === 'text' ? 'Text Setup' : 'Arrow Setup'}
                    </span>
                    <span className="text-[10px] font-mono text-cyan-300 font-bold px-1.5 py-0.5 rounded backdrop-blur-md bg-black/40 border border-white/10">
                      {propRotation}°
                    </span>
                  </div>

                  {selectedTool === 'text' && (
                    <div>
                      <label className="text-[11px] text-neutral-300 block mb-1">Text String</label>
                      <input
                        type="text"
                        value={propText}
                        onChange={(e) => setPropText(e.target.value)}
                        placeholder="Text to place..."
                        maxLength={60}
                        className="w-full backdrop-blur-md bg-black/40 border border-white/20 rounded-lg px-2.5 py-1 text-white text-xs font-semibold focus:outline-none focus:border-cyan-400 focus:bg-white/10 transition"
                      />
                    </div>
                  )}

                  <div>
                    <label className="text-[11px] text-neutral-300 block mb-1">Color</label>
                    <div className="flex items-center gap-1 flex-wrap">
                      {['#ffffff', '#38bdf8', '#22c55e', '#facc15', '#f97316', '#ef4444', '#ec4899', '#a855f7'].map((c) => (
                        <button
                          key={c}
                          onClick={() => {
                            sounds.playClick();
                            setPropColor(c);
                          }}
                          className={`w-5 h-5 rounded border transition cursor-pointer hover:scale-110 ${
                            propColor.toLowerCase() === c.toLowerCase()
                              ? 'border-white ring-1 ring-cyan-400 scale-105'
                              : 'border-white/20'
                          }`}
                          style={{ backgroundColor: c }}
                          title={c}
                        />
                      ))}
                      <label
                        className="relative w-5 h-5 rounded border border-white/30 backdrop-blur-md bg-white/10 flex items-center justify-center cursor-pointer hover:bg-white/20 transition overflow-hidden"
                        title="Custom Color"
                      >
                        <input
                          type="color"
                          value={propColor}
                          onChange={(e) => setPropColor(e.target.value)}
                          className="absolute -top-4 -left-4 w-12 h-12 cursor-pointer opacity-0"
                        />
                        <div
                          className="w-2.5 h-2.5 rounded-xs border border-white/40"
                          style={{ backgroundColor: propColor }}
                        />
                      </label>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-[11px] text-neutral-300 mb-1">
                      <span>Rotation</span>
                      <span className="text-[10px] text-cyan-300 font-mono">Q / E</span>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        onClick={() => {
                          sounds.playClick();
                          setPropRotation((prev) => (prev - 15 + 360) % 360);
                        }}
                        className="flex items-center justify-center gap-1 py-1 rounded backdrop-blur-md bg-white/10 hover:bg-white/20 text-[11px] font-semibold text-white border border-white/15 transition active:scale-95 cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3 text-cyan-400" />
                        <span>-15° (Q)</span>
                      </button>
                      <button
                        onClick={() => {
                          sounds.playClick();
                          setPropRotation((prev) => (prev + 15) % 360);
                        }}
                        className="flex items-center justify-center gap-1 py-1 rounded backdrop-blur-md bg-white/10 hover:bg-white/20 text-[11px] font-semibold text-white border border-white/15 transition active:scale-95 cursor-pointer"
                      >
                        <RotateCw className="w-3 h-3 text-cyan-400" />
                        <span>+15° (E)</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Quick instructions hint */}
              <div className="mt-auto pt-3 border-t border-neutral-800/60 text-[11px] text-neutral-400 space-y-1">
                <div>• WASD or Arrow Keys to move camera view</div>
                <div>• Click canvas to place selected tool</div>
                <div>• Q / E to rotate Text & Arrow props</div>
                <div>• Click element to inspect & scale</div>
                <div>• Middle-click or Alt+Drag to pan</div>
              </div>
            </div>
          )}

          {/* Tab 2: Properties Inspector */}
          {activeTab === 'properties' && (
            <div className="p-3 flex-1 overflow-y-auto flex flex-col gap-4">
              {selectedElement ? (
                <>
                  <div className="flex items-center justify-between pb-2 border-b border-neutral-800">
                    <span className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
                      <ElementThumbnail type={selectedElement.type} customImg={selectedElement.customImg} size={22} />
                      <span>{selectedElement.customName || selectedElement.type}</span>
                    </span>
                    <button
                      onClick={deleteSelected}
                      title="Delete element (Del)"
                      className="p-1 rounded hover:bg-red-500/20 text-red-400 transition"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Width Slider / Scaler */}
                  <div>
                    <label className="text-xs text-neutral-400 flex items-center justify-between mb-1">
                      <span>Width</span>
                      <span className="font-mono text-white">{selectedElement.width}px</span>
                    </label>
                    <input
                      type="range"
                      min={16}
                      max={800}
                      step={16}
                      value={selectedElement.width}
                      onChange={(e) => updateSelected({ width: Number(e.target.value) })}
                      className="w-full accent-indigo-500 cursor-pointer"
                    />
                  </div>

                  {/* Height Slider / Scaler */}
                  <div>
                    <label className="text-xs text-neutral-400 flex items-center justify-between mb-1">
                      <span>Height</span>
                      <span className="font-mono text-white">{selectedElement.height}px</span>
                    </label>
                    <input
                      type="range"
                      min={16}
                      max={600}
                      step={16}
                      value={selectedElement.height}
                      onChange={(e) => updateSelected({ height: Number(e.target.value) })}
                      className="w-full accent-indigo-500 cursor-pointer"
                    />
                  </div>

                  {/* Spike Orientation Toggle */}
                  {selectedElement.type === 'spike' && (
                    <div>
                      <label className="text-xs text-neutral-400 block mb-1.5">Spike Point Direction</label>
                      <button
                        onClick={rotateSpike}
                        className="w-full flex items-center justify-center gap-2 py-2 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-xs font-bold text-white transition border border-neutral-700"
                      >
                        <RotateCw className="w-3.5 h-3.5" />
                        <span>Direction: {selectedElement.spikeDir?.toUpperCase() || 'UP'}</span>
                      </button>
                    </div>
                  )}

                  {/* Text Prop Content */}
                  {selectedElement.type === 'text' && (
                    <div className="backdrop-blur-md bg-white/5 border border-white/10 rounded-xl p-3 flex flex-col gap-2.5">
                      <label className="text-xs text-neutral-300 font-semibold block">Text Content</label>
                      <input
                        type="text"
                        value={selectedElement.text !== undefined ? selectedElement.text : ''}
                        onChange={(e) => updateSelected({ text: e.target.value })}
                        placeholder="Type text message..."
                        maxLength={60}
                        className="w-full backdrop-blur-md bg-black/40 border border-white/20 rounded-lg px-2.5 py-1.5 text-white text-xs font-semibold focus:outline-none focus:border-cyan-400 focus:bg-white/10 transition"
                      />

                      <div className="flex items-center justify-between text-xs text-neutral-400">
                        <span>Font Size</span>
                        <span className="font-mono text-white">{selectedElement.fontSize || 22}px</span>
                      </div>
                      <input
                        type="range"
                        min={12}
                        max={64}
                        step={2}
                        value={selectedElement.fontSize || 22}
                        onChange={(e) => updateSelected({ fontSize: Number(e.target.value) })}
                        className="w-full accent-cyan-400 cursor-pointer"
                      />
                    </div>
                  )}

                  {/* Color Customization (Text & Arrow) */}
                  {(selectedElement.type === 'text' || selectedElement.type === 'arrow') && (
                    <div className="backdrop-blur-md bg-white/5 border border-white/10 rounded-xl p-3 flex flex-col gap-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-neutral-300 font-semibold">Color</span>
                        <span className="text-[10px] font-mono text-cyan-300 uppercase">{selectedElement.color || '#38bdf8'}</span>
                      </div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {['#ffffff', '#38bdf8', '#22c55e', '#facc15', '#f97316', '#ef4444', '#ec4899', '#a855f7'].map((col) => (
                          <button
                            key={col}
                            onClick={() => {
                              sounds.playClick();
                              updateSelected({ color: col });
                              setPropColor(col);
                            }}
                            className={`w-6 h-6 rounded-md border transition cursor-pointer hover:scale-110 ${
                              (selectedElement.color || '#38bdf8').toLowerCase() === col.toLowerCase()
                                ? 'border-white ring-2 ring-cyan-400 ring-offset-1 ring-offset-black scale-105'
                                : 'border-white/20'
                            }`}
                            style={{ backgroundColor: col }}
                            title={col}
                          />
                        ))}
                        <label
                          className="relative w-6 h-6 rounded-md border border-white/30 backdrop-blur-md bg-white/10 flex items-center justify-center cursor-pointer hover:bg-white/20 transition overflow-hidden"
                          title="Custom Color"
                        >
                          <input
                            type="color"
                            value={selectedElement.color || '#38bdf8'}
                            onChange={(e) => {
                              updateSelected({ color: e.target.value });
                              setPropColor(e.target.value);
                            }}
                            className="absolute -top-4 -left-4 w-14 h-14 cursor-pointer opacity-0"
                          />
                          <div
                            className="w-3.5 h-3.5 rounded-sm border border-white/40"
                            style={{ backgroundColor: selectedElement.color || '#38bdf8' }}
                          />
                        </label>
                      </div>
                    </div>
                  )}

                  {/* Rotation Controls: STRICTLY for Text and Arrow ONLY */}
                  {(selectedElement.type === 'text' || selectedElement.type === 'arrow') && (
                    <div className="backdrop-blur-md bg-white/5 border border-white/10 rounded-xl p-3 flex flex-col gap-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-neutral-300 font-semibold">Rotation</span>
                        <span className="text-xs font-mono font-bold text-cyan-400 backdrop-blur-md bg-black/40 px-2 py-0.5 rounded border border-white/10">
                          {selectedElement.rotation || 0}°
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          onClick={() => {
                            sounds.playClick();
                            const cur = selectedElement.rotation || 0;
                            updateSelected({ rotation: (cur - 15 + 360) % 360 });
                          }}
                          className="flex items-center justify-center gap-1.5 py-1.5 rounded-lg backdrop-blur-md bg-white/10 hover:bg-white/20 text-xs font-semibold text-white border border-white/15 transition active:scale-95 cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5 text-cyan-400" />
                          <span>-15° (Q)</span>
                        </button>
                        <button
                          onClick={() => {
                            sounds.playClick();
                            const cur = selectedElement.rotation || 0;
                            updateSelected({ rotation: (cur + 15) % 360 });
                          }}
                          className="flex items-center justify-center gap-1.5 py-1.5 rounded-lg backdrop-blur-md bg-white/10 hover:bg-white/20 text-xs font-semibold text-white border border-white/15 transition active:scale-95 cursor-pointer"
                        >
                          <RotateCw className="w-3.5 h-3.5 text-cyan-400" />
                          <span>+15° (E)</span>
                        </button>
                      </div>

                      <div className="grid grid-cols-4 gap-1">
                        {[0, 90, 180, 270].map((deg) => (
                          <button
                            key={deg}
                            onClick={() => {
                              sounds.playClick();
                              updateSelected({ rotation: deg });
                            }}
                            className={`py-1 rounded text-[11px] font-mono font-semibold transition border ${
                              (selectedElement.rotation || 0) === deg
                                ? 'border-cyan-400 bg-cyan-500/20 text-cyan-300'
                                : 'border-white/10 bg-black/30 hover:bg-white/10 text-neutral-300'
                            }`}
                          >
                            {deg}°
                          </button>
                        ))}
                      </div>

                      <input
                        type="range"
                        min={0}
                        max={345}
                        step={15}
                        value={selectedElement.rotation || 0}
                        onChange={(e) => updateSelected({ rotation: Number(e.target.value) })}
                        className="w-full accent-cyan-400 cursor-pointer"
                      />

                      <div className="text-[10px] text-cyan-300/80 backdrop-blur-md bg-cyan-950/30 border border-cyan-800/40 rounded px-2 py-1 text-center">
                        Keyboard: Press Q or E to rotate
                      </div>
                    </div>
                  )}

                  {/* Enemy AI Properties (Chaser, Hopper, Flyer, Turret, Spikeball) */}
                  {(selectedElement.type === 'chaser' ||
                    selectedElement.type === 'hopper' ||
                    selectedElement.type === 'flyer' ||
                    selectedElement.type === 'turret' ||
                    selectedElement.type === 'spikeball') && (
                    <div className="backdrop-blur-md bg-white/5 border border-red-500/30 rounded-xl p-3 flex flex-col gap-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-red-300 font-bold uppercase tracking-wide">
                          {selectedElement.type} AI
                        </span>
                        <span className="text-[10px] text-neutral-400">
                          {selectedElement.type === 'spikeball' ? 'Invincible Hazard' : 'Stomp to Defeat'}
                        </span>
                      </div>

                      {selectedElement.type !== 'turret' && (
                        <div>
                          <div className="flex items-center justify-between text-xs mb-1">
                            <span className="text-neutral-300">Move Speed</span>
                            <span className="font-mono text-red-400 font-bold">
                              {(selectedElement.chaseSpeed || 2.4).toFixed(1)}x
                            </span>
                          </div>
                          <input
                            type="range"
                            min={1.0}
                            max={5.0}
                            step={0.2}
                            value={selectedElement.chaseSpeed || 2.4}
                            onChange={(e) => updateSelected({ chaseSpeed: Number(e.target.value) })}
                            className="w-full accent-red-500 cursor-pointer"
                          />
                        </div>
                      )}

                      {selectedElement.type !== 'turret' && (
                        <div>
                          <div className="flex items-center justify-between text-xs mb-1">
                            <span className="text-neutral-300">Patrol Range</span>
                            <span className="font-mono text-red-400 font-bold">
                              {selectedElement.patrolRange || 120}px
                            </span>
                          </div>
                          <input
                            type="range"
                            min={30}
                            max={360}
                            step={10}
                            value={selectedElement.patrolRange || 120}
                            onChange={(e) => updateSelected({ patrolRange: Number(e.target.value) })}
                            className="w-full accent-red-500 cursor-pointer"
                          />
                        </div>
                      )}

                      {(selectedElement.type === 'chaser' ||
                        selectedElement.type === 'hopper' ||
                        selectedElement.type === 'flyer' ||
                        selectedElement.type === 'turret') && (
                        <div>
                          <div className="flex items-center justify-between text-xs mb-1">
                            <span className="text-neutral-300">Detection Range</span>
                            <span className="font-mono text-red-400 font-bold">
                              {selectedElement.detectionRange || 360}px
                            </span>
                          </div>
                          <input
                            type="range"
                            min={120}
                            max={600}
                            step={20}
                            value={selectedElement.detectionRange || 360}
                            onChange={(e) => updateSelected({ detectionRange: Number(e.target.value) })}
                            className="w-full accent-red-500 cursor-pointer"
                          />
                        </div>
                      )}

                      {selectedElement.type === 'turret' && (
                        <div>
                          <div className="flex items-center justify-between text-xs mb-1">
                            <span className="text-neutral-300">Fire Rate</span>
                            <span className="font-mono text-orange-400 font-bold">
                              {((selectedElement.fireIntervalMs || 1800) / 1000).toFixed(1)}s
                            </span>
                          </div>
                          <input
                            type="range"
                            min={700}
                            max={3500}
                            step={100}
                            value={selectedElement.fireIntervalMs || 1800}
                            onChange={(e) => updateSelected({ fireIntervalMs: Number(e.target.value) })}
                            className="w-full accent-orange-500 cursor-pointer"
                          />
                        </div>
                      )}

                      <div className="text-[10px] text-red-300/80 backdrop-blur-md bg-red-950/30 border border-red-800/40 rounded px-2 py-1 text-center leading-relaxed">
                        {selectedElement.type === 'hopper'
                          ? 'Leaps after the player on sight. Stomp on top to defeat!'
                          : selectedElement.type === 'flyer'
                          ? 'Hovers & swoops through the air. Stomp on top to defeat!'
                          : selectedElement.type === 'turret'
                          ? 'Locks onto the player and fires plasma bolts. Stomp top to disable!'
                          : selectedElement.type === 'spikeball'
                          ? 'Fast rolling saw blade. Lethal on all sides — jump over it!'
                          : 'Chases when player is in sight. Stomp on top to defeat it!'}
                      </div>
                    </div>
                  )}

                  {/* Portal Channel Controls */}
                  {selectedElement.type === 'portal' && (
                    <div className="backdrop-blur-md bg-white/5 border border-cyan-400/30 rounded-xl p-3 flex flex-col gap-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-cyan-300 font-bold uppercase tracking-wide">
                          Portal Channel
                        </span>
                        <span className="text-[10px] font-mono text-cyan-200">
                          Pair {selectedElement.portalChannel || 'A'}
                        </span>
                      </div>
                      <div className="grid grid-cols-4 gap-1.5">
                        {(['A', 'B', 'C', 'D'] as const).map((ch) => {
                          const chColor = PORTAL_CHANNEL_COLORS[ch];
                          const active = (selectedElement.portalChannel || 'A') === ch;
                          return (
                            <button
                              key={ch}
                              type="button"
                              onClick={() => {
                                sounds.playClick();
                                updateSelected({ portalChannel: ch });
                              }}
                              className={`py-1.5 rounded-lg text-xs font-black border flex items-center justify-center gap-1 transition cursor-pointer ${
                                active
                                  ? 'bg-white/20 border-white text-white shadow-sm'
                                  : 'bg-black/30 border-white/15 text-neutral-300 hover:bg-white/10'
                              }`}
                            >
                              <span
                                className="w-2.5 h-2.5 rounded-full shrink-0"
                                style={{ backgroundColor: chColor.primary }}
                              />
                              <span>{ch}</span>
                            </button>
                          );
                        })}
                      </div>
                      <div className="text-[10px] text-cyan-200/85 text-center leading-relaxed">
                        Place 2 or more portals on the same channel to warp between them!
                      </div>
                    </div>
                  )}

                  {/* Gravity Flip Block Controls */}
                  {selectedElement.type === 'gravityflip' && (
                    <div className="backdrop-blur-md bg-white/5 border border-violet-400/30 rounded-xl p-3 flex flex-col gap-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-violet-300 font-bold uppercase tracking-wide">
                          Gravity Mode
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        {(
                          [
                            { id: 'toggle', label: 'Toggle' },
                            { id: 'up', label: 'Ceiling' },
                            { id: 'down', label: 'Normal' },
                          ] as const
                        ).map((opt) => {
                          const active = (selectedElement.flipDirection || 'toggle') === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => {
                                sounds.playClick();
                                updateSelected({ flipDirection: opt.id });
                              }}
                              className={`py-1.5 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                                active
                                  ? 'bg-violet-500/35 border-violet-300 text-white'
                                  : 'bg-black/30 border-white/15 text-neutral-300 hover:bg-white/10'
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                      <div className="text-[10px] text-violet-200/85 text-center leading-relaxed">
                        Touching this block flips gravity so players walk on ceilings or flip back!
                      </div>
                    </div>
                  )}

                  {/* Coin Vault Info */}
                  {selectedElement.type === 'coinvault' && (
                    <div className="backdrop-blur-md bg-amber-500/10 border border-amber-400/30 rounded-xl p-3 text-[11px] text-amber-200 leading-relaxed">
                      <div className="font-bold text-amber-300 mb-1">Coin Vault Finish Gate</div>
                      Remains locked until the player collects every coin, Christmas Present, and custom coin object on the map!
                    </div>
                  )}

                  {/* Pass-through Notice */}
                  {(selectedElement.type === 'text' || selectedElement.type === 'arrow') && (
                    <div className="backdrop-blur-md bg-white/5 border border-white/10 rounded-lg px-2.5 py-1.5 text-[11px] text-neutral-300 flex items-center justify-between">
                      <span className="font-semibold text-white">Collision:</span>
                      <span className="text-emerald-400 font-bold">Pass-through</span>
                    </div>
                  )}

                  {/* Action buttons */}
                  <div className="flex gap-2 pt-2 border-t border-neutral-800">
                    <button
                      onClick={duplicateSelected}
                      className="flex-1 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-xs font-semibold text-neutral-200 transition"
                    >
                      Duplicate
                    </button>
                    <button
                      onClick={deleteSelected}
                      className="flex-1 py-1.5 rounded-lg bg-red-950/40 hover:bg-red-900/50 text-xs font-semibold text-red-300 border border-red-900/40 transition"
                    >
                      Delete
                    </button>
                  </div>
                </>
              ) : (
                <div className="text-center py-12 text-neutral-500 text-xs">
                  Click an element on the canvas to inspect and scale it.
                </div>
              )}
            </div>
          )}

          {/* Tab 3: Level Settings */}
          {activeTab === 'settings' && (
            <div className="p-3 flex-1 overflow-y-auto flex flex-col gap-4 text-xs">
              <div>
                <label className="font-semibold text-neutral-300 block mb-1 flex items-center justify-between">
                  <span>Map Title <strong className="text-amber-400">*</strong></span>
                  {!map.title.trim() && <span className="text-[10px] text-amber-400 font-bold">Required</span>}
                </label>
                <input
                  type="text"
                  maxLength={50}
                  value={map.title}
                  onChange={(e) => setMap((prev) => ({ ...prev, title: e.target.value }))}
                  placeholder="Give your map a unique name..."
                  className={`w-full bg-neutral-900 border rounded px-2.5 py-1.5 text-white focus:outline-none ${
                    !map.title.trim()
                      ? 'border-amber-500/80 focus:border-amber-500'
                      : 'border-neutral-700 focus:border-indigo-500'
                  }`}
                />
              </div>

              <div>
                <label className="font-semibold text-neutral-300 block mb-1">Description</label>
                <textarea
                  rows={2}
                  maxLength={200}
                  value={map.description}
                  onChange={(e) => setMap((prev) => ({ ...prev, description: e.target.value }))}
                  placeholder="Optional challenge description..."
                  className="w-full bg-neutral-900 border border-neutral-700 rounded px-2.5 py-1.5 text-white focus:outline-none focus:border-indigo-500 resize-none"
                />
              </div>

              <div>
                <label className="font-semibold text-neutral-300 block mb-1 flex items-center justify-between">
                  <span>Author Name</span>
                  <span className="text-[10px] text-indigo-400 font-medium">Uses your avatar name</span>
                </label>
                <div className="w-full bg-neutral-950 border border-neutral-800 rounded px-2.5 py-2 text-white font-bold text-xs flex items-center justify-between">
                  <span>{avatar.name || 'Anonymous Square'}</span>
                  <span className="text-[10px] text-neutral-500">Locked to Avatar</span>
                </div>
              </div>

              <div>
                <label className="font-semibold text-neutral-300 block mb-1">Visual Theme</label>
                <select
                  value={map.theme}
                  onChange={(e) => {
                    const chosen = e.target.value;
                    const isBuiltin = ['Grassland', 'Volcano', 'Cyber', 'Underground', 'Halloween', 'Christmas', 'Thanksgiving'].includes(chosen);
                    if (isBuiltin) {
                      setMap((prev) => ({ ...prev, theme: chosen as ThemeType, customTheme: undefined }));
                    } else {
                      const matchedAddonTheme = addonThemes.find((at) => at.name === chosen);
                      setMap((prev) => ({
                        ...prev,
                        theme: chosen as ThemeType,
                        customTheme: matchedAddonTheme || (prev.customTheme?.name === chosen ? prev.customTheme : undefined),
                      }));
                    }
                  }}
                  className="w-full bg-neutral-900 border border-neutral-700 rounded px-2.5 py-1.5 text-white focus:outline-none focus:border-indigo-500"
                >
                  <option value="Grassland">Grassland (Sunny Sky & Lush Hills)</option>
                  <option value="Thanksgiving">Thanksgiving (Harvest Sunset & Falling Leaves)</option>
                  <option value="Volcano">Volcano (Burning Magma & Smoke)</option>
                  <option value="Cyber">Cyber (Synthwave Neon Night)</option>
                  <option value="Underground">Underground (Cavern Rocks)</option>
                  <option value="Halloween">Halloween (Spooky Midnight & Harvest Moon)</option>
                  <option value="Christmas">Christmas (Snowy Winter & Pine Forest)</option>
                  {map.customTheme &&
                    !['Grassland', 'Thanksgiving', 'Christmas', 'Halloween', 'Volcano', 'Cyber', 'Underground'].includes(map.customTheme.name) && (
                      <option value={map.customTheme.name}>
                        {map.customTheme.name} (Custom Theme)
                      </option>
                    )}
                  {addonThemes
                    .filter((at) => at.name !== map.customTheme?.name)
                    .map((at) => (
                      <option key={at.id} value={at.name}>
                        {at.name} (Add-on Theme)
                      </option>
                    ))}
                </select>
              </div>

              {map.customTheme && (
                <div className="p-2.5 rounded-xl backdrop-blur-md bg-white/5 border border-white/10 space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-bold text-white">
                    <span className="truncate">{map.customTheme.name}</span>
                    {map.isAiGenerated && (
                      <span className="px-1.5 py-0.5 rounded-full bg-violet-500/25 border border-violet-400/40 text-violet-200 text-[9px] font-black uppercase">
                        AI
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    {[
                      map.customTheme.skyTop,
                      map.customTheme.skyBottom,
                      map.customTheme.grassTopColor,
                      map.customTheme.platformColor,
                      map.customTheme.accentColor,
                    ].map((hex, idx) => (
                      <span
                        key={`${hex}_${idx}`}
                        className="w-4 h-4 rounded-md border border-white/25"
                        style={{ backgroundColor: hex }}
                        title={hex}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Multi-Theme Fade Divider Zones */}
              <div className="p-3 rounded-xl backdrop-blur-md bg-white/5 border border-amber-400/30 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-amber-200 flex items-center gap-1.5">
                    <Palette className="w-3.5 h-3.5 text-amber-300" />
                    <span>Multi-Theme Zones</span>
                  </span>
                  <span className="text-[10px] font-mono text-amber-300">
                    {(map.themeZones?.length || 0) + 1} Themes
                  </span>
                </div>

                <button
                  type="button"
                  onClick={addThemeZone}
                  className="w-full py-2 rounded-lg bg-amber-400/20 hover:bg-amber-400/30 border border-amber-400/50 text-amber-200 font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>
                    {(map.themeZones?.length || 0) === 0 ? 'Add Second Theme' : 'Add Another Theme'}
                  </span>
                </button>

                {map.themeZones && map.themeZones.length > 0 && (
                  <div className="space-y-2">
                    {map.themeZones.map((zone, idx) => (
                      <div
                        key={zone.id}
                        className="p-2 rounded-lg bg-black/30 border border-white/10 space-y-1.5"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold text-amber-300">
                            Zone {idx + 2} • X: {zone.x}px
                          </span>
                          <button
                            type="button"
                            onClick={() => removeThemeZone(zone.id)}
                            className="p-1 rounded hover:bg-rose-500/20 text-neutral-400 hover:text-rose-300 transition cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                        <select
                          value={zone.theme}
                          onChange={(e) => updateThemeZone(zone.id, { theme: e.target.value })}
                          className="w-full bg-neutral-900 border border-neutral-700 rounded px-2 py-1 text-[11px] text-white focus:outline-none focus:border-amber-400"
                        >
                          {BUILTIN_THEMES.map((bt) => (
                            <option key={bt.name} value={bt.name}>
                              {bt.name}
                            </option>
                          ))}
                          {map.customTheme &&
                            !BUILTIN_THEMES.some((b) => b.name === map.customTheme?.name) && (
                              <option value={map.customTheme.name}>{map.customTheme.name}</option>
                            )}
                          {addonThemes.map((at) => (
                            <option key={at.id} value={at.name}>
                              {at.name} (Add-on)
                            </option>
                          ))}
                        </select>
                        <div>
                          <div className="flex items-center justify-between text-[10px] text-neutral-300">
                            <span>Fade Width</span>
                            <span className="font-mono text-amber-300">{zone.fadeWidth}px</span>
                          </div>
                          <input
                            type="range"
                            min={64}
                            max={720}
                            step={16}
                            value={zone.fadeWidth}
                            onChange={(e) =>
                              updateThemeZone(zone.id, { fadeWidth: Number(e.target.value) })
                            }
                            className="w-full accent-amber-400 cursor-pointer"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="font-semibold text-neutral-300 block mb-1">Difficulty Rating</label>
                <select
                  value={map.difficulty}
                  onChange={(e) => setMap((prev) => ({ ...prev, difficulty: e.target.value as DifficultyType }))}
                  className="w-full bg-neutral-900 border border-neutral-700 rounded px-2.5 py-1.5 text-white focus:outline-none focus:border-indigo-500"
                >
                  <option value="Easy">Easy</option>
                  <option value="Normal">Normal</option>
                  <option value="Hard">Hard</option>
                  <option value="Insane">Insane</option>
                </select>
              </div>

              {/* Game Mode Selector */}
              <div className="p-3 rounded-xl backdrop-blur-md bg-white/5 border border-white/10 space-y-2.5">
                <label className="font-semibold text-neutral-200 flex items-center gap-1.5">
                  <Gamepad2 className="w-3.5 h-3.5 text-amber-400" />
                  <span>Game Mode</span>
                </label>
                <select
                  value={map.gameMode || 'classic'}
                  onChange={(e) => {
                    const chosen = e.target.value as MapGameMode;
                    sounds.playClick();
                    setMap((prev) => ({
                      ...prev,
                      verified: false,
                      gameMode: chosen,
                      ...(chosen === 'speed_trial' && !prev.timeLimitSec ? { timeLimitSec: 45 } : {}),
                    }));
                  }}
                  className="w-full bg-neutral-900 border border-neutral-700 rounded px-2.5 py-1.5 text-white focus:outline-none focus:border-amber-400"
                >
                  <option value="classic">Classic Flag (Reach the Goal)</option>
                  <option value="coin_hunt">Find All Coins (Coin Vault Replaces Flag)</option>
                  <option value="speed_trial">Speed Trial (Beat the Clock)</option>
                  <option value="hardcore">One-Life Hardcore (No Checkpoints)</option>
                  <option value="low_gravity">Low Gravity (Moon Physics)</option>
                </select>

                {(map.gameMode || 'classic') === 'coin_hunt' && (
                  <div className="text-[11px] text-amber-200/90 leading-relaxed bg-amber-500/10 border border-amber-400/30 rounded-lg p-2">
                    Coin Vault automatically replaces the flag! Players must collect all coins, presents, pumpkin pies, and custom coin objects to unlock the vault and win.
                    {map.elements.filter((e) => e.type === 'coin' || e.type === 'present' || e.type === 'pumpkinpie' || e.behavior === 'coin').length === 0 && (
                      <div className="mt-1 text-rose-300 font-bold">
                        Tip: Place at least 1 Star Coin or custom coin object on your map!
                      </div>
                    )}
                  </div>
                )}

                {map.gameMode === 'speed_trial' && (
                  <div>
                    <div className="flex items-center justify-between text-[11px] text-cyan-200 mb-1">
                      <span>Time Limit</span>
                      <span className="font-mono font-bold">{map.timeLimitSec || 45}s</span>
                    </div>
                    <input
                      type="range"
                      min={15}
                      max={180}
                      step={5}
                      value={map.timeLimitSec || 45}
                      onChange={(e) =>
                        setMap((prev) => ({
                          ...prev,
                          verified: false,
                          timeLimitSec: Number(e.target.value),
                        }))
                      }
                      className="w-full accent-cyan-400 cursor-pointer"
                    />
                  </div>
                )}

                {map.gameMode === 'hardcore' && (
                  <div className="text-[11px] text-rose-200/90 leading-relaxed bg-rose-500/10 border border-rose-400/30 rounded-lg p-2">
                    Checkpoints are disabled. Every death restarts the entire level and resets collected coins!
                  </div>
                )}

                {map.gameMode === 'low_gravity' && (
                  <div className="text-[11px] text-violet-200/90 leading-relaxed bg-violet-500/10 border border-violet-400/30 rounded-lg p-2">
                    Reduced moon gravity gives higher, floatier jumps across wide gaps.
                  </div>
                )}
              </div>

              {/* Elements summary */}
              <div className="pt-2 border-t border-neutral-800 text-[11px] text-neutral-400 flex items-center justify-between">
                <span>Total Placed Elements:</span>
                <span className="font-mono text-white font-bold">{map.elements.length}</span>
              </div>

              {/* Package into Add-on card */}
              {extractPackagableContentFromMap(map).hasContent && (
                <div className="pt-2 border-t border-neutral-800">
                  <button
                    onClick={() => {
                      sounds.playClick();
                      setPackageAddonTitle(`${map.title.trim() || 'Custom Map'} Add-on`);
                      setPackageAddonDesc(
                        map.isAiGenerated
                          ? `Custom objects and theme coded by Game.ai in "${map.title.trim() || 'AI Map'}".`
                          : `Custom blocks and theme packaged from "${map.title.trim() || 'My Map'}".`
                      );
                      setPackageMapError(null);
                      setPackagedMapAddonResult(null);
                      setShowPackageAddonModal(true);
                    }}
                    className="w-full py-2.5 rounded-xl backdrop-blur-md bg-violet-600/80 hover:bg-violet-500 text-white border border-violet-400/40 text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Package className="w-3.5 h-3.5" />
                    <span>Package Map into Add-on</span>
                  </button>
                </div>
              )}

              {/* Delete map button */}
              <div className="pt-3 border-t border-neutral-800">
                <button
                  onClick={() => setShowDeleteMapModal(true)}
                  className="w-full py-2.5 rounded-xl bg-rose-950/40 hover:bg-rose-900/60 text-rose-300 border border-rose-800/60 text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete This Map</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Center: Canvas Area */}
        <div className="flex-1 relative overflow-hidden bg-neutral-950">
          <canvas
            ref={canvasRef}
            data-editor-canvas="true"
            data-gamepad-focusable="true"
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            onWheel={handleWheel}
            style={{ cursor: canvasCursor }}
            className="w-full h-full block touch-none focus:outline-none"
          />

          {/* Controller HUD Helper (only rendered outside Console Mode since ConsoleSidebar shows it in left 1/7th) */}
          {controllerConnected && !consoleMode && (
            <div className="pointer-events-none absolute bottom-3 left-3 z-20 hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl backdrop-blur-xl bg-slate-900/75 border border-white/15 shadow-xl text-[11px] text-slate-200 font-medium">
              <Gamepad2 className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
              {selectedElement ? (
                <span>
                  D-Pad: Move | LT/RT: Edge (
                  {controllerEdge === 'r'
                    ? 'Right'
                    : controllerEdge === 'b'
                    ? 'Bottom'
                    : controllerEdge === 'l'
                    ? 'Left'
                    : controllerEdge === 't'
                    ? 'Top'
                    : 'None'}
                  ) | R-Stick: {controllerEdge ? 'Scale Edge' : 'Pan'} | X: Delete | B: Deselect | Y: UI
                </span>
              ) : (
                <span>
                  L-Stick: Aim | A: Place / Select | LB/RB:{' '}
                  {combinedPalette.find((p) => p.type === selectedTool)?.label || selectedTool} | R-Stick: Pan | D-Pad / Y: UI
                </span>
              )}
            </div>
          )}

          {/* Floating Canvas Controls (Grid Snap, Zoom) */}
          <div className="absolute bottom-3 right-3 z-20 flex items-center gap-1.5 max-w-[calc(100%-1.5rem)] overflow-x-auto backdrop-blur-xl bg-slate-900/75 px-2.5 py-1.5 rounded-xl border border-white/15 shadow-xl">
            <button
              onClick={() => setGridSnap(!gridSnap)}
              title="Toggle Grid Snapping"
              className={`shrink-0 p-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition ${
                gridSnap ? 'bg-indigo-600 text-white' : 'text-neutral-400 hover:text-white'
              }`}
            >
              <Grid className="w-4 h-4" />
              <span>Snap 16px</span>
            </button>

            <div className="h-4 w-px bg-neutral-700"></div>

            <button
              onClick={() => setZoom((z) => Math.max(0.4, z - 0.1))}
              className="px-2 py-1 hover:bg-neutral-800 text-white font-mono text-sm rounded"
            >
              -
            </button>
            <span className="text-xs font-mono text-neutral-300 w-12 text-center">
              {Math.round(zoom * 100)}%
            </span>
            <button
              onClick={() => setZoom((z) => Math.min(2.5, z + 0.1))}
              className="px-2 py-1 hover:bg-neutral-800 text-white font-mono text-sm rounded"
            >
              +
            </button>
            <button
              onClick={() => {
                setZoom(1);
                setPan({ x: 60, y: 40 });
              }}
              className="text-[10px] text-neutral-400 hover:text-white px-2 py-1 bg-neutral-800 rounded"
            >
              Reset View
            </button>
          </div>
        </div>
      </div>

      {/* Full-Screen Published to Cloud Confirmation */}
      {publishedId && (
        <FullScreenGlassShell
          title="Map Published to Cloud"
          subtitle="Live in Community Explore & Shareable Worldwide"
          icon={<CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-300" />}
          onBack={() => setPublishedId(null)}
          backLabel="Continue Editing"
          maxWidthClass="max-w-lg"
        >
          <div className="backdrop-blur-2xl bg-white/65 dark:bg-white/[0.08] border border-white/85 dark:border-white/20 rounded-3xl p-8 shadow-2xl text-center flex flex-col items-center space-y-5">
            <div className="w-16 h-16 rounded-3xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 flex items-center justify-center border border-emerald-300 dark:border-emerald-400/40">
              <CheckCircle2 className="w-9 h-9" />
            </div>

            <div>
              <h3 className="text-xl font-black text-slate-900 dark:text-white mb-1">Map Published to Cloud</h3>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Your map is live in the community explore list and accessible worldwide via its special ID.
              </p>
            </div>

            <div className="bg-white/80 dark:bg-white/10 border border-white dark:border-white/15 rounded-2xl p-4 w-full flex flex-col gap-1.5">
              <div className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 tracking-wider">
                Special Map ID
              </div>
              <div className="text-2xl font-mono font-extrabold text-indigo-700 dark:text-indigo-300 tracking-widest">
                {publishedId}
              </div>
            </div>

            <div className="w-full flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={getShareLink()}
                className="bg-white/85 dark:bg-slate-900/60 border border-slate-200 dark:border-white/20 rounded-xl px-3 py-2 text-xs font-mono text-slate-700 dark:text-slate-200 flex-1 truncate select-all"
              />
              <button
                onClick={copyShareLink}
                className="flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold shrink-0 transition cursor-pointer"
              >
                {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedLink ? 'Copied' : 'Copy Link'}</span>
              </button>
            </div>

            <button
              onClick={() => setPublishedId(null)}
              className="w-full py-3 rounded-2xl bg-white/85 dark:bg-white/10 hover:bg-white dark:hover:bg-white/20 border border-slate-200 dark:border-white/20 text-slate-900 dark:text-white font-bold text-sm transition cursor-pointer"
            >
              Continue Editing
            </button>
          </div>
        </FullScreenGlassShell>
      )}

      {/* Full-Screen Delete Map Confirmation */}
      {showDeleteMapModal && (
        <FullScreenGlassShell
          title="Delete Map"
          subtitle="Permanent removal confirmation"
          icon={<Trash2 className="w-5 h-5 text-rose-600 dark:text-rose-300" />}
          onBack={() => setShowDeleteMapModal(false)}
          backLabel="Cancel"
          maxWidthClass="max-w-lg"
        >
          <div className="backdrop-blur-2xl bg-white/65 dark:bg-white/[0.08] border border-white/85 dark:border-white/20 rounded-3xl p-8 shadow-2xl text-center flex flex-col items-center space-y-4">
            <div className="w-16 h-16 rounded-3xl bg-rose-500/15 text-rose-600 dark:text-rose-300 flex items-center justify-center border border-rose-300 dark:border-rose-400/40">
              <Trash2 className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-black text-slate-900 dark:text-white">Delete This Map</h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Are you sure you want to delete <strong className="text-slate-900 dark:text-white">"{map.title || 'this map'}"</strong>? This will permanently erase it from your storage and the cloud.
            </p>
            <div className="flex gap-3 w-full pt-2">
              <button
                onClick={() => setShowDeleteMapModal(false)}
                className="flex-1 py-3 rounded-2xl bg-white/85 dark:bg-white/10 hover:bg-white dark:hover:bg-white/20 border border-slate-200 dark:border-white/20 text-slate-700 dark:text-slate-200 font-bold text-xs transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmDeleteMap}
                className="flex-1 py-3 rounded-2xl bg-rose-600 hover:bg-rose-500 text-white font-black text-xs transition shadow-md cursor-pointer"
              >
                Delete Map
              </button>
            </div>
          </div>
        </FullScreenGlassShell>
      )}

      {/* Full-Screen Package into Add-on */}
      {showPackageAddonModal && (() => {
        const extracted = extractPackagableContentFromMap(map);
        return (
          <FullScreenGlassShell
            title="Package into Add-on"
            subtitle="Bundle custom props and theme from this map into an installable add-on"
            badge={map.isAiGenerated ? 'AI' : undefined}
            icon={<Package className="w-5 h-5 text-violet-600 dark:text-violet-300" />}
            onBack={() => setShowPackageAddonModal(false)}
            backLabel="Back to Editor"
            maxWidthClass="max-w-2xl"
          >
            <div className="backdrop-blur-2xl bg-white/65 dark:bg-white/[0.08] border border-white/85 dark:border-white/20 rounded-3xl p-6 shadow-2xl text-slate-900 dark:text-white space-y-4">
              {extracted.themes.length > 0 && (
                <div className="p-4 rounded-2xl bg-white/80 dark:bg-white/10 border border-white dark:border-white/15 space-y-2">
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
                    ].map((hex, i) => (
                      <span
                        key={`${hex}_${i}`}
                        className="w-5 h-5 rounded-md border border-slate-300 dark:border-white/25"
                        style={{ backgroundColor: hex }}
                        title={hex}
                      />
                    ))}
                  </div>
                </div>
              )}

              {extracted.elements.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-100">
                    <Wand2 className="w-3.5 h-3.5 text-violet-600 dark:text-violet-300" />
                    <span>Custom Props & Objects ({extracted.elements.length})</span>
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

              {packagedMapAddonResult ? (
                <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-400/50 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs text-emerald-900 dark:text-emerald-200 font-bold">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-300 shrink-0" />
                      <span>Packaged "{packagedMapAddonResult.title}" and installed it!</span>
                    </div>
                    {packagedMapAddonResult.isAiGenerated && (
                      <span className="px-2 py-0.5 rounded-full bg-violet-500/15 border border-violet-400/40 text-violet-700 dark:text-violet-300 text-[10px] font-black uppercase">
                        AI
                      </span>
                    )}
                  </div>
                  <button
                    onClick={() => setShowPackageAddonModal(false)}
                    className="w-full py-2.5 rounded-xl bg-white/85 dark:bg-white/10 hover:bg-white dark:hover:bg-white/20 text-slate-900 dark:text-white text-xs font-bold transition cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  <div>
                    <label className="text-[11px] font-bold text-slate-700 dark:text-slate-200 block mb-1">Add-on Title</label>
                    <input
                      type="text"
                      maxLength={56}
                      value={packageAddonTitle}
                      onChange={(e) => setPackageAddonTitle(e.target.value)}
                      disabled={isPackagingMapAddon}
                      placeholder="My Custom Add-on..."
                      className="w-full rounded-xl bg-white/85 dark:bg-slate-900/60 border border-slate-200 dark:border-white/20 focus:border-violet-500 px-3 py-2 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-700 dark:text-slate-200 block mb-1">Description</label>
                    <input
                      type="text"
                      maxLength={180}
                      value={packageAddonDesc}
                      onChange={(e) => setPackageAddonDesc(e.target.value)}
                      disabled={isPackagingMapAddon}
                      placeholder="Brief description..."
                      className="w-full rounded-xl bg-white/85 dark:bg-slate-900/60 border border-slate-200 dark:border-white/20 focus:border-violet-500 px-3 py-2 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none"
                    />
                  </div>

                  {packageMapError && (
                    <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-400/50 text-xs text-rose-800 dark:text-rose-200 flex items-center gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-300 shrink-0" />
                      <span>{packageMapError}</span>
                    </div>
                  )}

                  <div className="flex gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setShowPackageAddonModal(false)}
                      disabled={isPackagingMapAddon}
                      className="flex-1 py-2.5 rounded-xl bg-white/80 dark:bg-white/10 hover:bg-white dark:hover:bg-white/20 border border-slate-200 dark:border-white/20 text-slate-700 dark:text-slate-200 text-xs font-semibold transition cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={isPackagingMapAddon || !extracted.hasContent}
                      onClick={async () => {
                        setIsPackagingMapAddon(true);
                        setPackageMapError(null);
                        sounds.playClick();
                        try {
                          const published = await packageAiPropsIntoAddon({
                            title: packageAddonTitle.trim() || `${map.title || 'Map'} Add-on`,
                            description: packageAddonDesc.trim(),
                            customObjects: extracted.elements,
                            customTheme: extracted.themes[0],
                            isAiGenerated: Boolean(map.isAiGenerated),
                          });
                          setPackagedMapAddonResult(published);
                          setAddonElements(getAllActiveAddonElements());
                          setAddonThemes(getAllActiveAddonThemes());
                          sounds.playVictory();
                        } catch (err: any) {
                          setPackageMapError(err?.message || 'Could not package into add-on.');
                        } finally {
                          setIsPackagingMapAddon(false);
                        }
                      }}
                      className="flex-1 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white text-xs font-black flex items-center justify-center gap-1.5 shadow-md transition cursor-pointer"
                    >
                      {isPackagingMapAddon ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          <span>Packaging...</span>
                        </>
                      ) : (
                        <>
                          <Package className="w-3.5 h-3.5" />
                          <span>Publish & Install Add-on</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </FullScreenGlassShell>
        );
      })()}

      {/* Add-on Studio Modal */}
      {showAddonHub && (
        <AddonHubModal
          onClose={() => {
            setShowAddonHub(false);
            setAddonElements(getAllActiveAddonElements());
            setAddonThemes(getAllActiveAddonThemes());
          }}
          creatorName={avatar.name}
          onAddonUpdated={() => {
            setAddonElements(getAllActiveAddonElements());
            setAddonThemes(getAllActiveAddonThemes());
          }}
        />
      )}
    </div>
  );
};
