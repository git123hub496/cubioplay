import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Plus,
  Trash2,
  Sparkles,
  Loader2,
  Circle,
  Square,
  Triangle,
  Star,
  Upload,
  Blocks,
  Layers,
  ChevronUp,
  ChevronDown,
  Save,
  CheckCircle2,
  Copy,
  Disc,
  AlertCircle,
  Flag,
  Octagon,
  Eye,
  EyeOff,
  Maximize2,
  Minimize2,
  ZoomIn,
  ZoomOut,
  Equal,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  RotateCcw,
} from 'lucide-react';
import {
  AvatarConfig,
  PluginCanvasShape,
  PluginConditionType,
  PluginItemDefinition,
  PluginShapeKind,
  PluginWordBlock,
  PluginWordBlockType,
  PublishedPlugin,
} from '../types';
import {
  compileBlocksToCode,
  compilePluginCodeString,
  CompiledPluginProgram,
  PluginRuntimeApi,
  renderFallbackVectorSvg,
  renderPluginShapesToDataUrl,
  saveLocalPlugin,
  publishCommunityPlugin,
} from '../services/pluginService';
import { generatePluginWithGameAi } from '../services/gameAiService';
import { getMyCreatorId } from '../services/mapStorage';
import { sounds } from '../services/sound';

interface PluginDesignStudioProps {
  avatar: AvatarConfig;
  initialPlugin?: PublishedPlugin | null;
  onSaved?: (plugin: PublishedPlugin, published: boolean) => void;
}

type BlockCategoryId =
  | 'events'
  | 'control'
  | 'motion'
  | 'looks'
  | 'sound'
  | 'gameplay'
  | 'variables';

const BLOCK_CATEGORIES: Array<{
  id: BlockCategoryId;
  label: string;
  dotColor: string;
  ringColor: string;
  blockClass: string;
}> = [
  {
    id: 'events',
    label: 'Events',
    dotColor: '#f59e0b',
    ringColor: 'border-amber-400/70',
    blockClass:
      'bg-amber-400/80 dark:bg-amber-500/35 border-amber-300/90 dark:border-amber-400/60 text-slate-950 dark:text-amber-50',
  },
  {
    id: 'control',
    label: 'Control',
    dotColor: '#fb923c',
    ringColor: 'border-orange-400/70',
    blockClass:
      'bg-orange-400/80 dark:bg-orange-500/35 border-orange-300/90 dark:border-orange-400/60 text-slate-950 dark:text-orange-50',
  },
  {
    id: 'motion',
    label: 'Motion',
    dotColor: '#3b82f6',
    ringColor: 'border-sky-400/70',
    blockClass:
      'bg-sky-500/80 dark:bg-sky-500/35 border-sky-300/90 dark:border-sky-400/60 text-white',
  },
  {
    id: 'looks',
    label: 'Looks',
    dotColor: '#8b5cf6',
    ringColor: 'border-violet-400/70',
    blockClass:
      'bg-violet-500/80 dark:bg-violet-500/35 border-violet-300/90 dark:border-violet-400/60 text-white',
  },
  {
    id: 'sound',
    label: 'Sound',
    dotColor: '#d946ef',
    ringColor: 'border-fuchsia-400/70',
    blockClass:
      'bg-fuchsia-500/80 dark:bg-fuchsia-500/35 border-fuchsia-300/90 dark:border-fuchsia-400/60 text-white',
  },
  {
    id: 'gameplay',
    label: 'Gameplay',
    dotColor: '#10b981',
    ringColor: 'border-emerald-400/70',
    blockClass:
      'bg-emerald-500/80 dark:bg-emerald-500/35 border-emerald-300/90 dark:border-emerald-400/60 text-white',
  },
  {
    id: 'variables',
    label: 'Variables',
    dotColor: '#ea580c',
    ringColor: 'border-amber-500/70',
    blockClass:
      'bg-amber-600/80 dark:bg-amber-600/40 border-amber-400/85 dark:border-amber-400/60 text-white',
  },
];

const CONDITION_OPTIONS: Array<{
  value: PluginConditionType;
  label: string;
  hasValue?: boolean;
  valueLabel?: string;
}> = [
  { value: 'touching_player', label: 'touching player' },
  { value: 'not_touching_player', label: 'not touching player' },
  { value: 'player_falling', label: 'player is falling' },
  { value: 'player_grounded', label: 'player is on ground' },
  { value: 'player_near', label: 'distance to player <', hasValue: true, valueLabel: 'px' },
  { value: 'coins_at_least', label: 'coins collected >=', hasValue: true, valueLabel: '' },
  { value: 'timer_greater_than', label: 'level timer >', hasValue: true, valueLabel: 's' },
  { value: 'counter_equals', label: 'item counter ==', hasValue: true, valueLabel: '' },
  { value: 'counter_greater_than', label: 'item counter >', hasValue: true, valueLabel: '' },
  { value: 'item_visible', label: 'item is visible' },
  { value: 'random_chance', label: 'random chance % <', hasValue: true, valueLabel: '%' },
  { value: 'always', label: 'always true' },
];

const BLOCK_CATALOG: Array<{
  category: BlockCategoryId;
  type: PluginWordBlockType;
  label: string;
}> = [
  // Events
  { category: 'events', type: 'on_start', label: 'when level starts' },
  { category: 'events', type: 'on_tick', label: 'forever every frame' },
  { category: 'events', type: 'on_touch', label: 'when touched by player' },
  { category: 'events', type: 'on_jump', label: 'when player jumps' },
  { category: 'events', type: 'on_near', label: 'when player is near' },
  // Control
  { category: 'control', type: 'wait_sec', label: 'wait seconds' },
  { category: 'control', type: 'repeat_times', label: 'repeat N times' },
  { category: 'control', type: 'if_then', label: 'if <condition> then' },
  { category: 'control', type: 'if_then_else', label: 'if <condition> then / else' },
  { category: 'control', type: 'repeat_until', label: 'repeat until <condition>' },
  { category: 'control', type: 'forever', label: 'forever loop' },
  // Motion
  { category: 'motion', type: 'move_item', label: 'move item (dx, dy)' },
  { category: 'motion', type: 'oscillate_item', label: 'patrol / bob item' },
  { category: 'motion', type: 'chase_player', label: 'glide toward player' },
  { category: 'motion', type: 'launch_player', label: 'launch player (vx, vy)' },
  { category: 'motion', type: 'reset_position', label: 'reset item position' },
  // Looks
  { category: 'looks', type: 'show_item', label: 'show item' },
  { category: 'looks', type: 'hide_item', label: 'hide item' },
  { category: 'looks', type: 'show_message', label: 'show message' },
  { category: 'looks', type: 'spawn_particles', label: 'burst particles' },
  // Sound
  { category: 'sound', type: 'play_sound', label: 'play sound' },
  // Gameplay
  { category: 'gameplay', type: 'give_coin', label: 'give coins' },
  { category: 'gameplay', type: 'set_gravity', label: 'set gravity scale' },
  { category: 'gameplay', type: 'set_speed', label: 'set speed scale' },
  { category: 'gameplay', type: 'grant_shield', label: 'grant shield (sec)' },
  { category: 'gameplay', type: 'hurt_player', label: 'hurt / respawn player' },
  { category: 'gameplay', type: 'win_level', label: 'win level' },
  // Variables
  { category: 'variables', type: 'set_var', label: 'set counter' },
  { category: 'variables', type: 'change_var', label: 'change counter' },
];

const CONTAINER_TYPES = new Set<PluginWordBlockType>([
  'on_start',
  'on_tick',
  'on_touch',
  'on_jump',
  'on_near',
  'if_then',
  'if_then_else',
  'repeat_times',
  'repeat_until',
  'forever',
]);

const EVENT_TYPES = new Set<PluginWordBlockType>([
  'on_start',
  'on_tick',
  'on_touch',
  'on_jump',
  'on_near',
]);

function makeDefaultBlock(type: PluginWordBlockType): PluginWordBlock {
  const id = `blk_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
  switch (type) {
    case 'on_start':
    case 'on_tick':
    case 'on_touch':
    case 'on_jump':
    case 'on_near':
    case 'forever':
      return { id, type, children: [] };
    case 'if_then':
      return { id, type, condition: 'touching_player', conditionValue: 140, children: [] };
    case 'if_then_else':
      return {
        id,
        type,
        condition: 'touching_player',
        conditionValue: 140,
        children: [],
        elseChildren: [],
      };
    case 'repeat_times':
      return { id, type, count: 5, children: [] };
    case 'repeat_until':
      return { id, type, condition: 'touching_player', conditionValue: 140, children: [] };
    case 'wait_sec':
      return { id, type, seconds: 0.5 };
    case 'move_item':
      return { id, type, dx: 2, dy: 0 };
    case 'oscillate_item':
      return { id, type, axis: 'vertical', range: 40, speed: 2 };
    case 'chase_player':
      return { id, type, speed: 2 };
    case 'launch_player':
      return { id, type, vx: 0, vy: -14 };
    case 'give_coin':
      return { id, type, amount: 1 };
    case 'set_gravity':
      return { id, type, scale: 0.55 };
    case 'set_speed':
      return { id, type, scale: 1.5 };
    case 'grant_shield':
      return { id, type, seconds: 4 };
    case 'spawn_particles':
      return { id, type, color: '#38bdf8', amount: 14 };
    case 'play_sound':
      return { id, type, soundName: 'spring' };
    case 'show_message':
      return { id, type, text: 'Plugin Triggered!' };
    case 'set_var':
    case 'change_var':
      return { id, type, amount: 1 };
    default:
      return { id, type };
  }
}

// Blank starter item: ZERO already-made word blocks!
function createEmptyItem(index = 1): PluginItemDefinition {
  const defaultShape: PluginCanvasShape[] = [
    {
      id: `shp_${Date.now()}_1`,
      kind: 'circle',
      x: 50,
      y: 50,
      radius: 30,
      width: 60,
      height: 60,
      color: '#38bdf8',
      strokeColor: '#ffffff',
      strokeWidth: 3,
      opacity: 1,
      rotation: 0,
    },
  ];
  return {
    id: `plgitem_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    name: `Item ${index}`,
    description: 'Custom coded plugin item.',
    defaultW: 44,
    defaultH: 44,
    baseBehavior: 'decor',
    shapes: defaultShape,
    imageDataUrl: renderFallbackVectorSvg(defaultShape),
    blocks: [],
    code: '',
    useCustomCode: false,
  };
}

function updateBlockTree(
  list: PluginWordBlock[],
  targetId: string,
  updater: (b: PluginWordBlock) => PluginWordBlock | null
): PluginWordBlock[] {
  const out: PluginWordBlock[] = [];
  for (const b of list) {
    if (b.id === targetId) {
      const updated = updater(b);
      if (updated) out.push(updated);
      continue;
    }
    const next: PluginWordBlock = { ...b };
    if (b.children) next.children = updateBlockTree(b.children, targetId, updater);
    if (b.elseChildren) next.elseChildren = updateBlockTree(b.elseChildren, targetId, updater);
    out.push(next);
  }
  return out;
}

