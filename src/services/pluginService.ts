import { useState, useEffect } from 'react';
import {
  collection,
  doc,
  getDocs,
  setDoc,
  updateDoc,
  increment,
  query,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { getMyCreatorId } from './mapStorage';
import {
  PublishedPlugin,
  PluginItemDefinition,
  PluginWordBlock,
  PluginConditionType,
  PluginCanvasShape,
} from '../types';

const ADVANCED_PLUGINS_KEY = 'cag_advanced_plugins_enabled';
const LOCAL_PLUGINS_KEY = 'cag_local_plugins_data';
const CACHED_COMMUNITY_PLUGINS_KEY = 'cag_cached_community_plugins';
const INSTALLED_PLUGINS_KEY = 'cag_installed_plugins_data';
const PLUGINS_CONFIG_KEY = 'cag_plugins_config';

const PLUGIN_CACHE_TTL_MS = 60_000;
let communityPluginCache: PublishedPlugin[] | null = null;
let communityPluginCacheTime = 0;
let communityPluginInFlight: Promise<PublishedPlugin[]> | null = null;
let lastPluginsCloudError: string | null = null;

function formatPluginCloudError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err || '');
  const code =
    err && typeof err === 'object' && 'code' in err ? String((err as { code?: string }).code) : '';
  if (
    code === 'resource-exhausted' ||
    raw.toLowerCase().includes('quota exceeded') ||
    raw.toLowerCase().includes('resource-exhausted')
  ) {
    return 'Cloud database daily read quota exceeded. Only locally saved and cached plugins can be shown until quota resets tomorrow or billing is upgraded.';
  }
  return 'Could not load cloud plugins right now. Showing locally saved and cached plugins.';
}

export function getLastPluginsCloudError(): string | null {
  return lastPluginsCloudError;
}

export function invalidatePluginsCloudCache(): void {
  communityPluginCache = null;
  communityPluginCacheTime = 0;
}

