import {
  collection,
  doc,
  getDocs,
  getDoc,
  setDoc,
  updateDoc,
  increment,
  query,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  PublishedAddon,
  CustomAddonElement,
  CustomAddonHat,
  CustomAddonColor,
  CustomTheme,
} from '../types';

const ADDON_STORAGE_KEY = 'cag_addons_config';
const INSTALLED_ADDONS_DATA_KEY = 'cag_installed_addons_data';

export interface StoredAddonState {
  added: boolean;
  enabled: boolean;
}

interface StoredAddonMap {
  [addonId: string]: StoredAddonState;
}

function getStoredAddons(): StoredAddonMap {
  try {
    const raw = localStorage.getItem(ADDON_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        if (!parsed['christmas']) {
          parsed['christmas'] = { added: false, enabled: false };
        }
        if (!parsed['thanksgiving']) {
          parsed['thanksgiving'] = { added: true, enabled: true };
        }
        return parsed;
      }
    }
    return {
      halloween: { added: true, enabled: true },
      christmas: { added: false, enabled: false },
      thanksgiving: { added: true, enabled: true },
    };
  } catch {
    return {
      halloween: { added: true, enabled: true },
      christmas: { added: false, enabled: false },
      thanksgiving: { added: true, enabled: true },
    };
  }
}

function saveStoredAddons(data: StoredAddonMap) {
  try {
    localStorage.setItem(ADDON_STORAGE_KEY, JSON.stringify(data));
    window.dispatchEvent(new CustomEvent('cag_addon_update'));
  } catch {}
}

export function isHalloweenAdded(): boolean {
  const data = getStoredAddons();
  return Boolean(data['halloween']?.added);
}

export function isHalloweenEnabled(): boolean {
  const data = getStoredAddons();
  return Boolean(data['halloween']?.added && data['halloween']?.enabled);
}

export function addHalloweenAddon() {
  const data = getStoredAddons();
  data['halloween'] = {
    added: true,
    enabled: true,
  };
  saveStoredAddons(data);
}

export function enableHalloweenAddon() {
  const data = getStoredAddons();
  data['halloween'] = {
    added: true,
    enabled: true,
  };
  saveStoredAddons(data);
}

export function disableHalloweenAddon() {
  const data = getStoredAddons();
  if (data['halloween']) {
    data['halloween'].enabled = false;
  }
  saveStoredAddons(data);
}

export function isChristmasAdded(): boolean {
  const data = getStoredAddons();
  return Boolean(data['christmas']?.added);
}

export function isChristmasEnabled(): boolean {
  const data = getStoredAddons();
  return Boolean(data['christmas']?.added && data['christmas']?.enabled);
}

export function addChristmasAddon() {
  const data = getStoredAddons();
  data['christmas'] = {
    added: true,
    enabled: true,
  };
  saveStoredAddons(data);
}

export function enableChristmasAddon() {
  const data = getStoredAddons();
  data['christmas'] = {
    added: true,
    enabled: true,
  };
  saveStoredAddons(data);
}

export function disableChristmasAddon() {
  const data = getStoredAddons();
  if (data['christmas']) {
    data['christmas'].enabled = false;
  }
  saveStoredAddons(data);
}

export function isThanksgivingAdded(): boolean {
  const data = getStoredAddons();
  return Boolean(data['thanksgiving']?.added);
}

export function isThanksgivingEnabled(): boolean {
  const data = getStoredAddons();
  return Boolean(data['thanksgiving']?.added && data['thanksgiving']?.enabled);
}

export function addThanksgivingAddon() {
  const data = getStoredAddons();
  data['thanksgiving'] = {
    added: true,
    enabled: true,
  };
  saveStoredAddons(data);
}

export function enableThanksgivingAddon() {
  const data = getStoredAddons();
  data['thanksgiving'] = {
    added: true,
    enabled: true,
  };
  saveStoredAddons(data);
}

export function disableThanksgivingAddon() {
  const data = getStoredAddons();
  if (data['thanksgiving']) {
    data['thanksgiving'].enabled = false;
  }
  saveStoredAddons(data);
}

export interface OfficialAddonMeta {
  isOfficial: boolean;
  cardOutlineClass: string;
  badgeClass: string;
  label: string;
}