function appendBlockToTarget(
  list: PluginWordBlock[],
  parentId: string | null,
  branch: 'children' | 'elseChildren',
  newBlock: PluginWordBlock
): PluginWordBlock[] {
  if (!parentId) {
    return [...list, newBlock];
  }
  return list.map((b) => {
    if (b.id === parentId) {
      if (branch === 'elseChildren') {
        return { ...b, elseChildren: [...(b.elseChildren || []), newBlock] };
      }
      return { ...b, children: [...(b.children || []), newBlock] };
    }
    return {
      ...b,
      ...(b.children ? { children: appendBlockToTarget(b.children, parentId, branch, newBlock) } : {}),
      ...(b.elseChildren
        ? { elseChildren: appendBlockToTarget(b.elseChildren, parentId, branch, newBlock) }
        : {}),
    };
  });
}

function moveBlockInTree(
  list: PluginWordBlock[],
  targetId: string,
  dir: -1 | 1
): PluginWordBlock[] {
  const idx = list.findIndex((b) => b.id === targetId);
  if (idx >= 0) {
    const swapIdx = idx + dir;
    if (swapIdx < 0 || swapIdx >= list.length) return list;
    const copy = [...list];
    const [removed] = copy.splice(idx, 1);
    copy.splice(swapIdx, 0, removed);
    return copy;
  }
  return list.map((b) => ({
    ...b,
    ...(b.children ? { children: moveBlockInTree(b.children, targetId, dir) } : {}),
    ...(b.elseChildren
      ? { elseChildren: moveBlockInTree(b.elseChildren, targetId, dir) }
      : {}),
  }));
}

