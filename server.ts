import 'dotenv/config';
import express from 'express';
import http from 'node:http';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { WebSocketServer, WebSocket } from 'ws';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore, collection, getDocs } from 'firebase/firestore';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const VALID_THEMES = [
  'Grassland',
  'Volcano',
  'Cyber',
  'Underground',
  'Halloween',
  'Christmas',
  'Thanksgiving',
] as const;

const VALID_DIFFICULTIES = ['Easy', 'Normal', 'Hard', 'Insane'] as const;

const VALID_GAME_MODES = [
  'classic',
  'coin_hunt',
  'speed_trial',
  'hardcore',
  'low_gravity',
] as const;

const STANDARD_ELEMENT_TYPES = [
  'grass',
  'ground',
  'platform',
  'spike',
  'lava',
  'chaser',
  'hopper',
  'flyer',
  'turret',
  'spikeball',
  'spring',
  'coin',
  'checkpoint',
  'flag',
  'coinvault',
  'spawn',
  'text',
  'arrow',
] as const;

const STANDARD_ELEMENT_SET = new Set<string>(STANDARD_ELEMENT_TYPES);
const HALLOWEEN_ELEMENT_TYPES = ['pumpkin', 'jackolantern'] as const;
const CHRISTMAS_ELEMENT_TYPES = [
  'snowman',
  'present',
  'christmastree',
  'candycane',
] as const;

const HALLOWEEN_ELEMENT_SET = new Set<string>(HALLOWEEN_ELEMENT_TYPES);
const CHRISTMAS_ELEMENT_SET = new Set<string>(CHRISTMAS_ELEMENT_TYPES);

const TYPE_ALIASES: Record<string, string> = {
  dirt: 'ground',
  stone: 'ground',
  wall: 'ground',
  brick: 'ground',
  floor: 'ground',
  block: 'ground',
  solid: 'ground',
  turf: 'grass',
  grass_block: 'grass',
  snow_block: 'grass',
  snow: 'grass',
  floating_platform: 'platform',
  ledge: 'platform',
  bridge: 'platform',
  spikes: 'spike',
  thorn: 'spike',
  thorns: 'spike',
  magma: 'lava',
  fire: 'lava',
  enemy: 'chaser',
  monster: 'chaser',
  slime: 'chaser',
  patrol: 'chaser',
  hopper_enemy: 'hopper',
  frog: 'hopper',
  jumper: 'hopper',
  leaper: 'hopper',
  flyer_enemy: 'flyer',
  bat: 'flyer',
  drone: 'flyer',
  swooper: 'flyer',
  flying_enemy: 'flyer',
  turret_enemy: 'turret',
  cannon: 'turret',
  blaster: 'turret',
  sentry: 'turret',
  spike_ball: 'spikeball',
  saw: 'spikeball',
  sawblade: 'spikeball',
  blade: 'spikeball',
  roller: 'spikeball',
  bounce: 'spring',
  jump_pad: 'spring',
  trampoline: 'spring',
  star_coin: 'coin',
  star: 'coin',
  gem: 'coin',
  save: 'checkpoint',
  finish: 'flag',
  goal: 'flag',
  checkered_flag: 'flag',
  coin_vault: 'coinvault',
  vault: 'coinvault',
  treasure_vault: 'coinvault',
  start: 'spawn',
  player: 'spawn',
  spawn_point: 'spawn',
  sign: 'text',
  label: 'text',
  christmas_tree: 'christmastree',
  tree: 'christmastree',
  candy_cane: 'candycane',
  gift: 'present',
  christmas_present: 'present',
  jack_o_lantern: 'jackolantern',
  lantern: 'jackolantern',
};

interface AddonElementInput {
  id: string;
  name: string;
  desc?: string;
  behavior: 'solid' | 'hazard' | 'spring' | 'decor' | 'coin';
  defaultW: number;
  defaultH: number;
}

interface SelectedAddonInput {
  id: string;
  title: string;
  elements: AddonElementInput[];
}

interface GeneratedElementRaw {
  type: string;
  x: number;
  y: number;
  width: number;
  height: number;
  spikeDir?: 'up' | 'down' | 'left' | 'right';
  text?: string;
  color?: string;
  rotation?: number;
  chaseSpeed?: number;
  patrolRange?: number;
  detectionRange?: number;
  fireIntervalMs?: number;
}

type AiProviderId = 'gameai' | 'groq' | 'chatgpt';

const PROVIDER_CONFIG: Record<
  AiProviderId,
  {
    id: AiProviderId;
    label: string;
    model: string;
    secretName: string;
    rpmLimit: number;
    rpdLimit: number;
    tpmLimit: number;
  }
> = {
  gameai: {
    id: 'gameai',
    label: 'GAME.AI',
    model: 'gemini-4-hydrogen',
    secretName: 'GEMINI_API_KEY',
    rpmLimit: 15,
    rpdLimit: 1500,
    tpmLimit: 250000,
  },
  groq: {
    id: 'groq',
    label: 'Groq',
    model: 'openai/gpt-oss-120b',
    secretName: 'GROQ_API_KEY',
    rpmLimit: 30,
    rpdLimit: 1000,
    tpmLimit: 12000,
  },
  chatgpt: {
    id: 'chatgpt',
    label: 'ChatGPT',
    model: 'gpt-4o-mini',
    secretName: 'OPENAI_API_KEY',
    rpmLimit: 60,
    rpdLimit: 1500,
    tpmLimit: 200000,
  },
};

function normalizeProviderId(raw: any): AiProviderId {
  const s = String(raw || '').toLowerCase().trim();
  if (s === 'groq') return 'groq';
  if (s === 'chatgpt' || s === 'openai') return 'chatgpt';
  return 'gameai';
}

function getProviderApiKey(provider: AiProviderId): string {
  if (provider === 'groq') return (process.env.GROQ_API_KEY || '').trim();
  if (provider === 'chatgpt') return (process.env.OPENAI_API_KEY || '').trim();
  return (process.env.GEMINI_API_KEY || '').trim();
}

function isProviderConfigured(provider: AiProviderId): boolean {
  return Boolean(getProviderApiKey(provider));
}

function getAiClient(): GoogleGenAI {
  const apiKey = getProviderApiKey('gameai');
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please check your Secrets configuration.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function extractJsonObjectFromText(rawText: string): any {
  const trimmed = String(rawText || '').trim();
  if (!trimmed) {
    throw new Error('AI provider returned an empty response.');
  }
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  try {
    return JSON.parse(candidate);
  } catch {
    const start = candidate.indexOf('{');
    const end = candidate.lastIndexOf('}');
    if (start >= 0 && end > start) {
      return JSON.parse(candidate.slice(start, end + 1));
    }
    throw new Error('AI provider returned invalid JSON layout data.');
  }
}

function snapToGrid(val: number, grid = 16): number {
  if (!Number.isFinite(val)) return 0;
  return Math.round(val / grid) * grid;
}

function clamp(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, val));
}

function buildAllowedTypeEnum(
  requestedTheme: string,
  selectedAddons: SelectedAddonInput[]
): string[] {
  const allowed = new Set<string>(STANDARD_ELEMENT_TYPES);

  if (requestedTheme === 'Halloween') {
    HALLOWEEN_ELEMENT_TYPES.forEach((t) => allowed.add(t));
  }
  if (requestedTheme === 'Christmas') {
    CHRISTMAS_ELEMENT_TYPES.forEach((t) => allowed.add(t));
  }

  for (const addon of selectedAddons) {
    if (addon.id === 'builtin_halloween' || addon.id === 'halloween') {
      HALLOWEEN_ELEMENT_TYPES.forEach((t) => allowed.add(t));
    } else if (addon.id === 'builtin_christmas' || addon.id === 'christmas') {
      CHRISTMAS_ELEMENT_TYPES.forEach((t) => allowed.add(t));
    } else if (Array.isArray(addon.elements)) {
      for (const el of addon.elements) {
        if (el.id && el.id.trim()) {
          allowed.add(el.id.trim());
        }
      }
    }
  }

  return Array.from(allowed);
}

interface CommunityMapRecord {
  id: string;
  title: string;
  description: string;
  theme: string;
  difficulty: string;
  verified: boolean;
  isAiGenerated: boolean;
  playCount: number;
  clearCount: number;
  likesCount: number;
  createdAt: string;
  elements: Array<Record<string, any>>;
  span: number;
}

interface CommunityTrainingLessonRecord {
  id: string;
  authorName: string;
  summary: string;
  compiledPlaybook: string;
  upvotes: number;
  createdAt: string;
}

interface TrainingStatsSummary {
  totalMapsCount: number;
  verifiedMapsCount: number;
  humanVerifiedCount: number;
  communityLessonsCount: number;
  avgElementCount: number;
  avgSpanPx: number;
  checkpointRatePct: number;
  themeCounts: Record<string, number>;
  topElements: Array<{ type: string; count: number }>;
  sampleMapTitles: string[];
  updatedAt: string;
}

interface CommunityCorpusCache {
  maps: CommunityMapRecord[];
  lessons: CommunityTrainingLessonRecord[];
  stats: TrainingStatsSummary;
  fetchedAt: number;
}

interface CorpusCacheHolder {
  cache: CommunityCorpusCache | null;
}

const CORPUS_CACHE_TTL_MS = 90_000;
let corpusCache: CommunityCorpusCache | null = null;
let corpusInFlight: Promise<CommunityCorpusCache> | null = null;

interface QuotaTrackerState {
  dayKey: string;
  requestTimestamps: number[];
  tokenEvents: Array<{ ts: number; tokens: number }>;
  requestsToday: number;
  tokensToday: number;
  promptTokensToday: number;
  outputTokensToday: number;
  lastRunTokens: number;
  status: 'ready' | 'rate_limited' | 'invalid' | 'missing';
  cooldownUntilMs: number;
  lastErrorMessage: string | null;
  lastLatencyMs: number | null;
  lastCheckedAt: string;
}

function getUtcDayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function createInitialTracker(provider: AiProviderId): QuotaTrackerState {
  return {
    dayKey: getUtcDayKey(),
    requestTimestamps: [],
    tokenEvents: [],
    requestsToday: 0,
    tokensToday: 0,
    promptTokensToday: 0,
    outputTokensToday: 0,
    lastRunTokens: 0,
    status: isProviderConfigured(provider) ? 'ready' : 'missing',
    cooldownUntilMs: 0,
    lastErrorMessage: null,
    lastLatencyMs: null,
    lastCheckedAt: new Date().toISOString(),
  };
}

const quotaTrackers: Record<AiProviderId, QuotaTrackerState> = {
  gameai: createInitialTracker('gameai'),
  groq: createInitialTracker('groq'),
  chatgpt: createInitialTracker('chatgpt'),
};

function pruneQuotaWindows(provider: AiProviderId) {
  const tracker = quotaTrackers[provider];
  const now = Date.now();
  const today = getUtcDayKey();
  const hasKey = isProviderConfigured(provider);

  if (tracker.dayKey !== today) {
    tracker.dayKey = today;
    tracker.requestsToday = 0;
    tracker.tokensToday = 0;
    tracker.promptTokensToday = 0;
    tracker.outputTokensToday = 0;
  }
  tracker.requestTimestamps = tracker.requestTimestamps.filter(
    (ts) => now - ts < 60_000
  );
  tracker.tokenEvents = tracker.tokenEvents.filter(
    (ev) => now - ev.ts < 60_000
  );
  if (
    tracker.status === 'rate_limited' &&
    tracker.cooldownUntilMs > 0 &&
    now >= tracker.cooldownUntilMs
  ) {
    tracker.status = hasKey ? 'ready' : 'missing';
    tracker.cooldownUntilMs = 0;
  }
}

function recordProviderSuccess(
  provider: AiProviderId,
  promptTokens: number,
  outputTokens: number,
  totalTokens?: number,
  latencyMs?: number
) {
  pruneQuotaWindows(provider);
  const tracker = quotaTrackers[provider];
  const now = Date.now();
  const promptTok = Math.max(0, Number(promptTokens || 0));
  const candTok = Math.max(0, Number(outputTokens || 0));
  const totalTok = Math.max(0, Number(totalTokens ?? promptTok + candTok));

  tracker.requestTimestamps.push(now);
  tracker.requestsToday += 1;
  if (totalTok > 0) {
    tracker.tokenEvents.push({ ts: now, tokens: totalTok });
    tracker.tokensToday += totalTok;
    tracker.promptTokensToday += promptTok;
    tracker.outputTokensToday += candTok;
    tracker.lastRunTokens = totalTok;
  }
  tracker.status = 'ready';
  tracker.cooldownUntilMs = 0;
  tracker.lastErrorMessage = null;
  if (typeof latencyMs === 'number') {
    tracker.lastLatencyMs = Math.round(latencyMs);
  }
  tracker.lastCheckedAt = new Date().toISOString();
}

function recordProviderFailure(provider: AiProviderId, err: any) {
  pruneQuotaWindows(provider);
  const tracker = quotaTrackers[provider];
  const now = Date.now();
  const msg = String(err?.message || `${PROVIDER_CONFIG[provider].label} request failed`);
  const status = Number(
    err?.status ||
      err?.code ||
      (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED') || msg.toLowerCase().includes('rate limit')
        ? 429
        : msg.includes('401') || msg.includes('403') || msg.includes('400') || msg.includes('API_KEY') || msg.toLowerCase().includes('invalid x-api-key') || msg.toLowerCase().includes('incorrect api key')
        ? 403
        : 0)
  );
  tracker.requestTimestamps.push(now);
  tracker.requestsToday += 1;
  tracker.lastErrorMessage = stripEmojis(msg).slice(0, 220);
  tracker.lastCheckedAt = new Date().toISOString();

  if (!isProviderConfigured(provider)) {
    tracker.status = 'missing';
  } else if (status === 429) {
    tracker.status = 'rate_limited';
    tracker.cooldownUntilMs = now + 60_000;
  } else if (status === 400 || status === 401 || status === 403) {
    tracker.status = 'invalid';
  }
}

function getQuotaSnapshot(provider: AiProviderId = 'gameai') {
  pruneQuotaWindows(provider);
  const tracker = quotaTrackers[provider];
  const cfg = PROVIDER_CONFIG[provider];
  const now = Date.now();
  const hasKey = isProviderConfigured(provider);

  if (!hasKey) {
    tracker.status = 'missing';
  } else if (tracker.status === 'missing') {
    tracker.status = 'ready';
  }

  const rpmUsed = tracker.requestTimestamps.length;
  const tpmUsed = tracker.tokenEvents.reduce((sum, e) => sum + e.tokens, 0);
  const cooldownRemainingSec =
    tracker.cooldownUntilMs > now
      ? Math.ceil((tracker.cooldownUntilMs - now) / 1000)
      : 0;

  return {
    provider: cfg.id,
    providerLabel: cfg.label,
    secretName: cfg.secretName,
    configured: hasKey,
    model: cfg.model,
    status: tracker.status,
    rpmUsed,
    rpmLimit: cfg.rpmLimit,
    rpmRemaining: Math.max(0, cfg.rpmLimit - rpmUsed),
    rpdUsed: tracker.requestsToday,
    rpdLimit: cfg.rpdLimit,
    rpdRemaining: Math.max(0, cfg.rpdLimit - tracker.requestsToday),
    tpmUsed,
    tpmLimit: cfg.tpmLimit,
    tpmRemaining: Math.max(0, cfg.tpmLimit - tpmUsed),
    tokensToday: tracker.tokensToday,
    promptTokensToday: tracker.promptTokensToday,
    outputTokensToday: tracker.outputTokensToday,
    lastRunTokens: tracker.lastRunTokens,
    cooldownRemainingSec,
    lastErrorMessage: tracker.lastErrorMessage,
    lastLatencyMs: tracker.lastLatencyMs,
    lastCheckedAt: tracker.lastCheckedAt,
    providers: {
      gameai: {
        id: 'gameai',
        label: PROVIDER_CONFIG.gameai.label,
        model: PROVIDER_CONFIG.gameai.model,
        secretName: PROVIDER_CONFIG.gameai.secretName,
        configured: isProviderConfigured('gameai'),
      },
      groq: {
        id: 'groq',
        label: PROVIDER_CONFIG.groq.label,
        model: PROVIDER_CONFIG.groq.model,
        secretName: PROVIDER_CONFIG.groq.secretName,
        configured: isProviderConfigured('groq'),
      },
      chatgpt: {
        id: 'chatgpt',
        label: PROVIDER_CONFIG.chatgpt.label,
        model: PROVIDER_CONFIG.chatgpt.model,
        secretName: PROVIDER_CONFIG.chatgpt.secretName,
        configured: isProviderConfigured('chatgpt'),
      },
    },
  };
}

