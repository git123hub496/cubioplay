import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { PlayerProfile, AvatarConfig } from '../types';
import { getPartyPlayerId } from './partyService';

const PROFILE_STORAGE_KEY = 'cag_player_profile';
const AVATAR_STORAGE_KEY = 'cag_player_avatar';
const AUTH_STORAGE_KEY = 'cag_account_auth';
const CREATOR_ID_KEY = 'cag_my_creator_id';

const DEFAULT_AVATAR: AvatarConfig = {
  name: 'Player',
  color: '#ffffff',
  eyeStyle: 'normal',
  hat: 'none',
  trail: 'none',
};

function normalizeNameDocId(name: string): string {
  const cleaned = name.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '_');
  return cleaned || 'player';
}

function getStoredAvatarFallback(): AvatarConfig | null {
  try {
    const raw = localStorage.getItem(AVATAR_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        return {
          ...DEFAULT_AVATAR,
          ...parsed,
        };
      }
    }
  } catch {}
  return null;
}

function resolvePersistentProfileId(): string {
  try {
    const rawAuth = localStorage.getItem(AUTH_STORAGE_KEY);
    if (rawAuth) {
      const parsedAuth = JSON.parse(rawAuth);
      if (parsedAuth?.profileId && typeof parsedAuth.profileId === 'string') {
        return parsedAuth.profileId;
      }
    }
  } catch {}

  try {
    const rawProfile = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (rawProfile) {
      const parsed = JSON.parse(rawProfile);
      if (parsed?.id && typeof parsed.id === 'string') {
        return parsed.id;
      }
    }
  } catch {}

  try {
    const storedPartyId = localStorage.getItem('cag_party_player_id');
    if (storedPartyId) return storedPartyId;
    const storedCreatorId = localStorage.getItem(CREATOR_ID_KEY);
    if (storedCreatorId) return storedCreatorId;
  } catch {}

  const freshId = getPartyPlayerId();
  try {
    localStorage.setItem(CREATOR_ID_KEY, freshId);
    localStorage.setItem('cag_party_player_id', freshId);
  } catch {}
  return freshId;
}

export function getMyProfile(): PlayerProfile {
  const myId = resolvePersistentProfileId();
  const storedAvatar = getStoredAvatarFallback();

  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const mergedAvatar: AvatarConfig = {
        ...DEFAULT_AVATAR,
        ...(parsed.avatar || {}),
        ...(storedAvatar || {}),
      };
      const resolvedName =
        String(parsed.name || mergedAvatar.name || 'Player').trim() || 'Player';
      return {
        id: myId,
        name: resolvedName,
        avatar: {
          ...mergedAvatar,
          name: mergedAvatar.name || resolvedName,
        },
        isPublic: parsed.isPublic !== undefined ? Boolean(parsed.isPublic) : true,
        mapsCleared: Number(parsed.mapsCleared || 0),
        mapsCreated: Number(parsed.mapsCreated || 0),
        partiesPlayed: Number(parsed.partiesPlayed || 0),
        partiesWon: Number(parsed.partiesWon || 0),
        addonsCreated: Number(parsed.addonsCreated || 0),
        updatedAt: String(parsed.updatedAt || new Date().toISOString()),
      };
    }
  } catch {}

  const fallbackName = storedAvatar?.name?.trim() || 'Player';
  return {
    id: myId,
    name: fallbackName,
    avatar: storedAvatar
      ? { ...DEFAULT_AVATAR, ...storedAvatar, name: fallbackName }
      : { ...DEFAULT_AVATAR, name: fallbackName },
    isPublic: true,
    mapsCleared: 0,
    mapsCreated: 0,
    partiesPlayed: 0,
    partiesWon: 0,
    addonsCreated: 0,
    updatedAt: new Date().toISOString(),
  };
}

