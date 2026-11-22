import { doc, getDoc, setDoc } from 'firebase/firestore';
import {
  GoogleAuthProvider,
  OAuthProvider,
  sendPasswordResetEmail,
  signInWithPopup,
} from 'firebase/auth';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { getMyProfile, saveMyProfile } from './profileService';
import { getPartyPlayerId } from './partyService';
import { PlayerProfile, AvatarConfig } from '../types';

export type AuthProviderType = 'password' | 'google' | 'apple' | 'microsoft';

export interface AccountRecord {
  username: string;
  passwordHash: string;
  profileId: string;
  email?: string;
  provider?: AuthProviderType;
  createdAt: string;
  updatedAt: string;
}

const AUTH_STORAGE_KEY = 'cag_account_auth';

// Helper to hash password using SHA-256 with Web Crypto
export async function hashPassword(password: string): Promise<string> {
  const salt = 'cag_secure_salt_';
  const encoder = new TextEncoder();
  const data = encoder.encode(salt + password);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

// Sanitize username to safe alphanumeric document ID
export function normalizeAccountId(name: string): string {
  const cleaned = name.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '_');
  return cleaned || 'player';
}

export interface StoredAuthSession {
  username: string;
  profileId: string;
  hasPassword: boolean;
  authenticated: boolean;
  authProvider?: AuthProviderType;
}

export function getStoredAuthSession(): StoredAuthSession | null {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch {}
  return null;
}

export function saveStoredAuthSession(session: StoredAuthSession) {
  try {
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
    window.dispatchEvent(new CustomEvent('cag_auth_changed'));
  } catch {}
}

export function clearStoredAuthSession() {
  try {
    localStorage.removeItem(AUTH_STORAGE_KEY);
    window.dispatchEvent(new CustomEvent('cag_auth_changed'));
  } catch {}
}

// Check if current account has a password saved in Firebase
export async function checkCurrentAccountHasPassword(): Promise<{
  hasPassword: boolean;
  username: string;
  profileId: string;
}> {
  const profile = getMyProfile();
  const profileId = profile.id;
  const username = profile.name || 'Player';

  const session = getStoredAuthSession();
  if (session && session.profileId === profileId && session.hasPassword) {
    return { hasPassword: true, username: session.username, profileId };
  }

  // Check local storage password record
  const localSavedHash = localStorage.getItem('cag_local_password_hash');
  if (localSavedHash) {
    saveStoredAuthSession({
      username,
      profileId,
      hasPassword: true,
      authenticated: true,
    });
    return { hasPassword: true, username, profileId };
  }

  // Check Firestore account document by profileId
  try {
    const snap = await getDoc(doc(db, 'accounts', profileId));
    if (snap.exists() && snap.data().passwordHash) {
      saveStoredAuthSession({
        username: snap.data().username || username,
        profileId,
        hasPassword: true,
        authenticated: true,
      });
      return { hasPassword: true, username: snap.data().username || username, profileId };
    }
  } catch {
    // Graceful check fallback without error toast
  }

  // Also check by normalized username
  try {
    const userDocId = normalizeAccountId(username);
    const snapUser = await getDoc(doc(db, 'accounts', userDocId));
    if (snapUser.exists() && snapUser.data().passwordHash && snapUser.data().profileId === profileId) {
      saveStoredAuthSession({
        username,
        profileId,
        hasPassword: true,
        authenticated: true,
      });
      return { hasPassword: true, username, profileId };
    }
  } catch {
    // Graceful check fallback without error toast
  }

  return { hasPassword: false, username, profileId };
}