export function getOfficialAddonMeta(addonId: string): OfficialAddonMeta {
  if (addonId === 'builtin_halloween' || addonId === 'halloween') {
    return {
      isOfficial: true,
      cardOutlineClass:
        'border-2 border-orange-500 ring-1 ring-orange-400/35 hover:border-orange-400',
      badgeClass:
        'bg-orange-500/15 text-orange-700 dark:text-orange-300 border border-orange-400/60',
      label: 'Official',
    };
  }
  if (addonId === 'builtin_thanksgiving' || addonId === 'thanksgiving') {
    return {
      isOfficial: true,
      cardOutlineClass:
        'border-2 border-amber-800 dark:border-amber-700 ring-1 ring-amber-800/30 hover:border-amber-700',
      badgeClass:
        'bg-amber-800/15 text-amber-900 dark:text-amber-300 border border-amber-800/60 dark:border-amber-600/60',
      label: 'Official',
    };
  }
  if (addonId === 'builtin_christmas' || addonId === 'christmas') {
    return {
      isOfficial: true,
      cardOutlineClass:
        'border-2 border-red-500 ring-1 ring-red-400/35 hover:border-red-400',
      badgeClass:
        'bg-red-500/15 text-red-700 dark:text-red-300 border border-red-400/60',
      label: 'Official',
    };
  }
  return {
    isOfficial: false,
    cardOutlineClass: '',
    badgeClass: '',
    label: '',
  };
}

// Built-in starter add-ons (Halloween Pack & Christmas Winter Wonderland Pack)
export const BUILTIN_HALLOWEEN_ADDON: PublishedAddon = {
  id: 'builtin_halloween',
  title: 'Halloween Spook Pack',
  description: 'Pumpkins, glowing jack-o-lanterns, eerie spooky colors, and seasonal witch & bat hats.',
  authorName: 'Platformer Studio',
  authorId: 'builtin',
  elements: [
    {
      id: 'pumpkin',
      name: 'Pumpkin',
      desc: 'Carved decorative pass-through pumpkin',
      imageDataUrl: '',
      behavior: 'decor',
      defaultW: 24,
      defaultH: 24,
    },
    {
      id: 'jackolantern',
      name: 'Jack-o-lantern',
      desc: 'Glowing candle-lit jack-o-lantern emitting warm light',
      imageDataUrl: '',
      behavior: 'decor',
      defaultW: 26,
      defaultH: 26,
    },
  ],
  hats: [
    { id: 'pumpkin', name: 'Pumpkin', imageDataUrl: '' },
    { id: 'bat', name: 'Bat Wings', imageDataUrl: '' },
    { id: 'ghost', name: 'Ghost Hood', imageDataUrl: '' },
    { id: 'witch', name: 'Witch Hat', imageDataUrl: '' },
    { id: 'skull', name: 'Skull Mask', imageDataUrl: '' },
    { id: 'spider', name: 'Spider', imageDataUrl: '' },
  ],
  colors: [
    { id: 'col_pumpkin', name: 'Pumpkin Orange', hex: '#ff7518' },
    { id: 'col_neonpink', name: 'Neon Pink', hex: '#ff2a8d' },
    { id: 'col_witch', name: 'Witch Purple', hex: '#9333ea' },
    { id: 'col_slime', name: 'Slime Green', hex: '#84cc16' },
    { id: 'col_crimson', name: 'Blood Crimson', hex: '#dc2626' },
    { id: 'col_eerie', name: 'Eerie Violet', hex: '#6b21a8' },
  ],
  installCount: 999,
  likesCount: 142,
  createdAt: '2026-10-01T00:00:00Z',
  updatedAt: '2026-10-01T00:00:00Z',
};