export async function saveMyProfile(
  updates: Partial<PlayerProfile>,
  avatarOverride?: AvatarConfig
): Promise<PlayerProfile> {
  const current = getMyProfile();
  const rawNextAvatar: AvatarConfig = {
    ...DEFAULT_AVATAR,
    ...(avatarOverride || updates.avatar || current.avatar),
  };

  const resolvedName = (
    (updates.name !== undefined ? updates.name : undefined) ??
    (avatarOverride?.name?.trim() ? avatarOverride.name : undefined) ??
    current.name ??
    'Player'
  ).trim() || 'Player';

  const nextAvatar: AvatarConfig = {
    ...rawNextAvatar,
    name: resolvedName,
  };

  const updated: PlayerProfile = {
    ...current,
    ...updates,
    id: updates.id || current.id,
    name: resolvedName,
    avatar: nextAvatar,
    updatedAt: new Date().toISOString(),
  };

  try {
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(updated));
    localStorage.setItem(AVATAR_STORAGE_KEY, JSON.stringify(updated.avatar));
    localStorage.setItem(CREATOR_ID_KEY, updated.id);
    localStorage.setItem('cag_party_player_id', updated.id);
    window.dispatchEvent(new CustomEvent('cag_profile_update'));
  } catch {}

  const avatarJson = JSON.stringify(updated.avatar);
  const path = `profiles/${updated.id}`;
  try {
    await setDoc(
      doc(db, 'profiles', updated.id),
      {
        id: updated.id,
        name: resolvedName,
        nameLower: resolvedName.toLowerCase(),
        avatarJson,
        isPublic: Boolean(updated.isPublic),
        mapsCleared: Number(updated.mapsCleared || 0),
        mapsCreated: Number(updated.mapsCreated || 0),
        partiesPlayed: Number(updated.partiesPlayed || 0),
        partiesWon: Number(updated.partiesWon || 0),
        addonsCreated: Number(updated.addonsCreated || 0),
        updatedAt: updated.updatedAt,
      },
      { merge: true }
    );

    // Also save avatar look under the user's account ID and username in Firestore
    await setDoc(
      doc(db, 'accounts', updated.id),
      {
        username: resolvedName,
        profileId: updated.id,
        avatarJson,
        updatedAt: updated.updatedAt,
      },
      { merge: true }
    );

    const userDocId = normalizeNameDocId(resolvedName);
    if (
      userDocId &&
      userDocId !== updated.id &&
      userDocId !== 'player' &&
      userDocId !== 'white_square'
    ) {
      const nameAccRef = doc(db, 'accounts', userDocId);
      const nameAccSnap = await getDoc(nameAccRef);
      if (!nameAccSnap.exists() || nameAccSnap.data()?.profileId === updated.id) {
        await setDoc(
          nameAccRef,
          {
            username: resolvedName,
            profileId: updated.id,
            avatarJson,
            updatedAt: updated.updatedAt,
          },
          { merge: true }
        );
      }
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }

  return updated;
}

function hydrateProfileDoc(fallbackId: string, data: Record<string, any>): PlayerProfile {
  const resolvedId = String(data.id || fallbackId);
  const resolvedName = String(data.name || 'Player');
  if (data.isPublic === false) {
    return {
      id: resolvedId,
      name: resolvedName || 'Anonymous',
      avatar: { ...DEFAULT_AVATAR, name: resolvedName || 'Player' },
      isPublic: false,
      mapsCleared: 0,
      mapsCreated: 0,
      partiesPlayed: 0,
      partiesWon: 0,
      addonsCreated: 0,
      updatedAt: String(data.updatedAt || ''),
    };
  }

  let parsedAvatar: AvatarConfig = { ...DEFAULT_AVATAR, name: resolvedName };
  try {
    if (typeof data.avatarJson === 'string') {
      parsedAvatar = { ...DEFAULT_AVATAR, ...JSON.parse(data.avatarJson) };
    }
  } catch {}

  return {
    id: resolvedId,
    name: resolvedName,
    avatar: { ...parsedAvatar, name: parsedAvatar.name || resolvedName },
    isPublic: true,
    mapsCleared: Number(data.mapsCleared || 0),
    mapsCreated: Number(data.mapsCreated || 0),
    partiesPlayed: Number(data.partiesPlayed || 0),
    partiesWon: Number(data.partiesWon || 0),
    addonsCreated: Number(data.addonsCreated || 0),
    updatedAt: String(data.updatedAt || ''),
  };
}

