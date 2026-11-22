import {
  CustomAddonColor,
  CustomAddonElement,
  CustomTheme,
  DifficultyType,
  GameMap,
  LevelElement,
  MapGameMode,
  PluginCanvasShape,
  PluginWordBlock,
  PublishedAddon,
  ThemeType,
} from '../types';
import {
  generateMapId,
  getCurrentUsername,
  getMyCreatorId,
  saveLocalMap,
} from './mapStorage';
import {
  installAddon,
  isAddonEnabled,
  publishCommunityAddon,
  toggleAddonEnabled,
} from './addonService';
import { incrementProfileStat } from './profileService';

export type AiProviderId = 'gameai' | 'groq' | 'chatgpt';

export interface AiProviderInfo {
  id: AiProviderId;
  label: string;
  model: string;
  secretName: string;
  configured: boolean;
}

export interface GameAiQuotaStatus {
  provider: AiProviderId;
  providerLabel: string;
  secretName: string;
  configured: boolean;
  model: string;
  status: 'ready' | 'rate_limited' | 'invalid' | 'missing';
  rpmUsed: number;
  rpmLimit: number;
  rpmRemaining: number;
  rpdUsed: number;
  rpdLimit: number;
  rpdRemaining: number;
  tpmUsed: number;
  tpmLimit: number;
  tpmRemaining: number;
  tokensToday: number;
  promptTokensToday: number;
  outputTokensToday: number;
  lastRunTokens: number;
  cooldownRemainingSec: number;
  lastErrorMessage: string | null;
  lastLatencyMs: number | null;
  lastCheckedAt: string;
  providers?: Record<AiProviderId, AiProviderInfo>;
}

const PROVIDER_STORAGE_KEY = 'cag_gameai_provider';

export function getSavedAiProvider(): AiProviderId {
  try {
    const raw = localStorage.getItem(PROVIDER_STORAGE_KEY);
    if (raw === 'groq' || raw === 'chatgpt' || raw === 'gameai') {
      return raw;
    }
  } catch {}
  return 'gameai';
}

export function saveAiProvider(provider: AiProviderId): void {
  try {
    localStorage.setItem(PROVIDER_STORAGE_KEY, provider);
  } catch {}
}

export function resetAiProvider(): AiProviderId {
  saveAiProvider('gameai');
  return 'gameai';
}

export async function fetchGameAiQuotaStatus(
  probe = false,
  provider: AiProviderId = getSavedAiProvider()
): Promise<GameAiQuotaStatus | null> {
  try {
    const params = new URLSearchParams();
    params.set('provider', provider);
    if (probe) params.set('probe', 'true');
    const res = await fetch(`/api/game-ai/quota?${params.toString()}`);
    if (!res.ok) return null;
    return (await res.json()) as GameAiQuotaStatus;
  } catch {
    return null;
  }
}

export interface GameAiGenerateParams {
  prompt: string;
  theme: ThemeType | 'Auto' | 'Custom';
  difficulty: DifficultyType | 'Auto';
  gameMode?: MapGameMode | 'Auto';
  timeLimitSec?: number;
  selectedAddons: PublishedAddon[];
  allowCustomProps?: boolean;
  customTheme?: CustomTheme;
}

export interface GameAiGenerateResult {
  map: GameMap;
  customObjects: CustomAddonElement[];
  customTheme?: CustomTheme;
  customColors: CustomAddonColor[];
}