export const BUILTIN_CHRISTMAS_ADDON: PublishedAddon = {
  id: 'builtin_christmas',
  title: 'Christmas & Winter Wonderland',
  description: 'Snowmen, wrapped festive presents, Christmas pine trees, candy canes, Santa hats, elf ears, reindeer antlers, cozy earmuffs, winter colors and festive Christmas themes.',
  authorName: 'Platformer Studio',
  authorId: 'builtin',
  elements: [
    {
      id: 'snowman',
      name: 'Snowman',
      desc: 'Carrot-nosed smiling snowman with top hat and scarf',
      imageDataUrl: '',
      behavior: 'decor',
      defaultW: 32,
      defaultH: 48,
    },
    {
      id: 'present',
      name: 'Christmas Present',
      desc: 'Festive red wrapped gift box tied with golden ribbon and bow',
      imageDataUrl: '',
      behavior: 'coin',
      defaultW: 26,
      defaultH: 26,
    },
    {
      id: 'christmastree',
      name: 'Christmas Tree',
      desc: 'Decorated evergreen pine with glowing star and colorful baubles',
      imageDataUrl: '',
      behavior: 'decor',
      defaultW: 40,
      defaultH: 56,
    },
    {
      id: 'candycane',
      name: 'Candy Cane',
      desc: 'Striped red and white sweet candy cane arch',
      imageDataUrl: '',
      behavior: 'decor',
      defaultW: 24,
      defaultH: 36,
    },
  ],
  hats: [
    { id: 'santa', name: 'Santa Hat', imageDataUrl: '' },
    { id: 'elf', name: 'Elf Hat & Ears', imageDataUrl: '' },
    { id: 'antlers', name: 'Reindeer Antlers', imageDataUrl: '' },
    { id: 'earmuffs', name: 'Winter Earmuffs', imageDataUrl: '' },
    { id: 'winterbeanie', name: 'Cozy Beanie', imageDataUrl: '' },
    { id: 'tophatsnowman', name: 'Frosty Top Hat', imageDataUrl: '' },
  ],
  colors: [
    { id: 'col_hollyred', name: 'Holly Berry Red', hex: '#dc2626' },
    { id: 'col_pinegreen', name: 'Pine Forest Green', hex: '#15803d' },
    { id: 'col_snowwhite', name: 'Glacial Snow', hex: '#f0fdfa' },
    { id: 'col_goldstar', name: 'Holiday Gold', hex: '#facc15' },
    { id: 'col_frostcyan', name: 'Frostbite Ice', hex: '#38bdf8' },
    { id: 'col_peppermint', name: 'Peppermint Pink', hex: '#fb7185' },
  ],
  installCount: 1240,
  likesCount: 318,
  createdAt: '2026-11-01T00:00:00Z',
  updatedAt: '2026-11-01T00:00:00Z',
};

export const BUILTIN_THANKSGIVING_ADDON: PublishedAddon = {
  id: 'builtin_thanksgiving',
  title: 'Thanksgiving Harvest Pack',
  description:
    'Tom the Turkey, harvest cornucopias, golden pumpkin pie collectibles, walkable hay bales, turkey & pilgrim hats, warm autumn colors, and the Thanksgiving harvest theme.',
  authorName: 'Platformer Studio',
  authorId: 'builtin',
  elements: [
    {
      id: 'turkey',
      name: 'Tom Turkey',
      desc: 'Festive puffed turkey with fanned autumn tail feathers',
      imageDataUrl: '',
      behavior: 'decor',
      defaultW: 36,
      defaultH: 38,
    },
    {
      id: 'cornucopia',
      name: 'Cornucopia',
      desc: 'Woven horn of plenty overflowing with autumn harvest',
      imageDataUrl: '',
      behavior: 'decor',
      defaultW: 40,
      defaultH: 34,
    },
    {
      id: 'pumpkinpie',
      name: 'Pumpkin Pie',
      desc: 'Collectible whipped-cream pumpkin pie slice (counts as coin)',
      imageDataUrl: '',
      behavior: 'coin',
      defaultW: 26,
      defaultH: 26,
    },
    {
      id: 'haybale',
      name: 'Hay Bale',
      desc: 'Solid walkable golden autumn hay bale block',
      imageDataUrl: '',
      behavior: 'solid',
      defaultW: 36,
      defaultH: 36,
    },
  ],
  hats: [
    { id: 'turkeyhat', name: 'Turkey Plume', imageDataUrl: '' },
    { id: 'pilgrimhat', name: 'Pilgrim Hat', imageDataUrl: '' },
    { id: 'feathers', name: 'Autumn Feathers', imageDataUrl: '' },
    { id: 'acornhat', name: 'Acorn Cap', imageDataUrl: '' },
  ],
  colors: [
    { id: 'col_chestnut', name: 'Roast Chestnut', hex: '#92400e' },
    { id: 'col_pilgrimgold', name: 'Pilgrim Gold', hex: '#eab308' },
    { id: 'col_cranberry', name: 'Cranberry Crimson', hex: '#b91c1c' },
    { id: 'col_pumpharvest', name: 'Pumpkin Harvest', hex: '#ea580c' },
    { id: 'col_maple', name: 'Maple Amber', hex: '#d97706' },
    { id: 'col_warmcream', name: 'Warm Cream', hex: '#fef3c7' },
  ],
  installCount: 1580,
  likesCount: 412,
  createdAt: '2026-11-18T00:00:00Z',
  updatedAt: '2026-11-18T00:00:00Z',
};