function stripEmojis(str: string): string {
  return String(str || '')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function getServerFirestoreDb() {
  const cfgPath = path.resolve(__dirname, 'firebase-applet-config.json');
  const raw = fs.readFileSync(cfgPath, 'utf8');
  const firebaseConfig = JSON.parse(raw);
  const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
  return getFirestore(app, firebaseConfig.firestoreDatabaseId);
}

function normalizeTrainingElements(rawElements: any[]): Array<Record<string, any>> {
  const out: Array<Record<string, any>> = [];
  for (const el of rawElements) {
    if (!el || typeof el.type !== 'string') continue;
    let type = el.type.trim();
    const isKnownBuiltIn =
      STANDARD_ELEMENT_SET.has(type) ||
      HALLOWEEN_ELEMENT_SET.has(type) ||
      CHRISTMAS_ELEMENT_SET.has(type);

    if (!isKnownBuiltIn) {
      // Map foreign user add-ons into standard engine behaviors so layout training stays portable
      if (el.behavior === 'solid') type = 'ground';
      else if (el.behavior === 'hazard') type = 'spike';
      else if (el.behavior === 'spring') type = 'spring';
      else if (el.behavior === 'coin') type = 'coin';
      else continue;
    }

    const clean: Record<string, any> = {
      type,
      x: Math.round(Number(el.x || 0)),
      y: Math.round(Number(el.y || 0)),
      width: Math.round(Number(el.width || 32)),
      height: Math.round(Number(el.height || 32)),
    };
    if (type === 'spike' && el.spikeDir) {
      clean.spikeDir = el.spikeDir;
    }
    if (
      type === 'chaser' ||
      type === 'hopper' ||
      type === 'flyer' ||
      type === 'spikeball'
    ) {
      clean.chaseSpeed = Number(el.chaseSpeed || 2.4);
    }
    if (type === 'turret' && el.fireIntervalMs) {
      clean.fireIntervalMs = Number(el.fireIntervalMs || 1800);
    }
    out.push(clean);
  }
  return out;
}

function summarizeMapBlueprint(map: CommunityMapRecord): string {
  // Keep a compact structural skeleton (terrain, hazards, springs, checkpoints, enemies, goal, sample coins)
  const priorityOrder = new Set([
    'spawn',
    'flag',
    'coinvault',
    'checkpoint',
    'grass',
    'ground',
    'platform',
    'lava',
    'spring',
    'chaser',
    'hopper',
    'flyer',
    'turret',
    'spikeball',
    'spike',
    'snowman',
    'christmastree',
    'candycane',
    'pumpkin',
    'jackolantern',
  ]);
  const structural = map.elements.filter((e) => priorityOrder.has(e.type));
  const coins = map.elements
    .filter((e) => e.type === 'coin' || e.type === 'present')
    .slice(0, 5);
  const selected = [...structural.slice(0, 22), ...coins];

  return JSON.stringify({
    title: stripEmojis(map.title) || 'Community Map',
    theme: map.theme,
    difficulty: map.difficulty,
    totalElements: map.elements.length,
    spanPx: map.span,
    sampleLayout: selected,
  });
}

async function loadCommunityCorpus(forceRefresh = false): Promise<CommunityCorpusCache> {
  const now = Date.now();
  if (
    !forceRefresh &&
    corpusCache &&
    now - corpusCache.fetchedAt < CORPUS_CACHE_TTL_MS
  ) {
    return corpusCache;
  }
  if (corpusInFlight) return corpusInFlight;

  corpusInFlight = (async () => {
    try {
      const db = getServerFirestoreDb();
      const snap = await getDocs(collection(db, 'maps'));
      const maps: CommunityMapRecord[] = [];

      const themeCounts: Record<string, number> = {};
      const elementFreq = new Map<string, number>();
      let verifiedMapsCount = 0;
      let humanVerifiedCount = 0;
      let elementCountSum = 0;
      let spanSum = 0;
      let spanCount = 0;
      let checkpointMaps = 0;

      snap.forEach((docSnap) => {
        const data = docSnap.data() || {};
        let rawEls: any[] = [];
        try {
          rawEls = data.elementsJson ? JSON.parse(data.elementsJson) : [];
        } catch {
          rawEls = [];
        }
        const elements = normalizeTrainingElements(
          Array.isArray(rawEls) ? rawEls : []
        );
        if (elements.length < 3) return;

        const spawn = elements.find((e) => e.type === 'spawn');
        const flag = elements.find((e) => e.type === 'flag');
        const span =
          spawn && flag ? Math.round(flag.x - spawn.x) : 0;

        const theme = String(data.theme || 'Grassland');
        const verified = Boolean(data.verified);
        const isAiGenerated = Boolean(data.isAiGenerated);

        themeCounts[theme] = (themeCounts[theme] || 0) + 1;
        if (verified) verifiedMapsCount++;
        if (verified && !isAiGenerated) {
          humanVerifiedCount++;
          elementCountSum += elements.length;
          if (span > 100 && span < 6000) {
            spanSum += span;
            spanCount++;
          }
          if (elements.some((e) => e.type === 'checkpoint')) {
            checkpointMaps++;
          }
        }

        for (const e of elements) {
          elementFreq.set(e.type, (elementFreq.get(e.type) || 0) + 1);
        }

        maps.push({
          id: docSnap.id,
          title: stripEmojis(String(data.title || 'Untitled Map')) || 'Community Map',
          description: stripEmojis(String(data.description || '')),
          theme,
          difficulty: String(data.difficulty || 'Normal'),
          verified,
          isAiGenerated,
          playCount: Number(data.playCount || 0),
          clearCount: Number(data.clearCount || 0),
          likesCount: Number(data.likesCount || 0),
          createdAt: String(data.createdAt || ''),
          elements,
          span,
        });
      });

      const topElements = Array.from(elementFreq.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 12)
        .map(([type, count]) => ({ type, count }));

      const topTitles = maps
        .filter((m) => m.verified && !m.isAiGenerated && m.elements.length >= 12)
        .sort((a, b) => b.likesCount * 20 + b.playCount - (a.likesCount * 20 + a.playCount))
        .slice(0, 8)
        .map((m) => m.title);

      const lessons: CommunityTrainingLessonRecord[] = [];
      try {
        const lessonSnap = await getDocs(collection(db, 'ai_training'));
        lessonSnap.forEach((docSnap) => {
          const d = docSnap.data() || {};
          const compiledPlaybook = stripEmojis(String(d.compiledPlaybook || '')).slice(0, 800);
          const summary = stripEmojis(String(d.summary || '')).slice(0, 200);
          if (!compiledPlaybook && !summary) return;
          lessons.push({
            id: docSnap.id,
            authorName: stripEmojis(String(d.authorName || 'Player')).slice(0, 32),
            summary,
            compiledPlaybook,
            upvotes: Number(d.upvotes || 0),
            createdAt: String(d.createdAt || ''),
          });
        });
        lessons.sort(
          (a, b) =>
            b.upvotes - a.upvotes ||
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
      } catch {
        // Optional collection if none saved yet
      }

      const stats: TrainingStatsSummary = {
        totalMapsCount: maps.length,
        verifiedMapsCount,
        humanVerifiedCount,
        communityLessonsCount: lessons.length,
        avgElementCount:
          humanVerifiedCount > 0
            ? Math.round(elementCountSum / humanVerifiedCount)
            : 25,
        avgSpanPx:
          spanCount > 0 ? Math.round(spanSum / spanCount) : 1400,
        checkpointRatePct:
          humanVerifiedCount > 0
            ? Math.round((checkpointMaps / humanVerifiedCount) * 100)
            : 40,
        themeCounts,
        topElements,
        sampleMapTitles: topTitles,
        updatedAt: new Date().toISOString(),
      };

      corpusCache = { maps, lessons, stats, fetchedAt: Date.now() };
      return corpusCache;
    } catch (err) {
      console.warn('[Game.ai] Failed to refresh Firestore community training corpus:', err);
      if (corpusCache) return corpusCache;
      return {
        maps: [],
        lessons: [],
        stats: {
          totalMapsCount: 0,
          verifiedMapsCount: 0,
          humanVerifiedCount: 0,
          communityLessonsCount: 0,
          avgElementCount: 25,
          avgSpanPx: 1400,
          checkpointRatePct: 40,
          themeCounts: {},
          topElements: [],
          sampleMapTitles: [],
          updatedAt: new Date().toISOString(),
        },
        fetchedAt: Date.now(),
      };
    } finally {
      corpusInFlight = null;
    }
  })();

  return corpusInFlight;
}

function selectCommunityTrainingExamples(
  corpus: CommunityCorpusCache,
  requestedTheme: string,
  requestedDifficulty: string,
  prompt: string
): { promptSection: string; referenceTitles: string[] } {
  const { maps, lessons, stats } = corpus;
  const topCommunityLessons = lessons.slice(0, 6);
  const communityLessonsText =
    topCommunityLessons.length > 0
      ? `\n=== COMMUNITY-TAUGHT GAME.AI ARCHITECT LESSONS (${lessons.length} lessons from players) ===\n${topCommunityLessons
          .map(
            (l, idx) =>
              `Lesson ${idx + 1} (by ${l.authorName || 'Player'}): ${l.compiledPlaybook || l.summary}`
          )
          .join('\n')}`
      : '';

  if (maps.length === 0) {
    return { promptSection: communityLessonsText.trim(), referenceTitles: [] };
  }

  const promptWords = prompt
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 3);

  const scored = maps
    .filter((m) => m.elements.length >= 10 && m.span >= 300)
    .map((m) => {
      let score = 0;
      if (m.verified) score += 6;
      if (!m.isAiGenerated) score += 5;
      if (m.elements.length >= 14 && m.elements.length <= 120) score += 3;
      if (m.span >= 700 && m.span <= 3600) score += 3;
      score += Math.min(6, m.likesCount * 2 + Math.floor(m.playCount / 20));
      if (
        requestedTheme !== 'Auto' &&
        m.theme.toLowerCase() === requestedTheme.toLowerCase()
      ) {
        score += 7;
      }
      if (
        requestedDifficulty !== 'Auto' &&
        m.difficulty.toLowerCase() === requestedDifficulty.toLowerCase()
      ) {
        score += 2;
      }
      const haystack = `${m.title} ${m.description} ${m.theme}`.toLowerCase();
      for (const word of promptWords) {
        if (haystack.includes(word)) score += 3;
        if (m.elements.some((e) => e.type.includes(word))) score += 2;
      }
      return { map: m, score };
    })
    .sort((a, b) => b.score - a.score);

  const chosen: CommunityMapRecord[] = [];
  const usedThemes = new Set<string>();
  for (const item of scored) {
    if (chosen.length >= 3) break;
    // Encourage at least some variety while prioritizing highest relevance
    if (chosen.length === 2 && usedThemes.has(item.map.theme) && scored.some((s) => !usedThemes.has(s.map.theme) && s.score >= item.score - 4)) {
      continue;
    }
    chosen.push(item.map);
    usedThemes.add(item.map.theme);
  }

  const topMechanicsText = stats.topElements
    .slice(0, 8)
    .map((t) => `${t.type} (${t.count})`)
    .join(', ');

  const blueprintLines = chosen
    .map((m, idx) => `Example ${idx + 1}: ${summarizeMapBlueprint(m)}`)
    .join('\n');

  const promptSection = `=== LEARNED FROM REAL PLAYER-MADE COMMUNITY MAPS (${stats.totalMapsCount} total maps, ${stats.verifiedMapsCount} verified) ===
- Real players average ~${stats.avgElementCount} elements and ~${stats.avgSpanPx}px courses; ${stats.checkpointRatePct}% of verified player maps place a mid-level "checkpoint".
- Most-used community mechanics: ${topMechanicsText}.
- Proven player design patterns observed across community maps:
  1. Wide lava pits bridged by staggered "platform" islands with "spring" bounce pads on top.
  2. Multi-elevation solid "grass"/"ground" stepping blocks with ceiling spikes (spikeDir="down") paired over floor spikes (spikeDir="up") for precision corridors.
  3. Coin & collectible trails placed directly along jump arcs to guide players between ledges.
  4. Mid-course "checkpoint" before vertical spring climbs or chaser arenas.
- Study these top real player-made maps from LevelCraft's database (adapt their pacing and variety, do NOT copy coordinates blindly):
${blueprintLines}${communityLessonsText}`;

  return {
    promptSection,
    referenceTitles: chosen.map((c) => c.title),
  };
}

function buildGameAiSystemInstruction(
  requestedTheme: string,
  requestedDifficulty: string,
  requestedGameMode: string,
  selectedAddons: SelectedAddonInput[],
  communityTrainingSection: string,
  allowCustomProps: boolean,
  allowCustomTheme: boolean,
  requestedCustomThemeName?: string,
  customTrainingSection?: string
): string {
  const addonInstructions: string[] = [];

  for (const addon of selectedAddons) {
    const isHalloween =
      addon.id === 'builtin_halloween' || addon.id === 'halloween';
    const isChristmas =
      addon.id === 'builtin_christmas' || addon.id === 'christmas';

    if (isHalloween) {
      addonInstructions.push(
        `[ADD-ON: "${addon.title}"] You MUST place multiple Halloween items:
  - type="pumpkin" (24x24, decor, rests on top of ground: y = ground.y - 24)
  - type="jackolantern" (26x26, glowing decor, rests on top of ground: y = ground.y - 26)`
      );
    } else if (isChristmas) {
      addonInstructions.push(
        `[ADD-ON: "${addon.title}"] You MUST place multiple Christmas items across the map:
  - type="snowman" (32x48, decor, rests on top of ground: y = ground.y - 48)
  - type="present" (26x26, collectible reward like coins, y = ground.y - 26 or floating over platforms)
  - type="christmastree" (40x56, decor, rests on top of ground: y = ground.y - 56)
  - type="candycane" (24x36, decor, rests on top of ground: y = ground.y - 36)`
      );
    } else if (Array.isArray(addon.elements) && addon.elements.length > 0) {
      const elemList = addon.elements
        .map((el) => {
          const placementHint =
            el.behavior === 'solid'
              ? 'Use as solid platforms/blocks the player walks & jumps on!'
              : el.behavior === 'hazard'
              ? 'Use as deadly traps placed ON TOP of blocks (y = block.y - height) or along jump gaps with safe landing room!'
              : el.behavior === 'spring'
              ? 'Use as bounce pads placed ON TOP of blocks (y = block.y - height) below high ledges!'
              : el.behavior === 'coin'
              ? 'Use as collectibles along jump arcs and platforms!'
              : 'Use as decorative props placed ON TOP of blocks (y = block.y - height)!';
          return `  - EXACT type="${el.id}" | name="${el.name}" | behavior="${el.behavior}" | size=${el.defaultW || 40}x${el.defaultH || 40} | ${placementHint}${el.desc ? ` (${el.desc})` : ''}`;
        })
        .join('\n');
      addonInstructions.push(
        `[CUSTOM ADD-ON: "${addon.title}"] You MUST place at least 3 to 6 instances of these custom elements using their EXACT "type" string:\n${elemList}`
      );
    }
  }

  return `You are Game.ai, an expert 2D platformer level architect for "LevelCraft".
You MUST design a FULL, multi-section, 100% BEATABLE 2D platformer course with 22 to 45 elements spanning from X=32 all the way to X=1800..2600!
NEVER create a tiny 1-block level or put the flag near the spawn!

=== EXACT ENGINE COORDINATES & PHYSICS ===
- Player is 30x30 px. X increases RIGHT. Y increases DOWN (smaller Y = higher up, larger Y = lower down).
- Standard main floor surface is Y = 448 (with height = 160 so bottom = 608).
- Void fall death triggers at Y > 1800. Keep all platforms within X: [0, 3000], Y: [80, 640].
- Jump Physics:
  - Max normal jump height = 120 px -> SAFE vertical step up between ledges: 48 px to 96 px (NEVER exceed 96 px without a "spring"!).
  - Max flat horizontal jump = 200 px -> SAFE jump gap between platforms: 64 px to 160 px.
  - "spring" (32x32) boosts player ~250 px upward -> Place springs on blocks (y = block.y - 32) to reach high ledges 144 to 208 px higher!
- Use multiples of 16 for coordinates and sizes.

=== REQUIRED LEVEL ARCHITECTURE (5 SECTIONS) ===
Build a real flowing level from left to right:
1. START ZONE (X = 32..320): Starting solid block ("grass" or "ground", e.g. x=32, y=448, w=256, h=160), "spawn" at x=80, y=400 (resting safely above start block — NEVER put hazards near spawn!), optional welcome "text" or "arrow".
2. WARM-UP SECTION (X = 368..880): 2-3 stepped platforms/blocks with easy 80-128px gaps, coins/presents guiding jump arcs, optional small spike trap with room to jump over.
3. MID-COURSE CHALLENGE (X = 944..1480): Lava pit ("lava") bridged by floating "platform" ledges OR a wide solid arena (width >= 224) with a "chaser" enemy patrolling on top (chaser.y = block.y - 30) and a "checkpoint" (width 32, height 60, y = block.y - 60) right before/after.
4. VERTICAL SPRING CLIMB / GAUNTLET (X = 1550..2050): A "spring" pad (32x32, y = block.y - 32) launching up onto elevated high-road platforms (e.g. y = 272 -> y = 240 -> y = 320), with coins and themed/add-on obstacles.
5. FINISH AREA (X = 2120..2480): Final landing solid block (width >= 224) with "flag" (40x80) resting cleanly ON TOP (flag.y = finalBlock.y - 80). Flag MUST be at X >= 1600!

=== CONCRETE REFERENCE EXAMPLE (GRASSLAND) ===
{
  "title": "Skyline Ridge Run",
  "description": "Leap over canyon spikes, stomp the chaser, and bounce up to the flag.",
  "theme": "Grassland",
  "difficulty": "Normal",
  "elements": [
    {"type": "grass", "x": 32, "y": 448, "width": 256, "height": 160},
    {"type": "spawn", "x": 80, "y": 400, "width": 32, "height": 32},
    {"type": "coin", "x": 224, "y": 384, "width": 24, "height": 24},
    {"type": "grass", "x": 368, "y": 416, "width": 224, "height": 192},
    {"type": "spike", "x": 464, "y": 384, "width": 32, "height": 32, "spikeDir": "up"},
    {"type": "platform", "x": 656, "y": 352, "width": 128, "height": 24},
    {"type": "coin", "x": 704, "y": 304, "width": 24, "height": 24},
    {"type": "grass", "x": 848, "y": 448, "width": 320, "height": 160},
    {"type": "chaser", "x": 992, "y": 418, "width": 30, "height": 30, "chaseSpeed": 2.4, "patrolRange": 120, "detectionRange": 340},
    {"type": "checkpoint", "x": 1120, "y": 388, "width": 32, "height": 60},
    {"type": "lava", "x": 1168, "y": 512, "width": 352, "height": 96},
    {"type": "platform", "x": 1232, "y": 400, "width": 96, "height": 24},
    {"type": "platform", "x": 1392, "y": 368, "width": 96, "height": 24},
    {"type": "grass", "x": 1520, "y": 448, "width": 192, "height": 160},
    {"type": "spring", "x": 1616, "y": 416, "width": 32, "height": 32},
    {"type": "platform", "x": 1712, "y": 272, "width": 128, "height": 24},
    {"type": "coin", "x": 1760, "y": 224, "width": 24, "height": 24},
    {"type": "grass", "x": 1920, "y": 336, "width": 288, "height": 272},
    {"type": "flag", "x": 2112, "y": 256, "width": 40, "height": 80}
  ]
}

=== ENEMY VARIETY & GAME MODES (USE THESE!) ===
- Enemy types you can place (all 30-34px):
  - "chaser" (30x30): Patrols & chases player on sight; stomp top to defeat (y = block.y - 30).
  - "hopper" (30x30): Leaps toward nearby player in arcs; stomp top to defeat (y = block.y - 30).
  - "flyer" (34x26): Hovers in mid-air and swoops when player gets close; stomp top to defeat (place 70-120px ABOVE platforms!).
  - "turret" (32x34): Stationary plasma cannon that locks & fires glowing bolts every "fireIntervalMs" (1200-2600ms); stomp top to disable (y = block.y - 34).
  - "spikeball" (32x32): Fast rolling saw blade hazard — CANNOT be stomped, must be jumped over (y = block.y - 32).
- Goal types & Game Modes ("gameMode"):
  - "classic": Reach the checkered "flag" (40x80, y = finalBlock.y - 80).
  - "coin_hunt": Find All Coins mode — "coinvault" (48x64, y = finalBlock.y - 64) replaces the flag and stays LOCKED until EVERY coin ("coin", "present", or custom objects with behavior="coin") in the level is collected! You MUST place 5 to 8 reachable coins along the main path when using "coin_hunt" or "coinvault"!
  - "speed_trial": Beat the Clock countdown! Set "timeLimitSec" (30 to 90 seconds) and keep flow fast.
  - "hardcore": One-Life Hardcore — checkpoints are disabled and death resets the run! Place fewer cheap traps and skip checkpoints.
  - "low_gravity": Moon Physics — higher jumps and floaty falls; design high vertical ledges and aerial coins!

=== THEME, DIFFICULTY & GAME MODE ===
- Requested Theme: ${
  requestedCustomThemeName
    ? `MUST BE custom theme "${requestedCustomThemeName}"`
    : requestedTheme === 'Custom'
    ? 'MUST invent a brand-new original custom theme in "customTheme" (and set "theme" to customTheme.name)'
    : requestedTheme === 'Auto' && allowCustomTheme
    ? 'Auto (you may invent an original custom theme in "customTheme" matching the prompt — e.g. Neon Space, Deep Ocean, Sakura Garden, Candy Sky — and set "theme" to customTheme.name, OR use a classic theme: Grassland, Volcano, Cyber, Underground, Halloween, Christmas)'
    : requestedTheme === 'Auto'
    ? 'Auto (choose the best matching theme among Grassland, Volcano, Cyber, Underground, Halloween, Christmas)'
    : `MUST BE "${requestedTheme}"`
}
- Requested Difficulty: ${requestedDifficulty === 'Auto' ? 'Auto (Easy, Normal, Hard, or Insane)' : `MUST BE "${requestedDifficulty}"`}
- Requested Game Mode: ${
  requestedGameMode === 'Auto'
    ? 'Auto (pick "coin_hunt" if user asks to collect all coins/vault, "speed_trial" if timed/speedrun, "hardcore" if one-life/hardcore, "low_gravity" if space/moon/floaty, otherwise "classic")'
    : `MUST BE "${requestedGameMode}"`
}

=== SELECTED ADD-ONS (MUST USE IN THE LEVEL) ===
${addonInstructions.length > 0 ? addonInstructions.join('\n\n') : '- None selected. Use standard LevelCraft elements.'}

${communityTrainingSection ? `\n${communityTrainingSection}\n` : ''}
${customTrainingSection ? `\n${customTrainingSection}\n` : ''}
${
  allowCustomTheme
    ? `=== CUSTOM THEME & COLOR CODING MODE (ENABLED) ===
Design a cohesive visual theme in "customTheme" (AND 2 to 3 matching character/accent colors in "customColors") that transforms the sky, blocks, silhouettes, and weather particles to fit the prompt:
- "customTheme":
  - "name": creative 1-3 word theme name without emojis (e.g. "Sakura Dusk", "Toxic Cavern", "Candy Galaxy", "Abyssal Reef")
  - "description": short 1-sentence visual description
  - "skyTop", "skyMid", "skyBottom": crisp #RRGGBB hex sky gradient colors
  - "groundColor": solid terrain/dirt #RRGGBB hex color
  - "grassTopColor", "grassHighlight": top turf/snow/crust #RRGGBB hex colors
  - "platformColor", "platformHighlight": floating platform #RRGGBB hex colors
  - "accentColor": theme accent #RRGGBB hex color
  - "celestialType": one of "sun", "moon", "ringed_planet", "star", "aurora", "none"
  - "celestialColor": #RRGGBB hex color
  - "silhouetteType": one of "hills", "mountains", "spires", "city", "dunes", "none"
  - "silhouetteColor": #RRGGBB hex color
  - "particleType": one of "snow", "embers", "stars", "spores", "rain", "none"
  - "particleColor": #RRGGBB hex color
- "customColors": array of 2 to 3 palette swatches ({ "name": "...", "hex": "#RRGGBB" }) matching the theme.
`
    : ''
}
${
  allowCustomProps
    ? `=== CUSTOM PROPS & OBJECTS CODING MODE (ENABLED) ===
You MUST design and code 3 to 6 original custom objects/props in the "customObjects" array that fit the user's prompt & theme, AND place multiple instances of them inside "elements" using their exact "id" as "type"!
For each entry in "customObjects":
- "id": short clean ID like "ai_obj_1", "ai_obj_2", "ai_obj_3"...
- "name": memorable name (e.g. "Neon Sawblade", "Magma Crate", "Frost Jump Crystal", "Cyber Relic", "Torch Pillar")
- "desc": short 1-sentence description
- "behavior": MUST be one of:
  - "solid" (walkable custom block/crate/pillar, size e.g. 48x48 or 64x48)
  - "hazard" (deadly trap/saw/laser/icicle, size e.g. 32x32 or 40x40)
  - "spring" (bouncy pad/geyser/mushroom, size e.g. 32x32 or 40x32)
  - "coin" (collectible gem/relic/orb, size e.g. 24x24 or 28x28)
  - "decor" (pass-through prop/banner/lamp/statue resting on ground, size e.g. 32x48 or 40x56)
- "width" & "height": numeric size (24 to 96)
- "svgCode": Write crisp, colorful, self-contained vector SVG markup with a transparent background:
  - Must start with <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64"> and end with </svg>
  - Use clean SVG primitives (<rect>, <circle>, <ellipse>, <polygon>, <path>, <line>, <defs><linearGradient>...) to draw detailed artwork (NO text-only boxes, NO <script>, NO event attributes, NO emojis).
- IMPORTANT: Place at least 4 to 8 instances of your customObjects' "id" values across the 5 sections of "elements" alongside standard terrain, spawn, and flag!
`
    : ''
}
=== STRICT RULES ===
- Output ONLY valid types allowed by the JSON schema.
- NEVER use emojis in title, description, or "text" elements.
- Every "flag", "coinvault", "checkpoint", "spring", "spike", "chaser", "hopper", "turret", "spikeball", "snowman", "christmastree", "candycane", "pumpkin", "jackolantern" placed on ground MUST rest cleanly on top of a solid block (elem.y = block.y - elem.height). Do NOT snap "flyer" to ground — keep flyers hovering in mid-air!
- Include at least 20 to 40 elements!`;
}

interface SanitizedCustomObject {
  id: string;
  aliasIds: string[];
  name: string;
  desc: string;
  behavior: 'solid' | 'hazard' | 'spring' | 'decor' | 'coin';
  defaultW: number;
  defaultH: number;
  imageDataUrl: string;
}

function sanitizeAiSvg(rawSvg: string, behavior: string, name: string): string {
  const behaviorColor =
    behavior === 'hazard'
      ? '#ef4444'
      : behavior === 'spring'
      ? '#ec4899'
      : behavior === 'coin'
      ? '#facc15'
      : behavior === 'decor'
      ? '#a855f7'
      : '#22c55e';

  let cleaned = stripEmojis(String(rawSvg || ''));
  const svgMatch = cleaned.match(/<svg[\s\S]*?<\/svg>/i);
  if (svgMatch) {
    cleaned = svgMatch[0]
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, '')
      .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
      .replace(/javascript:/gi, '')
      .replace(/xlink:href\s*=\s*("https?:[^"]*"|'https?:[^']*')/gi, '')
      .replace(/href\s*=\s*("https?:[^"]*"|'https?:[^']*')/gi, '');

    // Ensure root <svg> has xmlns, viewBox, numeric width and height for HTMLCanvas drawImage
    cleaned = cleaned.replace(/<svg\b([^>]*)>/i, (_full, attrs: string) => {
      let nextAttrs = attrs || '';
      if (!/xmlns\s*=/i.test(nextAttrs)) {
        nextAttrs += ' xmlns="http://www.w3.org/2000/svg"';
      }
      if (!/viewBox\s*=/i.test(nextAttrs)) {
        nextAttrs += ' viewBox="0 0 64 64"';
      }
      if (!/\bwidth\s*=/i.test(nextAttrs)) {
        nextAttrs += ' width="64"';
      }
      if (!/\bheight\s*=/i.test(nextAttrs)) {
        nextAttrs += ' height="64"';
      }
      return `<svg${nextAttrs}>`;
    });
  } else {
    const initials = (name || 'AI').replace(/[^a-zA-Z0-9]/g, '').slice(0, 2).toUpperCase() || 'AI';
    cleaned = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64"><rect x="6" y="6" width="52" height="52" rx="12" fill="${behaviorColor}" stroke="#ffffff" stroke-width="3" stroke-opacity="0.45"/><circle cx="32" cy="32" r="16" fill="#000000" fill-opacity="0.25"/><text x="32" y="38" font-family="sans-serif" font-size="16" font-weight="bold" fill="#ffffff" text-anchor="middle">${initials}</text></svg>`;
  }

  return `data:image/svg+xml;utf8,${encodeURIComponent(cleaned)}`;
}

function sanitizeAiCustomObjects(rawObjects: any): SanitizedCustomObject[] {
  if (!Array.isArray(rawObjects)) return [];
  const validBehaviors = new Set(['solid', 'hazard', 'spring', 'decor', 'coin']);
  const stamp = Date.now();
  const out: SanitizedCustomObject[] = [];

  for (let i = 0; i < Math.min(rawObjects.length, 8); i++) {
    const obj = rawObjects[i];
    if (!obj || typeof obj !== 'object') continue;
    const rawId = String(obj.id || `ai_obj_${i + 1}`).trim();
    const cleanName =
      stripEmojis(String(obj.name || `AI Prop ${i + 1}`)).slice(0, 32) ||
      `AI Prop ${i + 1}`;
    const rawBehavior = String(obj.behavior || 'decor').toLowerCase().trim();
    const behavior = (
      validBehaviors.has(rawBehavior) ? rawBehavior : 'decor'
    ) as 'solid' | 'hazard' | 'spring' | 'decor' | 'coin';

    const defaultW = Math.round(clamp(Number(obj.width ?? 40), 24, 112) / 8) * 8;
    const defaultH = Math.round(clamp(Number(obj.height ?? 40), 24, 112) / 8) * 8;
    const desc = stripEmojis(String(obj.desc || `${behavior} prop coded by Game.ai`)).slice(0, 140);
    const imageDataUrl = sanitizeAiSvg(String(obj.svgCode || ''), behavior, cleanName);
    const uniqueId = `ai_prop_${stamp}_${i}_${Math.random().toString(36).substring(2, 6)}`;

    out.push({
      id: uniqueId,
      aliasIds: [rawId, cleanName],
      name: cleanName,
      desc,
      behavior,
      defaultW,
      defaultH,
      imageDataUrl,
    });
  }

  return out;
}

interface SanitizedCustomTheme {
  id: string;
  name: string;
  description: string;
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  groundColor: string;
  grassTopColor: string;
  grassHighlight: string;
  platformColor: string;
  platformHighlight: string;
  accentColor: string;
  celestialType: 'sun' | 'moon' | 'ringed_planet' | 'star' | 'aurora' | 'none';
  celestialColor: string;
  silhouetteType: 'hills' | 'mountains' | 'spires' | 'city' | 'dunes' | 'none';
  silhouetteColor: string;
  particleType: 'snow' | 'embers' | 'stars' | 'spores' | 'rain' | 'none';
  particleColor: string;
}

function sanitizeHexColor(val: any, fallback: string): string {
  const s = String(val || '').trim();
  if (/^#[0-9a-fA-F]{6}$/.test(s)) return s;
  if (/^#[0-9a-fA-F]{3}$/.test(s)) {
    return `#${s[1]}${s[1]}${s[2]}${s[2]}${s[3]}${s[3]}`;
  }
  return fallback;
}

function sanitizeAiCustomTheme(rawTheme: any): SanitizedCustomTheme | undefined {
  if (!rawTheme || typeof rawTheme !== 'object') return undefined;
  const name = stripEmojis(String(rawTheme.name || '')).slice(0, 36).trim();
  if (!name) return undefined;

  const validCelestials = new Set(['sun', 'moon', 'ringed_planet', 'star', 'aurora', 'none']);
  const validSilhouettes = new Set(['hills', 'mountains', 'spires', 'city', 'dunes', 'none']);
  const validParticles = new Set(['snow', 'embers', 'stars', 'spores', 'rain', 'none']);

  const celestialType = (validCelestials.has(String(rawTheme.celestialType || '').toLowerCase())
    ? String(rawTheme.celestialType).toLowerCase()
    : 'moon') as SanitizedCustomTheme['celestialType'];

  const silhouetteType = (validSilhouettes.has(String(rawTheme.silhouetteType || '').toLowerCase())
    ? String(rawTheme.silhouetteType).toLowerCase()
    : 'mountains') as SanitizedCustomTheme['silhouetteType'];

  const particleType = (validParticles.has(String(rawTheme.particleType || '').toLowerCase())
    ? String(rawTheme.particleType).toLowerCase()
    : 'stars') as SanitizedCustomTheme['particleType'];

  return {
    id: `theme_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    name,
    description: stripEmojis(String(rawTheme.description || `Custom ${name} atmosphere designed by Game.ai`)).slice(0, 140),
    skyTop: sanitizeHexColor(rawTheme.skyTop, '#0f172a'),
    skyMid: sanitizeHexColor(rawTheme.skyMid, '#1e1b4b'),
    skyBottom: sanitizeHexColor(rawTheme.skyBottom, '#312e81'),
    groundColor: sanitizeHexColor(rawTheme.groundColor, '#1e293b'),
    grassTopColor: sanitizeHexColor(rawTheme.grassTopColor, '#38bdf8'),
    grassHighlight: sanitizeHexColor(rawTheme.grassHighlight, '#7dd3fc'),
    platformColor: sanitizeHexColor(rawTheme.platformColor, '#4338ca'),
    platformHighlight: sanitizeHexColor(rawTheme.platformHighlight, '#818cf8'),
    accentColor: sanitizeHexColor(rawTheme.accentColor, '#38bdf8'),
    celestialType,
    celestialColor: sanitizeHexColor(rawTheme.celestialColor, '#fef08a'),
    silhouetteType,
    silhouetteColor: sanitizeHexColor(rawTheme.silhouetteColor, '#0f172a'),
    particleType,
    particleColor: sanitizeHexColor(rawTheme.particleColor, '#e0f2fe'),
  };
}

function sanitizeAiCustomColors(
  rawColors: any
): Array<{ id: string; name: string; hex: string }> {
  if (!Array.isArray(rawColors)) return [];
  const out: Array<{ id: string; name: string; hex: string }> = [];
  for (let i = 0; i < Math.min(rawColors.length, 4); i++) {
    const c = rawColors[i];
    if (!c || typeof c !== 'object') continue;
    const name = stripEmojis(String(c.name || `AI Color ${i + 1}`)).slice(0, 28).trim();
    const hex = sanitizeHexColor(c.hex, '');
    if (name && hex) {
      out.push({
        id: `col_ai_${Date.now()}_${i}`,
        name,
        hex,
      });
    }
  }
  return out;
}

function buildCustomAddonResolver(
  selectedAddons: SelectedAddonInput[],
  aiGeneratedObjects: SanitizedCustomObject[] = []
) {
  const byId = new Map<string, AddonElementInput & { imageDataUrl?: string }>();
  const byLowerName = new Map<string, AddonElementInput & { imageDataUrl?: string }>();

  const registerItem = (
    el: AddonElementInput & { imageDataUrl?: string },
    extraAliases: string[] = []
  ) => {
    if (!el.id) return;
    byId.set(el.id, el);
    byId.set(el.id.toLowerCase(), el);
    for (const alias of extraAliases) {
      if (!alias) continue;
      const cleanAlias = alias.trim().toLowerCase();
      byId.set(alias.trim(), el);
      byId.set(cleanAlias, el);
      byLowerName.set(cleanAlias, el);
      byLowerName.set(cleanAlias.replace(/[^a-z0-9]+/g, '_'), el);
      byLowerName.set(cleanAlias.replace(/[^a-z0-9]+/g, ''), el);
    }
    if (el.name) {
      const cleanName = el.name.trim().toLowerCase();
      byLowerName.set(cleanName, el);
      byLowerName.set(cleanName.replace(/[^a-z0-9]+/g, '_'), el);
      byLowerName.set(cleanName.replace(/[^a-z0-9]+/g, ''), el);
    }
  };

  for (const addon of selectedAddons) {
    if (
      addon.id === 'builtin_halloween' ||
      addon.id === 'halloween' ||
      addon.id === 'builtin_christmas' ||
      addon.id === 'christmas'
    ) {
      continue;
    }
    for (const el of addon.elements || []) {
      registerItem(el);
    }
  }

  for (const aiObj of aiGeneratedObjects) {
    registerItem(
      {
        id: aiObj.id,
        name: aiObj.name,
        desc: aiObj.desc,
        behavior: aiObj.behavior,
        defaultW: aiObj.defaultW,
        defaultH: aiObj.defaultH,
        imageDataUrl: aiObj.imageDataUrl,
      },
      aiObj.aliasIds
    );
  }

  return {
    resolve(rawType: string): (AddonElementInput & { imageDataUrl?: string }) | undefined {
      const trimmed = rawType.trim();
      const lower = trimmed.toLowerCase();
      const slugUnderscore = lower.replace(/[^a-z0-9]+/g, '_');
      const slugFlat = lower.replace(/[^a-z0-9]+/g, '');
      return (
        byId.get(trimmed) ||
        byId.get(lower) ||
        byLowerName.get(lower) ||
        byLowerName.get(slugUnderscore) ||
        byLowerName.get(slugFlat)
      );
    },
    allCustomElements(): Array<AddonElementInput & { imageDataUrl?: string }> {
      const unique = new Map<string, AddonElementInput & { imageDataUrl?: string }>();
      for (const el of byId.values()) {
        unique.set(el.id, el);
      }
      return Array.from(unique.values());
    },
  };
}

function sanitizeGeneratedMap(
  raw: any,
  requestedTheme: string,
  requestedDifficulty: string,
  requestedGameMode: string,
  requestedTimeLimitSec: number | undefined,
  selectedAddons: SelectedAddonInput[],
  aiGeneratedObjects: SanitizedCustomObject[] = [],
  aiCustomTheme?: SanitizedCustomTheme,
  requestedCustomTheme?: SanitizedCustomTheme
) {
  const customResolver = buildCustomAddonResolver(selectedAddons, aiGeneratedObjects);
  let halloweenAllowed = requestedTheme === 'Halloween';
  let christmasAllowed = requestedTheme === 'Christmas';

  for (const addon of selectedAddons) {
    if (addon.id === 'builtin_halloween' || addon.id === 'halloween') {
      halloweenAllowed = true;
    } else if (addon.id === 'builtin_christmas' || addon.id === 'christmas') {
      christmasAllowed = true;
    }
  }

  let finalTheme = 'Grassland';
  let resolvedCustomTheme: SanitizedCustomTheme | undefined = undefined;

  if (requestedCustomTheme) {
    finalTheme = requestedCustomTheme.name;
    resolvedCustomTheme = requestedCustomTheme;
  } else if (
    requestedTheme !== 'Auto' &&
    requestedTheme !== 'Custom' &&
    (VALID_THEMES as readonly string[]).includes(requestedTheme)
  ) {
    finalTheme = requestedTheme;
  } else if (aiCustomTheme && (requestedTheme === 'Custom' || requestedTheme === 'Auto')) {
    finalTheme = aiCustomTheme.name;
    resolvedCustomTheme = aiCustomTheme;
  } else if ((VALID_THEMES as readonly string[]).includes(raw?.theme)) {
    finalTheme = raw.theme;
  } else if (aiCustomTheme) {
    finalTheme = aiCustomTheme.name;
    resolvedCustomTheme = aiCustomTheme;
  }

  if (finalTheme === 'Christmas') christmasAllowed = true;
  if (finalTheme === 'Halloween') halloweenAllowed = true;

  const finalDifficulty =
    requestedDifficulty !== 'Auto' &&
    (VALID_DIFFICULTIES as readonly string[]).includes(requestedDifficulty)
      ? requestedDifficulty
      : (VALID_DIFFICULTIES as readonly string[]).includes(raw?.difficulty)
      ? raw.difficulty
      : 'Normal';

  const finalGameMode =
    requestedGameMode !== 'Auto' &&
    (VALID_GAME_MODES as readonly string[]).includes(requestedGameMode)
      ? requestedGameMode
      : (VALID_GAME_MODES as readonly string[]).includes(raw?.gameMode)
      ? raw.gameMode
      : 'classic';

  const finalTimeLimitSec =
    finalGameMode === 'speed_trial'
      ? clamp(
          Math.round(Number(requestedTimeLimitSec || raw?.timeLimitSec || 45)),
          15,
          300
        )
      : undefined;

  const rawElements: GeneratedElementRaw[] = Array.isArray(raw?.elements)
    ? raw.elements
    : [];

  const cleanedElements: Array<Record<string, any>> = [];
  let hasSpawn = false;
  let hasGoal = false;

  for (let i = 0; i < rawElements.length; i++) {
    const item = rawElements[i];
    if (!item || typeof item.type !== 'string') continue;

    const rawType = item.type.trim();
    const lowerType = rawType.toLowerCase().replace(/\s+/g, '_');

    // Resolve custom add-on element first (by exact ID, lowercase ID, or name)
    let customAddonMeta = customResolver.resolve(rawType);
    let resolvedType = customAddonMeta ? customAddonMeta.id : rawType;

    if (!customAddonMeta) {
      if (STANDARD_ELEMENT_SET.has(lowerType)) {
        resolvedType = lowerType;
      } else if (HALLOWEEN_ELEMENT_SET.has(lowerType) && halloweenAllowed) {
        resolvedType = lowerType;
      } else if (CHRISTMAS_ELEMENT_SET.has(lowerType) && christmasAllowed) {
        resolvedType = lowerType;
      } else if (TYPE_ALIASES[lowerType]) {
        const mapped = TYPE_ALIASES[lowerType];
        if (
          STANDARD_ELEMENT_SET.has(mapped) ||
          (HALLOWEEN_ELEMENT_SET.has(mapped) && halloweenAllowed) ||
          (CHRISTMAS_ELEMENT_SET.has(mapped) && christmasAllowed)
        ) {
          resolvedType = mapped;
        }
      }
    }

    const isStandard = STANDARD_ELEMENT_SET.has(resolvedType);
    const isHal = halloweenAllowed && HALLOWEEN_ELEMENT_SET.has(resolvedType);
    const isXmas = christmasAllowed && CHRISTMAS_ELEMENT_SET.has(resolvedType);

    if (!isStandard && !isHal && !isXmas && !customAddonMeta) {
      continue;
    }

    if (resolvedType === 'spawn') {
      if (hasSpawn) continue;
      hasSpawn = true;
    }
    if (resolvedType === 'flag' || resolvedType === 'coinvault') {
      if (hasGoal) continue;
      hasGoal = true;
      if (finalGameMode === 'coin_hunt') {
        resolvedType = 'coinvault';
      }
    }

    const isTerrain =
      resolvedType === 'grass' ||
      resolvedType === 'ground' ||
      resolvedType === 'platform' ||
      resolvedType === 'lava';

    const x = snapToGrid(clamp(Number(item.x ?? 0), -160, 4800));
    const rawY = clamp(Number(item.y ?? 320), -320, 1200);
    const y = isTerrain ? snapToGrid(rawY) : Math.round(rawY);

    let width = Math.max(16, snapToGrid(Number(item.width ?? 32)));
    let height = Math.max(16, snapToGrid(Number(item.height ?? 32)));

    if (resolvedType === 'spawn') {
      width = 32;
      height = 32;
    } else if (resolvedType === 'flag') {
      width = 40;
      height = 80;
    } else if (resolvedType === 'coinvault') {
      width = 48;
      height = 64;
    } else if (resolvedType === 'spring') {
      width = 32;
      height = 32;
    } else if (resolvedType === 'coin') {
      width = 24;
      height = 24;
    } else if (resolvedType === 'checkpoint') {
      width = 32;
      height = 60;
    } else if (resolvedType === 'chaser' || resolvedType === 'hopper') {
      width = 30;
      height = 30;
    } else if (resolvedType === 'flyer') {
      width = 34;
      height = 26;
    } else if (resolvedType === 'turret') {
      width = 32;
      height = 34;
    } else if (resolvedType === 'spikeball') {
      width = 32;
      height = 32;
    } else if (resolvedType === 'snowman') {
      width = 32;
      height = 48;
    } else if (resolvedType === 'present') {
      width = 26;
      height = 26;
    } else if (resolvedType === 'christmastree') {
      width = 40;
      height = 56;
    } else if (resolvedType === 'candycane') {
      width = 24;
      height = 36;
    } else if (resolvedType === 'pumpkin') {
      width = 24;
      height = 24;
    } else if (resolvedType === 'jackolantern') {
      width = 26;
      height = 26;
    } else if (resolvedType === 'arrow') {
      width = 48;
      height = 48;
    } else if (resolvedType === 'text') {
      width = Math.max(96, width);
      height = 40;
    } else if (resolvedType === 'platform') {
      width = clamp(width, 48, 320);
      height = 24;
    } else if (resolvedType === 'grass' || resolvedType === 'ground') {
      width = clamp(width, 48, 960);
      height = clamp(height, 48, 480);
    } else if (resolvedType === 'lava') {
      width = clamp(width, 48, 960);
      height = clamp(height, 48, 320);
    } else if (resolvedType === 'spike') {
      width = clamp(width, 32, 480);
      height = clamp(height, 24, 64);
    } else if (customAddonMeta) {
      width = customAddonMeta.defaultW || 40;
      height = customAddonMeta.defaultH || 40;
    }

    const elem: Record<string, any> = {
      id: `ai_el_${Date.now()}_${i}`,
      type: resolvedType,
      x,
      y,
      width,
      height,
    };

    if (resolvedType === 'spike') {
      const dir = item.spikeDir;
      elem.spikeDir =
        dir === 'up' || dir === 'down' || dir === 'left' || dir === 'right'
          ? dir
          : 'up';
    }
    if (
      resolvedType === 'chaser' ||
      resolvedType === 'hopper' ||
      resolvedType === 'flyer' ||
      resolvedType === 'spikeball'
    ) {
      elem.chaseSpeed = clamp(Number(item.chaseSpeed ?? 2.4), 1.4, 4.2);
      elem.patrolRange = clamp(Number(item.patrolRange ?? 120), 40, 280);
      elem.detectionRange = clamp(
        Number(item.detectionRange ?? 340),
        200,
        480
      );
    }
    if (resolvedType === 'turret') {
      elem.detectionRange = clamp(Number(item.detectionRange ?? 380), 200, 520);
      elem.fireIntervalMs = clamp(Number(item.fireIntervalMs ?? 1800), 900, 4000);
    }
    if (resolvedType === 'text') {
      elem.text =
        typeof item.text === 'string' && item.text.trim()
          ? item.text.trim().slice(0, 32)
          : 'Go!';
      elem.color =
        typeof item.color === 'string' && item.color.startsWith('#')
          ? item.color
          : '#38bdf8';
      elem.rotation = Number.isFinite(Number(item.rotation))
        ? Number(item.rotation)
        : 0;
      elem.fontSize = 20;
      elem.behavior = 'decor';
    }
    if (resolvedType === 'arrow') {
      elem.color =
        typeof item.color === 'string' && item.color.startsWith('#')
          ? item.color
          : '#38bdf8';
      elem.rotation = Number.isFinite(Number(item.rotation))
        ? Number(item.rotation)
        : 0;
      elem.behavior = 'decor';
    }
    if (customAddonMeta) {
      elem.customName = customAddonMeta.name;
      elem.behavior = customAddonMeta.behavior;
      if (customAddonMeta.imageDataUrl) {
        elem.customImg = customAddonMeta.imageDataUrl;
      }
    }

    cleanedElements.push(elem);
  }

  // Ensure valid solid terrain exists
  const solidBlocks = cleanedElements.filter(
    (e) =>
      e.type === 'grass' ||
      e.type === 'ground' ||
      e.type === 'platform' ||
      e.behavior === 'solid'
  );

  if (solidBlocks.length === 0) {
    cleanedElements.unshift(
      {
        id: `ai_base_start_${Date.now()}`,
        type: 'grass',
        x: 32,
        y: 448,
        width: 288,
        height: 160,
      },
      {
        id: `ai_base_end_${Date.now()}`,
        type: 'grass',
        x: 448,
        y: 448,
        width: 288,
        height: 160,
      }
    );
  }

  const sortedSolids = cleanedElements
    .filter(
      (e) => e.type === 'grass' || e.type === 'ground' || e.behavior === 'solid'
    )
    .sort((a, b) => a.x - b.x);

  const leftmostSolid = sortedSolids[0] || solidBlocks[0];
  const rightmostSolid =
    sortedSolids[sortedSolids.length - 1] || solidBlocks[solidBlocks.length - 1];

  if (!hasSpawn && leftmostSolid) {
    cleanedElements.unshift({
      id: `ai_spawn_${Date.now()}`,
      type: 'spawn',
      x: snapToGrid(leftmostSolid.x + 32),
      y: snapToGrid(leftmostSolid.y - 48),
      width: 32,
      height: 32,
    });
  }

  if (!hasGoal && rightmostSolid) {
    if (finalGameMode === 'coin_hunt') {
      cleanedElements.push({
        id: `ai_vault_${Date.now()}`,
        type: 'coinvault',
        x: snapToGrid(
          rightmostSolid.x + Math.max(32, rightmostSolid.width - 80)
        ),
        y: rightmostSolid.y - 64,
        width: 48,
        height: 64,
      });
    } else {
      cleanedElements.push({
        id: `ai_flag_${Date.now()}`,
        type: 'flag',
        x: snapToGrid(
          rightmostSolid.x + Math.max(32, rightmostSolid.width - 80)
        ),
        y: rightmostSolid.y - 80,
        width: 40,
        height: 80,
      });
    }
  }

  // In coin_hunt mode (or if a coinvault is present), guarantee reachable coins exist
  const hasVaultOrCoinHunt =
    finalGameMode === 'coin_hunt' ||
    cleanedElements.some((e) => e.type === 'coinvault');
  if (hasVaultOrCoinHunt) {
    const coinCount = cleanedElements.filter(
      (e) => e.type === 'coin' || e.type === 'present' || e.behavior === 'coin'
    ).length;
    if (coinCount === 0 && sortedSolids.length > 0) {
      const targetBlocks = sortedSolids.slice(0, 4);
      targetBlocks.forEach((b, idx) => {
        cleanedElements.push({
          id: `ai_autocoins_${Date.now()}_${idx}`,
          type: 'coin',
          x: snapToGrid(b.x + Math.max(48, Math.floor(b.width / 2) - 12)),
          y: b.y - 44,
          width: 24,
          height: 24,
        });
      });
    }
  }

  // Flush-snap surface-mounted elements onto their supporting solid/platform block
  const allSurfaces = cleanedElements.filter(
    (e) =>
      e.type === 'grass' ||
      e.type === 'ground' ||
      e.type === 'platform' ||
      e.behavior === 'solid'
  );
  const surfaceMountedTypes = new Set([
    'flag',
    'coinvault',
    'checkpoint',
    'spring',
    'chaser',
    'hopper',
    'turret',
    'spikeball',
    'snowman',
    'christmastree',
    'candycane',
    'pumpkin',
    'jackolantern',
  ]);
  for (const elem of cleanedElements) {
    const isSurfaceItem =
      surfaceMountedTypes.has(elem.type) ||
      (elem.type === 'spike' && (!elem.spikeDir || elem.spikeDir === 'up')) ||
      (elem.behavior &&
        (elem.behavior === 'decor' ||
          elem.behavior === 'spring' ||
          elem.behavior === 'hazard') &&
        elem.type !== 'text' &&
        elem.type !== 'arrow');

    if (!isSurfaceItem) continue;

    const elemCenterX = elem.x + elem.width / 2;
    const elemBottom = elem.y + elem.height;
    let bestBlock: Record<string, any> | null = null;
    let bestDist = 24;

    for (const block of allSurfaces) {
      if (elemCenterX >= block.x && elemCenterX <= block.x + block.width) {
        const dist = Math.abs(elemBottom - block.y);
        if (dist <= bestDist) {
          bestDist = dist;
          bestBlock = block;
        }
      }
    }
    if (bestBlock) {
      elem.y = bestBlock.y - elem.height;
    }
  }

  // Ensure no lethal hazard spawns right on top of player spawn
  const spawnElem = cleanedElements.find((e) => e.type === 'spawn');
  const safeElements = cleanedElements.filter((e) => {
    if (!spawnElem) return true;
    const isHazard =
      e.type === 'spike' ||
      e.type === 'lava' ||
      e.type === 'chaser' ||
      e.type === 'hopper' ||
      e.type === 'flyer' ||
      e.type === 'turret' ||
      e.type === 'spikeball' ||
      e.behavior === 'hazard';
    if (!isHazard) return true;
    const overlapsSpawn =
      e.x < spawnElem.x + spawnElem.width + 64 &&
      e.x + e.width > spawnElem.x - 48 &&
      e.y < spawnElem.y + spawnElem.height + 32 &&
      e.y + e.height > spawnElem.y - 32;
    return !overlapsSpawn;
  });

  const safeTitle =
    typeof raw?.title === 'string' && raw.title.trim()
      ? raw.title.trim().slice(0, 56)
      : 'Game.ai Level';
  const safeDescription =
    typeof raw?.description === 'string' && raw.description.trim()
      ? raw.description.trim().slice(0, 220)
      : 'Designed by Game.ai';

  return {
    title: safeTitle,
    description: safeDescription,
    theme: finalTheme,
    ...(resolvedCustomTheme ? { customTheme: resolvedCustomTheme } : {}),
    difficulty: finalDifficulty,
    gameMode: finalGameMode,
    ...(typeof finalTimeLimitSec === 'number' ? { timeLimitSec: finalTimeLimitSec } : {}),
    elements: safeElements,
  };
}

const GROQ_PREFERRED_MODELS = [
  'openai/gpt-oss-120b',
  'llama-3.1-8b-instant',
  'openai/gpt-oss-20b',
  'qwen/qwen3-32b',
  'meta-llama/llama-4-scout-17b-16e-instruct',
  'meta-llama/llama-4-maverick-17b-128e-instruct',
];

function isGroqChatModel(modelId: string): boolean {
  const lower = String(modelId || '').toLowerCase();
  if (!lower) return false;
  return (
    !lower.includes('whisper') &&
    !lower.includes('tts') &&
    !lower.includes('guard') &&
    !lower.includes('safeguard') &&
    !lower.includes('orpheus') &&
    !lower.includes('embed')
  );
}

async function fetchAvailableGroqModels(apiKey: string): Promise<string[]> {
  const resp = await fetch('https://api.groq.com/openai/v1/models', {
    headers: {
      authorization: `Bearer ${apiKey}`,
    },
  });
  const body = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    const err: any = new Error(body?.error?.message || `Groq models check failed (${resp.status}).`);
    err.status = resp.status;
    throw err;
  }
  const rawList: string[] = Array.isArray(body?.data)
    ? body.data
        .map((item: any) => String(item?.id || '').trim())
        .filter((id: string) => isGroqChatModel(id))
    : [];
  return rawList;
}

function pickBestGroqModel(available: string[], exclude: Set<string> = new Set()): string {
  for (const preferred of GROQ_PREFERRED_MODELS) {
    if (available.includes(preferred) && !exclude.has(preferred)) {
      return preferred;
    }
  }
  const anyRemaining = available.find((m) => !exclude.has(m));
  if (anyRemaining) return anyRemaining;
  const fallbackPreferred = GROQ_PREFERRED_MODELS.find((m) => !exclude.has(m));
  return fallbackPreferred || 'llama-3.1-8b-instant';
}

async function callGroqJson(
  systemInstruction: string,
  userMessage: string
): Promise<{ data: any; usage: { promptTokens: number; outputTokens: number; totalTokens: number } }> {
  const apiKey = getProviderApiKey('groq');
  if (!apiKey) {
    const err: any = new Error(
      'GROQ_API_KEY is not configured in Settings > Secrets. Reset to GAME.AI or add GROQ_API_KEY on the server.'
    );
    err.status = 400;
    throw err;
  }

  const tStart = Date.now();
  const triedModels = new Set<string>();
  let currentModel = PROVIDER_CONFIG.groq.model;
  let availableModels: string[] | null = null;
  let useJsonFormat = true;

  try {
    for (let attempt = 0; attempt < 4; attempt++) {
      triedModels.add(currentModel);
      const payload: Record<string, any> = {
        model: currentModel,
        messages: [
          {
            role: 'system',
            content: `${systemInstruction}\n\nIMPORTANT: Respond with ONLY a valid JSON object matching the requested schema.`,
          },
          { role: 'user', content: userMessage },
        ],
      };
      if (useJsonFormat) {
        payload.response_format = { type: 'json_object' };
      }

      const resp = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify(payload),
      });
      const body = await resp.json().catch(() => ({}));

      if (!resp.ok) {
        const errMsg = String(body?.error?.message || `Groq request failed with status ${resp.status}.`);
        const errCode = String(body?.error?.code || '');
        const lowerMsg = errMsg.toLowerCase();

        const isModelError =
          resp.status === 404 ||
          errCode === 'model_not_found' ||
          lowerMsg.includes('does not exist') ||
          lowerMsg.includes('decommissioned') ||
          lowerMsg.includes('model_not_found') ||
          lowerMsg.includes('not found');

        if (isModelError && attempt < 3) {
          if (!availableModels) {
            try {
              availableModels = await fetchAvailableGroqModels(apiKey);
            } catch {
              availableModels = [];
            }
          }
          const nextModel = pickBestGroqModel(availableModels, triedModels);
          if (nextModel && !triedModels.has(nextModel)) {
            console.warn(`[Game.ai] Groq model "${currentModel}" unavailable, switching to "${nextModel}"`);
            currentModel = nextModel;
            PROVIDER_CONFIG.groq.model = nextModel;
            continue;
          }
        }

        const isJsonFormatError =
          useJsonFormat &&
          resp.status === 400 &&
          (lowerMsg.includes('response_format') || lowerMsg.includes('json_object'));

        if (isJsonFormatError && attempt < 3) {
          useJsonFormat = false;
          continue;
        }

        const err: any = new Error(errMsg);
        err.status = resp.status;
        throw err;
      }

      PROVIDER_CONFIG.groq.model = currentModel;
      const text = String(body?.choices?.[0]?.message?.content || '');
      const promptTokens = Number(body?.usage?.prompt_tokens || 0);
      const outputTokens = Number(body?.usage?.completion_tokens || 0);
      const totalTokens = Number(body?.usage?.total_tokens || promptTokens + outputTokens);
      recordProviderSuccess(
        'groq',
        promptTokens,
        outputTokens,
        totalTokens,
        Date.now() - tStart
      );
      return {
        data: extractJsonObjectFromText(text),
        usage: { promptTokens, outputTokens, totalTokens },
      };
    }

    throw new Error('Groq could not complete the request with an active model.');
  } catch (err: any) {
    recordProviderFailure('groq', err);
    throw err;
  }
}

async function callChatGptJson(
  systemInstruction: string,
  userMessage: string
): Promise<{ data: any; usage: { promptTokens: number; outputTokens: number; totalTokens: number } }> {
  const apiKey = getProviderApiKey('chatgpt');
  if (!apiKey) {
    const err: any = new Error(
      'OPENAI_API_KEY is not configured in Settings > Secrets. Reset to GAME.AI or add OPENAI_API_KEY on the server.'
    );
    err.status = 400;
    throw err;
  }
  const tStart = Date.now();
  try {
    const resp = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: PROVIDER_CONFIG.chatgpt.model,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content: `${systemInstruction}\n\nIMPORTANT: Respond with ONLY a valid JSON object matching the requested schema.`,
          },
          { role: 'user', content: userMessage },
        ],
      }),
    });
    const body = await resp.json().catch(() => ({}));
    if (!resp.ok) {
      const err: any = new Error(
        body?.error?.message || `ChatGPT request failed with status ${resp.status}.`
      );
      err.status = resp.status;
      throw err;
    }
    const text = String(body?.choices?.[0]?.message?.content || '');
    const promptTokens = Number(body?.usage?.prompt_tokens || 0);
    const outputTokens = Number(body?.usage?.completion_tokens || 0);
    const totalTokens = Number(body?.usage?.total_tokens || promptTokens + outputTokens);
    recordProviderSuccess(
      'chatgpt',
      promptTokens,
      outputTokens,
      totalTokens,
      Date.now() - tStart
    );
    return {
      data: extractJsonObjectFromText(text),
      usage: { promptTokens, outputTokens, totalTokens },
    };
  } catch (err: any) {
    recordProviderFailure('chatgpt', err);
    throw err;
  }
}

async function requestLevelFromProvider(
  provider: AiProviderId,
  prompt: string,
  requestedTheme: string,
  requestedDifficulty: string,
  requestedGameMode: string,
  selectedAddons: SelectedAddonInput[],
  communityTrainingSection: string,
  allowCustomProps: boolean,
  allowCustomTheme: boolean,
  requestedCustomThemeName?: string,
  customTrainingSection?: string,
  extraFeedback?: string
) {
  const systemInstruction = buildGameAiSystemInstruction(
    requestedTheme,
    requestedDifficulty,
    requestedGameMode,
    selectedAddons,
    communityTrainingSection,
    allowCustomProps,
    allowCustomTheme,
    requestedCustomThemeName,
    customTrainingSection
  );
  const allowedTypeEnum = buildAllowedTypeEnum(requestedTheme, selectedAddons);
  if (allowCustomProps) {
    allowedTypeEnum.push('ai_obj_1..ai_obj_6 (from customObjects)');
  }

  const userMessage = extraFeedback
    ? `Design a playable LevelCraft platformer level for this request:\n"${prompt}"\n\nIMPORTANT CORRECTION: ${extraFeedback}`
    : `Design a playable LevelCraft platformer level for this request:\n"${prompt}"`;

  if (provider === 'groq' || provider === 'chatgpt') {
    const jsonContract = `\n\nReturn a single JSON object with keys:
- "title" (string, max 50 chars, no emojis)
- "description" (string, no emojis)
- "theme" (string: Grassland, Volcano, Cyber, Underground, Halloween, Christmas, or customTheme.name)
- "difficulty" (Easy | Normal | Hard | Insane)
- "gameMode" (classic | coin_hunt | speed_trial | hardcore | low_gravity)
- optional "timeLimitSec" (number 30..90 if speed_trial)
- "elements" (array of 22-42 objects, each with { type, x, y, width, height, plus optional spikeDir, text, color, rotation, chaseSpeed, patrolRange, detectionRange, fireIntervalMs }; each type MUST be one of: ${allowedTypeEnum.join(', ')})
${allowCustomProps ? '- "customObjects" (array of 3-6 objects with { id, name, desc, behavior, width, height, svgCode })' : ''}
${allowCustomTheme ? '- "customTheme" ({ name, description, skyTop, skyMid, skyBottom, groundColor, grassTopColor, grassHighlight, platformColor, platformHighlight, accentColor, celestialType, celestialColor, silhouetteType, silhouetteColor, particleType, particleColor }) and "customColors" ([{ name, hex }])' : ''}`;

    const fullSystem = `${systemInstruction}${jsonContract}`;
    const result =
      provider === 'groq'
        ? await callGroqJson(fullSystem, userMessage)
        : await callChatGptJson(fullSystem, userMessage);
    return result.data;
  }

  const ai = getAiClient();
  const schemaProperties: Record<string, any> = {
    title: {
      type: Type.STRING,
      description: 'Creative level title without emojis (max 50 chars).',
    },
    description: {
      type: Type.STRING,
      description: 'Short exciting level description without emojis.',
    },
    theme: {
      type: Type.STRING,
      description:
        'One of: Grassland, Volcano, Cyber, Underground, Halloween, Christmas.',
    },
    difficulty: {
      type: Type.STRING,
      description: 'One of: Easy, Normal, Hard, Insane.',
    },
    gameMode: {
      type: Type.STRING,
      description:
        'One of: classic, coin_hunt, speed_trial, hardcore, low_gravity.',
    },
    timeLimitSec: {
      type: Type.NUMBER,
      description: 'Countdown seconds (30-90) when gameMode is speed_trial.',
    },
    elements: {
      type: Type.ARRAY,
      description: `Full playable 5-section platformer course of 22 to 42 elements spanning from spawn near X=64 to flag/coinvault at X>=1800. Each element type MUST be one of: ${allowedTypeEnum.join(', ')}.`,
      items: {
        type: Type.OBJECT,
        properties: {
          type: { type: Type.STRING },
          x: { type: Type.NUMBER },
          y: { type: Type.NUMBER },
          width: { type: Type.NUMBER },
          height: { type: Type.NUMBER },
          spikeDir: { type: Type.STRING },
          text: { type: Type.STRING },
          color: { type: Type.STRING },
          rotation: { type: Type.NUMBER },
          chaseSpeed: { type: Type.NUMBER },
          patrolRange: { type: Type.NUMBER },
          detectionRange: { type: Type.NUMBER },
          fireIntervalMs: { type: Type.NUMBER },
        },
        required: ['type', 'x', 'y', 'width', 'height'],
      },
    },
  };

  const requiredFields = ['title', 'description', 'theme', 'difficulty', 'elements'];
  if (allowCustomProps) {
    schemaProperties.customObjects = {
      type: Type.ARRAY,
      description:
        '3 to 6 custom props or interactive objects designed and SVG-coded by Game.ai specifically for this prompt and theme.',
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          name: { type: Type.STRING },
          desc: { type: Type.STRING },
          behavior: { type: Type.STRING },
          width: { type: Type.NUMBER },
          height: { type: Type.NUMBER },
          svgCode: { type: Type.STRING },
        },
        required: ['id', 'name', 'behavior', 'width', 'height', 'svgCode'],
      },
    };
    requiredFields.push('customObjects');
  }
  if (allowCustomTheme) {
    schemaProperties.customTheme = {
      type: Type.OBJECT,
      description: 'Original custom visual theme designed by Game.ai to match the prompt.',
      properties: {
        name: { type: Type.STRING },
        description: { type: Type.STRING },
        skyTop: { type: Type.STRING },
        skyMid: { type: Type.STRING },
        skyBottom: { type: Type.STRING },
        groundColor: { type: Type.STRING },
        grassTopColor: { type: Type.STRING },
        grassHighlight: { type: Type.STRING },
        platformColor: { type: Type.STRING },
        platformHighlight: { type: Type.STRING },
        accentColor: { type: Type.STRING },
        celestialType: { type: Type.STRING },
        celestialColor: { type: Type.STRING },
        silhouetteType: { type: Type.STRING },
        silhouetteColor: { type: Type.STRING },
        particleType: { type: Type.STRING },
        particleColor: { type: Type.STRING },
      },
      required: [
        'name',
        'skyTop',
        'skyMid',
        'skyBottom',
        'groundColor',
        'grassTopColor',
        'grassHighlight',
        'platformColor',
        'platformHighlight',
        'accentColor',
        'celestialType',
        'celestialColor',
        'silhouetteType',
        'silhouetteColor',
        'particleType',
        'particleColor',
      ],
    };
    schemaProperties.customColors = {
      type: Type.ARRAY,
      description: '2 to 3 matching hex colors inspired by the theme.',
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          hex: { type: Type.STRING },
        },
        required: ['name', 'hex'],
      },
    };
    requiredFields.push('customTheme');
  }

  let response: any;
  const maxAttempts = 3;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const reqStart = Date.now();
    try {
      response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: userMessage,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: schemaProperties,
            required: requiredFields,
          },
        },
      });
      const u = response?.usageMetadata;
      recordProviderSuccess(
        'gameai',
        Number(u?.promptTokenCount || 0),
        Number(u?.candidatesTokenCount || 0),
        Number(u?.totalTokenCount || 0),
        Date.now() - reqStart
      );
      break;
    } catch (err: any) {
      recordProviderFailure('gameai', err);
      const msg = String(err?.message || '');
      const status = Number(
        err?.status ||
          err?.code ||
          (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')
            ? 429
            : msg.includes('503')
            ? 503
            : 0)
      );
      const isRetryable = status === 429 || status === 503;
      if (!isRetryable || attempt === maxAttempts) {
        throw err;
      }
      const matchHint = msg.match(/retry\s+in\s+([\d.]+)s/i) || msg.match(/retryDelay["']?\s*:\s*["']?(\d+)s/i);
      const hintedMs = matchHint ? Math.ceil(Number(matchHint[1]) * 1000) + 500 : 0;
      const delayMs = Math.min(25000, Math.max(attempt * 3000, hintedMs));
      console.warn(
        `[Game.ai] Transient Gemini status ${status} on attempt ${attempt}, retrying in ${delayMs}ms...`
      );
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }

  const rawText = (response?.text ?? '').trim();
  if (!rawText) {
    throw new Error('Game.ai returned an empty response. Please try again.');
  }

  return JSON.parse(rawText);
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // Game.ai Community Training Stats Route
  app.get('/api/game-ai/training-stats', async (req, res) => {
    try {
      const refresh = req.query?.refresh === 'true';
      const corpus = await loadCommunityCorpus(refresh);
      res.json(corpus.stats);
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Could not load training stats.' });
    }
  });

  // Game.ai Server Quota & Usage Status Route (never exposes server API keys)
  app.get('/api/game-ai/quota', async (req, res) => {
    const provider = normalizeProviderId(req.query?.provider);
    const doProbe = req.query?.probe === 'true';

    if (doProbe && isProviderConfigured(provider)) {
      const probeStart = Date.now();
      const tracker = quotaTrackers[provider];
      try {
        if (provider === 'gameai') {
          const ai = getAiClient();
          await ai.models.countTokens({
            model: PROVIDER_CONFIG.gameai.model,
            contents: 'LevelCraft API quota health probe.',
          });
        } else if (provider === 'groq') {
          const available = await fetchAvailableGroqModels(getProviderApiKey('groq'));
          if (available.length > 0 && !available.includes(PROVIDER_CONFIG.groq.model)) {
            PROVIDER_CONFIG.groq.model = pickBestGroqModel(available);
          }
        } else if (provider === 'chatgpt') {
          const resp = await fetch('https://api.openai.com/v1/models', {
            headers: {
              authorization: `Bearer ${getProviderApiKey('chatgpt')}`,
            },
          });
          if (!resp.ok) {
            const body = await resp.json().catch(() => ({}));
            const err: any = new Error(body?.error?.message || `ChatGPT probe failed (${resp.status}).`);
            err.status = resp.status;
            throw err;
          }
        }
        tracker.status = 'ready';
        tracker.cooldownUntilMs = 0;
        tracker.lastErrorMessage = null;
        tracker.lastLatencyMs = Date.now() - probeStart;
        tracker.lastCheckedAt = new Date().toISOString();
      } catch (err: any) {
        recordProviderFailure(provider, err);
      }
    }
    res.json(getQuotaSnapshot(provider));
  });

  // Game.ai Map Generation Route
  app.post('/api/game-ai/generate', async (req, res) => {
    try {
      const provider = normalizeProviderId(req.body?.provider);
      const prompt = String(req.body?.prompt || '').trim();
      const requestedTheme = String(req.body?.theme || 'Auto');
      const requestedDifficulty = String(req.body?.difficulty || 'Auto');
      const requestedGameMode = String(req.body?.gameMode || 'Auto');
      const requestedTimeLimitSec =
        typeof req.body?.timeLimitSec === 'number' ? req.body.timeLimitSec : undefined;
      const allowCustomProps = Boolean(req.body?.allowCustomProps);
      const requestedCustomThemeRaw = req.body?.customTheme;
      const requestedCustomTheme = requestedCustomThemeRaw
        ? sanitizeAiCustomTheme(requestedCustomThemeRaw)
        : undefined;
      const allowCustomTheme =
        !requestedCustomTheme &&
        (requestedTheme === 'Custom' || (allowCustomProps && requestedTheme === 'Auto'));
      const selectedAddons: SelectedAddonInput[] = Array.isArray(
        req.body?.selectedAddons
      )
        ? req.body.selectedAddons
        : [];

      const rawTrainInstructions = stripEmojis(
        String(req.body?.trainingInstructions || '')
      ).slice(0, 1200);
      const rawCompiledPlaybook = stripEmojis(
        String(req.body?.compiledPlaybook || '')
      ).slice(0, 1400);
      const rawTrainDirectives: string[] = Array.isArray(req.body?.trainingDirectives)
        ? req.body.trainingDirectives
            .map((d: any) => stripEmojis(String(d || '')).slice(0, 80))
            .filter(Boolean)
            .slice(0, 10)
        : [];

      const customTrainingParts: string[] = [];
      if (rawCompiledPlaybook) {
        customTrainingParts.push(`Trained Playbook: ${rawCompiledPlaybook}`);
      }
      if (rawTrainInstructions && rawTrainInstructions !== rawCompiledPlaybook) {
        customTrainingParts.push(`User Architect Instructions: ${rawTrainInstructions}`);
      }
      if (rawTrainDirectives.length > 0) {
        customTrainingParts.push(
          `Mandatory Style Directives:\n${rawTrainDirectives.map((d) => `- ${d}`).join('\n')}`
        );
      }
      const customTrainingSection =
        customTrainingParts.length > 0
          ? `=== USER-TRAINED GAME.AI ARCHITECT PLAYBOOK (HIGH PRIORITY) ===\nFollow these user-trained rules closely when constructing the map:\n${customTrainingParts.join('\n')}`
          : '';

      if (!prompt) {
        res.status(400).json({ error: 'Please describe the map you want Game.ai to create.' });
        return;
      }

      const corpus = await loadCommunityCorpus();
      const { promptSection, referenceTitles } = selectCommunityTrainingExamples(
        corpus,
        requestedTheme,
        requestedDifficulty,
        prompt
      );

      console.log(
        `[Game.ai] provider=${provider}; Trained on ${corpus.stats.totalMapsCount} community maps (${corpus.stats.verifiedMapsCount} verified); userTrained=${Boolean(customTrainingSection)}; mode=${requestedGameMode}; allowCustomProps=${allowCustomProps}; allowCustomTheme=${allowCustomTheme}; refs=${JSON.stringify(referenceTitles)}`
      );

      let parsed = await requestLevelFromProvider(
        provider,
        prompt,
        requestedTheme,
        requestedDifficulty,
        requestedGameMode,
        selectedAddons,
        promptSection,
        allowCustomProps,
        allowCustomTheme,
        requestedCustomTheme?.name,
        customTrainingSection
      );

      let aiCustomObjects = allowCustomProps
        ? sanitizeAiCustomObjects(parsed?.customObjects)
        : [];
      let aiCustomTheme = allowCustomTheme
        ? sanitizeAiCustomTheme(parsed?.customTheme)
        : undefined;
      let aiCustomColors = allowCustomTheme
        ? sanitizeAiCustomColors(parsed?.customColors)
        : [];

      let sanitized = sanitizeGeneratedMap(
        parsed,
        requestedTheme,
        requestedDifficulty,
        requestedGameMode,
        requestedTimeLimitSec,
        selectedAddons,
        aiCustomObjects,
        aiCustomTheme,
        requestedCustomTheme
      );

      // Verify full level structure (must have enough elements and meaningful distance to goal)
      const spawnEl = sanitized.elements.find((e) => e.type === 'spawn');
      const goalEl = sanitized.elements.find(
        (e) => e.type === 'flag' || e.type === 'coinvault'
      );
      const span =
        spawnEl && goalEl ? Math.abs(goalEl.x - spawnEl.x) : 0;

      console.log(
        `[Game.ai] Pass 1: "${sanitized.title}" (${sanitized.theme}, ${sanitized.gameMode}) -> ${sanitized.elements.length} elements, ${aiCustomObjects.length} customObjects, span=${span}px`
      );

      if (sanitized.elements.length < 14 || span < 600) {
        parsed = await requestLevelFromProvider(
          provider,
          prompt,
          requestedTheme,
          requestedDifficulty,
          requestedGameMode,
          selectedAddons,
          promptSection,
          allowCustomProps,
          allowCustomTheme,
          requestedCustomTheme?.name,
          customTrainingSection,
          `Your previous draft only had ${sanitized.elements.length} elements and ${span}px span. Generate a COMPLETE 5-section level with 22-40 elements where spawn is around X=80 and the goal flag/coinvault is far to the right at X >= 1800, actively using the selected theme, gameMode, add-ons${allowCustomProps ? ', and customObjects' : ''}.`
        );
        aiCustomObjects = allowCustomProps
          ? sanitizeAiCustomObjects(parsed?.customObjects)
          : [];
        aiCustomTheme = allowCustomTheme
          ? sanitizeAiCustomTheme(parsed?.customTheme)
          : undefined;
        aiCustomColors = allowCustomTheme
          ? sanitizeAiCustomColors(parsed?.customColors)
          : [];
        sanitized = sanitizeGeneratedMap(
          parsed,
          requestedTheme,
          requestedDifficulty,
          requestedGameMode,
          requestedTimeLimitSec,
          selectedAddons,
          aiCustomObjects,
          aiCustomTheme,
          requestedCustomTheme
        );
        const s2 = sanitized.elements.find((e) => e.type === 'spawn');
        const f2 = sanitized.elements.find(
          (e) => e.type === 'flag' || e.type === 'coinvault'
        );
        const span2 = s2 && f2 ? Math.abs(f2.x - s2.x) : 0;
        console.log(
          `[Game.ai] Pass 2: "${sanitized.title}" (${sanitized.theme}, ${sanitized.gameMode}) -> ${sanitized.elements.length} elements, ${aiCustomObjects.length} customObjects, span=${span2}px`
        );
      }

      const generatedCustomObjects = aiCustomObjects.map((o) => ({
        id: o.id,
        name: o.name,
        desc: o.desc,
        imageDataUrl: o.imageDataUrl,
        behavior: o.behavior,
        defaultW: o.defaultW,
        defaultH: o.defaultH,
      }));

      res.json({
        ...sanitized,
        generatedCustomObjects,
        generatedCustomColors: aiCustomColors,
        trainingInfo: {
          totalMapsCount: corpus.stats.totalMapsCount,
          verifiedMapsCount: corpus.stats.verifiedMapsCount,
          referenceTitles,
        },
      });
    } catch (err: any) {
      console.error('Game.ai generation error:', err);
      const msg =
        err?.message || 'Game.ai encountered an error generating your map.';
      res.status(err?.status || 500).json({ error: msg });
    }
  });

  // Game.ai Advanced Plugin Generator Route (Visual Shapes + Word Blocks + Script)
  app.post('/api/game-ai/plugin', async (req, res) => {
    try {
      const provider = normalizeProviderId(req.body?.provider);
      const prompt = stripEmojis(String(req.body?.prompt || '')).trim();
      if (!prompt) {
        res.status(400).json({ error: 'Please describe the plugin item you want Game.ai to code.' });
        return;
      }

      const validBehaviors = new Set(['solid', 'hazard', 'spring', 'decor', 'coin']);
      const validKinds = new Set(['circle', 'ring', 'rect', 'triangle', 'star']);
      const validBlockTypes = new Set([
        'on_start', 'on_tick', 'on_touch', 'on_jump', 'on_near',
        'if_then', 'if_then_else', 'repeat_times', 'repeat_until', 'forever', 'wait_sec',
        'move_item', 'oscillate_item', 'chase_player', 'launch_player', 'give_coin',
        'hurt_player', 'win_level', 'set_gravity', 'set_speed', 'grant_shield',
        'spawn_particles', 'play_sound', 'show_message', 'hide_item', 'show_item',
        'set_var', 'change_var', 'reset_position',
      ]);
      const validConditions = new Set([
        'touching_player', 'not_touching_player', 'player_falling', 'player_grounded',
        'player_near', 'coins_at_least', 'timer_greater_than', 'counter_equals',
        'counter_greater_than', 'item_visible', 'random_chance', 'always',
      ]);

      const pluginSystemInstruction = `You are Game.ai Plugin Architect for LevelCraft.
Design a creative, playable custom item plugin with:
1. Visual Design Studio vector shapes positioned in a 0..100 coordinate canvas (center is x=50, y=50). Use layered circles, rings, stars, triangles, and rects with vivid colors and zero emojis.
2. Working visual Word Blocks that implement the requested behavior.
Event root block types: on_start, on_tick, on_touch, on_jump, on_near (put child blocks inside "children").
Control block types (nest inside events): if_then, if_then_else (uses children + elseChildren), repeat_times (count), repeat_until (condition + conditionValue + children), forever (children), wait_sec (seconds).
Action block types: move_item (dx, dy), oscillate_item (axis: 'horizontal'|'vertical', range, speed), chase_player (speed), launch_player (vx, vy), give_coin (amount), hurt_player, win_level, set_gravity (scale 0.2..2.5), set_speed (scale 0.4..2.5), grant_shield (seconds), spawn_particles (color, amount), play_sound (soundName: 'jump'|'coin'|'spring'|'checkpoint'|'victory'), show_message (text, no emojis), hide_item, show_item, set_var (amount), change_var (amount), reset_position.
Conditions: touching_player, not_touching_player, player_falling, player_grounded, player_near (conditionValue px), coins_at_least (conditionValue), timer_greater_than (conditionValue sec), counter_equals (conditionValue), counter_greater_than (conditionValue), item_visible, random_chance (conditionValue 0..100), always.

Return ONLY valid JSON with:
{
  "pluginTitle": "short title without emojis",
  "pluginDescription": "concise description without emojis",
  "itemName": "item name without emojis",
  "itemDescription": "short item description without emojis",
  "baseBehavior": "decor" | "solid" | "hazard" | "spring" | "coin",
  "shapes": [{ "kind": "circle|ring|rect|triangle|star", "x": 50, "y": 50, "radius": 24, "width": 48, "height": 48, "color": "#38bdf8", "strokeColor": "#ffffff", "strokeWidth": 2, "opacity": 1, "rotation": 0 }],
  "blocks": [{ "type": "on_start|on_tick|on_touch|...", ... }]
}`;

      const userPrompt = `Build a complete custom item plugin for: "${prompt}"`;

      let rawData: any;
      if (provider === 'groq') {
        rawData = (await callGroqJson(pluginSystemInstruction, userPrompt)).data;
      } else if (provider === 'chatgpt') {
        rawData = (await callChatGptJson(pluginSystemInstruction, userPrompt)).data;
      } else {
        const ai = getAiClient();
        const resp = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: userPrompt,
          config: {
            systemInstruction: pluginSystemInstruction,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
          },
        });
        const text = (resp?.text ?? '{}').trim();
        rawData = extractJsonObjectFromText(text);
      }

      const sanitizeShapes = (arr: any) => {
        if (!Array.isArray(arr) || arr.length === 0) {
          return [
            { id: `shp_${Date.now()}_1`, kind: 'circle', x: 50, y: 50, radius: 34, width: 68, height: 68, color: '#38bdf8', strokeColor: '#e0f2fe', strokeWidth: 3, opacity: 1, rotation: 0 },
            { id: `shp_${Date.now()}_2`, kind: 'star', x: 50, y: 50, radius: 18, width: 36, height: 36, color: '#facc15', strokeColor: '#ffffff', strokeWidth: 1.5, opacity: 1, rotation: 0 },
          ];
        }
        return arr.slice(0, 10).map((s: any, idx: number) => ({
          id: `shp_${Date.now()}_${idx}`,
          kind: validKinds.has(String(s?.kind)) ? String(s.kind) : 'circle',
          x: clamp(Number(s?.x ?? 50), 8, 92),
          y: clamp(Number(s?.y ?? 50), 8, 92),
          radius: clamp(Number(s?.radius ?? 22), 4, 48),
          width: clamp(Number(s?.width ?? 44), 8, 96),
          height: clamp(Number(s?.height ?? 44), 8, 96),
          color: sanitizeHexColor(s?.color, '#38bdf8'),
          strokeColor: s?.strokeColor ? sanitizeHexColor(s.strokeColor, '#ffffff') : undefined,
          strokeWidth: clamp(Number(s?.strokeWidth ?? 2), 0, 12),
          opacity: clamp(Number(s?.opacity ?? 1), 0.1, 1),
          rotation: Number(s?.rotation ?? 0) || 0,
        }));
      };

      const sanitizeBlocks = (arr: any, depth = 0): any[] => {
        if (!Array.isArray(arr) || depth > 5) return [];
        const out: any[] = [];
        for (let i = 0; i < Math.min(arr.length, 24); i++) {
          const b = arr[i];
          if (!b || !validBlockTypes.has(String(b.type))) continue;
          const cleaned: Record<string, any> = {
            id: `blk_${Date.now()}_${depth}_${i}_${Math.random().toString(36).substring(2, 5)}`,
            type: String(b.type),
          };
          if (b.condition && validConditions.has(String(b.condition))) {
            cleaned.condition = String(b.condition);
          }
          if (typeof b.conditionValue === 'number') cleaned.conditionValue = b.conditionValue;
          if (typeof b.count === 'number') cleaned.count = clamp(Math.round(b.count), 1, 200);
          if (typeof b.seconds === 'number') cleaned.seconds = clamp(b.seconds, 0.05, 30);
          if (typeof b.dx === 'number') cleaned.dx = clamp(b.dx, -20, 20);
          if (typeof b.dy === 'number') cleaned.dy = clamp(b.dy, -20, 20);
          if (b.axis === 'horizontal' || b.axis === 'vertical') cleaned.axis = b.axis;
          if (typeof b.range === 'number') cleaned.range = clamp(b.range, 8, 320);
          if (typeof b.speed === 'number') cleaned.speed = clamp(b.speed, 0.2, 12);
          if (typeof b.vx === 'number') cleaned.vx = clamp(b.vx, -24, 24);
          if (typeof b.vy === 'number') cleaned.vy = clamp(b.vy, -28, 24);
          if (typeof b.amount === 'number') cleaned.amount = clamp(Math.round(b.amount), -50, 50);
          if (typeof b.scale === 'number') cleaned.scale = clamp(b.scale, 0.2, 3);
          if (b.color) cleaned.color = sanitizeHexColor(b.color, '#38bdf8');
          if (['jump', 'coin', 'spring', 'checkpoint', 'victory'].includes(String(b.soundName))) {
            cleaned.soundName = String(b.soundName);
          }
          if (typeof b.text === 'string' && b.text.trim()) {
            cleaned.text = stripEmojis(b.text).slice(0, 60);
          }
          if (Array.isArray(b.children)) {
            cleaned.children = sanitizeBlocks(b.children, depth + 1);
          }
          if (Array.isArray(b.elseChildren)) {
            cleaned.elseChildren = sanitizeBlocks(b.elseChildren, depth + 1);
          }
          out.push(cleaned);
        }
        return out;
      };

      const sanitizedBlocks = sanitizeBlocks(rawData?.blocks);
      const fallbackBlocks = sanitizedBlocks.length > 0 ? sanitizedBlocks : [
        {
          id: `blk_${Date.now()}_touch`,
          type: 'on_touch',
          children: [
            { id: `blk_${Date.now()}_snd`, type: 'play_sound', soundName: 'spring' },
            { id: `blk_${Date.now()}_jmp`, type: 'launch_player', vx: 0, vy: -17 },
            { id: `blk_${Date.now()}_prt`, type: 'spawn_particles', color: '#38bdf8', amount: 14 },
          ],
        },
      ];

      res.json({
        pluginTitle: stripEmojis(String(rawData?.pluginTitle || 'Custom AI Plugin')).slice(0, 48) || 'Custom AI Plugin',
        pluginDescription: stripEmojis(String(rawData?.pluginDescription || prompt)).slice(0, 180),
        itemName: stripEmojis(String(rawData?.itemName || 'AI Item')).slice(0, 32) || 'AI Item',
        itemDescription: stripEmojis(String(rawData?.itemDescription || prompt)).slice(0, 140),
        baseBehavior: validBehaviors.has(String(rawData?.baseBehavior)) ? String(rawData.baseBehavior) : 'decor',
        shapes: sanitizeShapes(rawData?.shapes),
        blocks: fallbackBlocks,
      });
    } catch (err: any) {
      console.error('Game.ai plugin generation error:', err);
      res.status(err?.status || 500).json({
        error: err?.message || 'Game.ai could not generate that plugin right now.',
      });
    }
  });

  // =========================================================================
  // Wi-Fi Party (Zero Cloud Storage - Volatile In-Memory WebSocket Rooms Only)
  // =========================================================================
  interface WifiPlayerPos {
    x: number;
    y: number;
    vx: number;
    vy: number;
    faceRight: boolean;
    isDead: boolean;
    finished: boolean;
    finishTime?: number;
    updatedAt: number;
  }

  interface WifiPlayerRecord {
    id: string;
    name: string;
    avatar: Record<string, any>;
    pos: WifiPlayerPos | null;
    joinedAt: number;
  }

  interface WifiPartyRoom {
    id: string;
    scope: 'wifi' | 'online';
    networkKey: string;
    discoverable: boolean;
    hostId: string;
    hostName: string;
    hostAvatar: Record<string, any>;
    gameMode: 'free' | 'coop' | 'race';
    status: 'waiting' | 'playing';
    mapId: string;
    mapData: Record<string, any>;
    players: Map<string, WifiPlayerRecord>;
    results: {
      winnerId?: string | null;
      winnerName?: string | null;
      hostFinished: boolean;
      guestFinished: boolean;
      hostTime?: number;
      guestTime?: number;
      mode: 'free' | 'coop' | 'race';
      endedAt: number;
    } | null;
    createdAt: string;
    updatedAt: string;
  }

  const wifiRooms = new Map<string, WifiPartyRoom>();
  const socketToRoom = new Map<WebSocket, { code: string; playerId: string }>();
  const roomSockets = new Map<string, Map<string, WebSocket>>();

  function extractClientIp(req: http.IncomingMessage): string {
    const forwarded = req.headers['x-forwarded-for'];
    let raw = '';
    if (typeof forwarded === 'string' && forwarded.trim()) {
      raw = forwarded.split(',')[0].trim();
    } else if (Array.isArray(forwarded) && forwarded.length > 0) {
      raw = String(forwarded[0]).split(',')[0].trim();
    } else {
      raw = String(req.socket?.remoteAddress || '');
    }
    if (raw.startsWith('::ffff:')) {
      raw = raw.slice(7);
    }
    return raw || '127.0.0.1';
  }

  function isPrivateOrLocalIp(ip: string): boolean {
    if (ip === '::1' || ip === '127.0.0.1' || ip === 'localhost') return true;
    if (ip.startsWith('10.') || ip.startsWith('192.168.')) return true;
    const match172 = ip.match(/^172\.(\d+)\./);
    if (match172) {
      const second = Number(match172[1]);
      if (second >= 16 && second <= 31) return true;
    }
    return false;
  }

  function getWifiNetworkKey(req: http.IncomingMessage): string {
    const ip = extractClientIp(req);
    if (isPrivateOrLocalIp(ip)) {
      return 'local-wifi';
    }
    const ipv4Parts = ip.split('.');
    if (ipv4Parts.length === 4) {
      return `pub:${ipv4Parts.join('.')}`;
    }
    return `net:${ip}`;
  }

  function isSameWifiNetwork(netA: string, netB: string): boolean {
    return netA === netB || (netA === 'local-wifi' && netB === 'local-wifi');
  }

  function generateWifiCode(): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    for (let attempt = 0; attempt < 25; attempt++) {
      let code = '';
      for (let i = 0; i < 5; i++) {
        code += chars[Math.floor(Math.random() * chars.length)];
      }
      if (!wifiRooms.has(code)) return code;
    }
    return `${Date.now().toString(36).slice(-5).toUpperCase()}`;
  }

  function serializeWifiRoom(room: WifiPartyRoom) {
    const playersList = Array.from(room.players.values());
    const guest = playersList.find((p) => p.id !== room.hostId) || null;
    const hostPlayer = room.players.get(room.hostId) || playersList[0];

    const playersRecord: Record<string, WifiPlayerRecord> = {};
    for (const p of playersList) {
      playersRecord[p.id] = p;
    }

    return {
      id: room.id,
      scope: room.scope,
      hostId: room.hostId,
      hostName: hostPlayer?.name || room.hostName,
      hostAvatar: hostPlayer?.avatar || room.hostAvatar,
      guestId: guest?.id || null,
      guestName: guest?.name || null,
      guestAvatar: guest?.avatar || null,
      players: playersRecord,
      playerCount: playersList.length,
      discoverable: room.discoverable,
      gameMode: room.gameMode,
      status: room.status,
      mapId: room.mapId,
      mapData: room.mapData,
      hostPos: hostPlayer?.pos || null,
      guestPos: guest?.pos || null,
      results: room.results,
      createdAt: room.createdAt,
      updatedAt: room.updatedAt,
    };
  }

  function buildDiscoverList(requesterNetKey: string, scopeFilter: 'wifi' | 'online' | 'all' = 'wifi') {
    const list: Array<{
      id: string;
      scope: 'wifi' | 'online';
      hostName: string;
      hostAvatar: Record<string, any>;
      mapTitle: string;
      mapTheme: string;
      gameMode: string;
      status: string;
      playerCount: number;
      createdAt: string;
    }> = [];
    for (const room of wifiRooms.values()) {
      if (!room.discoverable) continue;
      if (scopeFilter !== 'all' && room.scope !== scopeFilter) continue;
      if (room.scope === 'wifi' && !isSameWifiNetwork(room.networkKey, requesterNetKey)) continue;
      list.push({
        id: room.id,
        scope: room.scope,
        hostName: room.hostName,
        hostAvatar: room.hostAvatar,
        mapTitle: String(room.mapData?.title || 'Untitled Map'),
        mapTheme: String(room.mapData?.theme || 'Grassland'),
        gameMode: room.gameMode,
        status: room.status,
        playerCount: room.players.size,
        createdAt: room.createdAt,
      });
    }
    return list.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  }

  function sendWsJson(ws: WebSocket | undefined, payload: any) {
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  }

  function broadcastToRoom(code: string, payload: any, excludePlayerId?: string) {
    const sockets = roomSockets.get(code);
    if (!sockets) return;
    const raw = JSON.stringify(payload);
    for (const [pid, clientWs] of sockets.entries()) {
      if (excludePlayerId && pid === excludePlayerId) continue;
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(raw);
      }
    }
  }

  function removeSocketFromRoom(ws: WebSocket) {
    const meta = socketToRoom.get(ws);
    if (!meta) return;
    socketToRoom.delete(ws);

    const { code, playerId } = meta;
    const sockets = roomSockets.get(code);
    if (sockets) {
      if (sockets.get(playerId) === ws) {
        sockets.delete(playerId);
      }
      if (sockets.size === 0) {
        roomSockets.delete(code);
      }
    }

    const room = wifiRooms.get(code);
    if (!room) return;

    room.players.delete(playerId);
    if (room.players.size === 0) {
      wifiRooms.delete(code);
      roomSockets.delete(code);
      return;
    }

    if (room.hostId === playerId) {
      const nextHost = Array.from(room.players.values())[0];
      if (nextHost) {
        room.hostId = nextHost.id;
        room.hostName = nextHost.name;
        room.hostAvatar = nextHost.avatar;
      }
    }
    room.updatedAt = new Date().toISOString();
    broadcastToRoom(code, { type: 'party_state', party: serializeWifiRoom(room) });
  }

  // HTTP Party Discovery Route (in-memory only, zero cloud storage)
  app.get('/api/wifi-party/discover', (req, res) => {
    const netKey = getWifiNetworkKey(req);
    const scopeParam = req.query.scope === 'online' ? 'online' : req.query.scope === 'all' ? 'all' : 'wifi';
    res.json({ rooms: buildDiscoverList(netKey, scopeParam) });
  });

  // Mount Vite in development or serve built static files in production
  const isProd = process.env.NODE_ENV === 'production';
  const distDir = path.resolve(__dirname, 'dist');

  if (!isProd || !fs.existsSync(distDir)) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const httpServer = http.createServer(app);
  const wifiWss = new WebSocketServer({ noServer: true });

  httpServer.on('upgrade', (request, socket, head) => {
    try {
      const url = new URL(request.url || '/', `http://${request.headers.host || 'localhost'}`);
      if (url.pathname === '/ws/wifi-party') {
        wifiWss.handleUpgrade(request, socket, head, (ws) => {
          wifiWss.emit('connection', ws, request);
        });
      }
    } catch {
      // Ignore unrelated upgrade paths
    }
  });

  wifiWss.on('connection', (ws: WebSocket, req: http.IncomingMessage) => {
    const clientNetKey = getWifiNetworkKey(req);

    ws.on('message', (rawMsg) => {
      let msg: any;
      try {
        msg = JSON.parse(rawMsg.toString());
      } catch {
        return;
      }
      if (!msg || typeof msg.type !== 'string') return;

      if (msg.type === 'ping') {
        sendWsJson(ws, { type: 'pong' });
        return;
      }

      if (msg.type === 'discover') {
        const scopeFilter = msg.scope === 'online' ? 'online' : msg.scope === 'all' ? 'all' : 'wifi';
        sendWsJson(ws, { type: 'discover_list', rooms: buildDiscoverList(clientNetKey, scopeFilter) });
        return;
      }

      if (msg.type === 'create_party') {
        removeSocketFromRoom(ws);
        const playerId = String(msg.playerId || '').trim();
        if (!playerId) {
          sendWsJson(ws, { type: 'error', message: 'Missing player ID.' });
          return;
        }
        const playerName = stripEmojis(String(msg.name || 'Host')).slice(0, 24) || 'Host';
        const avatar = msg.avatar && typeof msg.avatar === 'object' ? msg.avatar : { name: playerName, color: '#ffffff', eyeStyle: 'normal', hat: 'none', trail: 'none' };
        const mapData = msg.mapData && typeof msg.mapData === 'object' ? msg.mapData : null;
        if (!mapData) {
          sendWsJson(ws, { type: 'error', message: 'Missing map data for Party.' });
          return;
        }
        const scope: 'wifi' | 'online' = msg.scope === 'online' ? 'online' : 'wifi';
        const gameMode: 'free' | 'coop' | 'race' =
          msg.gameMode === 'race' ? 'race' : msg.gameMode === 'coop' ? 'coop' : 'free';
        const discoverable = msg.discoverable !== false;
        const requestedCode = String(msg.requestedCode || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
        const code =
          requestedCode && requestedCode.length >= 4 && requestedCode.length <= 8 && !wifiRooms.has(requestedCode)
            ? requestedCode
            : generateWifiCode();
        const nowIso = new Date().toISOString();

        const room: WifiPartyRoom = {
          id: code,
          scope,
          networkKey: clientNetKey,
          discoverable,
          hostId: playerId,
          hostName: playerName,
          hostAvatar: avatar,
          gameMode,
          status: msg.status === 'playing' ? 'playing' : 'waiting',
          mapId: String(mapData.id || 'default'),
          mapData,
          players: new Map([
            [
              playerId,
              {
                id: playerId,
                name: playerName,
                avatar,
                pos: null,
                joinedAt: Date.now(),
              },
            ],
          ]),
          results: null,
          createdAt: nowIso,
          updatedAt: nowIso,
        };

        wifiRooms.set(code, room);
        const sockets = new Map<string, WebSocket>();
        sockets.set(playerId, ws);
        roomSockets.set(code, sockets);
        socketToRoom.set(ws, { code, playerId });

        sendWsJson(ws, { type: 'party_state', party: serializeWifiRoom(room) });
        return;
      }

      if (msg.type === 'rtc_signal') {
        const code = String(msg.code || '').trim().toUpperCase();
        const fromId = String(msg.fromId || '').trim();
        const targetId = String(msg.targetId || '').trim();
        const room = wifiRooms.get(code);
        if (!room || !fromId || !targetId || !room.players.has(fromId) || !room.players.has(targetId)) {
          return;
        }
        const targetSocket = roomSockets.get(code)?.get(targetId);
        if (targetSocket && targetSocket.readyState === WebSocket.OPEN) {
          sendWsJson(targetSocket, {
            type: 'rtc_signal',
            code,
            fromId,
            signal: msg.signal,
          });
        }
        return;
      }

      if (msg.type === 'join_party') {
        const code = String(msg.code || '').trim().toUpperCase();
        const playerId = String(msg.playerId || '').trim();
        if (!code || !playerId) {
          sendWsJson(ws, { type: 'error', message: 'Enter a valid Wi-Fi Party code.' });
          return;
        }
        const room = wifiRooms.get(code);
        if (!room) {
          sendWsJson(ws, { type: 'error', message: `Wi-Fi Party "${code}" was not found.` });
          return;
        }
        if (room.players.size >= 8 && !room.players.has(playerId)) {
          sendWsJson(ws, { type: 'error', message: 'This Wi-Fi Party is currently full (8 players max).' });
          return;
        }

        const existing = socketToRoom.get(ws);
        if (existing && existing.code !== code) {
          removeSocketFromRoom(ws);
        }

        const playerName = stripEmojis(String(msg.name || 'Player')).slice(0, 24) || 'Player';
        const avatar = msg.avatar && typeof msg.avatar === 'object' ? msg.avatar : { name: playerName, color: '#38bdf8', eyeStyle: 'normal', hat: 'none', trail: 'none' };

        room.players.set(playerId, {
          id: playerId,
          name: playerName,
          avatar,
          pos: null,
          joinedAt: Date.now(),
        });
        room.updatedAt = new Date().toISOString();

        let sockets = roomSockets.get(code);
        if (!sockets) {
          sockets = new Map();
          roomSockets.set(code, sockets);
        }
        sockets.set(playerId, ws);
        socketToRoom.set(ws, { code, playerId });

        broadcastToRoom(code, { type: 'party_state', party: serializeWifiRoom(room) });
        return;
      }

      if (msg.type === 'leave_party') {
        removeSocketFromRoom(ws);
        return;
      }

      if (msg.type === 'update_pos') {
        const code = String(msg.code || '').trim().toUpperCase();
        const playerId = String(msg.playerId || '').trim();
        const room = wifiRooms.get(code);
        if (!room || !playerId || !msg.pos) return;
        const player = room.players.get(playerId);
        if (!player) return;

        const cleanPos: WifiPlayerPos = {
          x: Number(msg.pos.x || 0),
          y: Number(msg.pos.y || 0),
          vx: Number(msg.pos.vx || 0),
          vy: Number(msg.pos.vy || 0),
          faceRight: Boolean(msg.pos.faceRight),
          isDead: Boolean(msg.pos.isDead),
          finished: Boolean(msg.pos.finished),
          ...(typeof msg.pos.finishTime === 'number' ? { finishTime: msg.pos.finishTime } : {}),
          updatedAt: Date.now(),
        };
        player.pos = cleanPos;

        broadcastToRoom(
          code,
          { type: 'peer_pos', code, playerId, pos: cleanPos },
          playerId
        );
        return;
      }

      if (msg.type === 'update_settings') {
        const code = String(msg.code || '').trim().toUpperCase();
        const playerId = String(msg.playerId || '').trim();
        const room = wifiRooms.get(code);
        if (!room || room.hostId !== playerId) return;

        if (msg.gameMode === 'free' || msg.gameMode === 'coop' || msg.gameMode === 'race') {
          room.gameMode = msg.gameMode;
        }
        if (typeof msg.discoverable === 'boolean') {
          room.discoverable = msg.discoverable;
        }
        if (msg.mapData && typeof msg.mapData === 'object') {
          room.mapData = msg.mapData;
          room.mapId = String(msg.mapData.id || 'default');
          room.results = null;
          for (const p of room.players.values()) {
            p.pos = null;
          }
        }
        room.updatedAt = new Date().toISOString();
        broadcastToRoom(code, { type: 'party_state', party: serializeWifiRoom(room) });
        return;
      }

      if (msg.type === 'start_game') {
        const code = String(msg.code || '').trim().toUpperCase();
        const playerId = String(msg.playerId || '').trim();
        const room = wifiRooms.get(code);
        if (!room || room.hostId !== playerId) return;

        if (msg.mapData && typeof msg.mapData === 'object') {
          room.mapData = msg.mapData;
          room.mapId = String(msg.mapData.id || 'default');
        }
        room.status = 'playing';
        room.results = null;
        for (const p of room.players.values()) {
          p.pos = null;
        }
        room.updatedAt = new Date().toISOString();
        broadcastToRoom(code, { type: 'party_state', party: serializeWifiRoom(room) });
        return;
      }

      if (msg.type === 'return_lobby') {
        const code = String(msg.code || '').trim().toUpperCase();
        const playerId = String(msg.playerId || '').trim();
        const room = wifiRooms.get(code);
        if (!room || room.hostId !== playerId) return;

        room.status = 'waiting';
        room.results = null;
        for (const p of room.players.values()) {
          p.pos = null;
        }
        room.updatedAt = new Date().toISOString();
        broadcastToRoom(code, { type: 'party_state', party: serializeWifiRoom(room) });
        return;
      }

      if (msg.type === 'player_finish') {
        const code = String(msg.code || '').trim().toUpperCase();
        const playerId = String(msg.playerId || '').trim();
        const room = wifiRooms.get(code);
        if (!room) return;
        const player = room.players.get(playerId);
        if (!player) return;
        const clearTimeMs = Math.max(0, Number(msg.clearTimeMs || 0));
        const pName = stripEmojis(String(msg.playerName || player.name || 'Player'));

        if (player.pos) {
          player.pos.finished = true;
          player.pos.finishTime = clearTimeMs;
        }

        const isHostPlayer = playerId === room.hostId;
        if (!room.results) {
          room.results = {
            winnerId: room.gameMode === 'race' ? playerId : null,
            winnerName: room.gameMode === 'race' ? pName : null,
            hostFinished: isHostPlayer,
            guestFinished: !isHostPlayer,
            ...(isHostPlayer ? { hostTime: clearTimeMs } : { guestTime: clearTimeMs }),
            mode: room.gameMode,
            endedAt: Date.now(),
          };
        } else {
          if (isHostPlayer) {
            room.results.hostFinished = true;
            room.results.hostTime = clearTimeMs;
          } else {
            room.results.guestFinished = true;
            room.results.guestTime = clearTimeMs;
          }
          if (room.gameMode === 'race' && !room.results.winnerId) {
            room.results.winnerId = playerId;
            room.results.winnerName = pName;
          }
          room.results.endedAt = Date.now();
        }
        room.updatedAt = new Date().toISOString();
        broadcastToRoom(code, { type: 'party_state', party: serializeWifiRoom(room) });
      }
    });

    ws.on('close', () => {
      removeSocketFromRoom(ws);
    });
  });

  const PORT = 3000;
  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`LevelCraft server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