export async function fetchPublicProfile(
  profileId: string,
  fallbackName?: string
): Promise<PlayerProfile | null> {
  const cleanId = (profileId || '').trim();
  const cleanName = (fallbackName || '').trim();
  const isGenericId =
    !cleanId ||
    cleanId === 'unknown' ||
    cleanId === 'imported' ||
    cleanId === 'system' ||
    cleanId === 'builtin' ||
    cleanId === 'player';

  const path = `profiles/${cleanId || cleanName || 'lookup'}`;
  try {
    // 1. Direct lookup by profile ID
    if (!isGenericId) {
      const snap = await getDoc(doc(db, 'profiles', cleanId));
      if (snap.exists()) {
        return hydrateProfileDoc(cleanId, snap.data());
      }
    }

    // 2. Fallback lookup by creator name in profiles collection
    const isGenericName =
      !cleanName ||
      cleanName === 'Anonymous' ||
      cleanName === 'Community Creator' ||
      cleanName === 'Creator';

    if (!isGenericName) {
      const qLower = query(
        collection(db, 'profiles'),
        where('nameLower', '==', cleanName.toLowerCase())
      );
      const snapLower = await getDocs(qLower);
      if (!snapLower.empty) {
        const first = snapLower.docs[0];
        return hydrateProfileDoc(first.id, first.data());
      }

      const qExact = query(collection(db, 'profiles'), where('name', '==', cleanName));
      const snapExact = await getDocs(qExact);
      if (!snapExact.empty) {
        const first = snapExact.docs[0];
        return hydrateProfileDoc(first.id, first.data());
      }

      // 3. Fallback lookup in accounts collection under their name
      const accSnap = await getDoc(doc(db, 'accounts', normalizeNameDocId(cleanName)));
      if (accSnap.exists()) {
        const accData = accSnap.data();
        const linkedId = String(accData.profileId || '');
        if (linkedId) {
          const linkedProf = await getDoc(doc(db, 'profiles', linkedId));
          if (linkedProf.exists()) {
            return hydrateProfileDoc(linkedId, linkedProf.data());
          }
        }
        if (typeof accData.avatarJson === 'string') {
          let avatar: AvatarConfig = { ...DEFAULT_AVATAR, name: cleanName };
          try {
            avatar = { ...DEFAULT_AVATAR, ...JSON.parse(accData.avatarJson) };
          } catch {}
          return {
            id: linkedId || cleanId || normalizeNameDocId(cleanName),
            name: String(accData.username || cleanName),
            avatar,
            isPublic: true,
            mapsCleared: 0,
            mapsCreated: 0,
            partiesPlayed: 0,
            partiesWon: 0,
            addonsCreated: 0,
            updatedAt: String(accData.updatedAt || ''),
          };
        }
      }
    }

    return null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
    return null;
  }
}

export async function syncMyProfileFromCloud(): Promise<PlayerProfile> {
  const current = getMyProfile();
  try {
    const snap = await getDoc(doc(db, 'profiles', current.id));
    if (snap.exists()) {
      const cloud = hydrateProfileDoc(current.id, snap.data());
      if (snap.data().isPublic !== false) {
        const merged: PlayerProfile = {
          ...cloud,
          mapsCleared: Math.max(current.mapsCleared || 0, cloud.mapsCleared || 0),
          mapsCreated: Math.max(current.mapsCreated || 0, cloud.mapsCreated || 0),
          partiesPlayed: Math.max(current.partiesPlayed || 0, cloud.partiesPlayed || 0),
          partiesWon: Math.max(current.partiesWon || 0, cloud.partiesWon || 0),
          addonsCreated: Math.max(current.addonsCreated || 0, cloud.addonsCreated || 0),
        };
        try {
          localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(merged));
          localStorage.setItem(AVATAR_STORAGE_KEY, JSON.stringify(merged.avatar));
        } catch {}
        return merged;
      }
    }
  } catch {}
  return current;
}

export function incrementProfileStat(
  stat: 'mapsCleared' | 'mapsCreated' | 'partiesPlayed' | 'partiesWon' | 'addonsCreated'
) {
  const current = getMyProfile();
  current[stat] = (current[stat] || 0) + 1;
  saveMyProfile(current).catch(() => {});
}