// Local storage for full installed add-on bodies
function getInstalledAddonData(): PublishedAddon[] {
  const result: PublishedAddon[] = [];
  if (isThanksgivingAdded()) {
    result.push(BUILTIN_THANKSGIVING_ADDON);
  }
  if (isHalloweenAdded()) {
    result.push(BUILTIN_HALLOWEEN_ADDON);
  }
  if (isChristmasAdded()) {
    result.push(BUILTIN_CHRISTMAS_ADDON);
  }
  try {
    const raw = localStorage.getItem(INSTALLED_ADDONS_DATA_KEY);
    if (raw) {
      const list = JSON.parse(raw);
      if (Array.isArray(list)) {
        list.forEach((a: PublishedAddon) => {
          if (
            a &&
            a.id !== BUILTIN_HALLOWEEN_ADDON.id &&
            a.id !== BUILTIN_CHRISTMAS_ADDON.id &&
            a.id !== BUILTIN_THANKSGIVING_ADDON.id
          ) {
            result.push(a);
          }
        });
      }
    }
  } catch {}
  return result;
}

function saveInstalledAddonData(list: PublishedAddon[]) {
  try {
    localStorage.setItem(INSTALLED_ADDONS_DATA_KEY, JSON.stringify(list));
    window.dispatchEvent(new CustomEvent('cag_addon_update'));
  } catch {}
}

export function getInstalledAddons(): PublishedAddon[] {
  return getInstalledAddonData();
}

export function isAddonInstalled(addonId: string): boolean {
  if (addonId === 'halloween' || addonId === 'builtin_halloween') {
    return isHalloweenAdded();
  }
  if (addonId === 'christmas' || addonId === 'builtin_christmas') {
    return isChristmasAdded();
  }
  if (addonId === 'thanksgiving' || addonId === 'builtin_thanksgiving') {
    return isThanksgivingAdded();
  }
  const installed = getInstalledAddonData();
  return installed.some((a) => a.id === addonId);
}

export function isAddonEnabled(addonId: string): boolean {
  if (addonId === 'halloween' || addonId === 'builtin_halloween') {
    return isHalloweenEnabled();
  }
  if (addonId === 'christmas' || addonId === 'builtin_christmas') {
    return isChristmasEnabled();
  }
  if (addonId === 'thanksgiving' || addonId === 'builtin_thanksgiving') {
    return isThanksgivingEnabled();
  }
  const state = getStoredAddons();
  return Boolean(state[addonId]?.enabled);
}

export function toggleAddonEnabled(addonId: string) {
  if (addonId === 'halloween' || addonId === 'builtin_halloween') {
    if (isHalloweenEnabled()) {
      disableHalloweenAddon();
    } else {
      enableHalloweenAddon();
    }
    return;
  }
  if (addonId === 'christmas' || addonId === 'builtin_christmas') {
    if (isChristmasEnabled()) {
      disableChristmasAddon();
    } else {
      enableChristmasAddon();
    }
    return;
  }
  if (addonId === 'thanksgiving' || addonId === 'builtin_thanksgiving') {
    if (isThanksgivingEnabled()) {
      disableThanksgivingAddon();
    } else {
      enableThanksgivingAddon();
    }
    return;
  }
  const state = getStoredAddons();
  const current = Boolean(state[addonId]?.enabled);
  state[addonId] = {
    added: true,
    enabled: !current,
  };
  saveStoredAddons(state);
}

export function installAddon(addon: PublishedAddon) {
  if (addon.id === 'builtin_halloween' || addon.id === 'halloween') {
    addHalloweenAddon();
    return;
  }
  if (addon.id === 'builtin_christmas' || addon.id === 'christmas') {
    addChristmasAddon();
    return;
  }
  if (addon.id === 'builtin_thanksgiving' || addon.id === 'thanksgiving') {
    addThanksgivingAddon();
    return;
  }

  const current = getInstalledAddonData();
  if (!current.some((a) => a.id === addon.id)) {
    current.push(addon);
    saveInstalledAddonData(current);
  }
  const state = getStoredAddons();
  state[addon.id] = {
    added: true,
    enabled: true,
  };
  saveStoredAddons(state);

  // Increment install count in Firestore
  if (addon.id && !addon.id.startsWith('builtin')) {
    updateDoc(doc(db, 'addons', addon.id), {
      installCount: increment(1),
    }).catch(() => {});
  }
}

