import React, { useState, useEffect, useCallback } from 'react';
import {
  User,
  X,
  Eye,
  EyeOff,
  Check,
  Flag,
  Package,
  Layers,
  Pencil,
  Sparkles,
  Key,
  Lock,
  RefreshCw,
  Play,
  Globe,
  Blocks,
  Trophy,
  Loader2,
  Power,
  Download,
  CheckCircle2,
} from 'lucide-react';
import {
  EyeStyle,
  HatStyle,
  TrailStyle,
  PlayerProfile,
  AvatarConfig,
  GameMap,
  GameWorld,
  PublishedAddon,
  PublishedPlugin,
} from '../types';
import {
  getMyProfile,
  saveMyProfile,
  fetchPublicProfile,
  syncMyProfileFromCloud,
} from '../services/profileService';
import { AvatarRenderer, AvatarHatSvg, AvatarFaceSvg, AvatarTrailSvg } from './AvatarRenderer';
import { AvatarCustomizer } from './AvatarCustomizer';
import { getAvatarBodyPalette } from '../services/avatarStyle';
import { FullScreenGlassShell } from './FullScreenGlassShell';
import { sounds } from '../services/sound';
import { fetchAllExploreMaps, fetchUserMaps } from '../services/mapStorage';
import { fetchAllExploreWorlds, getLocalWorlds } from '../services/worldStorage';
import { fetchCommunityAddons, installAddon, isAddonInstalled } from '../services/addonService';
import {
  fetchCommunityPlugins,
  getYourPlugins,
  installPlugin,
  isPluginEnabled,
  isPluginInstalled,
  togglePluginEnabled,
  uninstallPlugin,
} from '../services/pluginService';
import {
  checkUsernameExists,
  changeUsernameAndSyncAllMaps,
  loginWithAccount,
} from '../services/authService';

interface ProfileModalProps {
  onClose: () => void;
  targetProfileId?: string;
  targetAuthorName?: string;
  currentAvatar: AvatarConfig;
  onUpdateAvatar?: (updated: AvatarConfig) => void;
  onPlayMap?: (map: GameMap) => void;
  onPlayWorld?: (world: GameWorld) => void;
  onOpenAddonStudio?: () => void;
  onOpenPlugins?: () => void;
}

const RealItemGraphic: React.FC<{
  category: 'hat' | 'eye' | 'trail' | 'color';
  styleName: string;
  customImg?: string;
  colorHex?: string;
}> = ({ category, styleName, customImg, colorHex = '#ffffff' }) => {
  if (category === 'hat') {
    if (styleName === 'none' && !customImg) {
      return (
        <div className="w-10 h-10 rounded-xl border border-dashed border-slate-300 dark:border-white/25 flex items-center justify-center text-[10px] text-slate-500 dark:text-slate-300 font-bold">
          None
        </div>
      );
    }
    return (
      <div className="w-10 h-10 flex items-center justify-center p-0.5">
        <AvatarHatSvg hat={styleName as HatStyle} customHatImg={customImg} className="w-9 h-7 drop-shadow" />
      </div>
    );
  }

  if (category === 'eye') {
    return (
      <div className="w-10 h-7 flex items-center justify-center">
        <AvatarFaceSvg eyeStyle={styleName as EyeStyle} className="w-10 h-7" />
      </div>
    );
  }

  if (category === 'trail') {
    return (
      <div className="w-10 h-7 flex items-center justify-center">
        <AvatarTrailSvg trail={styleName as TrailStyle} className="w-10 h-6" />
      </div>
    );
  }

  const palette = getAvatarBodyPalette(colorHex);
  return (
    <div
      className="w-8 h-8 rounded-lg shadow-md relative overflow-hidden"
      style={{ backgroundColor: palette.bevelColor }}
    >
      <div
        className="w-full h-[86%] rounded-lg relative"
        style={{
          background: `linear-gradient(180deg, ${palette.faceHighlight}, ${palette.faceColor})`,
          border: `1px solid ${palette.outlineColor}`,
        }}
      />
    </div>
  );
};