// Save or set a password for the current account to Firebase
export async function setAccountPassword(password: string): Promise<{ success: boolean; error?: string }> {
  if (!password || password.trim().length < 4) {
    return { success: false, error: 'Password must be at least 4 characters long.' };
  }

  const profile = getMyProfile();
  const profileId = profile.id;
  const username = profile.name || 'Player';
  const userDocId = normalizeAccountId(username);
  const now = new Date().toISOString();

  try {
    const passwordHash = await hashPassword(password);

    const accountData: AccountRecord = {
      username,
      passwordHash,
      profileId,
      createdAt: now,
      updatedAt: now,
    };

    // Store locally so account is instantly secured
    localStorage.setItem('cag_local_password_hash', passwordHash);
    saveStoredAuthSession({
      username,
      profileId,
      hasPassword: true,
      authenticated: true,
    });

    // Save to Firestore under profileId and userDocId
    try {
      await setDoc(doc(db, 'accounts', profileId), accountData);
      if (userDocId !== profileId) {
        await setDoc(doc(db, 'accounts', userDocId), accountData);
      }
    } catch (firestoreErr) {
      console.warn('Firestore password sync notice:', firestoreErr);
    }

    return { success: true };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Failed to save password.',
    };
  }
}

// Log in with username and password
export async function loginWithAccount(
  usernameInput: string,
  passwordInput: string
): Promise<{
  success: boolean;
  requiresPasswordSetup?: boolean;
  profile?: PlayerProfile;
  error?: string;
}> {
  const trimmedUser = usernameInput.trim();
  if (!trimmedUser) {
    return { success: false, error: 'Please enter your username.' };
  }

  const userDocId = normalizeAccountId(trimmedUser);

  try {
    let accountSnap = await getDoc(doc(db, 'accounts', userDocId));

    if (!accountSnap.exists()) {
      // Try looking up directly if ID was passed
      accountSnap = await getDoc(doc(db, 'accounts', trimmedUser));
    }

    if (!accountSnap.exists()) {
      return {
        success: false,
        error: 'Account not found. Please check spelling or create a new account.',
      };
    }

    const data = accountSnap.data() as AccountRecord;

    if (!data.passwordHash) {
      return {
        success: false,
        requiresPasswordSetup: true,
        error: 'Secure your account! Add a password now.',
      };
    }

    const computedHash = await hashPassword(passwordInput);
    if (computedHash !== data.passwordHash) {
      return { success: false, error: 'Incorrect password. Please try again.' };
    }

    // Password matches! Fetch and load linked profile
    const profileId = data.profileId;
    const profileSnap = await getDoc(doc(db, 'profiles', profileId));

    let loadedProfile: PlayerProfile;
    if (profileSnap.exists()) {
      const pData = profileSnap.data();
      let avatar: AvatarConfig = {
        name: data.username,
        color: '#ffffff',
        eyeStyle: 'normal',
        hat: 'none',
        trail: 'none',
      };
      try {
        if (pData.avatarJson) avatar = JSON.parse(pData.avatarJson);
      } catch {}
      avatar = { ...avatar, name: data.username };

      loadedProfile = {
        id: profileId,
        name: data.username,
        avatar,
        isPublic: Boolean(pData.isPublic),
        mapsCleared: Number(pData.mapsCleared || 0),
        mapsCreated: Number(pData.mapsCreated || 0),
        partiesPlayed: Number(pData.partiesPlayed || 0),
        partiesWon: Number(pData.partiesWon || 0),
        addonsCreated: Number(pData.addonsCreated || 0),
        updatedAt: String(pData.updatedAt || new Date().toISOString()),
      };
    } else {
      const defaultAvatar: AvatarConfig = {
        name: data.username,
        color: '#ffffff',
        eyeStyle: 'normal',
        hat: 'none',
        trail: 'none',
      };
      loadedProfile = {
        id: profileId,
        name: data.username,
        avatar: defaultAvatar,
        isPublic: true,
        mapsCleared: 0,
        mapsCreated: 0,
        partiesPlayed: 0,
        partiesWon: 0,
        addonsCreated: 0,
        updatedAt: new Date().toISOString(),
      };
    }

    // Persist login to local session
    localStorage.setItem('cag_party_player_id', profileId);
    localStorage.setItem('cag_my_creator_id', profileId);
    localStorage.setItem('cag_player_profile', JSON.stringify(loadedProfile));
    localStorage.setItem('cag_player_avatar', JSON.stringify(loadedProfile.avatar));

    saveStoredAuthSession({
      username: data.username,
      profileId,
      hasPassword: true,
      authenticated: true,
    });

    // Sync user's owned maps from Firebase Firestore
    try {
      const { syncUserOwnedMapsFromCloud } = await import('./mapStorage');
      await syncUserOwnedMapsFromCloud(profileId, data.username);
    } catch {}

    window.dispatchEvent(new CustomEvent('cag_profile_update'));
    window.dispatchEvent(new CustomEvent('cag_auth_changed'));

    return { success: true, profile: loadedProfile };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `accounts/${userDocId}`);
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Login failed. Please try again.',
    };
  }
}

