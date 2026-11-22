import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  increment,
  collection,
  getDocs,
  deleteDoc,
  arrayUnion,
  arrayRemove,
  query,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { CustomTheme, GameMap, LevelElement, RemixedFromInfo, ThemeZone } from '../types';
import { DEFAULT_MAPS } from './defaultMaps';

function parseCustomThemeJson(raw: any): CustomTheme | undefined {
  if (!raw || typeof raw !== 'string') return undefined;
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && typeof parsed.name === 'string') {
      return parsed as CustomTheme;
    }
  } catch {}
  return undefined;
}

function parseThemeZonesJson(raw: any): ThemeZone[] | undefined {
  if (!raw || typeof raw !== 'string') return undefined;
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.filter(
        (z) => z && typeof z.id === 'string' && typeof z.x === 'number' && typeof z.theme === 'string'
      ) as ThemeZone[];
    }
  } catch {}
  return undefined;
}

function parseRemixedFromJson(raw: any): RemixedFromInfo | undefined {
  if (!raw || typeof raw !== 'string') return undefined;
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && typeof parsed.id === 'string' && typeof parsed.title === 'string') {
      return {
        id: parsed.id,
        title: parsed.title,
        authorName: parsed.authorName || 'Creator',
      };
    }
  } catch {}
  return undefined;
}

const LOCAL_MAPS_KEY = 'cag_local_saved_maps';
const CACHED_EXPLORE_MAPS_KEY = 'cag_cached_explore_maps';
const LIKED_MAPS_KEY = 'cag_liked_maps';
const CREATOR_ID_KEY = 'cag_my_creator_id';

const EXPLORE_CACHE_TTL_MS = 60_000;
let exploreCacheMaps: GameMap[] | null = null;
let exploreCacheTime = 0;
let exploreInFlight: Promise<GameMap[]> | null = null;
let lastMapsCloudError: string | null = null;

function formatFirestoreReadError(err: unknown, subject: string): string {
  const raw = err instanceof Error ? err.message : String(err || '');
  const code =
    err && typeof err === 'object' && 'code' in err ? String((err as { code?: string }).code) : '';
  if (
    code === 'resource-exhausted' ||
    raw.toLowerCase().includes('quota exceeded') ||
    raw.toLowerCase().includes('resource-exhausted')
  ) {
    return `Cloud database daily read quota exceeded. Only locally saved and cached ${subject} can be shown until quota resets tomorrow or billing is upgraded.`;
  }
  return `Could not load cloud ${subject} right now. Showing locally saved and cached ${subject}.`;
}

export function getLastMapsCloudError(): string | null {
  return lastMapsCloudError;
}

export function invalidateMapsCloudCache(): void {
  exploreCacheMaps = null;
  exploreCacheTime = 0;
}