export async function generateMapWithGameAi(
  params: GameAiGenerateParams
): Promise<GameAiGenerateResult> {
  const {
    prompt,
    theme,
    difficulty,
    gameMode = 'Auto',
    timeLimitSec,
    selectedAddons,
    allowCustomProps = false,
    customTheme,
  } = params;

  const trimmedPrompt = prompt.trim();
  if (!trimmedPrompt) {
    throw new Error('Please describe what kind of map you want Game.ai to make.');
  }

  // Send only lightweight metadata of selected add-ons to the backend
  const addonPayload = selectedAddons.map((addon) => ({
    id: addon.id,
    title: addon.title,
    elements: (addon.elements || []).map((el) => ({
      id: el.id,
      name: el.name,
      desc: el.desc || '',
      behavior: el.behavior,
      defaultW: el.defaultW || 32,
      defaultH: el.defaultH || 32,
    })),
  }));

  const activeProvider = getSavedAiProvider();

  const res = await fetch('/api/game-ai/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      provider: activeProvider,
      prompt: trimmedPrompt,
      theme,
      difficulty,
      gameMode,
      ...(typeof timeLimitSec === 'number' ? { timeLimitSec } : {}),
      selectedAddons: addonPayload,
      allowCustomProps: Boolean(allowCustomProps),
      ...(customTheme ? { customTheme } : {}),
    }),
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      payload?.error || `Game.ai failed with status ${res.status}.`
    );
  }

  const aiCodedObjects: CustomAddonElement[] = Array.isArray(
    payload.generatedCustomObjects
  )
    ? payload.generatedCustomObjects
        .filter(
          (o: any) =>
            o &&
            typeof o.id === 'string' &&
            typeof o.name === 'string' &&
            typeof o.imageDataUrl === 'string'
        )
        .map((o: any) => ({
          id: String(o.id),
          name: String(o.name),
          desc: String(o.desc || ''),
          imageDataUrl: String(o.imageDataUrl),
          behavior: (['solid', 'hazard', 'spring', 'decor', 'coin'].includes(
            o.behavior
          )
            ? o.behavior
            : 'decor') as CustomAddonElement['behavior'],
          defaultW: Number(o.defaultW) || 40,
          defaultH: Number(o.defaultH) || 40,
        }))
    : [];

  const aiCodedColors: CustomAddonColor[] = Array.isArray(
    payload.generatedCustomColors
  )
    ? payload.generatedCustomColors
        .filter((c: any) => c && typeof c.name === 'string' && typeof c.hex === 'string')
        .map((c: any) => ({
          id: String(c.id || `col_${Date.now()}`),
          name: String(c.name),
          hex: String(c.hex),
        }))
    : [];

  const generatedCustomTheme: CustomTheme | undefined =
    payload.customTheme && typeof payload.customTheme === 'object' && payload.customTheme.name
      ? (payload.customTheme as CustomTheme)
      : customTheme;

  // Build lookup of custom add-on elements + AI-coded custom objects so imageDataUrl & behavior hydrate cleanly
  const customElemLookup = new Map<
    string,
    { imageDataUrl: string; name: string; behavior: LevelElement['behavior'] }
  >();

  for (const aiObj of aiCodedObjects) {
    const meta = {
      imageDataUrl: aiObj.imageDataUrl,
      name: aiObj.name,
      behavior: aiObj.behavior,
    };
    customElemLookup.set(aiObj.id, meta);
    customElemLookup.set(aiObj.id.toLowerCase(), meta);
    if (aiObj.name) {
      customElemLookup.set(aiObj.name.trim().toLowerCase(), meta);
    }
  }

  for (const addon of selectedAddons) {
    for (const el of addon.elements || []) {
      const meta = {
        imageDataUrl: el.imageDataUrl,
        name: el.name,
        behavior: el.behavior,
      };
      customElemLookup.set(el.id, meta);
      customElemLookup.set(el.id.toLowerCase(), meta);
      if (el.name) {
        customElemLookup.set(el.name.trim().toLowerCase(), meta);
      }
    }
    // Ensure selected add-ons are installed and enabled locally so the map renders cleanly
    installAddon(addon);
    if (!isAddonEnabled(addon.id)) {
      toggleAddonEnabled(addon.id);
    }
  }

  const rawElements: LevelElement[] = Array.isArray(payload.elements)
    ? payload.elements
    : [];

  const hydratedElements: LevelElement[] = rawElements.map((el) => {
    const customMeta =
      customElemLookup.get(el.type) ||
      customElemLookup.get(String(el.type || '').toLowerCase()) ||
      (el.customName
        ? customElemLookup.get(el.customName.trim().toLowerCase())
        : undefined);
    if (customMeta && customMeta.imageDataUrl) {
      return {
        ...el,
        customImg: customMeta.imageDataUrl,
        customName: customMeta.name,
        behavior: customMeta.behavior,
      };
    }
    return el;
  });

  const generatedMap: GameMap = {
    id: generateMapId(),
    title: String(payload.title || 'Game.ai Level').slice(0, 60),
    description: String(payload.description || 'Created by Game.ai').slice(0, 240),
    authorName: getCurrentUsername(),
    authorId: getMyCreatorId(),
    elements: hydratedElements,
    verified: false,
    playCount: 0,
    clearCount: 0,
    likesCount: 0,
    difficulty: (payload.difficulty || 'Normal') as DifficultyType,
    theme: (generatedCustomTheme?.name || payload.theme || 'Grassland') as ThemeType,
    ...(generatedCustomTheme ? { customTheme: generatedCustomTheme } : {}),
    gameMode: (['classic', 'coin_hunt', 'speed_trial', 'hardcore', 'low_gravity'].includes(
      payload.gameMode
    )
      ? payload.gameMode
      : 'classic') as MapGameMode,
    ...(typeof payload.timeLimitSec === 'number' && payload.timeLimitSec > 0
      ? { timeLimitSec: payload.timeLimitSec }
      : {}),
    createdAt: new Date().toISOString(),
    isAiGenerated: true,
    aiPrompt: trimmedPrompt.slice(0, 500),
  };

  // Persist locally and sync to Firebase immediately as an openable project
  saveLocalMap(generatedMap);

  return {
    map: generatedMap,
    customObjects: aiCodedObjects,
    customTheme: generatedCustomTheme,
    customColors: aiCodedColors,
  };
}