export const PluginDesignStudio: React.FC<PluginDesignStudioProps> = ({
  avatar,
  initialPlugin,
  onSaved,
}) => {
  const [pluginId] = useState<string>(
    initialPlugin?.id || `plg_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`
  );
  const [pluginTitle, setPluginTitle] = useState(initialPlugin?.title || 'My Custom Plugin');
  const [pluginDescription, setPluginDescription] = useState(
    initialPlugin?.description || 'Custom item plugin built with Word Blocks.'
  );
  const [items, setItems] = useState<PluginItemDefinition[]>(() =>
    initialPlugin?.items && initialPlugin.items.length > 0
      ? initialPlugin.items.map((it) => ({ ...it, useCustomCode: false }))
      : [createEmptyItem(1)]
  );
  const [activeItemIndex, setActiveItemIndex] = useState(0);
  const activeItem = items[activeItemIndex] || items[0];

  // Top-left editor mode tabs ("Blocks" | "Design")
  const [studioTab, setStudioTab] = useState<'blocks' | 'design'>('blocks');

  // Category rail + script zoom
  const [selectedCategory, setSelectedCategory] = useState<BlockCategoryId>('events');
  const [workspaceZoom, setWorkspaceZoom] = useState(1);

  // Design studio shape selection & drag
  const [selectedShapeId, setSelectedShapeId] = useState<string | null>(
    activeItem?.shapes[0]?.id || null
  );
  const [draggingShapeId, setDraggingShapeId] = useState<string | null>(null);
  const designCanvasRef = useRef<HTMLDivElement | null>(null);
  const iconUploadRef = useRef<HTMLInputElement | null>(null);

  // Word-block insertion target
  const [insertTarget, setInsertTarget] = useState<{
    parentId: string | null;
    branch: 'children' | 'elseChildren';
    label: string;
  }>({ parentId: null, branch: 'children', label: 'Workspace' });
  const [draggedNewBlockType, setDraggedNewBlockType] = useState<PluginWordBlockType | null>(null);

  // Game.ai inside Studio
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiGenerating, setAiGenerating] = useState(false);

  // Save/Publish feedback
  const [isSaving, setIsSaving] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Live Interactive Stage Preview State (Flag / Stop)
  const [isStageRunning, setIsStageRunning] = useState(false);
  const [stageRunSeed, setStageRunSeed] = useState(0);
  const [stageExpanded, setStageExpanded] = useState(false);
  const [stagePreviewVisible, setStagePreviewVisible] = useState(true);
  const [stageCoords, setStageCoords] = useState({ x: 210, y: 120 });
  const [stageMessage, setStageMessage] = useState<string | null>(null);
  const [stageStats, setStageStats] = useState({
    coins: 0,
    counter: 0,
    shieldSec: 0,
    gravity: 1,
    speed: 1,
    won: false,
  });

  const stageCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageKeysRef = useRef({ left: false, right: false, jumpPressed: false });
  const activeItemRef = useRef(activeItem);
  activeItemRef.current = activeItem;
  const stageVisibleRef = useRef(stagePreviewVisible);
  stageVisibleRef.current = stagePreviewVisible;
  const avatarRef = useRef(avatar);
  avatarRef.current = avatar;
  const isRunningRef = useRef(isStageRunning);
  isRunningRef.current = isStageRunning;

  const updateActiveItem = (updater: (curr: PluginItemDefinition) => PluginItemDefinition) => {
    setItems((prev) =>
      prev.map((it, idx) => (idx === activeItemIndex ? updater(it) : it))
    );
  };

  // Sync item imageDataUrl from Design Studio shapes
  useEffect(() => {
    let cancelled = false;
    if (!activeItem) return;
    renderPluginShapesToDataUrl(activeItem.shapes, 160).then((dataUrl) => {
      if (cancelled || !dataUrl) return;
      setItems((prev) =>
        prev.map((it, idx) =>
          idx === activeItemIndex && it.imageDataUrl !== dataUrl
            ? { ...it, imageDataUrl: dataUrl }
            : it
        )
      );
    });
    return () => {
      cancelled = true;
    };
  }, [activeItem?.shapes, activeItemIndex]);

  const selectedShape =
    activeItem?.shapes.find((s) => s.id === selectedShapeId) || null;

  const handleAddShape = (kind: PluginShapeKind, customImgUrl?: string) => {
    sounds.playPlace();
    const offset = ((activeItem.shapes.length * 7) % 24) - 12;
    const newShape: PluginCanvasShape = {
      id: `shp_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`,
      kind,
      x: 50 + offset,
      y: 50 + offset,
      radius: kind === 'ring' ? 32 : 20,
      width: kind === 'image' ? 56 : 40,
      height: kind === 'image' ? 56 : 40,
      color:
        kind === 'circle'
          ? '#38bdf8'
          : kind === 'ring'
          ? '#facc15'
          : kind === 'star'
          ? '#f59e0b'
          : kind === 'triangle'
          ? '#f43f5e'
          : '#6366f1',
      strokeColor: '#ffffff',
      strokeWidth: 2,
      opacity: 1,
      rotation: 0,
      ...(customImgUrl ? { imageDataUrl: customImgUrl, label: 'Custom Icon' } : {}),
    };
    updateActiveItem((it) => ({
      ...it,
      shapes: [...it.shapes, newShape],
    }));
    setSelectedShapeId(newShape.id);
  };

  const handleUploadCustomIcon = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 900 * 1024) {
      setErrorMessage('Custom icon must be under 900KB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      const result = String(ev.target?.result || '');
      if (result) {
        setErrorMessage(null);
        handleAddShape('image', result);
      }
    };
    reader.readAsDataURL(file);
  };

  const updateSelectedShape = (patch: Partial<PluginCanvasShape>) => {
    if (!selectedShapeId) return;
    updateActiveItem((it) => ({
      ...it,
      shapes: it.shapes.map((s) => (s.id === selectedShapeId ? { ...s, ...patch } : s)),
    }));
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingShapeId || !designCanvasRef.current) return;
    const rect = designCanvasRef.current.getBoundingClientRect();
    const x = Math.max(4, Math.min(96, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(4, Math.min(96, ((e.clientY - rect.top) / rect.height) * 100));
    updateActiveItem((it) => ({
      ...it,
      shapes: it.shapes.map((s) =>
        s.id === draggingShapeId ? { ...s, x: Math.round(x), y: Math.round(y) } : s
      ),
    }));
  };

  // Word Block mutations (always compiles cleanly under the hood, never exposes raw code)
  const handleBlocksChange = (nextBlocks: PluginWordBlock[]) => {
    updateActiveItem((it) => ({
      ...it,
      blocks: nextBlocks,
      useCustomCode: false,
      code: nextBlocks.length > 0 ? compileBlocksToCode(nextBlocks) : '',
    }));
  };

  const insertBlockAt = (
    type: PluginWordBlockType,
    parentId: string | null = insertTarget.parentId,
    branch: 'children' | 'elseChildren' = insertTarget.branch
  ) => {
    sounds.playPlace();
    const blk = makeDefaultBlock(type);
    const effectiveParent = EVENT_TYPES.has(type) ? null : parentId;
    const effectiveBranch = EVENT_TYPES.has(type) ? 'children' : branch;
    const next = appendBlockToTarget(
      activeItem.blocks,
      effectiveParent,
      effectiveBranch,
      blk
    );
    handleBlocksChange(next);
    if (CONTAINER_TYPES.has(type)) {
      const label = BLOCK_CATALOG.find((c) => c.type === type)?.label || type;
      setInsertTarget({ parentId: blk.id, branch: 'children', label });
    }
  };

  // Press Green Flag / Stop Red Octagon
  const handleStartFlag = useCallback(() => {
    sounds.playClick();
    setStageMessage(null);
    setStageStats({ coins: 0, counter: 0, shieldSec: 0, gravity: 1, speed: 1, won: false });
    setStagePreviewVisible(true);
    setIsStageRunning(true);
    setStageRunSeed((prev) => prev + 1);
  }, []);

  const handleStopStage = useCallback(() => {
    sounds.playClick();
    setIsStageRunning(false);
    setStageMessage(null);
    setStageStats({ coins: 0, counter: 0, shieldSec: 0, gravity: 1, speed: 1, won: false });
    setStagePreviewVisible(true);
    setStageCoords({ x: 210, y: 120 });
    setStageRunSeed((prev) => prev + 1);
  }, []);

  // =========================================================================
  // Live Interactive Stage Simulation Loop (runs user Word Blocks on Green Flag!)
  // =========================================================================
  useEffect(() => {
    const canvas = stageCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let alive = true;
    const W = 380;
    const H = 260;
    const FLOOR_Y = H - 36;
    canvas.width = W;
    canvas.height = H;

    const initialItemX = Math.round(W * 0.58 - (activeItemRef.current?.defaultW || 44) / 2);
    const initialItemY = Math.round(FLOOR_Y - 78);

    const itemSim = {
      x: initialItemX,
      y: initialItemY,
      w: activeItemRef.current?.defaultW || 44,
      h: activeItemRef.current?.defaultH || 44,
      visible: stageVisibleRef.current,
      varValue: 0,
      oscPhase: 0,
    };

    const playerSim = {
      x: 56,
      y: FLOOR_Y - 30,
      w: 28,
      h: 28,
      vx: 0,
      vy: 0,
      grounded: true,
      facing: 'right' as 'left' | 'right',
    };

    let gravityScale = 1;
    let speedScale = 1;
    let shieldTimer = 0;
    let coinsCount = 0;
    let wonLevel = false;
    let startMs = performance.now();
    let touchActive = false;
    let nearActive = false;
    let onTickBusy = false;
    let onTouchBusy = false;
    let onNearBusy = false;
    let onJumpBusy = false;
    const particles: Array<{
      x: number;
      y: number;
      vx: number;
      vy: number;
      color: string;
      life: number;
      maxLife: number;
    }> = [];

    const waiters: Array<{ resolve: () => void; remaining: number }> = [];
    const advanceWaiters = (dtSec: number) => {
      for (let i = waiters.length - 1; i >= 0; i--) {
        waiters[i].remaining -= dtSec;
        if (waiters[i].remaining <= 0) {
          const w = waiters[i];
          waiters.splice(i, 1);
          w.resolve();
        }
      }
    };

    let program: CompiledPluginProgram = {};
    const blocksNow = activeItemRef.current?.blocks || [];
    if (isStageRunning && blocksNow.length > 0) {
      const code = compileBlocksToCode(blocksNow);
      program = compilePluginCodeString(code);
    }

    const api: PluginRuntimeApi = {
      alive: () => alive && isRunningRef.current,
      nextFrame: () =>
        new Promise<void>((resolve) => {
          if (!alive || !isRunningRef.current) {
            resolve();
            return;
          }
          waiters.push({ resolve, remaining: 0 });
        }),
      wait: (sec: number) =>
        new Promise<void>((resolve) => {
          if (!alive || !isRunningRef.current) {
            resolve();
            return;
          }
          waiters.push({ resolve, remaining: Math.max(0.016, Number(sec) || 0.1) });
        }),
      forever: async (body) => {
        let guard = 0;
        while (alive && isRunningRef.current && guard < 100000) {
          guard += 1;
          await body();
          if (!alive || !isRunningRef.current) break;
          await api.nextFrame();
        }
      },
      repeatUntil: async (cond, body) => {
        let guard = 0;
        while (alive && isRunningRef.current && !cond() && guard < 100000) {
          guard += 1;
          await body();
          if (!alive || !isRunningRef.current) break;
          await api.nextFrame();
        }
      },
      touchingPlayer: () =>
        itemSim.visible &&
        playerSim.x < itemSim.x + itemSim.w &&
        playerSim.x + playerSim.w > itemSim.x &&
        playerSim.y < itemSim.y + itemSim.h &&
        playerSim.y + playerSim.h > itemSim.y,
      playerFalling: () => playerSim.vy > 0.5,
      playerGrounded: () => playerSim.grounded,
      distanceToPlayer: () => {
        const px = playerSim.x + playerSim.w / 2;
        const py = playerSim.y + playerSim.h / 2;
        const ix = itemSim.x + itemSim.w / 2;
        const iy = itemSim.y + itemSim.h / 2;
        return Math.hypot(px - ix, py - iy);
      },
      coins: () => coinsCount,
      timer: () => Math.max(0, (performance.now() - startMs) / 1000),
      isVisible: () => itemSim.visible,
      getVar: () => itemSim.varValue,
      setVar: (val: number) => {
        itemSim.varValue = Number(val) || 0;
      },
      changeVar: (delta: number) => {
        itemSim.varValue += Number(delta) || 0;
      },
      moveItem: (dx: number, dy: number) => {
        itemSim.x = Math.max(8, Math.min(W - itemSim.w - 8, itemSim.x + (Number(dx) || 0)));
        itemSim.y = Math.max(8, Math.min(FLOOR_Y - itemSim.h, itemSim.y + (Number(dy) || 0)));
      },
      oscillate: (axis, range, speed) => {
        itemSim.oscPhase += (Number(speed) || 2) * 0.045;
        const clampedRange = Math.min(58, Math.max(4, Number(range) || 32));
        const off = Math.sin(itemSim.oscPhase) * clampedRange;
        if (axis === 'horizontal') {
          itemSim.x = Math.max(12, Math.min(W - itemSim.w - 12, initialItemX + off));
        } else {
          itemSim.y = Math.max(14, Math.min(FLOOR_Y - itemSim.h, initialItemY + off));
        }
      },
      chasePlayer: (speed) => {
        const spd = Math.max(0.2, Math.min(10, Number(speed) || 2));
        const dx = playerSim.x + playerSim.w / 2 - (itemSim.x + itemSim.w / 2);
        const dy = playerSim.y + playerSim.h / 2 - (itemSim.y + itemSim.h / 2);
        const dist = Math.hypot(dx, dy);
        if (dist > 2) {
          itemSim.x += (dx / dist) * spd;
          itemSim.y += (dy / dist) * spd;
        }
      },
      resetPosition: () => {
        itemSim.x = initialItemX;
        itemSim.y = initialItemY;
      },
      launchPlayer: (vx, vy) => {
        if (typeof vx === 'number' && !Number.isNaN(vx) && vx !== 0) {
          playerSim.vx = vx;
        }
        playerSim.vy = typeof vy === 'number' && !Number.isNaN(vy) ? Math.max(-18, vy) : -13;
        playerSim.grounded = false;
      },
      giveCoin: (amount) => {
        coinsCount = Math.max(0, coinsCount + Math.round(Number(amount) || 1));
      },
      hurtPlayer: () => {
        if (shieldTimer > 0) {
          shieldTimer = 0;
          playerSim.vy = -7;
          setStageMessage('Shield Blocked Hazard!');
          return;
        }
        sounds.playSpikeDeath();
        playerSim.x = 56;
        playerSim.y = FLOOR_Y - playerSim.h;
        playerSim.vx = 0;
        playerSim.vy = 0;
      },
      winLevel: () => {
        wonLevel = true;
        sounds.playVictory();
        setStageMessage('Stage Cleared!');
      },
      setGravity: (scale) => {
        gravityScale = Math.max(0.2, Math.min(3, Number(scale) || 1));
      },
      setSpeed: (scale) => {
        speedScale = Math.max(0.3, Math.min(3, Number(scale) || 1));
      },
      grantShield: (sec) => {
        shieldTimer = Math.max(shieldTimer, Math.max(0.5, Number(sec) || 4));
      },
      spawnParticles: (color, count) => {
        const n = Math.min(30, Math.max(1, Math.round(Number(count) || 10)));
        for (let i = 0; i < n; i++) {
          const ang = Math.random() * Math.PI * 2;
          const spd = 1.2 + Math.random() * 3.5;
          particles.push({
            x: itemSim.x + itemSim.w / 2,
            y: itemSim.y + itemSim.h / 2,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 0.8,
            color: color || '#38bdf8',
            life: 0,
            maxLife: 24 + Math.random() * 12,
          });
        }
      },
      playSound: (name) => {
        const s = String(name || '').toLowerCase();
        if (s === 'jump') sounds.playJump();
        else if (s === 'spring') sounds.playSpring();
        else if (s === 'checkpoint') sounds.playCheckpoint();
        else if (s === 'victory') sounds.playVictory();
        else sounds.playCoin();
      },
      showMessage: (text) => {
        setStageMessage(String(text || ''));
      },
      hideItem: () => {
        itemSim.visible = false;
      },
      showItem: () => {
        itemSim.visible = true;
      },
    };

    const runHandler = (
      fn: ((a: PluginRuntimeApi) => unknown) | undefined,
      setBusy?: (b: boolean) => void
    ) => {
      if (!fn) return;
      try {
        const res = fn(api);
        if (res && typeof (res as Promise<unknown>).then === 'function') {
          setBusy?.(true);
          (res as Promise<unknown>)
            .catch(() => {})
            .finally(() => setBusy?.(false));
        }
      } catch {}
    };

    if (isStageRunning && program.onStart) {
      runHandler(program.onStart);
    }

    const onStageKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      if (!isRunningRef.current) return;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') stageKeysRef.current.left = true;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') stageKeysRef.current.right = true;
      if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') {
        stageKeysRef.current.jumpPressed = true;
      }
    };
    const onStageKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') stageKeysRef.current.left = false;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') stageKeysRef.current.right = false;
    };
    window.addEventListener('keydown', onStageKeyDown);
    window.addEventListener('keyup', onStageKeyUp);

    let lastTime = performance.now();
    let statsTimer = 0;

    const cachedItemImage = new Image();
    let cachedSrc = '';

    const tick = (now: number) => {
      if (!alive) return;
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const isDark = document.documentElement.classList.contains('dark');
      const currentDef = activeItemRef.current;
      itemSim.w = currentDef?.defaultW || 44;
      itemSim.h = currentDef?.defaultH || 44;

      if (currentDef?.imageDataUrl && cachedSrc !== currentDef.imageDataUrl) {
        cachedSrc = currentDef.imageDataUrl;
        cachedItemImage.src = cachedSrc;
      }

      if (isRunningRef.current) {
        if (shieldTimer > 0) shieldTimer = Math.max(0, shieldTimer - dt);
        advanceWaiters(dt);

        // Simple stage player movement
        const maxSpd = 3.8 * speedScale;
        if (stageKeysRef.current.left) {
          playerSim.vx = -maxSpd;
          playerSim.facing = 'left';
        } else if (stageKeysRef.current.right) {
          playerSim.vx = maxSpd;
          playerSim.facing = 'right';
        } else {
          playerSim.vx *= 0.8;
        }

        let jumpedThisFrame = false;
        if (stageKeysRef.current.jumpPressed) {
          stageKeysRef.current.jumpPressed = false;
          if (playerSim.grounded) {
            playerSim.vy = -9.4;
            playerSim.grounded = false;
            jumpedThisFrame = true;
            sounds.playJump();
          }
        }

        playerSim.vy = Math.min(10, playerSim.vy + 0.45 * gravityScale);
        playerSim.x = Math.max(8, Math.min(W - playerSim.w - 8, playerSim.x + playerSim.vx));
        playerSim.y += playerSim.vy;

        if (playerSim.y + playerSim.h >= FLOOR_Y) {
          playerSim.y = FLOOR_Y - playerSim.h;
          playerSim.vy = 0;
          playerSim.grounded = true;
        }

        // Base built-in behavior (if set to solid / spring / hazard / coin)
        if (itemSim.visible && currentDef?.baseBehavior === 'solid') {
          if (
            playerSim.x < itemSim.x + itemSim.w &&
            playerSim.x + playerSim.w > itemSim.x &&
            playerSim.y + playerSim.h >= itemSim.y &&
            playerSim.y + playerSim.h <= itemSim.y + 12 &&
            playerSim.vy > 0
          ) {
            playerSim.y = itemSim.y - playerSim.h;
            playerSim.vy = 0;
            playerSim.grounded = true;
          }
        } else if (itemSim.visible && currentDef?.baseBehavior === 'spring') {
          if (api.touchingPlayer() && playerSim.vy >= 0) {
            playerSim.vy = -13;
            playerSim.grounded = false;
            sounds.playSpring();
          }
        }

        // Execute user's compiled Word Blocks!
        if (program.onTick && !onTickBusy) {
          runHandler(program.onTick, (b) => {
            onTickBusy = b;
          });
        }

        const touching = api.touchingPlayer();
        if (touching && !touchActive) {
          touchActive = true;
          if (program.onTouch && !onTouchBusy) {
            runHandler(program.onTouch, (b) => {
              onTouchBusy = b;
            });
          }
        } else if (!touching) {
          touchActive = false;
        }

        const near = api.distanceToPlayer() < 120;
        if (near && !nearActive) {
          nearActive = true;
          if (program.onNear && !onNearBusy) {
            runHandler(program.onNear, (b) => {
              onNearBusy = b;
            });
          }
        } else if (!near) {
          nearActive = false;
        }

        if (jumpedThisFrame && program.onJump && !onJumpBusy) {
          runHandler(program.onJump, (b) => {
            onJumpBusy = b;
          });
        }

        statsTimer += dt;
        if (statsTimer >= 0.12) {
          statsTimer = 0;
          setStageCoords({ x: Math.round(itemSim.x), y: Math.round(itemSim.y) });
          setStageStats({
            coins: coinsCount,
            counter: itemSim.varValue,
            shieldSec: Math.ceil(shieldTimer),
            gravity: Number(gravityScale.toFixed(2)),
            speed: Number(speedScale.toFixed(2)),
            won: wonLevel,
          });
        }
      } else {
        itemSim.visible = stageVisibleRef.current;
      }

      // Draw Stage adapting cleanly to Light/Dark Theme
      ctx.clearRect(0, 0, W, H);
      const skyGrad = ctx.createLinearGradient(0, 0, 0, H);
      if (isDark) {
        skyGrad.addColorStop(0, '#0f172a');
        skyGrad.addColorStop(0.65, '#1e1b4b');
        skyGrad.addColorStop(1, '#312e81');
      } else {
        skyGrad.addColorStop(0, '#bae6fd');
        skyGrad.addColorStop(0.65, '#e0f2fe');
        skyGrad.addColorStop(1, '#f8fafc');
      }
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, W, H);

      // Floor platform
      ctx.fillStyle = isDark ? '#1e293b' : '#78350f';
      ctx.fillRect(0, FLOOR_Y, W, H - FLOOR_Y);
      ctx.fillStyle = isDark ? '#38bdf8' : '#22c55e';
      ctx.fillRect(0, FLOOR_Y, W, 6);

      // Item draw
      if (itemSim.visible) {
        if (cachedItemImage.complete && cachedItemImage.naturalWidth > 0) {
          ctx.drawImage(cachedItemImage, itemSim.x, itemSim.y, itemSim.w, itemSim.h);
        } else {
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath();
          ctx.arc(
            itemSim.x + itemSim.w / 2,
            itemSim.y + itemSim.h / 2,
            Math.min(itemSim.w, itemSim.h) / 2,
            0,
            Math.PI * 2
          );
          ctx.fill();
        }
      }

      // Particles draw
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.14;
        p.life += 1;
        if (p.life >= p.maxLife) {
          particles.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = 1 - p.life / p.maxLife;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Player Avatar Square draw
      ctx.save();
      if (shieldTimer > 0) {
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.9)';
        ctx.fillStyle = 'rgba(56, 189, 248, 0.2)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(
          playerSim.x + playerSim.w / 2,
          playerSim.y + playerSim.h / 2,
          20,
          0,
          Math.PI * 2
        );
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = avatarRef.current.color || '#ffffff';
      ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.6)' : '#0f172a';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(playerSim.x, playerSim.y, playerSim.w, playerSim.h, 6);
      ctx.fill();
      ctx.stroke();
      // Simple eyes facing direction
      const eyeOffset = playerSim.facing === 'right' ? 3 : -3;
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(playerSim.x + playerSim.w * 0.35 + eyeOffset, playerSim.y + 11, 2.2, 0, Math.PI * 2);
      ctx.arc(playerSim.x + playerSim.w * 0.65 + eyeOffset, playerSim.y + 11, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      animId = requestAnimationFrame(tick);
    };

    animId = requestAnimationFrame(tick);

    return () => {
      alive = false;
      advanceWaiters(999);
      cancelAnimationFrame(animId);
      window.removeEventListener('keydown', onStageKeyDown);
      window.removeEventListener('keyup', onStageKeyUp);
    };
  }, [isStageRunning, stageRunSeed, activeItemIndex]);

  // Game.ai Generator inside Studio
  const handleGenerateWithAi = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!aiPrompt.trim() || aiGenerating) return;
    sounds.playClick();
    setAiGenerating(true);
    setErrorMessage(null);
    setStatusMessage('Game.ai is designing shapes and word blocks...');
    try {
      const generated = await generatePluginWithGameAi(aiPrompt);
      const renderedUrl = await renderPluginShapesToDataUrl(generated.shapes, 160);
      const compiledCode = compileBlocksToCode(generated.blocks);
      setPluginTitle(generated.pluginTitle || pluginTitle);
      setPluginDescription(generated.pluginDescription || pluginDescription);
      updateActiveItem((it) => ({
        ...it,
        name: generated.itemName || it.name,
        description: generated.itemDescription || it.description,
        baseBehavior: generated.baseBehavior || 'decor',
        shapes: generated.shapes,
        imageDataUrl: renderedUrl || renderFallbackVectorSvg(generated.shapes),
        blocks: generated.blocks,
        code: compiledCode,
        useCustomCode: false,
      }));
      setSelectedShapeId(generated.shapes[0]?.id || null);
      setInsertTarget({ parentId: null, branch: 'children', label: 'Workspace' });
      sounds.playVictory();
      setStatusMessage('Game.ai generated your custom item shapes and word blocks. Press the Green Flag to test.');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Game.ai plugin generation failed.');
      setStatusMessage(null);
    } finally {
      setAiGenerating(false);
    }
  };

  const buildFinalPluginPayload = async (): Promise<PublishedPlugin> => {
    const hydratedItems = await Promise.all(
      items.map(async (it) => {
        const png = await renderPluginShapesToDataUrl(it.shapes, 160);
        const compiled = it.blocks.length > 0 ? compileBlocksToCode(it.blocks) : '';
        return {
          ...it,
          code: compiled,
          useCustomCode: false,
          imageDataUrl: png || it.imageDataUrl || renderFallbackVectorSvg(it.shapes),
        };
      })
    );
    return {
      id: pluginId,
      title: pluginTitle.trim() || 'My Custom Plugin',
      description: pluginDescription.trim() || 'Custom item plugin',
      authorName: avatar.name || 'Creator',
      authorId: getMyCreatorId(),
      items: hydratedItems,
      installCount: initialPlugin?.installCount || 1,
      likesCount: initialPlugin?.likesCount || 0,
      createdAt: initialPlugin?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      isAiGenerated: Boolean(aiPrompt.trim()),
    };
  };

  const handleSaveLocal = async () => {
    setIsSaving(true);
    setErrorMessage(null);
    try {
      const payload = await buildFinalPluginPayload();
      saveLocalPlugin(payload);
      sounds.playVictory();
      setStatusMessage(`Saved "${payload.title}" to Your Plugins and enabled it in Level Editor.`);
      onSaved?.(payload, false);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Could not save plugin.');
    } finally {
      setIsSaving(false);
    }
  };

  const handlePublish = async () => {
    setIsPublishing(true);
    setErrorMessage(null);
    try {
      const payload = await buildFinalPluginPayload();
      const published = await publishCommunityPlugin(payload);
      sounds.playVictory();
      setStatusMessage(`Published "${published.title}" to Community Plugins.`);
      onSaved?.(published, true);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Could not publish plugin.');
    } finally {
      setIsPublishing(false);
    }
  };

  const getCategoryForType = (t: PluginWordBlockType): BlockCategoryId => {
    return BLOCK_CATALOG.find((c) => c.type === t)?.category || 'motion';
  };

  const renderScratchBlockNode = (b: PluginWordBlock): React.ReactNode => {
    const catId = getCategoryForType(b.type);
    const catMeta = BLOCK_CATEGORIES.find((c) => c.id === catId) || BLOCK_CATEGORIES[0];
    const isEvent = EVENT_TYPES.has(b.type);
    const isContainer = CONTAINER_TYPES.has(b.type);
    const selectedCondMeta = CONDITION_OPTIONS.find(
      (c) => c.value === (b.condition || 'touching_player')
    );
    const labelText = BLOCK_CATALOG.find((c) => c.type === b.type)?.label || b.type;

    const patchThis = (patch: Partial<PluginWordBlock>) => {
      handleBlocksChange(
        updateBlockTree(activeItem.blocks, b.id, (curr) => ({ ...curr, ...patch }))
      );
    };

    const renderInlineFields = () => (
      <div className="flex flex-wrap items-center gap-1.5 text-xs font-extrabold">
        <span className="drop-shadow-xs">{labelText.split('<')[0].trim()}</span>

        {(b.type === 'if_then' || b.type === 'if_then_else' || b.type === 'repeat_until') && (
          <>
            <select
              value={b.condition || 'touching_player'}
              onChange={(e) => patchThis({ condition: e.target.value as PluginConditionType })}
              className="px-2 py-0.5 rounded-full bg-white/85 dark:bg-slate-900/80 border border-white/90 dark:border-white/25 text-[11px] font-bold text-slate-900 dark:text-white focus:outline-none"
            >
              {CONDITION_OPTIONS.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
            {selectedCondMeta?.hasValue && (
              <input
                type="number"
                value={b.conditionValue ?? 120}
                onChange={(e) => patchThis({ conditionValue: Number(e.target.value) })}
                className="w-14 px-2 py-0.5 rounded-full bg-white/90 dark:bg-slate-900/80 border border-white/90 dark:border-white/25 text-[11px] font-black text-slate-900 dark:text-white text-center tabular-nums"
              />
            )}
            {b.type === 'if_then' || b.type === 'if_then_else' ? (
              <span className="font-extrabold">then</span>
            ) : null}
          </>
        )}

        {b.type === 'repeat_times' && (
          <input
            type="number"
            min={1}
            max={500}
            value={b.count ?? 5}
            onChange={(e) => patchThis({ count: Number(e.target.value) })}
            className="w-14 px-2 py-0.5 rounded-full bg-white/90 dark:bg-slate-900/80 border border-white/90 dark:border-white/25 text-[11px] font-black text-slate-900 dark:text-white text-center tabular-nums"
          />
        )}

        {(b.type === 'wait_sec' || b.type === 'grant_shield') && (
          <input
            type="number"
            step={0.1}
            min={0.05}
            max={30}
            value={b.seconds ?? (b.type === 'wait_sec' ? 0.5 : 4)}
            onChange={(e) => patchThis({ seconds: Number(e.target.value) })}
            className="w-14 px-2 py-0.5 rounded-full bg-white/90 dark:bg-slate-900/80 border border-white/90 dark:border-white/25 text-[11px] font-black text-slate-900 dark:text-white text-center tabular-nums"
          />
        )}

        {b.type === 'move_item' && (
          <div className="flex items-center gap-1">
            <span className="text-[10px]">dx</span>
            <input
              type="number"
              value={b.dx ?? 2}
              onChange={(e) => patchThis({ dx: Number(e.target.value) })}
              className="w-12 px-1.5 py-0.5 rounded-full bg-white/90 dark:bg-slate-900/80 text-slate-900 dark:text-white text-[11px] text-center tabular-nums"
            />
            <span className="text-[10px]">dy</span>
            <input
              type="number"
              value={b.dy ?? 0}
              onChange={(e) => patchThis({ dy: Number(e.target.value) })}
              className="w-12 px-1.5 py-0.5 rounded-full bg-white/90 dark:bg-slate-900/80 text-slate-900 dark:text-white text-[11px] text-center tabular-nums"
            />
          </div>
        )}

        {b.type === 'oscillate_item' && (
          <div className="flex flex-wrap items-center gap-1">
            <select
              value={b.axis || 'vertical'}
              onChange={(e) => patchThis({ axis: e.target.value as 'horizontal' | 'vertical' })}
              className="px-2 py-0.5 rounded-full bg-white/90 dark:bg-slate-900/80 text-slate-900 dark:text-white text-[11px] font-bold"
            >
              <option value="vertical">vertical</option>
              <option value="horizontal">horizontal</option>
            </select>
            <input
              type="number"
              value={b.range ?? 40}
              onChange={(e) => patchThis({ range: Number(e.target.value) })}
              className="w-12 px-1.5 py-0.5 rounded-full bg-white/90 dark:bg-slate-900/80 text-slate-900 dark:text-white text-[11px] text-center tabular-nums"
              title="Range px"
            />
            <input
              type="number"
              step={0.5}
              value={b.speed ?? 2}
              onChange={(e) => patchThis({ speed: Number(e.target.value) })}
              className="w-11 px-1.5 py-0.5 rounded-full bg-white/90 dark:bg-slate-900/80 text-slate-900 dark:text-white text-[11px] text-center tabular-nums"
              title="Speed"
            />
          </div>
        )}

        {b.type === 'chase_player' && (
          <input
            type="number"
            step={0.5}
            value={b.speed ?? 2}
            onChange={(e) => patchThis({ speed: Number(e.target.value) })}
            className="w-14 px-2 py-0.5 rounded-full bg-white/90 dark:bg-slate-900/80 text-slate-900 dark:text-white text-[11px] text-center tabular-nums"
          />
        )}

        {b.type === 'launch_player' && (
          <div className="flex items-center gap-1">
            <span className="text-[10px]">vx</span>
            <input
              type="number"
              value={b.vx ?? 0}
              onChange={(e) => patchThis({ vx: Number(e.target.value) })}
              className="w-12 px-1.5 py-0.5 rounded-full bg-white/90 dark:bg-slate-900/80 text-slate-900 dark:text-white text-[11px] text-center tabular-nums"
            />
            <span className="text-[10px]">vy</span>
            <input
              type="number"
              value={b.vy ?? -14}
              onChange={(e) => patchThis({ vy: Number(e.target.value) })}
              className="w-12 px-1.5 py-0.5 rounded-full bg-white/90 dark:bg-slate-900/80 text-slate-900 dark:text-white text-[11px] text-center tabular-nums"
            />
          </div>
        )}

        {(b.type === 'give_coin' || b.type === 'set_var' || b.type === 'change_var') && (
          <input
            type="number"
            value={b.amount ?? 1}
            onChange={(e) => patchThis({ amount: Number(e.target.value) })}
            className="w-14 px-2 py-0.5 rounded-full bg-white/90 dark:bg-slate-900/80 text-slate-900 dark:text-white text-[11px] text-center tabular-nums"
          />
        )}

        {(b.type === 'set_gravity' || b.type === 'set_speed') && (
          <input
            type="number"
            step={0.1}
            value={b.scale ?? 1}
            onChange={(e) => patchThis({ scale: Number(e.target.value) })}
            className="w-14 px-2 py-0.5 rounded-full bg-white/90 dark:bg-slate-900/80 text-slate-900 dark:text-white text-[11px] text-center tabular-nums"
          />
        )}

        {b.type === 'spawn_particles' && (
          <div className="flex items-center gap-1">
            <input
              type="color"
              value={b.color || '#38bdf8'}
              onChange={(e) => patchThis({ color: e.target.value })}
              className="w-6 h-6 rounded-full cursor-pointer border-0 bg-transparent"
            />
            <input
              type="number"
              min={1}
              max={40}
              value={b.amount ?? 12}
              onChange={(e) => patchThis({ amount: Number(e.target.value) })}
              className="w-12 px-1.5 py-0.5 rounded-full bg-white/90 dark:bg-slate-900/80 text-slate-900 dark:text-white text-[11px] text-center tabular-nums"
            />
          </div>
        )}

        {b.type === 'play_sound' && (
          <select
            value={b.soundName || 'coin'}
            onChange={(e) => patchThis({ soundName: e.target.value as any })}
            className="px-2 py-0.5 rounded-full bg-white/90 dark:bg-slate-900/80 text-slate-900 dark:text-white text-[11px] font-bold"
          >
            <option value="spring">spring</option>
            <option value="coin">coin</option>
            <option value="jump">jump</option>
            <option value="checkpoint">checkpoint</option>
            <option value="victory">victory</option>
          </select>
        )}

        {b.type === 'show_message' && (
          <input
            type="text"
            value={b.text || ''}
            onChange={(e) => patchThis({ text: e.target.value })}
            placeholder="Message..."
            className="w-32 px-2.5 py-0.5 rounded-full bg-white/90 dark:bg-slate-900/80 text-slate-900 dark:text-white text-[11px] font-bold"
          />
        )}
      </div>
    );

    const renderBlockControls = () => (
      <div className="flex items-center gap-1 shrink-0">
        {isContainer && (
          <button
            type="button"
            onClick={() =>
              setInsertTarget({ parentId: b.id, branch: 'children', label: labelText })
            }
            className={`px-2 py-0.5 rounded-full text-[10px] font-black transition cursor-pointer ${
              insertTarget.parentId === b.id && insertTarget.branch === 'children'
                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950'
                : 'bg-white/75 dark:bg-slate-900/55 text-slate-900 dark:text-white'
            }`}
          >
            + Snap Inside
          </button>
        )}
        <button
          type="button"
          onClick={() => handleBlocksChange(moveBlockInTree(activeItem.blocks, b.id, -1))}
          className="p-1 rounded-full bg-white/70 dark:bg-slate-900/50 text-slate-900 dark:text-white hover:bg-white cursor-pointer"
          title="Move up"
        >
          <ChevronUp className="w-3 h-3" />
        </button>
        <button
          type="button"
          onClick={() => handleBlocksChange(moveBlockInTree(activeItem.blocks, b.id, 1))}
          className="p-1 rounded-full bg-white/70 dark:bg-slate-900/50 text-slate-900 dark:text-white hover:bg-white cursor-pointer"
          title="Move down"
        >
          <ChevronDown className="w-3 h-3" />
        </button>
        <button
          type="button"
          onClick={() => {
            sounds.playErase();
            handleBlocksChange(updateBlockTree(activeItem.blocks, b.id, () => null));
            if (insertTarget.parentId === b.id) {
              setInsertTarget({ parentId: null, branch: 'children', label: 'Workspace' });
            }
          }}
          className="p-1 rounded-full bg-rose-600/80 hover:bg-rose-500 text-white cursor-pointer"
          title="Delete block"
        >
          <Trash2 className="w-3 h-3" />
        </button>
      </div>
    );

    if (isContainer) {
      return (
        <div
          key={b.id}
          className={`backdrop-blur-xl border shadow-md overflow-hidden ${catMeta.blockClass} ${
            isEvent ? 'rounded-t-3xl rounded-b-xl' : 'rounded-xl'
          }`}
        >
          <div className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
            {renderInlineFields()}
            {renderBlockControls()}
          </div>

          {/* C-Block Mouth / Event Body Drop Zone */}
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (draggedNewBlockType) {
                insertBlockAt(draggedNewBlockType, b.id, 'children');
                setDraggedNewBlockType(null);
              }
            }}
            className="ml-3 pl-2.5 pr-2 py-2 bg-white/30 dark:bg-slate-950/35 backdrop-blur-md rounded-tl-xl border-t border-l border-white/60 dark:border-white/20 space-y-1.5"
          >
            {(b.children || []).length === 0 ? (
              <div className="py-2 px-3 rounded-lg border border-dashed border-white/75 dark:border-white/25 text-[11px] font-semibold opacity-80">
                Drag a word block here or tap + Snap Inside
              </div>
            ) : (
              (b.children || []).map((child) => renderScratchBlockNode(child))
            )}
          </div>

          {b.type === 'if_then_else' && (
            <>
              <div className="px-3.5 py-1.5 flex items-center justify-between text-xs font-black">
                <span>else</span>
                <button
                  type="button"
                  onClick={() =>
                    setInsertTarget({
                      parentId: b.id,
                      branch: 'elseChildren',
                      label: 'else branch',
                    })
                  }
                  className={`px-2 py-0.5 rounded-full text-[10px] font-black cursor-pointer ${
                    insertTarget.parentId === b.id && insertTarget.branch === 'elseChildren'
                      ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950'
                      : 'bg-white/75 dark:bg-slate-900/55 text-slate-900 dark:text-white'
                  }`}
                >
                  + Snap Inside Else
                </button>
              </div>
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (draggedNewBlockType) {
                    insertBlockAt(draggedNewBlockType, b.id, 'elseChildren');
                    setDraggedNewBlockType(null);
                  }
                }}
                className="ml-3 pl-2.5 pr-2 py-2 bg-white/30 dark:bg-slate-950/35 backdrop-blur-md rounded-tl-xl border-t border-l border-white/60 dark:border-white/20 space-y-1.5"
              >
                {(b.elseChildren || []).length === 0 ? (
                  <div className="py-2 px-3 rounded-lg border border-dashed border-white/75 dark:border-white/25 text-[11px] font-semibold opacity-80">
                    Drag an else block here
                  </div>
                ) : (
                  (b.elseChildren || []).map((child) => renderScratchBlockNode(child))
                )}
              </div>
            </>
          )}

          {!isEvent && <div className="h-2.5 w-full" />}
        </div>
      );
    }

    return (
      <div
        key={b.id}
        className={`px-3.5 py-2 rounded-xl backdrop-blur-xl border shadow-sm flex flex-wrap items-center justify-between gap-2 ${catMeta.blockClass}`}
      >
        {renderInlineFields()}
        {renderBlockControls()}
      </div>
    );
  };

  const visibleCatalogBlocks = BLOCK_CATALOG.filter((b) => b.category === selectedCategory);
  const activeCatMeta =
    BLOCK_CATEGORIES.find((c) => c.id === selectedCategory) || BLOCK_CATEGORIES[0];

  return (
    <div className="space-y-3">
      {/* Top Frosted Glass Studio Bar */}
      <div className="p-3.5 rounded-3xl backdrop-blur-2xl bg-white/55 dark:bg-white/[0.08] border border-white/85 dark:border-white/20 shadow-lg flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1 min-w-0">
          <input
            type="text"
            value={pluginTitle}
            onChange={(e) => setPluginTitle(e.target.value)}
            placeholder="Plugin title..."
            className="sm:w-52 px-3.5 py-2 rounded-2xl backdrop-blur-xl bg-white/75 dark:bg-slate-900/55 border border-white/90 dark:border-white/20 text-xs font-black text-slate-900 dark:text-white focus:outline-none"
          />
          <form onSubmit={handleGenerateWithAi} className="flex items-center gap-2 flex-1 min-w-0">
            <div className="relative flex-1 min-w-0">
              <Sparkles className="w-3.5 h-3.5 text-violet-600 dark:text-violet-300 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                placeholder="Game.ai: describe an item & word blocks..."
                className="w-full pl-8 pr-3 py-2 rounded-2xl backdrop-blur-xl bg-violet-500/10 dark:bg-violet-500/15 border border-violet-400/40 text-xs text-slate-900 dark:text-white placeholder-slate-500 dark:placeholder-slate-300 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={aiGenerating || !aiPrompt.trim()}
              className="px-3.5 py-2 rounded-2xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-black flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {aiGenerating ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
              <span>{aiGenerating ? 'Building...' : 'Game.ai'}</span>
            </button>
          </form>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={isSaving}
            onClick={handleSaveLocal}
            className="px-3.5 py-2 rounded-2xl backdrop-blur-xl bg-white/80 hover:bg-white dark:bg-white/15 dark:hover:bg-white/25 border border-white/90 dark:border-white/25 text-slate-900 dark:text-white font-black text-xs flex items-center gap-1.5 shadow-sm transition cursor-pointer disabled:opacity-50"
          >
            {isSaving ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Save className="w-3.5 h-3.5 text-sky-600 dark:text-sky-300" />
            )}
            <span>Save</span>
          </button>
          <button
            type="button"
            disabled={isPublishing}
            onClick={handlePublish}
            className="px-4 py-2 rounded-2xl bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-500 hover:to-indigo-500 text-white font-black text-xs flex items-center gap-1.5 shadow-md transition cursor-pointer disabled:opacity-50"
          >
            {isPublishing ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <CheckCircle2 className="w-3.5 h-3.5" />
            )}
            <span>Publish</span>
          </button>
        </div>
      </div>

      {errorMessage && (
        <div className="p-3 rounded-2xl backdrop-blur-xl bg-rose-500/15 border border-rose-400/50 text-rose-900 dark:text-rose-200 text-xs font-bold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {statusMessage && (
        <div className="p-3 rounded-2xl backdrop-blur-xl bg-emerald-500/15 border border-emerald-400/50 text-emerald-950 dark:text-emerald-200 text-xs font-bold">
          {statusMessage}
        </div>
      )}

      {/* Main Scratch-Inspired Blurred Glass IDE Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-stretch">
        {/* LEFT + CENTER IDE PANE: Blocks Tab OR Design Studio Tab */}
        <div
          className={`${
            stageExpanded ? 'lg:col-span-5' : 'lg:col-span-8'
          } rounded-3xl backdrop-blur-2xl bg-white/55 dark:bg-white/[0.08] border border-white/85 dark:border-white/20 shadow-xl overflow-hidden flex flex-col min-h-[580px]`}
        >
          {/* Top Folder Tabs: Blocks | Design */}
          <div className="flex items-center justify-between px-3 pt-2.5 border-b border-white/70 dark:border-white/15 bg-white/35 dark:bg-white/[0.04]">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  sounds.playClick();
                  setStudioTab('blocks');
                }}
                className={`px-4 py-2 rounded-t-2xl text-xs font-black flex items-center gap-1.5 border-t border-x transition cursor-pointer ${
                  studioTab === 'blocks'
                    ? 'bg-white/80 dark:bg-slate-900/75 border-white dark:border-white/25 text-sky-700 dark:text-sky-300 shadow-sm'
                    : 'border-transparent text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                <Blocks className="w-3.5 h-3.5" />
                <span>Word Blocks</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  sounds.playClick();
                  setStudioTab('design');
                }}
                className={`px-4 py-2 rounded-t-2xl text-xs font-black flex items-center gap-1.5 border-t border-x transition cursor-pointer ${
                  studioTab === 'design'
                    ? 'bg-white/80 dark:bg-slate-900/75 border-white dark:border-white/25 text-sky-700 dark:text-sky-300 shadow-sm'
                    : 'border-transparent text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Design Studio</span>
              </button>
            </div>

            {studioTab === 'blocks' && (
              <button
                type="button"
                onClick={() =>
                  setInsertTarget({ parentId: null, branch: 'children', label: 'Workspace' })
                }
                className="mb-1.5 px-2.5 py-1 rounded-xl backdrop-blur-md bg-white/75 dark:bg-white/10 border border-white/85 dark:border-white/20 text-[11px] font-bold text-slate-800 dark:text-white cursor-pointer"
              >
                Target: {insertTarget.label}
              </button>
            )}
          </div>

          {studioTab === 'blocks' ? (
            <div className="flex-1 flex flex-col sm:flex-row min-h-0">
              {/* 1. Far-Left Category Rail */}
              <aside className="sm:w-[74px] shrink-0 border-b sm:border-b-0 sm:border-r border-white/70 dark:border-white/15 bg-white/35 dark:bg-slate-950/30 p-1.5 flex sm:flex-col gap-1 overflow-x-auto sm:overflow-y-auto">
                {BLOCK_CATEGORIES.map((cat) => {
                  const active = selectedCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        sounds.playClick();
                        setSelectedCategory(cat.id);
                      }}
                      className={`px-2 py-2 rounded-2xl flex sm:flex-col items-center justify-center gap-1.5 text-[10px] font-bold transition cursor-pointer shrink-0 ${
                        active
                          ? 'backdrop-blur-xl bg-white/85 dark:bg-white/15 shadow-sm text-slate-950 dark:text-white'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-white/50 dark:hover:bg-white/10'
                      }`}
                    >
                      <span
                        className="w-5 h-5 rounded-full border border-white/80 shadow-xs shrink-0"
                        style={{ backgroundColor: cat.dotColor }}
                      />
                      <span className="leading-tight whitespace-nowrap">{cat.label}</span>
                    </button>
                  );
                })}
              </aside>

              {/* 2. Draggable / Clickable Custom Word-Block Palette */}
              <div className="sm:w-[225px] shrink-0 border-b sm:border-b-0 sm:border-r border-white/70 dark:border-white/15 bg-white/25 dark:bg-slate-950/20 p-2.5 flex flex-col gap-2 overflow-y-auto max-h-56 sm:max-h-none">
                <div className="text-[11px] font-black text-slate-800 dark:text-white px-1">
                  {activeCatMeta.label} Blocks
                </div>
                <div className="space-y-2">
                  {visibleCatalogBlocks.map((b) => {
                    const isHat = EVENT_TYPES.has(b.type);
                    return (
                      <button
                        key={b.type}
                        type="button"
                        draggable
                        onDragStart={() => setDraggedNewBlockType(b.type)}
                        onDragEnd={() => setDraggedNewBlockType(null)}
                        onClick={() => insertBlockAt(b.type)}
                        className={`w-full text-left px-3 py-2 text-xs font-extrabold border shadow-sm cursor-grab active:cursor-grabbing transition hover:brightness-105 ${
                          activeCatMeta.blockClass
                        } ${isHat ? 'rounded-t-2xl rounded-b-lg' : 'rounded-xl'}`}
                      >
                        {b.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 3. Central Dot-Grid Word-Block Script Workspace */}
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  if (draggedNewBlockType) {
                    insertBlockAt(draggedNewBlockType, null, 'children');
                    setDraggedNewBlockType(null);
                  }
                }}
                className="relative flex-1 min-h-[340px] p-4 overflow-y-auto bg-white/30 dark:bg-slate-950/35"
                style={{
                  backgroundImage:
                    'radial-gradient(rgba(148,163,184,0.38) 1.1px, transparent 1.1px)',
                  backgroundSize: '20px 20px',
                }}
              >
                {/* Top-Right Subtle Watermark Preview of Active Item (like Scratch corner sprite) */}
                {activeItem?.imageDataUrl && (
                  <img
                    src={activeItem.imageDataUrl}
                    alt={activeItem.name}
                    className="w-11 h-11 object-contain opacity-45 pointer-events-none select-none absolute top-3 right-3"
                  />
                )}

                <div
                  className="space-y-3 origin-top-left pb-14"
                  style={{
                    transform: `scale(${workspaceZoom})`,
                    width: `${100 / workspaceZoom}%`,
                  }}
                >
                  {activeItem.blocks.length === 0 ? (
                    <div className="max-w-sm mx-auto mt-10 p-6 rounded-3xl backdrop-blur-xl bg-white/60 dark:bg-white/[0.08] border border-white/85 dark:border-white/20 text-center space-y-2 shadow-sm">
                      <div className="text-sm font-black text-slate-900 dark:text-white">
                        Empty Script Workspace
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300">
                        Drag or click word blocks from the left palette to build your own custom behavior from scratch, then press the Green Flag to test it live.
                      </p>
                    </div>
                  ) : (
                    activeItem.blocks.map((blk) => renderScratchBlockNode(blk))
                  )}
                </div>

                {/* Bottom-Right Workspace Zoom Controls (+ / - / =) */}
                <div className="fixed lg:sticky bottom-3 float-right flex flex-col gap-1.5 z-10">
                  <button
                    type="button"
                    onClick={() => setWorkspaceZoom((z) => Math.min(1.25, Number((z + 0.1).toFixed(2))))}
                    className="w-8 h-8 rounded-full backdrop-blur-xl bg-white/80 hover:bg-white dark:bg-slate-900/75 dark:hover:bg-slate-800 border border-white/90 dark:border-white/20 shadow flex items-center justify-center text-slate-800 dark:text-white cursor-pointer"
                    title="Zoom in blocks"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setWorkspaceZoom((z) => Math.max(0.75, Number((z - 0.1).toFixed(2))))}
                    className="w-8 h-8 rounded-full backdrop-blur-xl bg-white/80 hover:bg-white dark:bg-slate-900/75 dark:hover:bg-slate-800 border border-white/90 dark:border-white/20 shadow flex items-center justify-center text-slate-800 dark:text-white cursor-pointer"
                    title="Zoom out blocks"
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setWorkspaceZoom(1)}
                    className="w-8 h-8 rounded-full backdrop-blur-xl bg-white/80 hover:bg-white dark:bg-slate-900/75 dark:hover:bg-slate-800 border border-white/90 dark:border-white/20 shadow flex items-center justify-center text-slate-800 dark:text-white cursor-pointer"
                    title="Reset zoom"
                  >
                    <Equal className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ) : (
            /* DESIGN STUDIO TAB: Drag Circles, Shapes, and Custom Icons */
            <div className="flex-1 p-4 grid grid-cols-1 md:grid-cols-12 gap-4 items-start overflow-y-auto">
              <div className="md:col-span-6 space-y-3">
                <div
                  ref={designCanvasRef}
                  onPointerMove={handleCanvasPointerMove}
                  onPointerUp={() => setDraggingShapeId(null)}
                  onPointerLeave={() => setDraggingShapeId(null)}
                  className="relative w-full aspect-square max-w-[300px] mx-auto rounded-3xl backdrop-blur-xl bg-slate-900/15 dark:bg-slate-950/60 border-2 border-white/80 dark:border-white/25 overflow-hidden touch-none select-none shadow-inner"
                  style={{
                    backgroundImage:
                      'radial-gradient(rgba(255,255,255,0.28) 1px, transparent 1px)',
                    backgroundSize: '20px 20px',
                  }}
                >
                  {activeItem.shapes.map((s) => {
                    const isSel = s.id === selectedShapeId;
                    return (
                      <div
                        key={s.id}
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          setSelectedShapeId(s.id);
                          setDraggingShapeId(s.id);
                        }}
                        style={{
                          left: `${s.x}%`,
                          top: `${s.y}%`,
                          width: `${s.kind === 'rect' || s.kind === 'image' ? s.width : s.radius * 2}%`,
                          height: `${s.kind === 'rect' || s.kind === 'image' ? s.height : s.radius * 2}%`,
                          transform: `translate(-50%, -50%) rotate(${s.rotation || 0}deg)`,
                          opacity: s.opacity ?? 1,
                        }}
                        className={`absolute cursor-grab active:cursor-grabbing flex items-center justify-center ${
                          isSel ? 'ring-2 ring-sky-400 ring-offset-1 rounded-full' : ''
                        }`}
                      >
                        {s.kind === 'image' && s.imageDataUrl ? (
                          <img
                            src={s.imageDataUrl}
                            alt={s.label || 'Custom icon'}
                            className="w-full h-full object-contain pointer-events-none"
                          />
                        ) : (
                          <svg
                            viewBox="0 0 100 100"
                            className="w-full h-full pointer-events-none overflow-visible"
                          >
                            {s.kind === 'circle' && (
                              <circle
                                cx="50"
                                cy="50"
                                r="46"
                                fill={s.color}
                                stroke={s.strokeColor || 'none'}
                                strokeWidth={(s.strokeWidth || 0) * 2}
                              />
                            )}
                            {s.kind === 'ring' && (
                              <circle
                                cx="50"
                                cy="50"
                                r="42"
                                fill="none"
                                stroke={s.color}
                                strokeWidth={(s.strokeWidth || 6) * 2.2}
                              />
                            )}
                            {s.kind === 'rect' && (
                              <rect
                                x="6"
                                y="6"
                                width="88"
                                height="88"
                                rx="18"
                                fill={s.color}
                                stroke={s.strokeColor || 'none'}
                                strokeWidth={(s.strokeWidth || 0) * 2}
                              />
                            )}
                            {s.kind === 'triangle' && (
                              <polygon
                                points="50,6 92,88 8,88"
                                fill={s.color}
                                stroke={s.strokeColor || 'none'}
                                strokeWidth={(s.strokeWidth || 0) * 2}
                              />
                            )}
                            {s.kind === 'star' && (
                              <polygon
                                points="50,5 61,36 95,36 68,57 78,90 50,70 22,90 32,57 5,36 39,36"
                                fill={s.color}
                                stroke={s.strokeColor || 'none'}
                                strokeWidth={(s.strokeWidth || 0) * 2}
                              />
                            )}
                          </svg>
                        )}
                      </div>
                    );
                  })}
                </div>

                <input
                  ref={iconUploadRef}
                  type="file"
                  accept="image/*"
                  onChange={handleUploadCustomIcon}
                  className="hidden"
                />
                <div className="flex flex-wrap items-center justify-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleAddShape('circle')}
                    className="px-2.5 py-1.5 rounded-xl backdrop-blur-md bg-white/75 hover:bg-white dark:bg-white/10 dark:hover:bg-white/20 border border-white/85 dark:border-white/20 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Circle className="w-3.5 h-3.5 text-sky-500" />
                    <span>Circle</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddShape('ring')}
                    className="px-2.5 py-1.5 rounded-xl backdrop-blur-md bg-white/75 hover:bg-white dark:bg-white/10 dark:hover:bg-white/20 border border-white/85 dark:border-white/20 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Disc className="w-3.5 h-3.5 text-amber-500" />
                    <span>Ring</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddShape('rect')}
                    className="px-2.5 py-1.5 rounded-xl backdrop-blur-md bg-white/75 hover:bg-white dark:bg-white/10 dark:hover:bg-white/20 border border-white/85 dark:border-white/20 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Square className="w-3.5 h-3.5 text-indigo-500" />
                    <span>Square</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddShape('triangle')}
                    className="px-2.5 py-1.5 rounded-xl backdrop-blur-md bg-white/75 hover:bg-white dark:bg-white/10 dark:hover:bg-white/20 border border-white/85 dark:border-white/20 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Triangle className="w-3.5 h-3.5 text-rose-500" />
                    <span>Triangle</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddShape('star')}
                    className="px-2.5 py-1.5 rounded-xl backdrop-blur-md bg-white/75 hover:bg-white dark:bg-white/10 dark:hover:bg-white/20 border border-white/85 dark:border-white/20 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Star className="w-3.5 h-3.5 text-yellow-500" />
                    <span>Star</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => iconUploadRef.current?.click()}
                    className="px-2.5 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-black flex items-center gap-1 cursor-pointer shadow-sm"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Your Icon</span>
                  </button>
                </div>
              </div>

              {/* Selected Shape Properties */}
              <div className="md:col-span-6 space-y-3">
                <div className="p-4 rounded-2xl backdrop-blur-xl bg-white/60 dark:bg-white/[0.06] border border-white/85 dark:border-white/15 space-y-3 text-xs">
                  <div className="font-black text-slate-900 dark:text-white">
                    Shape &amp; Icon Layers ({activeItem.shapes.length})
                  </div>
                  {selectedShape ? (
                    <>
                      <div className="flex items-center justify-between">
                        <span className="font-bold capitalize">
                          Selected: {selectedShape.kind}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              const clone: PluginCanvasShape = {
                                ...selectedShape,
                                id: `shp_${Date.now()}_dup`,
                                x: Math.min(90, selectedShape.x + 8),
                                y: Math.min(90, selectedShape.y + 8),
                              };
                              updateActiveItem((it) => ({
                                ...it,
                                shapes: [...it.shapes, clone],
                              }));
                              setSelectedShapeId(clone.id);
                            }}
                            className="p-1.5 rounded-lg bg-white/75 dark:bg-white/10 cursor-pointer"
                            title="Duplicate shape"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              updateActiveItem((it) => ({
                                ...it,
                                shapes: it.shapes.filter((s) => s.id !== selectedShape.id),
                              }));
                              setSelectedShapeId(null);
                            }}
                            className="p-1.5 rounded-lg bg-rose-500/15 text-rose-700 dark:text-rose-300 cursor-pointer"
                            title="Remove shape"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <label className="space-y-1">
                          <span className="text-[11px] font-bold">Size</span>
                          <input
                            type="range"
                            min={6}
                            max={48}
                            value={
                              selectedShape.kind === 'rect' || selectedShape.kind === 'image'
                                ? Math.round(selectedShape.width / 2)
                                : selectedShape.radius
                            }
                            onChange={(e) => {
                              const val = Number(e.target.value);
                              updateSelectedShape({ radius: val, width: val * 2, height: val * 2 });
                            }}
                            className="w-full"
                          />
                        </label>
                        <label className="space-y-1">
                          <span className="text-[11px] font-bold">Opacity</span>
                          <input
                            type="range"
                            min={0.1}
                            max={1}
                            step={0.05}
                            value={selectedShape.opacity ?? 1}
                            onChange={(e) =>
                              updateSelectedShape({ opacity: Number(e.target.value) })
                            }
                            className="w-full"
                          />
                        </label>
                      </div>

                      {selectedShape.kind !== 'image' && (
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                          <label className="flex items-center gap-1.5 text-[11px] font-bold">
                            <span>Fill</span>
                            <input
                              type="color"
                              value={selectedShape.color}
                              onChange={(e) => updateSelectedShape({ color: e.target.value })}
                              className="w-7 h-7 rounded cursor-pointer border-0 bg-transparent"
                            />
                          </label>
                          <label className="flex items-center gap-1.5 text-[11px] font-bold">
                            <span>Outline</span>
                            <input
                              type="color"
                              value={selectedShape.strokeColor || '#ffffff'}
                              onChange={(e) =>
                                updateSelectedShape({ strokeColor: e.target.value })
                              }
                              className="w-7 h-7 rounded cursor-pointer border-0 bg-transparent"
                            />
                          </label>
                          <label className="flex items-center gap-1.5 text-[11px] font-bold">
                            <span>Rotate</span>
                            <input
                              type="number"
                              value={selectedShape.rotation || 0}
                              onChange={(e) =>
                                updateSelectedShape({ rotation: Number(e.target.value) })
                              }
                              className="w-14 px-1.5 py-0.5 rounded-lg bg-white/80 dark:bg-slate-900/65 border border-white/80 dark:border-white/20 text-[11px]"
                            />
                          </label>
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="text-slate-600 dark:text-slate-300">
                      Click any shape on the canvas or add one below to edit its style.
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* RIGHT PANE: Live Preview Stage + Flag/Stop + Sprite Inspector + Items */}
        <div
          className={`${
            stageExpanded ? 'lg:col-span-7' : 'lg:col-span-4'
          } flex flex-col gap-3`}
        >
          {/* Live Stage Controls Bar (Green Flag + Stop Octagon + Stage Size) */}
          <div className="rounded-3xl backdrop-blur-2xl bg-white/55 dark:bg-white/[0.08] border border-white/85 dark:border-white/20 shadow-xl overflow-hidden flex flex-col">
            <div className="px-3.5 py-2 border-b border-white/70 dark:border-white/15 flex items-center justify-between gap-2 bg-white/35 dark:bg-white/[0.04]">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleStartFlag}
                  className={`p-2 rounded-xl border transition cursor-pointer flex items-center gap-1.5 text-xs font-black ${
                    isStageRunning
                      ? 'bg-emerald-500 text-white border-emerald-400 shadow-md'
                      : 'backdrop-blur-md bg-white/75 hover:bg-emerald-500/20 dark:bg-white/10 dark:hover:bg-emerald-500/25 border-white/90 dark:border-white/20 text-emerald-600 dark:text-emerald-400'
                  }`}
                  title="Run live preview"
                  aria-label="Run live preview"
                >
                  <Flag className="w-4 h-4 fill-current" />
                  <span>{isStageRunning ? 'Running' : 'Run'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleStopStage}
                  className="p-2 rounded-xl backdrop-blur-md bg-white/75 hover:bg-rose-500/20 dark:bg-white/10 dark:hover:bg-rose-500/25 border border-white/90 dark:border-white/20 text-rose-600 dark:text-rose-400 transition cursor-pointer"
                  title="Stop & Reset Stage"
                  aria-label="Stop and reset stage"
                >
                  <Octagon className="w-4 h-4 fill-current" />
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setStageExpanded((prev) => !prev)}
                  className="p-2 rounded-xl backdrop-blur-md bg-white/75 hover:bg-white dark:bg-white/10 dark:hover:bg-white/20 border border-white/90 dark:border-white/20 text-slate-700 dark:text-slate-200 transition cursor-pointer"
                  title={stageExpanded ? 'Compact stage' : 'Expand stage'}
                >
                  {stageExpanded ? (
                    <Minimize2 className="w-3.5 h-3.5" />
                  ) : (
                    <Maximize2 className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>

            {/* Interactive Stage Viewport */}
            <div className="relative w-full aspect-[380/260] overflow-hidden">
              <canvas ref={stageCanvasRef} className="w-full h-full block" />

              {stageMessage && (
                <div className="absolute top-2.5 left-1/2 -translate-x-1/2 px-3.5 py-1.5 rounded-2xl backdrop-blur-xl bg-slate-950/75 border border-sky-400/50 text-white text-[11px] font-black shadow-lg pointer-events-none">
                  {stageMessage}
                </div>
              )}

              {(isStageRunning || stageStats.coins > 0 || stageStats.counter !== 0) && (
                <div className="absolute top-2.5 left-2.5 flex flex-wrap gap-1.5 pointer-events-none text-[10px] font-black">
                  <span className="px-2 py-1 rounded-xl backdrop-blur-md bg-white/75 dark:bg-slate-900/75 border border-white/80 dark:border-white/20 text-slate-900 dark:text-white tabular-nums">
                    Coins: {stageStats.coins}
                  </span>
                  <span className="px-2 py-1 rounded-xl backdrop-blur-md bg-white/75 dark:bg-slate-900/75 border border-white/80 dark:border-white/20 text-slate-900 dark:text-white tabular-nums">
                    Var: {stageStats.counter}
                  </span>
                  {stageStats.shieldSec > 0 && (
                    <span className="px-2 py-1 rounded-xl backdrop-blur-md bg-sky-500/80 text-white tabular-nums">
                      Shield: {stageStats.shieldSec}s
                    </span>
                  )}
                </div>
              )}

              {!isStageRunning && (
                <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 px-3 py-1 rounded-xl backdrop-blur-xl bg-white/75 dark:bg-slate-900/75 border border-white/80 dark:border-white/20 text-[10px] font-bold text-slate-800 dark:text-slate-200 pointer-events-none whitespace-nowrap">
                  Press the Green Flag to test your Word Blocks live
                </div>
              )}
            </div>

            {/* Interactive Touch/Click Stage Controls when running */}
            <div className="px-3 py-2 border-t border-white/70 dark:border-white/15 bg-white/35 dark:bg-white/[0.04] flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onPointerDown={() => {
                    stageKeysRef.current.left = true;
                  }}
                  onPointerUp={() => {
                    stageKeysRef.current.left = false;
                  }}
                  onPointerLeave={() => {
                    stageKeysRef.current.left = false;
                  }}
                  className="px-2.5 py-1.5 rounded-xl backdrop-blur-md bg-white/75 hover:bg-white dark:bg-white/10 dark:hover:bg-white/20 border border-white/85 dark:border-white/20 text-slate-800 dark:text-white cursor-pointer"
                  title="Move Left (Arrow Left / A)"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onPointerDown={() => {
                    stageKeysRef.current.right = true;
                  }}
                  onPointerUp={() => {
                    stageKeysRef.current.right = false;
                  }}
                  onPointerLeave={() => {
                    stageKeysRef.current.right = false;
                  }}
                  className="px-2.5 py-1.5 rounded-xl backdrop-blur-md bg-white/75 hover:bg-white dark:bg-white/10 dark:hover:bg-white/20 border border-white/85 dark:border-white/20 text-slate-800 dark:text-white cursor-pointer"
                  title="Move Right (Arrow Right / D)"
                >
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!isStageRunning) handleStartFlag();
                    stageKeysRef.current.jumpPressed = true;
                  }}
                  className="px-3 py-1.5 rounded-xl backdrop-blur-md bg-sky-600/90 hover:bg-sky-500 text-white text-[11px] font-black flex items-center gap-1 cursor-pointer"
                  title="Jump (Space / W / Up)"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                  <span>Jump</span>
                </button>
              </div>

              <button
                type="button"
                onClick={handleStopStage}
                className="px-2.5 py-1.5 rounded-xl backdrop-blur-md bg-white/75 hover:bg-white dark:bg-white/10 dark:hover:bg-white/20 border border-white/85 dark:border-white/20 text-[11px] font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1 cursor-pointer"
                title="Reset Stage"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset</span>
              </button>
            </div>
          </div>

          {/* Item Inspector Panel (matching Sprite properties + Items Shelf below Stage) */}
          <div className="p-3.5 rounded-3xl backdrop-blur-2xl bg-white/55 dark:bg-white/[0.08] border border-white/85 dark:border-white/20 shadow-xl space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                  Item Name
                </label>
                <input
                  type="text"
                  value={activeItem.name}
                  onChange={(e) =>
                    updateActiveItem((it) => ({ ...it, name: e.target.value }))
                  }
                  className="w-full px-2.5 py-1.5 rounded-xl backdrop-blur-md bg-white/75 dark:bg-slate-900/60 border border-white/90 dark:border-white/20 text-xs font-bold text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                  Base Behavior
                </label>
                <select
                  value={activeItem.baseBehavior}
                  onChange={(e) =>
                    updateActiveItem((it) => ({
                      ...it,
                      baseBehavior: e.target.value as PluginItemDefinition['baseBehavior'],
                    }))
                  }
                  className="w-full px-2.5 py-1.5 rounded-xl backdrop-blur-md bg-white/75 dark:bg-slate-900/60 border border-white/90 dark:border-white/20 text-xs font-bold text-slate-900 dark:text-white"
                >
                  <option value="decor">Scripted / Decor</option>
                  <option value="solid">Solid Platform</option>
                  <option value="spring">Spring Bounce</option>
                  <option value="hazard">Hazard</option>
                  <option value="coin">Collectible</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-slate-700 dark:text-slate-200">
              <div className="flex items-center gap-2 tabular-nums">
                <span>x: {stageCoords.x}</span>
                <span>y: {stageCoords.y}</span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setStagePreviewVisible((v) => !v)}
                  className={`p-1.5 rounded-xl border transition cursor-pointer ${
                    stagePreviewVisible
                      ? 'bg-sky-600 text-white border-sky-400'
                      : 'bg-white/70 dark:bg-white/10 border-white/80 dark:border-white/20 text-slate-600 dark:text-slate-300'
                  }`}
                  title={stagePreviewVisible ? 'Item Visible' : 'Item Hidden'}
                >
                  {stagePreviewVisible ? (
                    <Eye className="w-3.5 h-3.5" />
                  ) : (
                    <EyeOff className="w-3.5 h-3.5" />
                  )}
                </button>

                <label className="flex items-center gap-1">
                  <span>Size</span>
                  <input
                    type="number"
                    min={16}
                    max={128}
                    value={activeItem.defaultW || 44}
                    onChange={(e) => {
                      const val = Math.max(16, Math.min(128, Number(e.target.value) || 44));
                      updateActiveItem((it) => ({ ...it, defaultW: val, defaultH: val }));
                    }}
                    className="w-14 px-2 py-1 rounded-xl backdrop-blur-md bg-white/75 dark:bg-slate-900/60 border border-white/90 dark:border-white/20 text-xs font-bold text-center tabular-nums text-slate-900 dark:text-white"
                  />
                </label>
              </div>
            </div>

            {/* Items Shelf (like Sprite cards in screenshot) */}
            <div className="pt-2 border-t border-white/60 dark:border-white/15">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-black text-slate-800 dark:text-white">
                  Plugin Items ({items.length})
                </span>
                <button
                  type="button"
                  onClick={() => {
                    sounds.playClick();
                    const created = createEmptyItem(items.length + 1);
                    setItems([...items, created]);
                    setActiveItemIndex(items.length);
                    setSelectedShapeId(created.shapes[0]?.id || null);
                    setInsertTarget({ parentId: null, branch: 'children', label: 'Workspace' });
                  }}
                  className="px-2.5 py-1 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-black flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                  <span>New Item</span>
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {items.map((it, idx) => {
                  const selected = idx === activeItemIndex;
                  return (
                    <div
                      key={it.id}
                      onClick={() => {
                        setActiveItemIndex(idx);
                        setSelectedShapeId(it.shapes[0]?.id || null);
                        setInsertTarget({ parentId: null, branch: 'children', label: 'Workspace' });
                      }}
                      className={`relative p-2 rounded-2xl border transition cursor-pointer flex flex-col items-center gap-1.5 ${
                        selected
                          ? 'backdrop-blur-xl bg-sky-500/20 border-sky-400 shadow-sm'
                          : 'backdrop-blur-md bg-white/65 dark:bg-white/10 border-white/80 dark:border-white/20 hover:bg-white/85 dark:hover:bg-white/15'
                      }`}
                    >
                      {items.length > 1 && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            const next = items.filter((_, i) => i !== idx);
                            setItems(next);
                            setActiveItemIndex(Math.max(0, idx - 1));
                          }}
                          className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-rose-600 text-white flex items-center justify-center shadow cursor-pointer"
                          title="Delete item"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                      {it.imageDataUrl && (
                        <img
                          src={it.imageDataUrl}
                          alt={it.name}
                          className="w-9 h-9 object-contain"
                        />
                      )}
                      <span className="text-[10px] font-black text-slate-900 dark:text-white truncate max-w-full">
                        {it.name}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