export function uninstallAddon(addonId: string) {
  if (addonId === 'halloween' || addonId === 'builtin_halloween') {
    const data = getStoredAddons();
    data['halloween'] = { added: false, enabled: false };
    saveStoredAddons(data);
    return;
  }
  if (addonId === 'christmas' || addonId === 'builtin_christmas') {
    const data = getStoredAddons();
    data['christmas'] = { added: false, enabled: false };
    saveStoredAddons(data);
    return;
  }
  if (addonId === 'thanksgiving' || addonId === 'builtin_thanksgiving') {
    const data = getStoredAddons();
    data['thanksgiving'] = { added: false, enabled: false };
    saveStoredAddons(data);
    return;
  }
  const current = getInstalledAddonData().filter((a) => a.id !== addonId);
  saveInstalledAddonData(current);
  const state = getStoredAddons();
  delete state[addonId];
  saveStoredAddons(state);
}

// Aggregated active elements from all enabled add-ons (deduplicated by element id)
export function getAllActiveAddonElements(): CustomAddonElement[] {
  const installed = getInstalledAddonData();
  const seenIds = new Set<string>();
  const active: CustomAddonElement[] = [];

  for (const addon of installed) {
    if (isAddonEnabled(addon.id)) {
      if (Array.isArray(addon.elements)) {
        for (const elem of addon.elements) {
          if (elem && elem.id && !seenIds.has(elem.id)) {
            seenIds.add(elem.id);
            active.push(elem);
          }
        }
      }
    }
  }
  return active;
}

// Aggregated active hats from all enabled add-ons (deduplicated by hat id)
export function getAllActiveAddonHats(): CustomAddonHat[] {
  const installed = getInstalledAddonData();
  const seenIds = new Set<string>();
  const active: CustomAddonHat[] = [];

  for (const addon of installed) {
    if (isAddonEnabled(addon.id)) {
      if (Array.isArray(addon.hats)) {
        for (const hat of addon.hats) {
          if (hat && hat.id && !seenIds.has(hat.id)) {
            seenIds.add(hat.id);
            active.push(hat);
          }
        }
      }
    }
  }
  return active;
}

// Aggregated active colors from all enabled add-ons (deduplicated by hex + name)
export function getAllActiveAddonColors(): CustomAddonColor[] {
  const installed = getInstalledAddonData();
  const seenKeys = new Set<string>();
  const active: CustomAddonColor[] = [];

  for (const addon of installed) {
    if (isAddonEnabled(addon.id)) {
      if (Array.isArray(addon.colors)) {
        for (const col of addon.colors) {
          if (!col || !col.hex) continue;
          const key = `${col.hex.toLowerCase()}::${(col.name || '').trim().toLowerCase()}`;
          if (!seenKeys.has(key)) {
            seenKeys.add(key);
            active.push(col);
          }
        }
      }
    }
  }
  return active;
}

// Aggregated active themes from all enabled add-ons (deduplicated by name)
export function getAllActiveAddonThemes(): CustomTheme[] {
  const installed = getInstalledAddonData();
  const seenNames = new Set<string>();
  const active: CustomTheme[] = [];

  for (const addon of installed) {
    if (isAddonEnabled(addon.id)) {
      if (Array.isArray(addon.themes)) {
        for (const theme of addon.themes) {
          if (!theme || !theme.name) continue;
          const key = theme.name.trim().toLowerCase();
          if (!seenNames.has(key)) {
            seenNames.add(key);
            active.push(theme);
          }
        }
      }
    }
  }
  return active;
}