export function extractPackagableContentFromMap(map: GameMap): {
  elements: CustomAddonElement[];
  themes: CustomTheme[];
  hasContent: boolean;
} {
  const seen = new Map<string, CustomAddonElement>();

  for (const el of map.elements || []) {
    if (!el.customImg) continue;
    const key = `${(el.customName || el.type).trim().toLowerCase()}::${el.behavior || 'decor'}::${el.customImg.slice(0, 96)}`;
    if (!seen.has(key)) {
      seen.set(key, {
        id:
          el.type && !['ground', 'grass', 'platform', 'spike', 'lava', 'spring', 'coin', 'checkpoint', 'flag', 'coinvault', 'spawn', 'text', 'arrow', 'chaser', 'hopper', 'flyer', 'turret', 'spikeball'].includes(el.type)
            ? el.type
            : `prop_${Date.now()}_${seen.size}`,
        name: (el.customName || el.type || `Custom Prop ${seen.size + 1}`).slice(0, 32),
        desc: `${el.behavior || 'decor'} custom object from "${map.title || 'Map'}"`,
        imageDataUrl: el.customImg,
        behavior: (el.behavior || 'decor') as CustomAddonElement['behavior'],
        defaultW: el.width || 40,
        defaultH: el.height || 40,
      });
    }
  }

  const elements = Array.from(seen.values());
  const themes = map.customTheme ? [map.customTheme] : [];

  return {
    elements,
    themes,
    hasContent: elements.length > 0 || themes.length > 0,
  };
}

export async function packageAiPropsIntoAddon(params: {
  title: string;
  description: string;
  customObjects: CustomAddonElement[];
  customTheme?: CustomTheme;
  customColors?: CustomAddonColor[];
  isAiGenerated?: boolean;
}): Promise<PublishedAddon> {
  const themes = params.customTheme ? [params.customTheme] : [];
  const colors = Array.isArray(params.customColors) ? params.customColors : [];
  const objects = Array.isArray(params.customObjects) ? params.customObjects : [];

  const cleanTitle = params.title.trim() || 'Game.ai Custom Pack';
  const cleanDesc =
    params.description.trim() ||
    `Custom content coded by Game.ai (${objects.length} objects${themes.length > 0 ? `, ${themes[0].name} theme` : ''}).`;

  if (objects.length === 0 && themes.length === 0 && colors.length === 0) {
    throw new Error('No custom props, themes, or colors available to package.');
  }

  const published = await publishCommunityAddon({
    title: cleanTitle.slice(0, 60),
    description: cleanDesc.slice(0, 240),
    authorName: getCurrentUsername() || 'Game.ai',
    authorId: getMyCreatorId(),
    elements: objects,
    hats: [],
    colors,
    themes,
    isAiGenerated: params.isAiGenerated ?? true,
  });

  incrementProfileStat('addonsCreated');
  return published;
}

export interface GameAiGeneratedPluginResult {
  pluginTitle: string;
  pluginDescription: string;
  itemName: string;
  itemDescription: string;
  baseBehavior: 'solid' | 'hazard' | 'spring' | 'decor' | 'coin';
  shapes: PluginCanvasShape[];
  blocks: PluginWordBlock[];
}

export async function generatePluginWithGameAi(
  prompt: string
): Promise<GameAiGeneratedPluginResult> {
  const trimmed = prompt.trim();
  if (!trimmed) {
    throw new Error('Describe what you want Game.ai to design and code.');
  }

  const res = await fetch('/api/game-ai/plugin', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      provider: getSavedAiProvider(),
      prompt: trimmed,
    }),
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(payload?.error || `Game.ai failed with status ${res.status}.`);
  }

  return payload as GameAiGeneratedPluginResult;
}