// Create brand new account with username and password
export async function createAccountWithPassword(
  usernameInput: string,
  passwordInput: string
): Promise<{ success: boolean; error?: string }> {
  const trimmedUser = usernameInput.trim();
  if (trimmedUser.length < 2 || trimmedUser.length > 32) {
    return { success: false, error: 'Username must be between 2 and 32 characters.' };
  }
  if (!passwordInput || passwordInput.trim().length < 4) {
    return { success: false, error: 'Password must be at least 4 characters long.' };
  }

  const userDocId = normalizeAccountId(trimmedUser);

  try {
    // Check if username taken
    const existingSnap = await getDoc(doc(db, 'accounts', userDocId));
    if (existingSnap.exists()) {
      return { success: false, error: 'Username is already taken. Please choose another or log in.' };
    }

    const newProfileId = `ply_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    const passwordHash = await hashPassword(passwordInput);
    const now = new Date().toISOString();

    const accountData: AccountRecord = {
      username: trimmedUser,
      passwordHash,
      profileId: newProfileId,
      createdAt: now,
      updatedAt: now,
    };

    // Save account
    await setDoc(doc(db, 'accounts', userDocId), accountData);
    await setDoc(doc(db, 'accounts', newProfileId), accountData);

    // Save initial profile
    const newProfile: PlayerProfile = {
      id: newProfileId,
      name: trimmedUser,
      avatar: {
        name: trimmedUser,
        color: '#ffffff',
        eyeStyle: 'normal',
        hat: 'none',
        trail: 'none',
      },
      isPublic: true,
      mapsCleared: 0,
      mapsCreated: 0,
      partiesPlayed: 0,
      partiesWon: 0,
      addonsCreated: 0,
      updatedAt: now,
    };

    const initialAvatar: AvatarConfig = {
      ...newProfile.avatar,
      name: trimmedUser,
    };

    await setDoc(doc(db, 'profiles', newProfileId), {
      id: newProfileId,
      name: trimmedUser,
      nameLower: trimmedUser.toLowerCase(),
      avatarJson: JSON.stringify(initialAvatar),
      isPublic: true,
      mapsCleared: 0,
      mapsCreated: 0,
      partiesPlayed: 0,
      partiesWon: 0,
      addonsCreated: 0,
      updatedAt: now,
    });

    await setDoc(
      doc(db, 'accounts', userDocId),
      { avatarJson: JSON.stringify(initialAvatar) },
      { merge: true }
    );
    await setDoc(
      doc(db, 'accounts', newProfileId),
      { avatarJson: JSON.stringify(initialAvatar) },
      { merge: true }
    );

    localStorage.setItem('cag_party_player_id', newProfileId);
    localStorage.setItem('cag_my_creator_id', newProfileId);
    localStorage.setItem('cag_player_profile', JSON.stringify(newProfile));
    localStorage.setItem('cag_player_avatar', JSON.stringify(newProfile.avatar));

    saveStoredAuthSession({
      username: trimmedUser,
      profileId: newProfileId,
      hasPassword: true,
      authenticated: true,
    });

    // Sync any existing maps matching username or authorId
    try {
      const { syncUserOwnedMapsFromCloud } = await import('./mapStorage');
      await syncUserOwnedMapsFromCloud(newProfileId, trimmedUser);
    } catch {}

    window.dispatchEvent(new CustomEvent('cag_profile_update'));
    window.dispatchEvent(new CustomEvent('cag_auth_changed'));

    return { success: true };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `accounts/${userDocId}`);
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Failed to create account.',
    };
  }
}

// Check if a target username already exists in Firestore accounts
export async function checkUsernameExists(username: string): Promise<boolean> {
  const trimmed = username.trim();
  if (!trimmed) return false;
  const userDocId = normalizeAccountId(trimmed);

  try {
    const snap = await getDoc(doc(db, 'accounts', userDocId));
    if (snap.exists()) return true;

    // Check direct case or profile name match
    const rawSnap = await getDoc(doc(db, 'accounts', trimmed));
    if (rawSnap.exists()) return true;

    return false;
  } catch {
    return false;
  }
}

// Change username and sync all authored maps and items to the new username
export async function changeUsernameAndSyncAllMaps(
  oldUsername: string,
  newUsername: string
): Promise<{ success: boolean; updatedMaps: number; error?: string }> {
  const trimmedNew = newUsername.trim();
  if (trimmedNew.length < 2 || trimmedNew.length > 32) {
    return { success: false, updatedMaps: 0, error: 'Username must be between 2 and 32 characters.' };
  }

  const profile = getMyProfile();
  const profileId = profile.id;
  const now = new Date().toISOString();
  const newUserDocId = normalizeAccountId(trimmedNew);

  try {
    const syncedAvatar: AvatarConfig = {
      ...profile.avatar,
      name: trimmedNew,
    };
    const avatarJson = JSON.stringify(syncedAvatar);

    // 1. Update Firestore profile document
    await setDoc(
      doc(db, 'profiles', profileId),
      {
        name: trimmedNew,
        nameLower: trimmedNew.toLowerCase(),
        avatarJson,
        updatedAt: now,
      },
      { merge: true }
    );

    // 2. Update Firestore account document
    const oldAccountSnap = await getDoc(doc(db, 'accounts', profileId));
    let passwordHash = '';
    if (oldAccountSnap.exists()) {
      passwordHash = oldAccountSnap.data().passwordHash || '';
    } else {
      const localHash = localStorage.getItem('cag_local_password_hash');
      if (localHash) passwordHash = localHash;
    }

    const accountData: AccountRecord & { avatarJson: string } = {
      username: trimmedNew,
      passwordHash,
      profileId,
      avatarJson,
      createdAt: oldAccountSnap.exists() ? oldAccountSnap.data().createdAt || now : now,
      updatedAt: now,
    };

    await setDoc(doc(db, 'accounts', profileId), accountData, { merge: true });
    await setDoc(doc(db, 'accounts', newUserDocId), accountData, { merge: true });

    // 3. Update local profile & session
    const updatedProfile: PlayerProfile = {
      ...profile,
      name: trimmedNew,
      avatar: {
        ...profile.avatar,
        name: trimmedNew,
      },
      updatedAt: now,
    };

    localStorage.setItem('cag_player_profile', JSON.stringify(updatedProfile));
    localStorage.setItem('cag_player_avatar', JSON.stringify(updatedProfile.avatar));

    const existingAuth = getStoredAuthSession();
    if (existingAuth) {
      saveStoredAuthSession({
        ...existingAuth,
        username: trimmedNew,
      });
    }

    // 4. Dynamically import mapStorage & addonService to avoid circular dependency
    const { updateAllMapsAuthor } = await import('./mapStorage');
    const { updateAllAddonsAuthor } = await import('./addonService');

    const updatedMaps = await updateAllMapsAuthor(oldUsername, trimmedNew, profileId);
    await updateAllAddonsAuthor(oldUsername, trimmedNew, profileId);

    window.dispatchEvent(new CustomEvent('cag_profile_update'));
    window.dispatchEvent(new CustomEvent('cag_auth_changed'));

    return { success: true, updatedMaps };
  } catch (err) {
    return {
      success: false,
      updatedMaps: 0,
      error: err instanceof Error ? err.message : 'Failed to update username and sync maps.',
    };
  }
}

// Trigger Firebase Authentication password reset email flow
export async function sendAccountPasswordResetEmail(
  emailInput: string
): Promise<{ success: boolean; error?: string }> {
  const trimmedEmail = emailInput.trim();
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!trimmedEmail || !emailRegex.test(trimmedEmail)) {
    return { success: false, error: 'Please enter a valid email address.' };
  }

  try {
    await sendPasswordResetEmail(auth, trimmedEmail);
    return { success: true };
  } catch (err: unknown) {
    const code =
      err && typeof err === 'object' && 'code' in err ? String((err as { code?: string }).code) : '';

    if (code === 'auth/invalid-email') {
      return { success: false, error: 'That email address does not look valid.' };
    }
    if (code === 'auth/user-not-found') {
      return { success: false, error: 'No Firebase account was found for that email address.' };
    }
    if (code === 'auth/too-many-requests') {
      return { success: false, error: 'Too many reset attempts. Please wait a few minutes and try again.' };
    }
    if (code === 'auth/operation-not-allowed') {
      return {
        success: false,
        error: 'Email/Password authentication is not enabled in the Firebase Console yet.',
      };
    }

    return {
      success: false,
      error: err instanceof Error ? err.message : 'Failed to send password reset email.',
    };
  }
}

// Shared helper for federated Firebase Auth pop-up sign-in (Google, Apple Game Center, Microsoft)
async function signInWithFederatedProvider(
  providerKey: Exclude<AuthProviderType, 'password'>,
  providerLabel: string,
  idPrefix: string,
  authProvider: GoogleAuthProvider | OAuthProvider
): Promise<{
  success: boolean;
  profile?: PlayerProfile;
  error?: string;
}> {
  try {
    const credential = await signInWithPopup(auth, authProvider);
    const user = credential.user;
    const profileId = `${idPrefix}_${user.uid}`;
    const fallbackName =
      (user.displayName || user.email?.split('@')[0] || 'Player').trim().slice(0, 32) || 'Player';
    const now = new Date().toISOString();

    let loadedProfile: PlayerProfile | null = null;

    try {
      const profileSnap = await getDoc(doc(db, 'profiles', profileId));
      if (profileSnap.exists()) {
        const pData = profileSnap.data();
        const resolvedName = String(pData.name || fallbackName).trim() || fallbackName;
        let avatar: AvatarConfig = {
          name: resolvedName,
          color: '#ffffff',
          eyeStyle: 'normal',
          hat: 'none',
          trail: 'none',
        };
        try {
          if (pData.avatarJson) avatar = JSON.parse(pData.avatarJson);
        } catch {}

        loadedProfile = {
          id: profileId,
          name: resolvedName,
          avatar,
          isPublic: pData.isPublic !== undefined ? Boolean(pData.isPublic) : true,
          mapsCleared: Number(pData.mapsCleared || 0),
          mapsCreated: Number(pData.mapsCreated || 0),
          partiesPlayed: Number(pData.partiesPlayed || 0),
          partiesWon: Number(pData.partiesWon || 0),
          addonsCreated: Number(pData.addonsCreated || 0),
          updatedAt: String(pData.updatedAt || now),
        };
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `profiles/${profileId}`);
    }

    if (!loadedProfile) {
      const defaultAvatar: AvatarConfig = {
        name: fallbackName,
        color: '#ffffff',
        eyeStyle: 'normal',
        hat: 'none',
        trail: 'none',
      };

      loadedProfile = {
        id: profileId,
        name: fallbackName,
        avatar: defaultAvatar,
        isPublic: true,
        mapsCleared: 0,
        mapsCreated: 0,
        partiesPlayed: 0,
        partiesWon: 0,
        addonsCreated: 0,
        updatedAt: now,
      };

      try {
        await setDoc(doc(db, 'profiles', profileId), {
          id: profileId,
          name: loadedProfile.name,
          nameLower: loadedProfile.name.toLowerCase(),
          avatarJson: JSON.stringify(loadedProfile.avatar),
          isPublic: true,
          mapsCleared: 0,
          mapsCreated: 0,
          partiesPlayed: 0,
          partiesWon: 0,
          addonsCreated: 0,
          updatedAt: now,
        });

        const accountData: AccountRecord & { avatarJson: string } = {
          username: loadedProfile.name,
          passwordHash: '',
          profileId,
          email: user.email || '',
          provider: providerKey,
          avatarJson: JSON.stringify(loadedProfile.avatar),
          createdAt: now,
          updatedAt: now,
        };
        await setDoc(doc(db, 'accounts', profileId), accountData, { merge: true });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `profiles/${profileId}`);
      }
    } else {
      try {
        await setDoc(
          doc(db, 'accounts', profileId),
          {
            username: loadedProfile.name,
            profileId,
            email: user.email || '',
            provider: providerKey,
            avatarJson: JSON.stringify(loadedProfile.avatar),
            updatedAt: now,
          },
          { merge: true }
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `accounts/${profileId}`);
      }
    }

    localStorage.setItem('cag_party_player_id', profileId);
    localStorage.setItem('cag_my_creator_id', profileId);
    localStorage.setItem('cag_player_profile', JSON.stringify(loadedProfile));
    localStorage.setItem('cag_player_avatar', JSON.stringify(loadedProfile.avatar));

    saveStoredAuthSession({
      username: loadedProfile.name,
      profileId,
      hasPassword: true,
      authenticated: true,
      authProvider: providerKey,
    });

    try {
      const { syncUserOwnedMapsFromCloud } = await import('./mapStorage');
      await syncUserOwnedMapsFromCloud(profileId, loadedProfile.name);
    } catch {}

    window.dispatchEvent(new CustomEvent('cag_profile_update'));
    window.dispatchEvent(new CustomEvent('cag_auth_changed'));

    return { success: true, profile: loadedProfile };
  } catch (err: unknown) {
    const code =
      err && typeof err === 'object' && 'code' in err ? String((err as { code?: string }).code) : '';

    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
      return { success: false, error: `${providerLabel} sign-in was cancelled.` };
    }
    if (code === 'auth/popup-blocked') {
      return {
        success: false,
        error: 'Pop-up was blocked by your browser. Please allow pop-ups and try again.',
      };
    }
    if (code === 'auth/operation-not-allowed') {
      return {
        success: false,
        error: `${providerLabel} sign-in is not enabled in the Firebase Console yet.`,
      };
    }
    if (code === 'auth/unauthorized-domain') {
      return {
        success: false,
        error: `This domain is not authorized for ${providerLabel} sign-in in Firebase Console.`,
      };
    }
    if (code === 'auth/account-exists-with-different-credential') {
      return {
        success: false,
        error: 'An account already exists with this email using a different sign-in method.',
      };
    }

    return {
      success: false,
      error: err instanceof Error ? err.message : `${providerLabel} sign-in failed. Please try again.`,
    };
  }
}

// Sign in with Google via Firebase Authentication popup
export async function signInWithGoogleAccount(): Promise<{
  success: boolean;
  profile?: PlayerProfile;
  error?: string;
}> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  return signInWithFederatedProvider('google', 'Google', 'g', provider);
}

// Sign in with Apple Game Center (uses Apple OAuth provider on web via Firebase Auth)
export async function signInWithAppleGameCenterAccount(): Promise<{
  success: boolean;
  profile?: PlayerProfile;
  error?: string;
}> {
  const provider = new OAuthProvider('apple.com');
  provider.addScope('email');
  provider.addScope('name');
  return signInWithFederatedProvider('apple', 'Apple Game Center', 'gc', provider);
}

// Sign in with Microsoft via Firebase Authentication popup
export async function signInWithMicrosoftAccount(): Promise<{
  success: boolean;
  profile?: PlayerProfile;
  error?: string;
}> {
  const provider = new OAuthProvider('microsoft.com');
  provider.setCustomParameters({ prompt: 'select_account' });
  return signInWithFederatedProvider('microsoft', 'Microsoft', 'ms', provider);
}