function matchesCreator(
  itemAuthorId: string | undefined,
  itemAuthorName: string | undefined,
  targetId: string,
  targetName: string
): boolean {
  const cleanTargetId = (targetId || '').trim();
  const cleanTargetName = (targetName || '').trim().toLowerCase();
  const cleanItemId = (itemAuthorId || '').trim();
  const cleanItemName = (itemAuthorName || '').trim().toLowerCase();

  const isGenericId =
    !cleanTargetId ||
    cleanTargetId === 'unknown' ||
    cleanTargetId === 'imported' ||
    cleanTargetId === 'system' ||
    cleanTargetId === 'builtin' ||
    cleanTargetId === 'player';

  if (!isGenericId && cleanItemId && cleanItemId === cleanTargetId) {
    return true;
  }
  if (
    cleanTargetName &&
    cleanTargetName !== 'anonymous' &&
    cleanTargetName !== 'creator' &&
    cleanTargetName !== 'community creator' &&
    cleanItemName === cleanTargetName
  ) {
    return true;
  }
  return false;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({
  onClose,
  targetProfileId,
  targetAuthorName,
  currentAvatar,
  onUpdateAvatar,
  onPlayMap,
  onPlayWorld,
  onOpenAddonStudio,
  onOpenPlugins,
}) => {
  const [profile, setProfile] = useState<PlayerProfile>(() => getMyProfile());
  const [isSelf, setIsSelf] = useState(true);
  const [nameInput, setNameInput] = useState('');
  const [isEditingName, setIsEditingName] = useState(false);
  const [isEditingAvatar, setIsEditingAvatar] = useState(false);
  const [loadingCreations, setLoadingCreations] = useState(true);
  const [userMaps, setUserMaps] = useState<GameMap[]>([]);
  const [userWorlds, setUserWorlds] = useState<GameWorld[]>([]);
  const [userAddons, setUserAddons] = useState<PublishedAddon[]>([]);
  const [userPlugins, setUserPlugins] = useState<PublishedPlugin[]>([]);
  const [pluginVersion, setPluginVersion] = useState(0);
  const [addonVersion, setAddonVersion] = useState(0);
  const [saveStatus, setSaveStatus] = useState<string | null>(null);

  const [changeFlowState, setChangeFlowState] = useState<'idle' | 'checking' | 'exists' | 'not_exists'>('idle');
  const [passwordInput, setPasswordInput] = useState('');
  const [changeError, setChangeError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const loadAllCreatorContent = useCallback(
    async (targetUser: string, targetId: string, viewingSelf: boolean) => {
      setLoadingCreations(true);

      const loadMaps = async () => {
        try {
          const maps = await fetchUserMaps(targetUser, targetId);
          setUserMaps(maps);
        } catch {
          try {
            const explore = await fetchAllExploreMaps();
            setUserMaps(
              explore.filter((m) => matchesCreator(m.authorId, m.authorName, targetId, targetUser))
            );
          } catch {}
        }
      };

      const loadWorlds = async () => {
        try {
          const cloudWorlds = await fetchAllExploreWorlds();
          const pool = new Map<string, GameWorld>();
          cloudWorlds.forEach((w) => pool.set(w.id, w));
          if (viewingSelf) {
            getLocalWorlds().forEach((w) => {
              if (!pool.has(w.id)) pool.set(w.id, w);
            });
          }
          const authored = Array.from(pool.values()).filter((w) =>
            matchesCreator(w.authorId, w.authorName, targetId, targetUser)
          );
          setUserWorlds(authored);
        } catch {}
      };

      const loadAddons = async () => {
        try {
          const addons = await fetchCommunityAddons();
          const authoredAddons = addons.filter((a) =>
            matchesCreator(a.authorId, a.authorName, targetId, targetUser)
          );
          setUserAddons(authoredAddons);
        } catch {}
      };

      const loadPlugins = async () => {
        try {
          const community = await fetchCommunityPlugins();
          const pool = new Map<string, PublishedPlugin>();
          community.forEach((p) => pool.set(p.id, p));
          if (viewingSelf) {
            getYourPlugins().forEach((p) => {
              if (!pool.has(p.id)) pool.set(p.id, p);
            });
          }
          const authoredPlugins = Array.from(pool.values()).filter((p) =>
            matchesCreator(p.authorId, p.authorName, targetId, targetUser)
          );
          setUserPlugins(authoredPlugins);
        } catch {
          if (viewingSelf) {
            setUserPlugins(getYourPlugins());
          }
        }
      };

      await Promise.all([loadMaps(), loadWorlds(), loadAddons(), loadPlugins()]);
      setLoadingCreations(false);
    },
    []
  );

  useEffect(() => {
    const myProfile = getMyProfile();
    const cleanTargetId = (targetProfileId || '').trim();
    const cleanTargetName = (targetAuthorName || '').trim();
    const isGenericTargetId =
      !cleanTargetId ||
      cleanTargetId === 'unknown' ||
      cleanTargetId === 'imported' ||
      cleanTargetId === 'system' ||
      cleanTargetId === 'builtin' ||
      cleanTargetId === 'player';

    const viewingSelf =
      (!cleanTargetId && !cleanTargetName) ||
      cleanTargetId === myProfile.id ||
      (isGenericTargetId &&
        Boolean(cleanTargetName) &&
        cleanTargetName.toLowerCase() === myProfile.name.trim().toLowerCase());

    if (viewingSelf) {
      setIsSelf(true);
      const syncedAvatar = { ...currentAvatar, name: currentAvatar.name || myProfile.name };
      const initialSelf: PlayerProfile = {
        ...myProfile,
        name: (syncedAvatar.name || myProfile.name || 'Player').trim() || 'Player',
        avatar: syncedAvatar,
      };
      setProfile(initialSelf);
      setNameInput(initialSelf.name);
      loadAllCreatorContent(initialSelf.name, initialSelf.id, true);

      syncMyProfileFromCloud().then((cloudProf) => {
        setProfile((prev) => ({
          ...cloudProf,
          avatar: prev.avatar || cloudProf.avatar,
        }));
      });
    } else {
      setIsSelf(false);
      const fallbackName = cleanTargetName || 'Creator';
      const fallbackId = cleanTargetId || fallbackName;
      setProfile({
        id: fallbackId,
        name: fallbackName,
        avatar: {
          name: fallbackName,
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
        updatedAt: '',
      });
      setNameInput(fallbackName);

      fetchPublicProfile(cleanTargetId, cleanTargetName).then((res) => {
        if (res) {
          setProfile(res);
          setNameInput(res.name);
          loadAllCreatorContent(res.name, res.id, false);
        } else {
          loadAllCreatorContent(fallbackName, fallbackId, false);
        }
      });
    }
  }, [targetProfileId, targetAuthorName, loadAllCreatorContent]);

  const handleTogglePublic = async () => {
    if (!isSelf) return;
    sounds.playClick();
    const updated = await saveMyProfile({ isPublic: !profile.isPublic });
    setProfile(updated);
    setSaveStatus(updated.isPublic ? 'Profile is now Public' : 'Profile is now Hidden');
    setTimeout(() => setSaveStatus(null), 2000);
  };

  const handleAvatarChangeFromProfile = (updatedAvatar: AvatarConfig) => {
    onUpdateAvatar?.(updatedAvatar);
    setProfile((prev) => ({
      ...prev,
      name: updatedAvatar.name?.trim() || prev.name,
      avatar: updatedAvatar,
    }));
    if (updatedAvatar.name?.trim()) {
      setNameInput(updatedAvatar.name.trim());
    }
  };

  const handleCloseAvatarEditor = async () => {
    setIsEditingAvatar(false);
    const activeAvatar = isSelf ? currentAvatar : profile.avatar;
    const saved = await saveMyProfile(
      { name: activeAvatar.name?.trim() || profile.name },
      activeAvatar
    );
    setProfile(saved);
    setNameInput(saved.name);
    setSaveStatus('Avatar look saved to the cloud under your account.');
    setTimeout(() => setSaveStatus(null), 2500);
  };

  const handleChangeButtonClick = async () => {
    const trimmed = nameInput.trim();
    setChangeError(null);

    if (!trimmed) {
      setChangeError('Please enter a username.');
      return;
    }

    if (trimmed.toLowerCase() === profile.name.trim().toLowerCase()) {
      setIsEditingName(false);
      setChangeFlowState('idle');
      return;
    }

    sounds.playClick();
    setChangeFlowState('checking');
    setIsProcessing(true);

    try {
      const exists = await checkUsernameExists(trimmed);
      setIsProcessing(false);
      if (exists) {
        setPasswordInput('');
        setChangeFlowState('exists');
      } else {
        setChangeFlowState('not_exists');
      }
    } catch {
      setIsProcessing(false);
      setChangeError('Could not verify username. Please try again.');
    }
  };

  const handleLoginExistingAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setChangeError(null);

    if (!passwordInput) {
      setChangeError('Please enter the password.');
      return;
    }

    setIsProcessing(true);
    sounds.playClick();

    const targetUser = nameInput.trim();
    const res = await loginWithAccount(targetUser, passwordInput);
    setIsProcessing(false);

    if (!res.success) {
      setChangeError(res.error || 'Incorrect password.');
    } else {
      sounds.playVictory();
      const updatedProf = res.profile || getMyProfile();
      setProfile(updatedProf);
      setNameInput(updatedProf.name);
      setIsEditingName(false);
      setChangeFlowState('idle');
      setPasswordInput('');
      onUpdateAvatar?.(updatedProf.avatar);

      await loadAllCreatorContent(updatedProf.name, updatedProf.id, true);

      setSaveStatus(`Logged in as ${updatedProf.name}. All maps and avatar synced.`);
      setTimeout(() => setSaveStatus(null), 3000);
    }
  };

  const handleConfirmChangeAndSync = async () => {
    setChangeError(null);
    setIsProcessing(true);
    sounds.playClick();

    const oldName = profile.name;
    const targetUser = nameInput.trim();

    const res = await changeUsernameAndSyncAllMaps(oldName, targetUser);
    setIsProcessing(false);

    if (!res.success) {
      setChangeError(res.error || 'Failed to change username.');
    } else {
      sounds.playVictory();
      const updatedProf = getMyProfile();
      setProfile(updatedProf);
      setNameInput(updatedProf.name);
      setIsEditingName(false);
      setChangeFlowState('idle');
      onUpdateAvatar?.(updatedProf.avatar);

      await loadAllCreatorContent(updatedProf.name, updatedProf.id, true);

      setSaveStatus(`All your maps and avatar were synced to ${targetUser}.`);
      setTimeout(() => setSaveStatus(null), 3000);
    }
  };

  const cancelChangeFlow = () => {
    sounds.playClick();
    setNameInput(profile.name);
    setIsEditingName(false);
    setChangeFlowState('idle');
    setChangeError(null);
    setPasswordInput('');
  };

  const currentAvatarConfig = isSelf ? currentAvatar : profile.avatar;
  const totalMapsCount = Math.max(profile.mapsCreated || 0, userMaps.length);
  const totalAddonsCount = Math.max(profile.addonsCreated || 0, userAddons.length);

  return (
    <>
      <FullScreenGlassShell
        title={isSelf ? 'My Player Profile' : `${profile.name}'s Profile`}
        subtitle={
          profile.isPublic
            ? 'Public Profile (Avatar, Maps, Worlds, Add-ons, Plugins & Wins)'
            : 'Hidden / Private Profile'
        }
        badge={isSelf ? 'Your Account' : 'Creator'}
        icon={<User className="w-5 h-5 text-indigo-600 dark:text-indigo-300" />}
        onBack={onClose}
        backLabel="Back"
        maxWidthClass="max-w-5xl"
        headerRight={
          isSelf ? (
            <button
              type="button"
              onClick={() => {
                sounds.playClick();
                setIsEditingAvatar(true);
              }}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-2xl backdrop-blur-xl bg-indigo-600/90 hover:bg-indigo-500 text-white text-xs font-black border border-indigo-400/50 shadow-md transition cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>Edit Look</span>
            </button>
          ) : undefined
        }
      >
        <div className="space-y-5">
          {saveStatus && (
            <div className="p-3.5 rounded-2xl backdrop-blur-xl bg-emerald-500/15 border border-emerald-400/50 text-emerald-900 dark:text-emerald-200 text-xs font-bold flex items-center gap-2 shadow-sm">
              <Check className="w-4 h-4 text-emerald-700 dark:text-emerald-300 shrink-0" />
              <span>{saveStatus}</span>
            </div>
          )}

          {!profile.isPublic && !isSelf ? (
            <div className="p-12 rounded-3xl backdrop-blur-2xl bg-white/55 dark:bg-white/[0.08] border border-white/80 dark:border-white/20 text-center space-y-2 shadow-xl">
              <EyeOff className="w-9 h-9 text-slate-500 dark:text-slate-400 mx-auto" />
              <div className="text-base font-black text-slate-900 dark:text-white">This Profile is Private</div>
              <div className="text-xs text-slate-600 dark:text-slate-300">
                The player has chosen to hide their profile details from the community.
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Left Column: Avatar Showcase + Edit Pencil + Username + Visibility + Equipped Gear */}
              <div className="lg:col-span-5 space-y-5">
                <div className="p-6 rounded-3xl backdrop-blur-2xl bg-white/55 dark:bg-white/[0.08] border border-white/80 dark:border-white/20 shadow-xl flex flex-col items-center text-center space-y-4 relative overflow-hidden">
                  <div
                    className="absolute w-44 h-44 rounded-full blur-3xl opacity-30 -top-10 -z-10"
                    style={{ backgroundColor: currentAvatarConfig?.color || '#38bdf8' }}
                  />

                  <div className="relative">
                    <div className="p-4 rounded-3xl backdrop-blur-xl bg-white/70 dark:bg-white/10 border border-white/85 dark:border-white/20 shadow-lg">
                      <AvatarRenderer avatar={currentAvatarConfig} size={68} />
                    </div>
                    {isSelf && (
                      <button
                        type="button"
                        onClick={() => {
                          sounds.playClick();
                          setIsEditingAvatar(true);
                        }}
                        title="Edit your avatar look"
                        className="absolute -bottom-2 -right-2 p-2.5 rounded-2xl backdrop-blur-xl bg-indigo-600/90 hover:bg-indigo-500 text-white border border-white/70 dark:border-white/30 shadow-lg transition transform hover:scale-105 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {isSelf && isEditingName ? (
                    <div className="w-full p-4 rounded-2xl backdrop-blur-xl bg-white/70 dark:bg-white/10 border border-white/85 dark:border-white/20 shadow-md space-y-3 text-left">
                      {changeError && (
                        <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-400/50 text-rose-800 dark:text-rose-200 text-xs font-semibold flex items-center gap-2">
                          <X className="w-3.5 h-3.5 text-rose-700 dark:text-rose-300 shrink-0" />
                          <span>{changeError}</span>
                        </div>
                      )}

                      {(changeFlowState === 'idle' || changeFlowState === 'checking') && (
                        <div className="space-y-2">
                          <label className="text-[11px] font-bold text-slate-700 dark:text-slate-200 block">
                            Change Username
                          </label>
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              value={nameInput}
                              onChange={(e) => setNameInput(e.target.value)}
                              maxLength={32}
                              placeholder="Enter new username"
                              disabled={isProcessing}
                              className="flex-1 px-3 py-2 rounded-xl backdrop-blur-md bg-white/80 dark:bg-slate-900/60 border border-white/85 dark:border-white/20 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-indigo-500 font-bold"
                            />
                            <button
                              id="changebutton"
                              onClick={handleChangeButtonClick}
                              disabled={isProcessing || !nameInput.trim()}
                              className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs transition cursor-pointer disabled:opacity-50 shrink-0 flex items-center gap-1.5"
                            >
                              {isProcessing ? (
                                <>
                                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                  <span>Checking...</span>
                                </>
                              ) : (
                                <span>Change</span>
                              )}
                            </button>
                          </div>

                          <div className="flex justify-end pt-1">
                            <button
                              type="button"
                              onClick={cancelChangeFlow}
                              className="text-xs text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white font-semibold transition cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      )}

                      {changeFlowState === 'exists' && (
                        <form onSubmit={handleLoginExistingAccount} className="space-y-3">
                          <div className="p-3 rounded-xl bg-indigo-500/10 dark:bg-indigo-500/20 border border-indigo-400/35">
                            <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                              <Lock className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-300" />
                              <span>Type the password</span>
                            </div>
                            <div className="text-[11px] text-slate-600 dark:text-slate-300 mt-1">
                              The username <span className="font-bold text-slate-900 dark:text-white">"{nameInput.trim()}"</span> exists. Type the password to log in and sync maps to this username.
                            </div>
                          </div>

                          <input
                            type="password"
                            value={passwordInput}
                            onChange={(e) => setPasswordInput(e.target.value)}
                            placeholder="Type the password"
                            required
                            autoFocus
                            disabled={isProcessing}
                            className="w-full px-3 py-2 rounded-xl backdrop-blur-md bg-white/80 dark:bg-slate-900/60 border border-white/85 dark:border-white/20 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-indigo-500 font-bold"
                          />

                          <div className="flex items-center gap-2 pt-1">
                            <button
                              type="submit"
                              disabled={isProcessing || !passwordInput}
                              className="flex-1 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs transition cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5"
                            >
                              {isProcessing ? (
                                <>
                                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                  <span>Logging in...</span>
                                </>
                              ) : (
                                <>
                                  <Key className="w-3.5 h-3.5" />
                                  <span>Log In & Sync Maps</span>
                                </>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={cancelChangeFlow}
                              disabled={isProcessing}
                              className="px-3 py-2 rounded-xl backdrop-blur-md bg-white/75 dark:bg-white/10 hover:bg-white dark:hover:bg-white/20 border border-white/85 dark:border-white/20 text-slate-700 dark:text-slate-200 font-bold text-xs transition cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        </form>
                      )}

                      {changeFlowState === 'not_exists' && (
                        <div className="space-y-3">
                          <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-400/40">
                            <p className="text-xs font-bold text-slate-900 dark:text-white leading-relaxed">
                              All your maps will get changed to {nameInput.trim()} and the things will sync to your new username.
                            </p>
                            <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-1">
                              Your maps and created items will be synced to your username in cloud storage so you can edit them anywhere.
                            </p>
                          </div>

                          <div className="flex items-center gap-2 pt-1">
                            <button
                              type="button"
                              onClick={handleConfirmChangeAndSync}
                              disabled={isProcessing}
                              className="flex-1 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5"
                            >
                              {isProcessing ? (
                                <>
                                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                  <span>Syncing...</span>
                                </>
                              ) : (
                                <>
                                  <Check className="w-3.5 h-3.5" />
                                  <span>Confirm & Sync to {nameInput.trim()}</span>
                                </>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={cancelChangeFlow}
                              disabled={isProcessing}
                              className="px-3 py-2 rounded-xl backdrop-blur-md bg-white/75 dark:bg-white/10 hover:bg-white dark:hover:bg-white/20 border border-white/85 dark:border-white/20 text-slate-700 dark:text-slate-200 font-bold text-xs transition cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="flex items-center justify-center gap-2">
                      <span className="text-lg font-black text-slate-900 dark:text-white">{profile.name}</span>
                      {isSelf && (
                        <button
                          type="button"
                          onClick={() => {
                            sounds.playClick();
                            setNameInput(profile.name);
                            setIsEditingName(true);
                            setChangeFlowState('idle');
                            setChangeError(null);
                          }}
                          title="Change Username"
                          className="p-1.5 rounded-xl backdrop-blur-md bg-white/70 dark:bg-white/10 hover:bg-white dark:hover:bg-white/20 border border-white/85 dark:border-white/20 text-slate-700 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white transition cursor-pointer shadow-sm"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  )}

                  <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                    Player ID: {profile.id.slice(0, 18)}
                  </div>

                  {isSelf && (
                    <div className="w-full pt-3 border-t border-white/65 dark:border-white/10 flex items-center justify-between">
                      <div className="text-left">
                        <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                          {profile.isPublic ? (
                            <>
                              <Eye className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-300" />
                              <span>Public Profile</span>
                            </>
                          ) : (
                            <>
                              <EyeOff className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                              <span>Hidden Profile</span>
                            </>
                          )}
                        </div>
                        <div className="text-[10px] text-slate-600 dark:text-slate-300 mt-0.5">
                          {profile.isPublic
                            ? 'Shown automatically to the community'
                            : 'Hidden from other players'}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={handleTogglePublic}
                        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                          profile.isPublic ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-white/20'
                        }`}
                      >
                        <span
                          className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                            profile.isPublic ? 'translate-x-5' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </div>
                  )}
                </div>

                {/* Equipped Items & Accessories */}
                <div className="p-5 rounded-3xl backdrop-blur-2xl bg-white/55 dark:bg-white/[0.08] border border-white/80 dark:border-white/20 shadow-xl space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="text-xs font-black text-slate-700 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-300" />
                      <span>Avatar Look</span>
                    </div>
                    {isSelf ? (
                      <button
                        type="button"
                        onClick={() => {
                          sounds.playClick();
                          setIsEditingAvatar(true);
                        }}
                        className="flex items-center gap-1 px-2.5 py-1 rounded-xl backdrop-blur-md bg-white/70 hover:bg-white dark:bg-white/10 dark:hover:bg-white/20 border border-white/85 dark:border-white/20 text-[11px] font-bold text-indigo-700 dark:text-indigo-300 transition cursor-pointer"
                      >
                        <Pencil className="w-3 h-3" />
                        <span>Edit</span>
                      </button>
                    ) : (
                      <span className="text-[10px] text-slate-500 dark:text-slate-400">Saved to cloud</span>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="p-3 rounded-2xl backdrop-blur-xl bg-white/65 dark:bg-white/10 border border-white/85 dark:border-white/15 flex flex-col items-center text-center space-y-1.5">
                      <div className="h-10 flex items-center justify-center">
                        <RealItemGraphic
                          category="hat"
                          styleName={currentAvatarConfig?.hat || 'none'}
                          customImg={currentAvatarConfig?.customHatImg}
                        />
                      </div>
                      <div className="text-[11px] font-bold text-slate-900 dark:text-white capitalize truncate max-w-full">
                        {currentAvatarConfig?.customHatImg ? 'Custom Hat' : currentAvatarConfig?.hat || 'None'}
                      </div>
                      <div className="text-[9px] uppercase tracking-wider text-slate-500 dark:text-slate-400 font-bold">
                        Headpiece
                      </div>
                    </div>

                    <div className="p-3 rounded-2xl backdrop-blur-xl bg-white/65 dark:bg-white/10 border border-white/85 dark:border-white/15 flex flex-col items-center text-center space-y-1.5">
                      <div className="h-10 flex items-center justify-center">
                        <RealItemGraphic
                          category="eye"
                          styleName={currentAvatarConfig?.eyeStyle || 'normal'}
                        />
                      </div>
                      <div className="text-[11px] font-bold text-slate-900 dark:text-white capitalize truncate max-w-full">
                        {currentAvatarConfig?.eyeStyle || 'Classic'}
                      </div>
                      <div className="text-[9px] uppercase tracking-wider text-slate-500 dark:text-slate-400 font-bold">
                        Eye Style
                      </div>
                    </div>

                    <div className="p-3 rounded-2xl backdrop-blur-xl bg-white/65 dark:bg-white/10 border border-white/85 dark:border-white/15 flex flex-col items-center text-center space-y-1.5">
                      <div className="h-10 flex items-center justify-center">
                        <RealItemGraphic
                          category="trail"
                          styleName={currentAvatarConfig?.trail || 'none'}
                        />
                      </div>
                      <div className="text-[11px] font-bold text-slate-900 dark:text-white capitalize truncate max-w-full">
                        {currentAvatarConfig?.trail || 'None'}
                      </div>
                      <div className="text-[9px] uppercase tracking-wider text-slate-500 dark:text-slate-400 font-bold">
                        Aura Trail
                      </div>
                    </div>

                    <div className="p-3 rounded-2xl backdrop-blur-xl bg-white/65 dark:bg-white/10 border border-white/85 dark:border-white/15 flex flex-col items-center text-center space-y-1.5">
                      <div className="h-10 flex items-center justify-center">
                        <RealItemGraphic
                          category="color"
                          styleName="custom"
                          colorHex={currentAvatarConfig?.color || '#ffffff'}
                        />
                      </div>
                      <div className="text-[11px] font-bold text-slate-900 dark:text-white font-mono uppercase truncate max-w-full">
                        {currentAvatarConfig?.color || '#FFFFFF'}
                      </div>
                      <div className="text-[9px] uppercase tracking-wider text-slate-500 dark:text-slate-400 font-bold">
                        Body Tint
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column: Stats + Maps + Worlds + Add-ons + Plugins */}
              <div className="lg:col-span-7 space-y-5">
                {/* Comprehensive Stats Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div className="p-4 rounded-3xl backdrop-blur-2xl bg-white/55 dark:bg-white/[0.08] border border-white/80 dark:border-white/20 shadow-xl text-center space-y-1">
                    <Flag className="w-5 h-5 text-emerald-600 dark:text-emerald-300 mx-auto" />
                    <div className="text-2xl font-black font-mono text-slate-900 dark:text-white">
                      {profile.mapsCleared || 0}
                    </div>
                    <div className="text-[10px] text-slate-600 dark:text-slate-300 font-bold uppercase">
                      Maps Won
                    </div>
                  </div>

                  <div className="p-4 rounded-3xl backdrop-blur-2xl bg-white/55 dark:bg-white/[0.08] border border-white/80 dark:border-white/20 shadow-xl text-center space-y-1">
                    <Trophy className="w-5 h-5 text-amber-600 dark:text-amber-300 mx-auto" />
                    <div className="text-2xl font-black font-mono text-slate-900 dark:text-white">
                      {profile.partiesWon || 0}
                    </div>
                    <div className="text-[10px] text-slate-600 dark:text-slate-300 font-bold uppercase">
                      Parties Won
                    </div>
                  </div>

                  <div className="p-4 rounded-3xl backdrop-blur-2xl bg-white/55 dark:bg-white/[0.08] border border-white/80 dark:border-white/20 shadow-xl text-center space-y-1">
                    <Layers className="w-5 h-5 text-indigo-600 dark:text-indigo-300 mx-auto" />
                    <div className="text-2xl font-black font-mono text-slate-900 dark:text-white">
                      {totalMapsCount}
                    </div>
                    <div className="text-[10px] text-slate-600 dark:text-slate-300 font-bold uppercase">
                      Maps
                    </div>
                  </div>

                  <div className="p-4 rounded-3xl backdrop-blur-2xl bg-white/55 dark:bg-white/[0.08] border border-white/80 dark:border-white/20 shadow-xl text-center space-y-1">
                    <Globe className="w-5 h-5 text-orange-600 dark:text-orange-300 mx-auto" />
                    <div className="text-2xl font-black font-mono text-slate-900 dark:text-white">
                      {userWorlds.length}
                    </div>
                    <div className="text-[10px] text-slate-600 dark:text-slate-300 font-bold uppercase">
                      Worlds
                    </div>
                  </div>

                  <div className="p-4 rounded-3xl backdrop-blur-2xl bg-white/55 dark:bg-white/[0.08] border border-white/80 dark:border-white/20 shadow-xl text-center space-y-1">
                    <Package className="w-5 h-5 text-fuchsia-600 dark:text-fuchsia-300 mx-auto" />
                    <div className="text-2xl font-black font-mono text-slate-900 dark:text-white">
                      {totalAddonsCount}
                    </div>
                    <div className="text-[10px] text-slate-600 dark:text-slate-300 font-bold uppercase">
                      Add-ons
                    </div>
                  </div>

                  <div className="p-4 rounded-3xl backdrop-blur-2xl bg-white/55 dark:bg-white/[0.08] border border-white/80 dark:border-white/20 shadow-xl text-center space-y-1">
                    <Blocks className="w-5 h-5 text-sky-600 dark:text-sky-300 mx-auto" />
                    <div className="text-2xl font-black font-mono text-slate-900 dark:text-white">
                      {userPlugins.length}
                    </div>
                    <div className="text-[10px] text-slate-600 dark:text-slate-300 font-bold uppercase">
                      Plugins
                    </div>
                  </div>
                </div>

                {/* Maps Section */}
                <div className="p-5 rounded-3xl backdrop-blur-2xl bg-white/55 dark:bg-white/[0.08] border border-white/80 dark:border-white/20 shadow-xl space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="text-xs font-black text-slate-700 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-300" />
                      <span>Maps ({userMaps.length})</span>
                    </div>
                    {loadingCreations && <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-500" />}
                  </div>

                  {userMaps.length === 0 ? (
                    <div className="p-5 rounded-2xl backdrop-blur-md bg-white/45 dark:bg-white/5 border border-white/75 dark:border-white/15 text-center text-xs text-slate-600 dark:text-slate-300">
                      No maps created or published yet.
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                      {userMaps.map((m) => (
                        <div
                          key={m.id}
                          className="p-3 rounded-2xl backdrop-blur-xl bg-white/65 dark:bg-white/10 border border-white/85 dark:border-white/15 flex items-center justify-between hover:bg-white/85 dark:hover:bg-white/20 transition shadow-sm"
                        >
                          <div className="min-w-0 pr-3">
                            <div className="text-xs font-bold text-slate-900 dark:text-white truncate">{m.title}</div>
                            <div className="text-[10px] text-slate-600 dark:text-slate-300">
                              {m.theme || 'Grassland'} · {m.difficulty || 'Normal'} · {m.playCount || 0} plays · {m.clearCount || 0} clears
                            </div>
                          </div>
                          {onPlayMap && (
                            <button
                              type="button"
                              onClick={() => {
                                sounds.playClick();
                                onClose();
                                onPlayMap(m);
                              }}
                              className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white font-bold text-[11px] flex items-center gap-1 transition cursor-pointer shrink-0 shadow-sm"
                            >
                              <Play className="w-3 h-3 fill-current" />
                              <span>Play</span>
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Worlds Section */}
                <div className="p-5 rounded-3xl backdrop-blur-2xl bg-white/55 dark:bg-white/[0.08] border border-white/80 dark:border-white/20 shadow-xl space-y-3">
                  <div className="text-xs font-black text-slate-700 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                    <Globe className="w-3.5 h-3.5 text-amber-600 dark:text-amber-300" />
                    <span>Worlds ({userWorlds.length})</span>
                  </div>

                  {userWorlds.length === 0 ? (
                    <div className="p-5 rounded-2xl backdrop-blur-md bg-white/45 dark:bg-white/5 border border-white/75 dark:border-white/15 text-center text-xs text-slate-600 dark:text-slate-300">
                      No worlds created yet.
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                      {userWorlds.map((w) => (
                        <div
                          key={w.id}
                          className="p-3 rounded-2xl backdrop-blur-xl bg-white/65 dark:bg-white/10 border border-white/85 dark:border-white/15 flex items-center justify-between hover:bg-white/85 dark:hover:bg-white/20 transition shadow-sm"
                        >
                          <div className="min-w-0 pr-3">
                            <div className="text-xs font-bold text-slate-900 dark:text-white truncate">{w.title}</div>
                            <div className="text-[10px] text-slate-600 dark:text-slate-300">
                              {w.levels?.length || 0} stages · {w.playCount || 0} plays · {w.clearCount || 0} clears
                            </div>
                          </div>
                          {onPlayWorld && (
                            <button
                              type="button"
                              onClick={() => {
                                sounds.playClick();
                                onClose();
                                onPlayWorld(w);
                              }}
                              className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-white font-bold text-[11px] flex items-center gap-1 transition cursor-pointer shrink-0 shadow-sm"
                            >
                              <Play className="w-3 h-3 fill-current" />
                              <span>Open</span>
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Add-ons Section */}
                <div className="p-5 rounded-3xl backdrop-blur-2xl bg-white/55 dark:bg-white/[0.08] border border-white/80 dark:border-white/20 shadow-xl space-y-3">
                  <div className="text-xs font-black text-slate-700 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                    <Package className="w-3.5 h-3.5 text-fuchsia-600 dark:text-fuchsia-300" />
                    <span>Add-ons ({userAddons.length})</span>
                  </div>

                  {userAddons.length === 0 ? (
                    <div className="p-5 rounded-2xl backdrop-blur-md bg-white/45 dark:bg-white/5 border border-white/75 dark:border-white/15 text-center text-xs text-slate-600 dark:text-slate-300">
                      No add-ons published yet.
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                      {userAddons.map((ad) => {
                        const installed = addonVersion >= 0 && isAddonInstalled(ad.id);
                        return (
                          <div
                            key={ad.id}
                            className="p-3 rounded-2xl backdrop-blur-xl bg-white/65 dark:bg-white/10 border border-white/85 dark:border-white/15 flex items-center justify-between hover:bg-white/85 dark:hover:bg-white/20 transition shadow-sm"
                          >
                            <div className="flex items-center gap-2.5 min-w-0 pr-3">
                              <div className="p-2 rounded-xl bg-fuchsia-500/15 border border-fuchsia-300 dark:border-fuchsia-400/40 text-fuchsia-700 dark:text-fuchsia-300 shrink-0">
                                <Package className="w-3.5 h-3.5" />
                              </div>
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-slate-900 dark:text-white truncate">{ad.title}</div>
                                <div className="text-[10px] text-slate-600 dark:text-slate-300">
                                  {ad.elements?.length || 0} blocks · {ad.hats?.length || 0} hats · {ad.themes?.length || 0} themes · {ad.installCount || 1} installs
                                </div>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                sounds.playClick();
                                installAddon(ad);
                                setAddonVersion((v) => v + 1);
                                if (onOpenAddonStudio) {
                                  onClose();
                                  onOpenAddonStudio();
                                }
                              }}
                              className={`px-3 py-1.5 rounded-xl font-bold text-[11px] transition cursor-pointer shrink-0 ${
                                installed
                                  ? 'backdrop-blur-md bg-emerald-500/20 border border-emerald-400/45 text-emerald-800 dark:text-emerald-200'
                                  : 'bg-fuchsia-600 hover:bg-fuchsia-500 text-white'
                              }`}
                            >
                              {installed ? 'Installed' : 'Get Add-on'}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Plugins Section */}
                <div className="p-5 rounded-3xl backdrop-blur-2xl bg-white/55 dark:bg-white/[0.08] border border-white/80 dark:border-white/20 shadow-xl space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="text-xs font-black text-slate-700 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                      <Blocks className="w-3.5 h-3.5 text-sky-600 dark:text-sky-300" />
                      <span>Plugins ({userPlugins.length})</span>
                    </div>
                    {isSelf && onOpenPlugins && (
                      <button
                        type="button"
                        onClick={() => {
                          sounds.playClick();
                          onClose();
                          onOpenPlugins();
                        }}
                        className="text-[11px] font-bold text-sky-700 dark:text-sky-300 hover:underline cursor-pointer"
                      >
                        Open Plugins
                      </button>
                    )}
                  </div>

                  {userPlugins.length === 0 ? (
                    <div className="p-5 rounded-2xl backdrop-blur-md bg-white/45 dark:bg-white/5 border border-white/75 dark:border-white/15 text-center text-xs text-slate-600 dark:text-slate-300">
                      No plugins created yet.
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                      {userPlugins.map((plg) => {
                        const installed = pluginVersion >= 0 && isPluginInstalled(plg.id);
                        const enabled = pluginVersion >= 0 && isPluginEnabled(plg.id);
                        return (
                          <div
                            key={plg.id}
                            className="p-3 rounded-2xl backdrop-blur-xl bg-white/65 dark:bg-white/10 border border-white/85 dark:border-white/15 flex items-center justify-between gap-3 hover:bg-white/85 dark:hover:bg-white/20 transition shadow-sm"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="p-2 rounded-xl bg-sky-500/15 border border-sky-300 dark:border-sky-400/40 text-sky-700 dark:text-sky-300 shrink-0">
                                <Blocks className="w-3.5 h-3.5" />
                              </div>
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-slate-900 dark:text-white truncate">{plg.title}</div>
                                <div className="text-[10px] text-slate-600 dark:text-slate-300">
                                  {plg.items?.length || 0} item(s) · {plg.installCount || 1} installs
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              {installed && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    sounds.playClick();
                                    togglePluginEnabled(plg.id);
                                    setPluginVersion((v) => v + 1);
                                  }}
                                  className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1 border cursor-pointer transition ${
                                    enabled
                                      ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-800 dark:text-emerald-200'
                                      : 'backdrop-blur-md bg-white/70 dark:bg-white/10 border-white/80 dark:border-white/20 text-slate-600 dark:text-slate-300'
                                  }`}
                                >
                                  <Power className="w-3 h-3" />
                                  <span>{enabled ? 'Enabled' : 'Disabled'}</span>
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  sounds.playClick();
                                  if (installed) uninstallPlugin(plg.id);
                                  else installPlugin(plg);
                                  setPluginVersion((v) => v + 1);
                                }}
                                className={`px-3 py-1.5 rounded-xl font-bold text-[11px] flex items-center gap-1 transition cursor-pointer ${
                                  installed
                                    ? 'backdrop-blur-md bg-white/70 dark:bg-white/15 border border-white/80 dark:border-white/20 text-slate-700 dark:text-slate-200'
                                    : 'bg-sky-600 hover:bg-sky-500 text-white'
                                }`}
                              >
                                {installed ? (
                                  <CheckCircle2 className="w-3 h-3" />
                                ) : (
                                  <Download className="w-3 h-3" />
                                )}
                                <span>{installed ? 'Installed' : 'Install'}</span>
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </FullScreenGlassShell>

      {isSelf && isEditingAvatar && (
        <AvatarCustomizer
          avatar={currentAvatarConfig}
          onChange={handleAvatarChangeFromProfile}
          onClose={handleCloseAvatarEditor}
          backLabel="Back to Profile"
          zIndexClass="z-[60]"
        />
      )}
    </>
  );
};