function getCachedExploreMaps(): GameMap[] {
  try {
    const raw = localStorage.getItem(CACHED_EXPLORE_MAPS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveCachedExploreMaps(maps: GameMap[]): void {
  try {
    // Store up to 80 newest maps in backup cache so localStorage stays well within quota
    const trimmed = maps.slice(0, 80);
    localStorage.setItem(CACHED_EXPLORE_MAPS_KEY, JSON.stringify(trimmed));
  } catch {}
}

// White Square is available, any name is permitted
export function isForbiddenPlayerName(_name: string | undefined): boolean {
  return false;
}

// Stable ID representing this user / account or device
export function getMyCreatorId(): string {
  try {
    const rawAuth = localStorage.getItem('cag_account_auth');
    if (rawAuth) {
      const parsedAuth = JSON.parse(rawAuth);
      if (parsedAuth?.profileId) return parsedAuth.profileId;
    }
  } catch {}
  try {
    const rawProfile = localStorage.getItem('cag_player_profile');
    if (rawProfile) {
      const parsed = JSON.parse(rawProfile);
      if (parsed.id) return parsed.id;
    }
  } catch {}
  let id = localStorage.getItem(CREATOR_ID_KEY);
  if (!id) {
    id = `usr_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
    localStorage.setItem(CREATOR_ID_KEY, id);
  }
  return id;
}

export function getCurrentUsername(): string {
  try {
    const rawProfile = localStorage.getItem('cag_player_profile');
    if (rawProfile) {
      const parsed = JSON.parse(rawProfile);
      if (parsed.name) return parsed.name;
    }
  } catch {}
  return 'White Square';
}

// Generate a clean 6-character CAG ID e.g. CAG-4K9TZ
export function generateMapId(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 5; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `CAG-${code}`;
}

export function getLocalMaps(): GameMap[] {
  try {
    const raw = localStorage.getItem(LOCAL_MAPS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

// Save a map ID to the user's ownedMapIds on Firebase Firestore
export async function saveOwnedMapIdToCloud(mapId: string, profileId?: string, username?: string): Promise<void> {
  if (!mapId) return;

  // 1. Save to local storage cache
  try {
    const raw = localStorage.getItem('cag_owned_map_ids');
    const list: string[] = raw ? JSON.parse(raw) : [];
    if (!list.includes(mapId)) {
      list.push(mapId);
      localStorage.setItem('cag_owned_map_ids', JSON.stringify(list));
    }
  } catch {}

  const pid = profileId || getMyCreatorId();
  const uname = username || getCurrentUsername();
  const userDocId = uname.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '_') || 'player';

  // 2. Persist map ID to Firestore accounts document
  try {
    const accRef = doc(db, 'accounts', userDocId);
    await setDoc(
      accRef,
      {
        username: uname,
        profileId: pid,
        ownedMapIds: arrayUnion(mapId),
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );

    if (pid && pid !== userDocId) {
      const pidRef = doc(db, 'accounts', pid);
      await setDoc(
        pidRef,
        {
          username: uname,
          profileId: pid,
          ownedMapIds: arrayUnion(mapId),
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
    }
  } catch (err) {
    console.warn('Notice saving owned map ID to Firebase:', err);
  }
}

// Fetch all owned map IDs from Firebase Firestore
export async function fetchOwnedMapIdsFromCloud(profileId?: string, username?: string): Promise<string[]> {
  const pid = profileId || getMyCreatorId();
  const uname = username || getCurrentUsername();
  const userDocId = uname.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '_') || 'player';

  const collectedMapIds = new Set<string>();

  // Read from local storage first
  try {
    const raw = localStorage.getItem('cag_owned_map_ids');
    if (raw) {
      const localIds: string[] = JSON.parse(raw);
      localIds.forEach((id) => collectedMapIds.add(id));
    }
  } catch {}

  // Read from Firestore accounts document
  try {
    const snapUser = await getDoc(doc(db, 'accounts', userDocId));
    if (snapUser.exists()) {
      const ids = snapUser.data().ownedMapIds;
      if (Array.isArray(ids)) {
        ids.forEach((id: string) => collectedMapIds.add(id));
      }
    }
    if (pid !== userDocId) {
      const snapPid = await getDoc(doc(db, 'accounts', pid));
      if (snapPid.exists()) {
        const ids = snapPid.data().ownedMapIds;
        if (Array.isArray(ids)) {
          ids.forEach((id: string) => collectedMapIds.add(id));
        }
      }
    }
  } catch (err) {
    console.warn('Notice reading ownedMapIds from Firebase:', err);
  }

  // Also query only maps authored by this user instead of scanning the entire collection
  try {
    if (pid) {
      const qByAuthor = query(collection(db, 'maps'), where('authorId', '==', pid));
      const snapMaps = await getDocs(qByAuthor);
      snapMaps.forEach((docSnap) => {
        collectedMapIds.add(docSnap.id);
      });
    }
  } catch (err) {
    console.warn('Notice querying authored maps:', err);
  }

  const result = Array.from(collectedMapIds);
  try {
    localStorage.setItem('cag_owned_map_ids', JSON.stringify(result));
  } catch {}
  return result;
}

// Sync all owned maps from Firebase Firestore into local memory/storage
export async function syncUserOwnedMapsFromCloud(profileId?: string, username?: string): Promise<GameMap[]> {
  const ownedIds = await fetchOwnedMapIdsFromCloud(profileId, username);
  const localMaps = getLocalMaps();
  const localMapDict = new Map<string, GameMap>();
  localMaps.forEach((m) => localMapDict.set(m.id, m));

  const syncedMaps: GameMap[] = [];

  for (const mapId of ownedIds) {
    try {
      const mapObj = await fetchMapById(mapId);
      if (mapObj) {
        syncedMaps.push(mapObj);
        localMapDict.set(mapObj.id, mapObj);
      }
    } catch {}
  }

  // Update local storage
  try {
    const mergedList = Array.from(localMapDict.values());
    localStorage.setItem(LOCAL_MAPS_KEY, JSON.stringify(mergedList));
    window.dispatchEvent(new CustomEvent('cag_maps_updated'));
  } catch {}

  return syncedMaps;
}

export function saveLocalMap(map: GameMap) {
  try {
    const maps = getLocalMaps();
    const idx = maps.findIndex((m) => m.id === map.id);
    if (idx >= 0) {
      maps[idx] = map;
    } else {
      maps.unshift(map);
    }
    localStorage.setItem(LOCAL_MAPS_KEY, JSON.stringify(maps));
    invalidateMapsCloudCache();
    // Save map ownership ID and sync to cloud
    saveOwnedMapIdToCloud(map.id).catch(() => {});
    syncMapToCloud(map).catch(() => {});
  } catch (err) {
    console.error('Failed to save to local cache', err);
  }
}

// Sync single map to cloud without requiring an account
export async function syncMapToCloud(map: GameMap): Promise<string> {
  const mapId = map.id && map.id.startsWith('CAG-') ? map.id : generateMapId();
  const myCreatorId = getMyCreatorId();

  try {
    const ref = doc(db, 'maps', mapId);
    await setDoc(
      ref,
      {
        title: (map.title || 'Untitled Map').slice(0, 60),
        description: (map.description || '').slice(0, 240),
        authorName: (map.authorName || getCurrentUsername()).slice(0, 32),
        authorId: myCreatorId,
        elementsJson: JSON.stringify(map.elements),
        verified: Boolean(map.verified),
        verifiedTimeMs: map.verifiedTimeMs || 0,
        playCount: map.playCount || 0,
        clearCount: map.clearCount || 0,
        likesCount: map.likesCount || 0,
        difficulty: map.difficulty || 'Normal',
        theme: map.theme || 'Grassland',
        gameMode: map.gameMode || 'classic',
        ...(map.timeLimitSec ? { timeLimitSec: Number(map.timeLimitSec) } : {}),
        customThemeJson: map.customTheme ? JSON.stringify(map.customTheme).slice(0, 4000) : '',
        themeZonesJson: map.themeZones && map.themeZones.length > 0 ? JSON.stringify(map.themeZones).slice(0, 12000) : '',
        remixedFromJson: map.remixedFrom ? JSON.stringify(map.remixedFrom).slice(0, 1000) : '',
        createdAt: map.createdAt || new Date().toISOString(),
        isAiGenerated: Boolean(map.isAiGenerated),
        ...(map.aiPrompt ? { aiPrompt: map.aiPrompt.slice(0, 500) } : {}),
      },
      { merge: true }
    );
    saveOwnedMapIdToCloud(mapId).catch(() => {});
    return mapId;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `maps/${mapId}`);
    return mapId;
  }
}

// Sync all maps from storage to cloud
export async function syncLocalMapsToCloud(): Promise<number> {
  const maps = getLocalMaps();
  let synced = 0;
  for (const m of maps) {
    try {
      await syncMapToCloud(m);
      synced++;
    } catch {}
  }
  return synced;
}

export async function publishMapToCloud(map: GameMap): Promise<string> {
  const mapId = map.id && map.id.startsWith('CAG-') ? map.id : generateMapId();
  const myCreatorId = getMyCreatorId();

  const mapData: GameMap = {
    ...map,
    id: mapId,
    authorId: myCreatorId,
    verified: true,
    createdAt: map.createdAt || new Date().toISOString(),
    playCount: map.playCount || 0,
    clearCount: map.clearCount || 0,
    likesCount: map.likesCount || 0,
  };

  // Always save locally first so user immediately sees it in their explore list
  saveLocalMap(mapData);

  try {
    const ref = doc(db, 'maps', mapId);
    await setDoc(ref, {
      title: (mapData.title || 'Untitled Map').slice(0, 60),
      description: (mapData.description || '').slice(0, 240),
      authorName: (mapData.authorName || 'Creator').slice(0, 32),
      authorId: myCreatorId,
      elementsJson: JSON.stringify(mapData.elements),
      verified: true,
      verifiedTimeMs: mapData.verifiedTimeMs || 0,
      playCount: mapData.playCount,
      clearCount: mapData.clearCount,
      likesCount: mapData.likesCount,
      difficulty: mapData.difficulty || 'Normal',
      theme: mapData.theme || 'Grassland',
      gameMode: mapData.gameMode || 'classic',
      ...(mapData.timeLimitSec ? { timeLimitSec: Number(mapData.timeLimitSec) } : {}),
      customThemeJson: mapData.customTheme ? JSON.stringify(mapData.customTheme).slice(0, 4000) : '',
      themeZonesJson: mapData.themeZones && mapData.themeZones.length > 0 ? JSON.stringify(mapData.themeZones).slice(0, 12000) : '',
      remixedFromJson: mapData.remixedFrom ? JSON.stringify(mapData.remixedFrom).slice(0, 1000) : '',
      createdAt: mapData.createdAt,
      isAiGenerated: Boolean(mapData.isAiGenerated),
      ...(mapData.aiPrompt ? { aiPrompt: mapData.aiPrompt.slice(0, 500) } : {}),
    });
    saveOwnedMapIdToCloud(mapId).catch(() => {});
    return mapId;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `maps/${mapId}`);
    return mapId;
  }
}

export async function fetchMapById(id: string): Promise<GameMap | null> {
  // 1. Check local maps (fastest & includes offline creations)
  const localMaps = getLocalMaps();
  const localMatch = localMaps.find((m) => m.id.toLowerCase() === id.toLowerCase());

  // 2. Query Firestore
  try {
    const ref = doc(db, 'maps', id);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      const myCreatorId = getMyCreatorId();
      const isVerified = data.verified === true;
      const isMine = data.authorId === myCreatorId;

      // Do not allow other players to view or play someone else's unverified draft
      if (!isVerified && !isMine) {
        return null;
      }

      const elements: LevelElement[] = data.elementsJson ? JSON.parse(data.elementsJson) : [];
      const customTheme = parseCustomThemeJson(data.customThemeJson);
      const themeZones = parseThemeZonesJson(data.themeZonesJson);
      const remixedFrom = parseRemixedFromJson(data.remixedFromJson);
      return {
        id: snap.id,
        title: data.title || 'Untitled Map',
        description: data.description || '',
        authorName: data.authorName || 'Creator',
        authorId: data.authorId || 'unknown',
        elements,
        verified: isVerified,
        verifiedTimeMs: data.verifiedTimeMs,
        playCount: data.playCount || 0,
        clearCount: data.clearCount || 0,
        likesCount: data.likesCount || 0,
        difficulty: data.difficulty || 'Normal',
        theme: data.theme || 'Grassland',
        gameMode: data.gameMode || 'classic',
        ...(data.timeLimitSec ? { timeLimitSec: Number(data.timeLimitSec) } : {}),
        ...(customTheme ? { customTheme } : {}),
        ...(themeZones ? { themeZones } : {}),
        ...(remixedFrom ? { remixedFrom } : {}),
        createdAt: data.createdAt || new Date().toISOString(),
        isAiGenerated: Boolean(data.isAiGenerated),
        ...(data.aiPrompt ? { aiPrompt: data.aiPrompt } : {}),
      };
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `maps/${id}`);
  }

  // 3. Fallback to local match or built-in
  if (localMatch) return localMatch;
  const builtIn = DEFAULT_MAPS.find((m) => m.id.toLowerCase() === id.toLowerCase());
  return builtIn || null;
}

export async function fetchAllExploreMaps(forceRefresh = false): Promise<GameMap[]> {
  const now = Date.now();
  if (!forceRefresh && exploreCacheMaps && now - exploreCacheTime < EXPLORE_CACHE_TTL_MS) {
    // Re-merge local maps so immediate local edits appear even inside cache window
    const merged = new Map<string, GameMap>();
    exploreCacheMaps.forEach((m) => merged.set(m.id, m));
    getLocalMaps().forEach((m) => merged.set(m.id, m));
    return Array.from(merged.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  if (!forceRefresh && exploreInFlight) {
    return exploreInFlight;
  }

  const runFetch = async (): Promise<GameMap[]> => {
    const mapMap = new Map<string, GameMap>();
    const myCreatorId = getMyCreatorId();

    // 1. Add default built-in maps
    DEFAULT_MAPS.forEach((m) => mapMap.set(m.id, m));

    // 2. Add cached community maps from prior successful syncs
    getCachedExploreMaps().forEach((m) => mapMap.set(m.id, m));

    // 3. Add local created maps
    getLocalMaps().forEach((m) => mapMap.set(m.id, m));

    // 4. Query Firestore cloud maps
    try {
      const colRef = collection(db, 'maps');
      const snap = await getDocs(colRef);
      const cloudMaps: GameMap[] = [];
      snap.forEach((docSnap) => {
        const data = docSnap.data();
        const isVerified = data.verified === true;
        const isMine = data.authorId === myCreatorId;

        // Do not show other people's unverified drafts
        if (!isVerified && !isMine) {
          return;
        }

        let elements: LevelElement[] = [];
        try {
          elements = data.elementsJson ? JSON.parse(data.elementsJson) : [];
        } catch {
          elements = [];
        }
        const customTheme = parseCustomThemeJson(data.customThemeJson);
        const themeZones = parseThemeZonesJson(data.themeZonesJson);
        const remixedFrom = parseRemixedFromJson(data.remixedFromJson);
        const hydrated: GameMap = {
          id: docSnap.id,
          title: data.title || 'Untitled Map',
          description: data.description || '',
          authorName: data.authorName || 'Creator',
          authorId: data.authorId || 'unknown',
          elements,
          verified: isVerified,
          verifiedTimeMs: data.verifiedTimeMs,
          playCount: data.playCount || 0,
          clearCount: data.clearCount || 0,
          likesCount: data.likesCount || 0,
          difficulty: data.difficulty || 'Normal',
          theme: data.theme || 'Grassland',
          gameMode: data.gameMode || 'classic',
          ...(data.timeLimitSec ? { timeLimitSec: Number(data.timeLimitSec) } : {}),
          ...(customTheme ? { customTheme } : {}),
          ...(themeZones ? { themeZones } : {}),
          ...(remixedFrom ? { remixedFrom } : {}),
          createdAt: data.createdAt || new Date().toISOString(),
          isAiGenerated: Boolean(data.isAiGenerated),
          ...(data.aiPrompt ? { aiPrompt: data.aiPrompt } : {}),
        };
        mapMap.set(docSnap.id, hydrated);
        cloudMaps.push(hydrated);
      });

      lastMapsCloudError = null;
      const sortedCloud = cloudMaps.sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      saveCachedExploreMaps(sortedCloud);
    } catch (err) {
      lastMapsCloudError = formatFirestoreReadError(err, 'maps');
      handleFirestoreError(err, OperationType.LIST, 'maps');
    }

    const sortedAll = Array.from(mapMap.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    exploreCacheMaps = sortedAll;
    exploreCacheTime = Date.now();
    return sortedAll;
  };

  exploreInFlight = runFetch().finally(() => {
    exploreInFlight = null;
  });

  return exploreInFlight;
}

// Select a random map from all existing maps (built-in, local storage, cloud)
export async function getRandomMap(excludeId?: string): Promise<GameMap> {
  let allMaps: GameMap[] = [];
  try {
    allMaps = await fetchAllExploreMaps();
  } catch {
    allMaps = [...DEFAULT_MAPS, ...getLocalMaps()];
  }

  if (!allMaps || allMaps.length === 0) {
    allMaps = [...DEFAULT_MAPS];
  }

  // If there are multiple maps, avoid picking the exact same one if possible
  const pool =
    allMaps.length > 1 && excludeId
      ? allMaps.filter((m) => m.id !== excludeId)
      : allMaps;

  const chosenPool = pool.length > 0 ? pool : allMaps;
  const randomIndex = Math.floor(Math.random() * chosenPool.length);
  return chosenPool[randomIndex];
}

// Track accurate real plays
export async function incrementMapPlays(mapId: string) {
  // Update local storage copy
  try {
    const maps = getLocalMaps();
    const m = maps.find((x) => x.id === mapId);
    if (m) {
      m.playCount = (m.playCount || 0) + 1;
      localStorage.setItem(LOCAL_MAPS_KEY, JSON.stringify(maps));
    }
  } catch {}

  // Update Firestore
  try {
    const ref = doc(db, 'maps', mapId);
    await updateDoc(ref, {
      playCount: increment(1),
    });
  } catch {}
}

// Track accurate real clears
export async function incrementMapClears(mapId: string) {
  // Update local storage copy
  try {
    const maps = getLocalMaps();
    const m = maps.find((x) => x.id === mapId);
    if (m) {
      m.clearCount = (m.clearCount || 0) + 1;
      localStorage.setItem(LOCAL_MAPS_KEY, JSON.stringify(maps));
    }
  } catch {}

  // Update Firestore
  try {
    const ref = doc(db, 'maps', mapId);
    await updateDoc(ref, {
      clearCount: increment(1),
    });
  } catch {}
}

export function hasLikedMap(mapId: string): boolean {
  try {
    const liked = JSON.parse(localStorage.getItem(LIKED_MAPS_KEY) || '[]');
    return liked.includes(mapId);
  } catch {
    return false;
  }
}

export async function likeMap(mapId: string): Promise<boolean> {
  if (hasLikedMap(mapId)) return false;
  try {
    const liked = JSON.parse(localStorage.getItem(LIKED_MAPS_KEY) || '[]');
    liked.push(mapId);
    localStorage.setItem(LIKED_MAPS_KEY, JSON.stringify(liked));

    // Update local cache
    const maps = getLocalMaps();
    const m = maps.find((x) => x.id === mapId);
    if (m) {
      m.likesCount = (m.likesCount || 0) + 1;
      localStorage.setItem(LOCAL_MAPS_KEY, JSON.stringify(maps));
    }

    // Update Firestore
    const ref = doc(db, 'maps', mapId);
    await updateDoc(ref, {
      likesCount: increment(1),
    });
    return true;
  } catch {
    return true;
  }
}

// Permanently delete a map from Firestore and local cache
export async function deleteMapFromEverywhere(mapId: string): Promise<boolean> {
  // 1. Remove from local cache
  try {
    const maps = getLocalMaps();
    const updated = maps.filter((m) => m.id !== mapId);
    localStorage.setItem(LOCAL_MAPS_KEY, JSON.stringify(updated));

    const raw = localStorage.getItem('cag_owned_map_ids');
    if (raw) {
      const ids: string[] = JSON.parse(raw).filter((x: string) => x !== mapId);
      localStorage.setItem('cag_owned_map_ids', JSON.stringify(ids));
    }
  } catch {}

  // 2. Remove from Firestore cloud
  try {
    const ref = doc(db, 'maps', mapId);
    await deleteDoc(ref);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `maps/${mapId}`);
  }

  // 3. Remove mapId from user's ownedMapIds array in Firestore accounts
  try {
    const pid = getMyCreatorId();
    const uname = getCurrentUsername();
    const userDocId = uname.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '_') || 'player';

    await updateDoc(doc(db, 'accounts', userDocId), {
      ownedMapIds: arrayRemove(mapId),
    }).catch(() => {});

    if (pid !== userDocId) {
      await updateDoc(doc(db, 'accounts', pid), {
        ownedMapIds: arrayRemove(mapId),
      }).catch(() => {});
    }
  } catch {}

  window.dispatchEvent(new CustomEvent('cag_maps_updated'));
  return true;
}

// Export Map as .cag file
export function exportMapToCagFile(map: GameMap) {
  const exportData = {
    cagFormatVersion: '1.0',
    app: 'LevelCraft',
    timestamp: new Date().toISOString(),
    map: {
      id: map.id,
      title: map.title,
      description: map.description,
      authorName: map.authorName,
      difficulty: map.difficulty,
      theme: map.theme,
      gameMode: map.gameMode || 'classic',
      ...(map.timeLimitSec ? { timeLimitSec: Number(map.timeLimitSec) } : {}),
      ...(map.customTheme ? { customTheme: map.customTheme } : {}),
      ...(map.themeZones && map.themeZones.length > 0 ? { themeZones: map.themeZones } : {}),
      ...(map.remixedFrom ? { remixedFrom: map.remixedFrom } : {}),
      verified: map.verified,
      verifiedTimeMs: map.verifiedTimeMs,
      elements: map.elements,
      isAiGenerated: Boolean(map.isAiGenerated),
      aiPrompt: map.aiPrompt,
    },
  };

  const jsonString = JSON.stringify(exportData, null, 2);
  const blob = new Blob([jsonString], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const sanitizedTitle = map.title.replace(/[^a-zA-Z0-9_-]/g, '_').toLowerCase() || 'level';
  a.href = url;
  a.download = `${sanitizedTitle}.cag`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// Import Map from .cag file
export async function importMapFromCagFile(file: File): Promise<GameMap> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target?.result as string;
        const parsed = JSON.parse(text);
        const mapData = parsed.map || parsed;

        if (!mapData.title || !Array.isArray(mapData.elements)) {
          throw new Error('Invalid .cag file format: missing title or elements array.');
        }

        const map: GameMap = {
          id: mapData.id || generateMapId(),
          title: mapData.title,
          description: mapData.description || '',
          authorName: mapData.authorName || 'Imported Author',
          authorId: mapData.authorId || 'imported',
          elements: mapData.elements,
          verified: Boolean(mapData.verified),
          verifiedTimeMs: mapData.verifiedTimeMs,
          playCount: 0,
          clearCount: 0,
          likesCount: 0,
          difficulty: mapData.difficulty || 'Normal',
          theme: mapData.theme || 'Grassland',
          gameMode: mapData.gameMode || 'classic',
          ...(mapData.timeLimitSec ? { timeLimitSec: Number(mapData.timeLimitSec) } : {}),
          ...(mapData.customTheme ? { customTheme: mapData.customTheme } : {}),
          ...(Array.isArray(mapData.themeZones) && mapData.themeZones.length > 0 ? { themeZones: mapData.themeZones } : {}),
          ...(mapData.remixedFrom ? { remixedFrom: mapData.remixedFrom } : {}),
          createdAt: new Date().toISOString(),
          isAiGenerated: Boolean(mapData.isAiGenerated),
          ...(mapData.aiPrompt ? { aiPrompt: mapData.aiPrompt } : {}),
        };

        resolve(map);
      } catch (err) {
        reject(err instanceof Error ? err : new Error('Failed to parse .cag file'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsText(file);
  });
}

// Fetch all maps belonging to a specific username / authorId from Firestore and local cache
export async function fetchUserMaps(username: string, authorId?: string): Promise<GameMap[]> {
  const mapMap = new Map<string, GameMap>();
  const normalizedUser = (username || '').trim().toLowerCase();
  const effectiveAuthorId = authorId || getMyCreatorId();

  // 1. Check local maps first
  getLocalMaps().forEach((m) => {
    const mUser = (m.authorName || '').trim().toLowerCase();
    if (mUser === normalizedUser || (authorId && m.authorId === authorId)) {
      mapMap.set(m.id, m);
    }
  });

  // 2. Reuse fresh Explore cache if available, otherwise query only this creator's maps
  const hydrateSnapshot = (docSnap: any) => {
    const data = docSnap.data();
    let elements: LevelElement[] = [];
    try {
      elements = data.elementsJson ? JSON.parse(data.elementsJson) : [];
    } catch {
      elements = [];
    }

    const customTheme = parseCustomThemeJson(data.customThemeJson);
    const themeZones = parseThemeZonesJson(data.themeZonesJson);
    const remixedFrom = parseRemixedFromJson(data.remixedFromJson);
    const mapItem: GameMap = {
      id: docSnap.id,
      title: data.title || 'Untitled Map',
      description: data.description || '',
      authorName: data.authorName || username,
      authorId: data.authorId || effectiveAuthorId,
      elements,
      verified: Boolean(data.verified),
      verifiedTimeMs: data.verifiedTimeMs,
      playCount: data.playCount || 0,
      clearCount: data.clearCount || 0,
      likesCount: data.likesCount || 0,
      difficulty: data.difficulty || 'Normal',
      theme: data.theme || 'Grassland',
      gameMode: data.gameMode || 'classic',
      ...(data.timeLimitSec ? { timeLimitSec: Number(data.timeLimitSec) } : {}),
      ...(customTheme ? { customTheme } : {}),
      ...(themeZones ? { themeZones } : {}),
      ...(remixedFrom ? { remixedFrom } : {}),
      createdAt: data.createdAt || new Date().toISOString(),
      isAiGenerated: Boolean(data.isAiGenerated),
      ...(data.aiPrompt ? { aiPrompt: data.aiPrompt } : {}),
    };

    mapMap.set(docSnap.id, mapItem);
  };

  if (exploreCacheMaps && Date.now() - exploreCacheTime < EXPLORE_CACHE_TTL_MS) {
    exploreCacheMaps.forEach((m) => {
      const mAuthor = (m.authorName || '').trim().toLowerCase();
      if (mAuthor === normalizedUser || (effectiveAuthorId && m.authorId === effectiveAuthorId)) {
        mapMap.set(m.id, m);
      }
    });
  } else {
    try {
      const queries = [];
      if (effectiveAuthorId) {
        queries.push(getDocs(query(collection(db, 'maps'), where('authorId', '==', effectiveAuthorId))));
      }
      if (username && username.trim()) {
        queries.push(getDocs(query(collection(db, 'maps'), where('authorName', '==', username.trim()))));
      }
      const snaps = await Promise.all(queries);
      snaps.forEach((snap) => {
        snap.forEach((docSnap) => hydrateSnapshot(docSnap));
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'maps');
    }
  }

  const result = Array.from(mapMap.values()).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  // Sync back to local storage cache so offline edits work immediately
  try {
    const existingLocal = getLocalMaps();
    const localIdSet = new Set(existingLocal.map((m) => m.id));
    let hasNew = false;
    result.forEach((m) => {
      if (!localIdSet.has(m.id)) {
        existingLocal.unshift(m);
        hasNew = true;
      }
    });
    if (hasNew) {
      localStorage.setItem(LOCAL_MAPS_KEY, JSON.stringify(existingLocal));
    }
  } catch {}

  return result;
}

// Migrate and sync all authored maps to a new username
export async function updateAllMapsAuthor(
  oldUsername: string,
  newUsername: string,
  authorId?: string
): Promise<number> {
  let updatedCount = 0;
  const normalizedOld = (oldUsername || '').trim().toLowerCase();
  const effectiveAuthorId = authorId || getMyCreatorId();

  // 1. Update local storage maps
  try {
    const local = getLocalMaps();
    let localChanged = false;
    local.forEach((m) => {
      const authorMatch = (m.authorName || '').trim().toLowerCase() === normalizedOld;
      const idMatch = authorId && m.authorId === authorId;
      if (authorMatch || idMatch) {
        m.authorName = newUsername;
        if (effectiveAuthorId) m.authorId = effectiveAuthorId;
        localChanged = true;
        updatedCount++;
      }
    });
    if (localChanged) {
      localStorage.setItem(LOCAL_MAPS_KEY, JSON.stringify(local));
    }
  } catch {}

  // 2. Update Firestore documents
  try {
    const colRef = collection(db, 'maps');
    const snap = await getDocs(colRef);
    const updatePromises: Promise<any>[] = [];

    snap.forEach((docSnap) => {
      const data = docSnap.data();
      const authorMatch = (data.authorName || '').trim().toLowerCase() === normalizedOld;
      const idMatch = effectiveAuthorId && data.authorId === effectiveAuthorId;

      if (authorMatch || idMatch) {
        const ref = doc(db, 'maps', docSnap.id);
        updatePromises.push(
          updateDoc(ref, {
            authorName: newUsername,
            authorId: effectiveAuthorId || data.authorId,
          })
        );
      }
    });

    await Promise.all(updatePromises);
    if (updatePromises.length > updatedCount) {
      updatedCount = updatePromises.length;
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, 'maps');
  }

  return updatedCount;
}