function getCachedCommunityPlugins(): PublishedPlugin[] {
  try {
    const raw = localStorage.getItem(CACHED_COMMUNITY_PLUGINS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveCachedCommunityPlugins(list: PublishedPlugin[]): void {
  try {
    localStorage.setItem(CACHED_COMMUNITY_PLUGINS_KEY, JSON.stringify(list.slice(0, 80)));
  } catch {}
}

interface StoredPluginConfig {
  [pluginId: string]: {
    added: boolean;
    enabled: boolean;
  };
}

export function isAdvancedPluginsEnabled(): boolean {
  try {
    return localStorage.getItem(ADVANCED_PLUGINS_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setAdvancedPluginsEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(ADVANCED_PLUGINS_KEY, enabled ? 'true' : 'false');
    window.dispatchEvent(new CustomEvent('cag_plugin_update'));
  } catch {}
}

export function useAdvancedPluginsEnabled(): boolean {
  const [enabled, setEnabled] = useState<boolean>(() => isAdvancedPluginsEnabled());

  useEffect(() => {
    const sync = () => setEnabled(isAdvancedPluginsEnabled());
    window.addEventListener('cag_plugin_update', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('cag_plugin_update', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  return enabled;
}

function getPluginConfigMap(): StoredPluginConfig {
  try {
    const raw = localStorage.getItem(PLUGINS_CONFIG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch {}
  return {};
}

function savePluginConfigMap(cfg: StoredPluginConfig): void {
  try {
    localStorage.setItem(PLUGINS_CONFIG_KEY, JSON.stringify(cfg));
    window.dispatchEvent(new CustomEvent('cag_plugin_update'));
  } catch {}
}

export function getYourPlugins(): PublishedPlugin[] {
  try {
    const raw = localStorage.getItem(LOCAL_PLUGINS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {}
  return [];
}

export function saveLocalPlugin(plugin: PublishedPlugin): void {
  const list = getYourPlugins();
  const idx = list.findIndex((p) => p.id === plugin.id);
  if (idx >= 0) {
    list[idx] = plugin;
  } else {
    list.unshift(plugin);
  }
  try {
    localStorage.setItem(LOCAL_PLUGINS_KEY, JSON.stringify(list));
  } catch {}
  installPlugin(plugin);
  window.dispatchEvent(new CustomEvent('cag_plugin_update'));
}

export function deleteLocalPlugin(pluginId: string): void {
  const next = getYourPlugins().filter((p) => p.id !== pluginId);
  try {
    localStorage.setItem(LOCAL_PLUGINS_KEY, JSON.stringify(next));
  } catch {}
  uninstallPlugin(pluginId);
  window.dispatchEvent(new CustomEvent('cag_plugin_update'));
}

export function getInstalledPlugins(): PublishedPlugin[] {
  try {
    const raw = localStorage.getItem(INSTALLED_PLUGINS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {}
  return [];
}

function saveInstalledPlugins(list: PublishedPlugin[]): void {
  try {
    localStorage.setItem(INSTALLED_PLUGINS_KEY, JSON.stringify(list));
    window.dispatchEvent(new CustomEvent('cag_plugin_update'));
  } catch {}
}

export function isPluginInstalled(pluginId: string): boolean {
  return getInstalledPlugins().some((p) => p.id === pluginId);
}

export function isPluginEnabled(pluginId: string): boolean {
  const cfg = getPluginConfigMap();
  return Boolean(cfg[pluginId]?.added && cfg[pluginId]?.enabled);
}

export function togglePluginEnabled(pluginId: string): void {
  const cfg = getPluginConfigMap();
  const prev = Boolean(cfg[pluginId]?.enabled);
  cfg[pluginId] = {
    added: true,
    enabled: !prev,
  };
  savePluginConfigMap(cfg);
}

export function installPlugin(plugin: PublishedPlugin): void {
  const installed = getInstalledPlugins();
  const idx = installed.findIndex((p) => p.id === plugin.id);
  if (idx >= 0) {
    installed[idx] = plugin;
  } else {
    installed.push(plugin);
  }
  saveInstalledPlugins(installed);

  const cfg = getPluginConfigMap();
  cfg[plugin.id] = {
    added: true,
    enabled: true,
  };
  savePluginConfigMap(cfg);

  if (plugin.id && !plugin.id.startsWith('local_')) {
    updateDoc(doc(db, 'plugins', plugin.id), {
      installCount: increment(1),
    }).catch(() => {});
  }
}

export function uninstallPlugin(pluginId: string): void {
  const next = getInstalledPlugins().filter((p) => p.id !== pluginId);
  saveInstalledPlugins(next);
  const cfg = getPluginConfigMap();
  delete cfg[pluginId];
  savePluginConfigMap(cfg);
}

export function getAllActivePluginItems(): Array<{
  plugin: PublishedPlugin;
  item: PluginItemDefinition;
}> {
  const installed = getInstalledPlugins();
  const seen = new Set<string>();
  const out: Array<{ plugin: PublishedPlugin; item: PluginItemDefinition }> = [];

  for (const plugin of installed) {
    if (!isPluginEnabled(plugin.id)) continue;
    for (const item of plugin.items || []) {
      if (!item || !item.id || seen.has(item.id)) continue;
      seen.add(item.id);
      out.push({ plugin, item });
    }
  }
  return out;
}

export function findPluginItemById(itemId: string): PluginItemDefinition | undefined {
  const allPools = [...getInstalledPlugins(), ...getYourPlugins()];
  for (const plugin of allPools) {
    for (const item of plugin.items || []) {
      if (item.id === itemId) return item;
    }
  }
  return undefined;
}

export async function publishCommunityPlugin(
  plugin: PublishedPlugin
): Promise<PublishedPlugin> {
  const id = plugin.id || `plg_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const now = new Date().toISOString();
  const payloadPlugin: PublishedPlugin = {
    ...plugin,
    id,
    updatedAt: now,
    createdAt: plugin.createdAt || now,
  };

  const docData = {
    id,
    title: payloadPlugin.title.trim() || 'Untitled Plugin',
    description: payloadPlugin.description.trim(),
    authorName: payloadPlugin.authorName.trim() || 'Creator',
    authorId: payloadPlugin.authorId || getMyCreatorId(),
    pluginDataJson: JSON.stringify({
      items: payloadPlugin.items,
    }),
    installCount: payloadPlugin.installCount || 1,
    likesCount: payloadPlugin.likesCount || 0,
    createdAt: payloadPlugin.createdAt,
    updatedAt: now,
    isAiGenerated: Boolean(payloadPlugin.isAiGenerated),
  };

  try {
    await setDoc(doc(db, 'plugins', id), docData);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `plugins/${id}`);
    throw err;
  }

  invalidatePluginsCloudCache();
  saveLocalPlugin(payloadPlugin);
  return payloadPlugin;
}

export async function fetchCommunityPlugins(forceRefresh = false): Promise<PublishedPlugin[]> {
  const now = Date.now();
  if (!forceRefresh && communityPluginCache && now - communityPluginCacheTime < PLUGIN_CACHE_TTL_MS) {
    return communityPluginCache;
  }

  if (!forceRefresh && communityPluginInFlight) {
    return communityPluginInFlight;
  }

  const runFetch = async (): Promise<PublishedPlugin[]> => {
    const byId = new Map<string, PublishedPlugin>();
    getCachedCommunityPlugins().forEach((p) => {
      if (p && p.id) byId.set(p.id, p);
    });

    try {
      const q = query(collection(db, 'plugins'));
      const snap = await getDocs(q);
      const cloudList: PublishedPlugin[] = [];
      snap.forEach((d) => {
        const data = d.data();
        let items: PluginItemDefinition[] = [];
        try {
          if (typeof data.pluginDataJson === 'string') {
            const parsed = JSON.parse(data.pluginDataJson);
            if (Array.isArray(parsed?.items)) items = parsed.items;
          }
        } catch {}
        const hydrated: PublishedPlugin = {
          id: String(data.id || d.id),
          title: String(data.title || 'Untitled Plugin'),
          description: String(data.description || ''),
          authorName: String(data.authorName || 'Creator'),
          authorId: String(data.authorId || ''),
          items,
          installCount: Number(data.installCount || 0),
          likesCount: Number(data.likesCount || 0),
          createdAt: String(data.createdAt || ''),
          updatedAt: String(data.updatedAt || ''),
          isAiGenerated: Boolean(data.isAiGenerated),
        };
        cloudList.push(hydrated);
        byId.set(hydrated.id, hydrated);
      });

      lastPluginsCloudError = null;
      saveCachedCommunityPlugins(cloudList);
      communityPluginCache = cloudList;
      communityPluginCacheTime = Date.now();
      return cloudList;
    } catch (err) {
      lastPluginsCloudError = formatPluginCloudError(err);
      handleFirestoreError(err, OperationType.GET, 'plugins');
      const fallback = Array.from(byId.values());
      communityPluginCache = fallback;
      communityPluginCacheTime = Date.now();
      return fallback;
    }
  };

  communityPluginInFlight = runFetch().finally(() => {
    communityPluginInFlight = null;
  });

  return communityPluginInFlight;
}

// =========================================================================
// Design Studio Visual Renderer (Circles, Shapes & Custom Uploaded Icons)
// =========================================================================

function loadImgAsync(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!src) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawStarPolygon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  points = 5
) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / points - Math.PI / 2;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

export async function renderPluginShapesToDataUrl(
  shapes: PluginCanvasShape[],
  size = 160
): Promise<string> {
  if (typeof document === 'undefined') return '';
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const scale = size / 100;
  ctx.clearRect(0, 0, size, size);

  const imageMap = new Map<string, HTMLImageElement | null>();
  await Promise.all(
    shapes
      .filter((s) => s.kind === 'image' && s.imageDataUrl)
      .map(async (s) => {
        if (!imageMap.has(s.imageDataUrl!)) {
          imageMap.set(s.imageDataUrl!, await loadImgAsync(s.imageDataUrl!));
        }
      })
  );

  for (const s of shapes) {
    ctx.save();
    ctx.globalAlpha = typeof s.opacity === 'number' ? Math.max(0.05, Math.min(1, s.opacity)) : 1;
    const cx = s.x * scale;
    const cy = s.y * scale;
    ctx.translate(cx, cy);
    if (s.rotation) {
      ctx.rotate((s.rotation * Math.PI) / 180);
    }

    const r = Math.max(2, (s.radius || 18) * scale);
    const w = Math.max(4, (s.width || s.radius * 2 || 36) * scale);
    const h = Math.max(4, (s.height || s.radius * 2 || 36) * scale);

    if (s.kind === 'circle') {
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fillStyle = s.color || '#38bdf8';
      ctx.fill();
      if ((s.strokeWidth ?? 2) > 0 && s.strokeColor) {
        ctx.lineWidth = (s.strokeWidth ?? 2) * scale * 0.6;
        ctx.strokeStyle = s.strokeColor;
        ctx.stroke();
      }
    } else if (s.kind === 'ring') {
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.lineWidth = Math.max(2, (s.strokeWidth || 6) * scale * 0.6);
      ctx.strokeStyle = s.color || '#38bdf8';
      ctx.stroke();
    } else if (s.kind === 'rect') {
      ctx.beginPath();
      ctx.roundRect(-w / 2, -h / 2, w, h, Math.min(w, h) * 0.18);
      ctx.fillStyle = s.color || '#6366f1';
      ctx.fill();
      if ((s.strokeWidth ?? 2) > 0 && s.strokeColor) {
        ctx.lineWidth = (s.strokeWidth ?? 2) * scale * 0.6;
        ctx.strokeStyle = s.strokeColor;
        ctx.stroke();
      }
    } else if (s.kind === 'triangle') {
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.lineTo(r * 0.9, r * 0.8);
      ctx.lineTo(-r * 0.9, r * 0.8);
      ctx.closePath();
      ctx.fillStyle = s.color || '#f97316';
      ctx.fill();
      if ((s.strokeWidth ?? 2) > 0 && s.strokeColor) {
        ctx.lineWidth = (s.strokeWidth ?? 2) * scale * 0.6;
        ctx.strokeStyle = s.strokeColor;
        ctx.stroke();
      }
    } else if (s.kind === 'star') {
      drawStarPolygon(ctx, 0, 0, r, r * 0.45, 5);
      ctx.fillStyle = s.color || '#facc15';
      ctx.fill();
      if ((s.strokeWidth ?? 2) > 0 && s.strokeColor) {
        ctx.lineWidth = (s.strokeWidth ?? 2) * scale * 0.6;
        ctx.strokeStyle = s.strokeColor;
        ctx.stroke();
      }
    } else if (s.kind === 'image' && s.imageDataUrl) {
      const img = imageMap.get(s.imageDataUrl);
      if (img && img.complete && img.naturalWidth > 0) {
        ctx.drawImage(img, -w / 2, -h / 2, w, h);
      } else {
        ctx.fillStyle = s.color || '#a855f7';
        ctx.fillRect(-w / 2, -h / 2, w, h);
      }
    }
    ctx.restore();
  }

  try {
    return canvas.toDataURL('image/png');
  } catch {
    return '';
  }
}

export function renderFallbackVectorSvg(shapes: PluginCanvasShape[]): string {
  const parts: string[] = [];
  for (const s of shapes) {
    const op = typeof s.opacity === 'number' ? s.opacity : 1;
    const rot = s.rotation ? ` transform="rotate(${s.rotation} ${s.x} ${s.y})"` : '';
    const stroke = s.strokeColor ? ` stroke="${s.strokeColor}" stroke-width="${s.strokeWidth ?? 2}"` : '';
    if (s.kind === 'circle') {
      parts.push(`<circle cx="${s.x}" cy="${s.y}" r="${s.radius}" fill="${s.color}" fill-opacity="${op}"${stroke}${rot}/>`);
    } else if (s.kind === 'ring') {
      parts.push(`<circle cx="${s.x}" cy="${s.y}" r="${s.radius}" fill="none" stroke="${s.color}" stroke-width="${s.strokeWidth ?? 6}" stroke-opacity="${op}"${rot}/>`);
    } else if (s.kind === 'rect') {
      const w = s.width || s.radius * 2;
      const h = s.height || s.radius * 2;
      parts.push(`<rect x="${s.x - w / 2}" y="${s.y - h / 2}" width="${w}" height="${h}" rx="${Math.min(w, h) * 0.18}" fill="${s.color}" fill-opacity="${op}"${stroke}${rot}/>`);
    } else if (s.kind === 'triangle') {
      const r = s.radius || 18;
      parts.push(`<polygon points="${s.x},${s.y - r} ${s.x + r * 0.9},${s.y + r * 0.8} ${s.x - r * 0.9},${s.y + r * 0.8}" fill="${s.color}" fill-opacity="${op}"${stroke}${rot}/>`);
    } else if (s.kind === 'star') {
      const r = s.radius || 20;
      const pts: string[] = [];
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 === 0 ? r : r * 0.45;
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        pts.push(`${(s.x + Math.cos(a) * rad).toFixed(1)},${(s.y + Math.sin(a) * rad).toFixed(1)}`);
      }
      parts.push(`<polygon points="${pts.join(' ')}" fill="${s.color}" fill-opacity="${op}"${stroke}${rot}/>`);
    }
  }
  return `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="128" height="128">${parts.join('')}</svg>`
  )}`;
}

// =========================================================================
// Word Blocks -> Real Executable JavaScript Compiler
// =========================================================================

function compileConditionExpr(cond: PluginConditionType = 'touching_player', val = 3): string {
  switch (cond) {
    case 'touching_player':
      return 'api.touchingPlayer()';
    case 'not_touching_player':
      return '!api.touchingPlayer()';
    case 'player_falling':
      return 'api.playerFalling()';
    case 'player_grounded':
      return 'api.playerGrounded()';
    case 'player_near':
      return `api.distanceToPlayer() < ${Number(val || 140)}`;
    case 'coins_at_least':
      return `api.coins() >= ${Number(val || 1)}`;
    case 'timer_greater_than':
      return `api.timer() > ${Number(val || 3)}`;
    case 'counter_equals':
      return `api.getVar() === ${Number(val || 0)}`;
    case 'counter_greater_than':
      return `api.getVar() > ${Number(val || 0)}`;
    case 'item_visible':
      return 'api.isVisible()';
    case 'random_chance':
      return `Math.random() * 100 < ${Number(val || 50)}`;
    case 'always':
    default:
      return 'true';
  }
}

function compileBlockList(blocks: PluginWordBlock[], indent = '  '): string[] {
  const lines: string[] = [];
  for (const b of blocks || []) {
    switch (b.type) {
      case 'if_then': {
        lines.push(`${indent}if (${compileConditionExpr(b.condition, b.conditionValue)}) {`);
        lines.push(...compileBlockList(b.children || [], indent + '  '));
        lines.push(`${indent}}`);
        break;
      }
      case 'if_then_else': {
        lines.push(`${indent}if (${compileConditionExpr(b.condition, b.conditionValue)}) {`);
        lines.push(...compileBlockList(b.children || [], indent + '  '));
        lines.push(`${indent}} else {`);
        lines.push(...compileBlockList(b.elseChildren || [], indent + '  '));
        lines.push(`${indent}}`);
        break;
      }
      case 'repeat_times': {
        const count = Math.max(1, Math.min(500, Math.round(Number(b.count ?? 5))));
        lines.push(`${indent}for (let i = 0; i < ${count} && api.alive(); i++) {`);
        lines.push(...compileBlockList(b.children || [], indent + '  '));
        lines.push(`${indent}  await api.nextFrame();`);
        lines.push(`${indent}}`);
        break;
      }
      case 'repeat_until': {
        const cond = compileConditionExpr(b.condition || 'touching_player', b.conditionValue);
        lines.push(`${indent}await api.repeatUntil(() => (${cond}), async () => {`);
        lines.push(...compileBlockList(b.children || [], indent + '  '));
        lines.push(`${indent}});`);
        break;
      }
      case 'forever': {
        lines.push(`${indent}await api.forever(async () => {`);
        lines.push(...compileBlockList(b.children || [], indent + '  '));
        lines.push(`${indent}});`);
        break;
      }
      case 'wait_sec': {
        const sec = Math.max(0.05, Number(b.seconds ?? 0.5));
        lines.push(`${indent}await api.wait(${sec});`);
        break;
      }
      case 'move_item':
        lines.push(`${indent}api.moveItem(${Number(b.dx ?? 2)}, ${Number(b.dy ?? 0)});`);
        break;
      case 'oscillate_item':
        lines.push(
          `${indent}api.oscillate(${JSON.stringify(b.axis || 'vertical')}, ${Number(b.range ?? 48)}, ${Number(b.speed ?? 2)});`
        );
        break;
      case 'chase_player':
        lines.push(`${indent}api.chasePlayer(${Number(b.speed ?? 2.2)});`);
        break;
      case 'launch_player':
        lines.push(`${indent}api.launchPlayer(${Number(b.vx ?? 0)}, ${Number(b.vy ?? -16)});`);
        break;
      case 'give_coin':
        lines.push(`${indent}api.giveCoin(${Math.round(Number(b.amount ?? 1))});`);
        break;
      case 'hurt_player':
        lines.push(`${indent}api.hurtPlayer();`);
        break;
      case 'win_level':
        lines.push(`${indent}api.winLevel();`);
        break;
      case 'set_gravity':
        lines.push(`${indent}api.setGravity(${Number(b.scale ?? 0.55)});`);
        break;
      case 'set_speed':
        lines.push(`${indent}api.setSpeed(${Number(b.scale ?? 1.5)});`);
        break;
      case 'grant_shield':
        lines.push(`${indent}api.grantShield(${Number(b.seconds ?? 4)});`);
        break;
      case 'spawn_particles':
        lines.push(
          `${indent}api.spawnParticles(${JSON.stringify(b.color || '#38bdf8')}, ${Math.round(Number(b.amount ?? 12))});`
        );
        break;
      case 'play_sound':
        lines.push(`${indent}api.playSound(${JSON.stringify(b.soundName || 'coin')});`);
        break;
      case 'show_message':
        lines.push(`${indent}api.showMessage(${JSON.stringify(b.text || 'Plugin Activated!')});`);
        break;
      case 'hide_item':
        lines.push(`${indent}api.hideItem();`);
        break;
      case 'show_item':
        lines.push(`${indent}api.showItem();`);
        break;
      case 'set_var':
        lines.push(`${indent}api.setVar(${Number(b.amount ?? 0)});`);
        break;
      case 'change_var':
        lines.push(`${indent}api.changeVar(${Number(b.amount ?? 1)});`);
        break;
      case 'reset_position':
        lines.push(`${indent}api.resetPosition();`);
        break;
      default:
        break;
    }
  }
  return lines;
}

export function compileBlocksToCode(blocks: PluginWordBlock[]): string {
  const starts = blocks.filter((b) => b.type === 'on_start');
  const ticks = blocks.filter((b) => b.type === 'on_tick');
  const touches = blocks.filter((b) => b.type === 'on_touch');
  const jumps = blocks.filter((b) => b.type === 'on_jump');
  const nears = blocks.filter((b) => b.type === 'on_near');
  const loose = blocks.filter(
    (b) =>
      b.type !== 'on_start' &&
      b.type !== 'on_tick' &&
      b.type !== 'on_touch' &&
      b.type !== 'on_jump' &&
      b.type !== 'on_near'
  );

  const sections: string[] = [
    '// LevelCraft Plugin Script (generated from Word Blocks)',
  ];

  const emitHandler = (fnName: string, eventBlocks: PluginWordBlock[], extra?: PluginWordBlock[]) => {
    const bodyBlocks = [
      ...eventBlocks.flatMap((eb) => eb.children || []),
      ...(extra || []),
    ];
    if (bodyBlocks.length === 0) return;
    sections.push(`async function ${fnName}(api) {`);
    sections.push(...compileBlockList(bodyBlocks, '  '));
    sections.push('}');
    sections.push('');
  };

  emitHandler('onStart', starts);
  emitHandler('onTick', ticks, loose);
  emitHandler('onTouch', touches);
  emitHandler('onJump', jumps);
  emitHandler('onNear', nears);

  if (sections.length === 1) {
    return '';
  }

  return sections.join('\n').trim();
}

// =========================================================================
// Live Runtime Compiler & Script Evaluator for GameCanvas
// =========================================================================

export interface PluginRuntimeApi {
  alive: () => boolean;
  nextFrame: () => Promise<void>;
  wait: (seconds: number) => Promise<void>;
  forever: (body: () => Promise<void> | void) => Promise<void>;
  repeatUntil: (cond: () => boolean, body: () => Promise<void> | void) => Promise<void>;
  touchingPlayer: () => boolean;
  playerFalling: () => boolean;
  playerGrounded: () => boolean;
  distanceToPlayer: () => number;
  coins: () => number;
  timer: () => number;
  isVisible: () => boolean;
  getVar: () => number;
  setVar: (val: number) => void;
  changeVar: (delta: number) => void;
  moveItem: (dx: number, dy: number) => void;
  oscillate: (axis: 'horizontal' | 'vertical', range: number, speed: number) => void;
  chasePlayer: (speed: number) => void;
  resetPosition: () => void;
  launchPlayer: (vx: number, vy: number) => void;
  giveCoin: (amount: number) => void;
  hurtPlayer: () => void;
  winLevel: () => void;
  setGravity: (scale: number) => void;
  setSpeed: (scale: number) => void;
  grantShield: (seconds: number) => void;
  spawnParticles: (color: string, count: number) => void;
  playSound: (soundName: string) => void;
  showMessage: (text: string) => void;
  hideItem: () => void;
  showItem: () => void;
}

export interface CompiledPluginProgram {
  onStart?: (api: PluginRuntimeApi) => unknown;
  onTick?: (api: PluginRuntimeApi) => unknown;
  onTouch?: (api: PluginRuntimeApi) => unknown;
  onJump?: (api: PluginRuntimeApi) => unknown;
  onNear?: (api: PluginRuntimeApi) => unknown;
  error?: string;
}

export function compilePluginCodeString(code: string): CompiledPluginProgram {
  try {
    const trimmed = String(code || '').trim();
    if (!trimmed) return {};
    const factory = new Function(
      `"use strict";
      ${trimmed}
      return {
        onStart: typeof onStart === 'function' ? onStart : undefined,
        onTick: typeof onTick === 'function' ? onTick : undefined,
        onTouch: typeof onTouch === 'function' ? onTouch : undefined,
        onJump: typeof onJump === 'function' ? onJump : undefined,
        onNear: typeof onNear === 'function' ? onNear : undefined,
      };`
    );
    const out = factory();
    return out || {};
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : 'Invalid plugin script',
    };
  }
}