// Firestore: Publish a new Addon to the community
export async function publishCommunityAddon(addonInput: {
  title: string;
  description: string;
  authorName: string;
  authorId: string;
  elements: CustomAddonElement[];
  hats: CustomAddonHat[];
  colors: CustomAddonColor[];
  themes?: CustomTheme[];
  isAiGenerated?: boolean;
}): Promise<PublishedAddon> {
  const addonId = `adn_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const now = new Date().toISOString();
  const cleanThemes = Array.isArray(addonInput.themes) ? addonInput.themes : [];

  const fullAddon: PublishedAddon = {
    id: addonId,
    title: addonInput.title.trim(),
    description: addonInput.description.trim(),
    authorName: addonInput.authorName.trim() || 'Creator',
    authorId: addonInput.authorId,
    elements: addonInput.elements,
    hats: addonInput.hats,
    colors: addonInput.colors,
    themes: cleanThemes,
    installCount: 1,
    likesCount: 1,
    createdAt: now,
    updatedAt: now,
    isAiGenerated: Boolean(addonInput.isAiGenerated),
  };

  const docPayload = {
    id: addonId,
    title: fullAddon.title,
    description: fullAddon.description,
    authorName: fullAddon.authorName,
    authorId: fullAddon.authorId,
    addonDataJson: JSON.stringify({
      elements: fullAddon.elements,
      hats: fullAddon.hats,
      colors: fullAddon.colors,
      themes: cleanThemes,
    }),
    installCount: 1,
    likesCount: 1,
    createdAt: now,
    updatedAt: now,
    isAiGenerated: Boolean(addonInput.isAiGenerated),
  };

  const path = `addons/${addonId}`;
  try {
    await setDoc(doc(db, 'addons', addonId), docPayload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
    throw err;
  }

  // Automatically install for creator
  installAddon(fullAddon);
  return fullAddon;
}

// Firestore: Fetch community published add-ons
export async function fetchCommunityAddons(): Promise<PublishedAddon[]> {
  const path = 'addons';
  const results: PublishedAddon[] = [
    BUILTIN_THANKSGIVING_ADDON,
    BUILTIN_CHRISTMAS_ADDON,
    BUILTIN_HALLOWEEN_ADDON,
  ];

  try {
    const q = query(collection(db, 'addons'));
    const snap = await getDocs(q);
    snap.forEach((d) => {
      const data = d.data();
      let parsedData: {
        elements?: CustomAddonElement[];
        hats?: CustomAddonHat[];
        colors?: CustomAddonColor[];
        themes?: CustomTheme[];
      } = {};
      try {
        if (typeof data.addonDataJson === 'string') {
          parsedData = JSON.parse(data.addonDataJson);
        }
      } catch {}

      results.push({
        id: String(data.id || d.id),
        title: String(data.title || 'Untitled Addon'),
        description: String(data.description || ''),
        authorName: String(data.authorName || 'Creator'),
        authorId: String(data.authorId || ''),
        elements: parsedData.elements || [],
        hats: parsedData.hats || [],
        colors: parsedData.colors || [],
        themes: parsedData.themes || [],
        installCount: Number(data.installCount || 0),
        likesCount: Number(data.likesCount || 0),
        createdAt: String(data.createdAt || ''),
        updatedAt: String(data.updatedAt || ''),
        isAiGenerated: Boolean(data.isAiGenerated),
      });
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }

  return results;
}

// Migrate and sync all community addons to a new author username
export async function updateAllAddonsAuthor(
  oldUsername: string,
  newUsername: string,
  authorId?: string
): Promise<number> {
  let updatedCount = 0;
  const normalizedOld = (oldUsername || '').trim().toLowerCase();

  // 1. Update local installed addons if authored by old username
  try {
    const raw = localStorage.getItem(INSTALLED_ADDONS_DATA_KEY);
    if (raw) {
      const list = JSON.parse(raw) as PublishedAddon[];
      let changed = false;
      list.forEach((a) => {
        const authorMatch = (a.authorName || '').trim().toLowerCase() === normalizedOld;
        const idMatch = authorId && a.authorId === authorId;
        if (authorMatch || idMatch) {
          a.authorName = newUsername;
          changed = true;
          updatedCount++;
        }
      });
      if (changed) {
        saveInstalledAddonData(list);
      }
    }
  } catch {}

  // 2. Update Firestore addons collection
  try {
    const q = query(collection(db, 'addons'));
    const snap = await getDocs(q);
    const updatePromises: Promise<any>[] = [];

    snap.forEach((d) => {
      const data = d.data();
      const authorMatch = (data.authorName || '').trim().toLowerCase() === normalizedOld;
      const idMatch = authorId && data.authorId === authorId;

      if (authorMatch || idMatch) {
        const ref = doc(db, 'addons', d.id);
        updatePromises.push(
          updateDoc(ref, {
            authorName: newUsername,
            ...(authorId ? { authorId } : {}),
            updatedAt: new Date().toISOString(),
          })
        );
      }
    });

    await Promise.all(updatePromises);
    if (updatePromises.length > updatedCount) {
      updatedCount = updatePromises.length;
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, 'addons');
  }

  return updatedCount;
}
