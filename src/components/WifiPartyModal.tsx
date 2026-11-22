import React, { useState, useEffect, useCallback } from 'react';
import { AvatarConfig, GameMap } from '../types';
import {
  PartyData,
  PartyGameMode,
  PartyScope,
  PartyTransportStatus,
  WifiDiscoverRoom,
  createWifiParty,
  joinWifiParty,
  discoverWifiParties,
  updatePartySettings,
  startPartyGame,
  leaveParty,
  getPartyPlayerId,
  subscribeTransportStatus,
} from '../services/partyService';
import { DEFAULT_MAPS } from '../services/defaultMaps';
import {
  fetchUserMaps,
  fetchAllExploreMaps,
  getCurrentUsername,
  getMyCreatorId,
} from '../services/mapStorage';
import { AvatarRenderer } from './AvatarRenderer';
import { FullScreenGlassShell } from './FullScreenGlassShell';
import { sounds } from '../services/sound';
import {
  Wifi,
  Globe,
  Copy,
  Check,
  RefreshCw,
  Play,
  LogOut,
  Users,
  Search,
  Radio,
  ArrowRight,
  AlertCircle,
  Eye,
  EyeOff,
} from 'lucide-react';

interface WifiPartyModalProps {
  avatar: AvatarConfig;
  party: PartyData | null;
  initialScope?: PartyScope;
  onEnterGame: () => void;
  onClose: () => void;
}

export const WifiPartyModal: React.FC<WifiPartyModalProps> = ({
  avatar,
  party,
  initialScope = 'wifi',
  onEnterGame,
  onClose,
}) => {
  const myId = getPartyPlayerId();
  const isHost = party ? party.hostId === myId : false;
  const activeScope: PartyScope = party?.scope || initialScope;
  const isOnline = activeScope === 'online';

  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [discoverRooms, setDiscoverRooms] = useState<WifiDiscoverRoom[]>([]);
  const [isScanning, setIsScanning] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [transportStatus, setTransportStatus] = useState<PartyTransportStatus>({
    mode: 'websocket',
    p2pPeers: 0,
  });

  const [hostGameMode, setHostGameMode] = useState<PartyGameMode>('free');
  const [hostDiscoverable, setHostDiscoverable] = useState(true);
  const [availableMaps, setAvailableMaps] = useState<GameMap[]>(DEFAULT_MAPS);
  const [selectedMap, setSelectedMap] = useState<GameMap>(DEFAULT_MAPS[0]);
  const [mapSearch, setMapSearch] = useState('');

  // Load user maps & community maps into selectable pool
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [mine, explore] = await Promise.all([
          fetchUserMaps(getCurrentUsername(), getMyCreatorId()),
          fetchAllExploreMaps(),
        ]);
        if (!active) return;
        const combined = [...mine, ...DEFAULT_MAPS, ...explore];
        const deduped = Array.from(new Map(combined.map((m) => [m.id, m])).values());
        setAvailableMaps(deduped);
        if (deduped.length > 0) {
          setSelectedMap((prev) => deduped.find((m) => m.id === prev.id) || deduped[0]);
        }
      } catch {
        // Keep DEFAULT_MAPS fallback
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    return subscribeTransportStatus(setTransportStatus);
  }, []);

  const runScan = useCallback(async (quiet = false) => {
    if (!quiet) setIsScanning(true);
    try {
      const rooms = await discoverWifiParties(activeScope);
      setDiscoverRooms(rooms);
    } finally {
      if (!quiet) setIsScanning(false);
    }
  }, [activeScope]);

  // Auto-scan open parties when browsing outside a room
  useEffect(() => {
    if (party) return;
    runScan(false);
    const interval = window.setInterval(() => {
      runScan(true);
    }, 3500);
    return () => window.clearInterval(interval);
  }, [party, runScan]);

  const handleCreateParty = async () => {
    if (isBusy) return;
    setErrorMsg(null);
    setIsBusy(true);
    sounds.playClick();
    try {
      await createWifiParty(avatar, selectedMap, hostGameMode, hostDiscoverable, activeScope);
    } catch (err: any) {
      setErrorMsg(err?.message || `Could not create ${isOnline ? 'Online' : 'Wi-Fi'} Party.`);
    } finally {
      setIsBusy(false);
    }
  };

  const handleJoinWithCode = async (codeOverride?: string) => {
    if (isBusy) return;
    const code = (codeOverride ?? joinCodeInput).trim().toUpperCase();
    if (!code) {
      setErrorMsg(`Enter ${isOnline ? 'an Online' : 'a Wi-Fi'} Party code first.`);
      return;
    }
    setErrorMsg(null);
    setIsBusy(true);
    sounds.playClick();
    try {
      await joinWifiParty(code, avatar, activeScope);
    } catch (err: any) {
      setErrorMsg(err?.message || `Could not join ${isOnline ? 'Online' : 'Wi-Fi'} Party.`);
    } finally {
      setIsBusy(false);
    }
  };

  const handleCopyCode = () => {
    if (!party) return;
    sounds.playClick();
    navigator.clipboard.writeText(party.id);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
  };

  const playersList = party ? Object.values(party.players || {}) : [];
  const filteredMaps = availableMaps.filter((m) => {
    const q = mapSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      (m.title || '').toLowerCase().includes(q) ||
      (m.theme || '').toLowerCase().includes(q) ||
      (m.authorName || '').toLowerCase().includes(q)
    );
  });

  const modeLabel = (mode: string) =>
    mode === 'race' ? 'Race' : mode === 'coop' ? 'Co-op' : 'Free Play';

  return (
    <FullScreenGlassShell
      title={isOnline ? 'Online Party' : 'Wi-Fi Party'}
      subtitle={
        isOnline
          ? 'Cross-distance multiplayer via WebRTC P2P + resilient relay fallback with zero cloud storage.'
          : 'Live multiplayer over your local Wi-Fi connection with zero cloud storage.'
      }
      icon={
        isOnline ? (
          <Globe className="w-5 h-5 text-indigo-600 dark:text-indigo-300" />
        ) : (
          <Wifi className="w-5 h-5 text-sky-600 dark:text-sky-300" />
        )
      }
      onBack={onClose}
      backLabel="Back to Home"
      maxWidthClass="max-w-5xl"
      headerRight={
        party ? (
          <button
            type="button"
            onClick={() => {
              sounds.playClick();
              leaveParty(party.id);
            }}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-2xl backdrop-blur-xl bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/50 text-rose-800 dark:text-rose-200 text-xs font-bold transition cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Leave Party</span>
          </button>
        ) : undefined
      }
    >
      {errorMsg && (
        <div className="mb-4 p-3.5 rounded-2xl backdrop-blur-2xl bg-rose-500/20 border border-rose-400/50 text-xs text-rose-900 dark:text-rose-100 font-bold flex items-center gap-2 shadow-sm">
          <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-300 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {!party ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Host / Share a Wi-Fi Code */}
          <section className="lg:col-span-5 p-5 sm:p-6 rounded-3xl backdrop-blur-2xl bg-white/55 dark:bg-white/[0.08] border border-white/85 dark:border-white/20 shadow-xl flex flex-col justify-between gap-4">
            <div className="space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-sky-500/15 border border-sky-400/35 text-sky-600 dark:text-sky-300">
                  <Radio className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-black text-slate-900 dark:text-white">
                    {isOnline ? 'Host an Online Party' : 'Host a Wi-Fi Party'}
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    {isOnline
                      ? 'Share a room code with friends anywhere online'
                      : 'Share a short code or appear on local Wi-Fi scan'}
                  </p>
                </div>
              </div>

              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                  Play Style
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['free', 'coop', 'race'] as PartyGameMode[]).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => {
                        sounds.playClick();
                        setHostGameMode(mode);
                      }}
                      className={`py-2 px-2 rounded-xl border text-xs font-bold transition cursor-pointer ${
                        hostGameMode === mode
                          ? 'bg-sky-500 text-white border-sky-400 shadow-sm'
                          : 'bg-white/65 hover:bg-white dark:bg-white/10 dark:hover:bg-white/20 border-white/85 dark:border-white/15 text-slate-800 dark:text-slate-200'
                      }`}
                    >
                      {modeLabel(mode)}
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-1.5">
                  {hostGameMode === 'free'
                    ? 'Do whatever you want together, switch maps anytime, and roam freely.'
                    : hostGameMode === 'coop'
                    ? 'Work together to reach the goal flag on each map.'
                    : '3-2-1 countdown sprint to see who reaches the goal first.'}
                </p>
              </div>

              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                  Starting Map
                </div>
                <select
                  value={selectedMap.id}
                  onChange={(e) => {
                    const found = availableMaps.find((m) => m.id === e.target.value);
                    if (found) setSelectedMap(found);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-2xl backdrop-blur-xl bg-white/80 dark:bg-slate-900/60 border border-white dark:border-white/20 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:border-sky-400"
                >
                  {availableMaps.slice(0, 60).map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.title} ({m.theme})
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={() => {
                  sounds.playClick();
                  setHostDiscoverable(!hostDiscoverable);
                }}
                className="w-full p-3 rounded-2xl backdrop-blur-xl bg-white/65 hover:bg-white/90 dark:bg-white/[0.08] dark:hover:bg-white/[0.14] border border-white/85 dark:border-white/15 flex items-center justify-between gap-3 text-left transition cursor-pointer"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {hostDiscoverable ? (
                    <Eye className="w-4 h-4 text-emerald-600 dark:text-emerald-300 shrink-0" />
                  ) : (
                    <EyeOff className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 dark:text-white">
                      {hostDiscoverable
                        ? isOnline
                          ? 'Listed in Online Party'
                          : 'Visible on Wi-Fi Scan'
                        : 'Code-Only Private Room'}
                    </div>
                    <div className="text-[11px] text-slate-600 dark:text-slate-300 truncate">
                      {hostDiscoverable
                        ? isOnline
                          ? 'Other online players can discover and join'
                          : 'Others on your Wi-Fi can find and join'
                        : 'Only people with your code can join'}
                    </div>
                  </div>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-xl text-[11px] font-black shrink-0 ${
                    hostDiscoverable
                      ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                      : 'bg-slate-500/20 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {hostDiscoverable ? 'On' : 'Off'}
                </span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleCreateParty}
              disabled={isBusy}
              className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 disabled:opacity-60 text-white text-sm font-black flex items-center justify-center gap-2 shadow-lg transition cursor-pointer"
            >
              {isOnline ? <Globe className="w-4 h-4" /> : <Wifi className="w-4 h-4" />}
              <span>
                {isBusy
                  ? 'Starting Party...'
                  : isOnline
                  ? 'Create Online Party'
                  : 'Create Wi-Fi Party'}
              </span>
            </button>
          </section>

          {/* Join by Code or Scan Open Rooms */}
          <section className="lg:col-span-7 p-5 sm:p-6 rounded-3xl backdrop-blur-2xl bg-white/55 dark:bg-white/[0.08] border border-white/85 dark:border-white/20 shadow-xl flex flex-col gap-4">
            <div>
              <h2 className="text-base font-black text-slate-900 dark:text-white">
                {isOnline ? 'Join an Online Friend' : 'Join a Friend on Wi-Fi'}
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                {isOnline
                  ? 'Enter a friend’s room code from anywhere or join an open online party'
                  : 'Enter a shared code or join an open party found on your Wi-Fi'}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="text"
                value={joinCodeInput}
                onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleJoinWithCode();
                }}
                maxLength={8}
                placeholder={isOnline ? 'Enter Party Code (e.g. K7P2M)' : 'Enter Wi-Fi Code (e.g. W7K4M)'}
                className="flex-1 px-4 py-3 rounded-2xl backdrop-blur-xl bg-white/85 dark:bg-slate-900/60 border border-white dark:border-white/20 text-sm font-mono font-black tracking-widest uppercase text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-sky-400"
              />
              <button
                type="button"
                onClick={() => handleJoinWithCode()}
                disabled={isBusy}
                className="px-5 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-white text-xs sm:text-sm font-black flex items-center gap-1.5 shadow-md transition cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>Join</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-white/70 dark:border-white/15">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-sky-600 dark:text-sky-300" />
                <span className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-200">
                  {isOnline
                    ? `Open Online Parties (${discoverRooms.length})`
                    : `Found on Your Wi-Fi (${discoverRooms.length})`}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  sounds.playClick();
                  runScan(false);
                }}
                disabled={isScanning}
                className="px-3 py-1.5 rounded-xl bg-white/75 hover:bg-white dark:bg-white/10 dark:hover:bg-white/20 border border-white dark:border-white/20 text-xs font-bold text-slate-800 dark:text-white flex items-center gap-1.5 transition cursor-pointer shadow-sm"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isScanning ? 'animate-spin' : ''}`} />
                <span>{isScanning ? 'Scanning...' : isOnline ? 'Refresh Rooms' : 'Scan Wi-Fi'}</span>
              </button>
            </div>

            <div className="space-y-2.5 max-h-[320px] overflow-y-auto pr-1">
              {discoverRooms.length === 0 ? (
                <div className="py-10 px-4 text-center rounded-2xl backdrop-blur-xl bg-white/45 dark:bg-white/[0.04] border border-white/70 dark:border-white/10 space-y-1.5">
                  <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    {isOnline ? 'No open online parties listed yet' : 'No open Wi-Fi parties found yet'}
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400">
                    {isOnline
                      ? 'Create an Online Party on the left and send the code to a friend anywhere, or enter their code above.'
                      : 'Ask a friend on the same Wi-Fi to create a party, or enter their shared code above.'}
                  </p>
                </div>
              ) : (
                discoverRooms.map((room) => (
                  <div
                    key={room.id}
                    className="p-3.5 rounded-2xl backdrop-blur-xl bg-white/75 hover:bg-white dark:bg-white/[0.09] dark:hover:bg-white/[0.15] border border-white dark:border-white/15 flex items-center justify-between gap-3 transition shadow-sm"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <AvatarRenderer avatar={room.hostAvatar} size={32} />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-black text-slate-900 dark:text-white truncate">
                            {room.hostName}
                          </span>
                          <span className="px-2 py-0.5 rounded-lg bg-sky-500/15 border border-sky-400/35 text-[11px] font-mono font-black text-sky-700 dark:text-sky-300">
                            {room.id}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-600 dark:text-slate-300 flex flex-wrap items-center gap-x-1.5 mt-0.5">
                          <span className="truncate max-w-[160px] font-semibold">{room.mapTitle}</span>
                          <span>·</span>
                          <span>{modeLabel(room.gameMode)}</span>
                          <span>·</span>
                          <span>
                            {room.playerCount} {room.playerCount === 1 ? 'player' : 'players'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleJoinWithCode(room.id)}
                      disabled={isBusy}
                      className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white text-xs font-black transition cursor-pointer whitespace-nowrap shrink-0 shadow-sm"
                    >
                      Join
                    </button>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Active Party Room Code & Status Header */}
          <div className="p-5 rounded-3xl backdrop-blur-2xl bg-white/60 dark:bg-white/[0.08] border border-white/85 dark:border-white/20 shadow-xl flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="px-4 py-2.5 rounded-2xl bg-sky-500/15 border border-sky-400/40">
                <div className="text-[10px] font-bold uppercase tracking-wider text-sky-700 dark:text-sky-300">
                  {isOnline ? 'Online Share Code' : 'Wi-Fi Share Code'}
                </div>
                <div className="text-2xl sm:text-3xl font-mono font-black tracking-widest text-slate-900 dark:text-white">
                  {party.id}
                </div>
              </div>

              <div>
                <div className="text-sm font-black text-slate-900 dark:text-white flex flex-wrap items-center gap-2">
                  <span>
                    {playersList.length} {playersList.length === 1 ? 'Player' : 'Players'} Connected{' '}
                    {isOnline ? 'Online' : 'on Wi-Fi'}
                  </span>
                  {isOnline && (
                    <span
                      className={`px-2 py-0.5 rounded-lg text-[10px] font-black uppercase border ${
                        transportStatus.mode === 'webrtc-p2p' || transportStatus.mode === 'webrtc-serverless'
                          ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-700 dark:text-emerald-300'
                          : 'bg-sky-500/15 border-sky-400/40 text-sky-700 dark:text-sky-300'
                      }`}
                    >
                      {transportStatus.mode === 'webrtc-serverless'
                        ? 'Serverless P2P'
                        : transportStatus.mode === 'webrtc-p2p'
                        ? 'WebRTC P2P Direct'
                        : 'Relay Active'}
                    </span>
                  )}
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-300">
                  Current Map: <span className="font-bold">{party.mapData?.title}</span> ({party.mapData?.theme}) · Mode:{' '}
                  <span className="font-bold">{modeLabel(party.gameMode)}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={handleCopyCode}
                className="px-4 py-2.5 rounded-2xl bg-white/80 hover:bg-white dark:bg-white/10 dark:hover:bg-white/20 border border-white dark:border-white/20 text-xs font-bold text-slate-800 dark:text-white flex items-center gap-1.5 shadow-sm transition cursor-pointer"
              >
                {copiedCode ? (
                  <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-300" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
                <span>{copiedCode ? 'Copied Code' : 'Copy Code'}</span>
              </button>

              {isHost ? (
                <button
                  type="button"
                  onClick={() => {
                    sounds.playClick();
                    startPartyGame(party.id, party.mapData);
                    onEnterGame();
                  }}
                  className="px-5 py-2.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white text-xs sm:text-sm font-black flex items-center gap-2 shadow-lg transition cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>{party.status === 'playing' ? 'Return to Game' : 'Play Together'}</span>
                </button>
              ) : party.status === 'playing' ? (
                <button
                  type="button"
                  onClick={() => {
                    sounds.playClick();
                    onEnterGame();
                  }}
                  className="px-5 py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-white text-xs sm:text-sm font-black flex items-center gap-2 shadow-lg transition cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Join Active Game</span>
                </button>
              ) : (
                <div className="px-4 py-2.5 rounded-2xl backdrop-blur-xl bg-white/60 dark:bg-white/10 border border-white/80 dark:border-white/15 text-xs font-bold text-slate-600 dark:text-slate-300">
                  Waiting for host to press Play...
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Players & Mode Panel */}
            <div className="lg:col-span-5 space-y-4">
              <div className="p-5 rounded-3xl backdrop-blur-2xl bg-white/55 dark:bg-white/[0.08] border border-white/85 dark:border-white/20 shadow-xl space-y-3">
                <div className="text-xs font-black uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  Players in Room
                </div>
                <div className="space-y-2">
                  {playersList.map((p) => (
                    <div
                      key={p.id}
                      className="p-3 rounded-2xl backdrop-blur-xl bg-white/75 dark:bg-white/10 border border-white dark:border-white/15 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <AvatarRenderer avatar={p.avatar} size={28} />
                        <span className="text-sm font-bold text-slate-900 dark:text-white truncate">
                          {p.name}
                          {p.id === myId ? ' (You)' : ''}
                        </span>
                      </div>
                      {p.id === party.hostId && (
                        <span className="px-2.5 py-0.5 rounded-xl bg-indigo-500/15 border border-indigo-400/35 text-[10px] font-black uppercase text-indigo-700 dark:text-indigo-300">
                          Host
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {isHost && (
                <div className="p-5 rounded-3xl backdrop-blur-2xl bg-white/55 dark:bg-white/[0.08] border border-white/85 dark:border-white/20 shadow-xl space-y-3">
                  <div className="text-xs font-black uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    Host Controls
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['free', 'coop', 'race'] as PartyGameMode[]).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => {
                          sounds.playClick();
                          updatePartySettings(party.id, { gameMode: mode });
                        }}
                        className={`py-2 px-2 rounded-xl border text-xs font-bold transition cursor-pointer ${
                          party.gameMode === mode
                            ? 'bg-sky-500 text-white border-sky-400 shadow-sm'
                            : 'bg-white/70 hover:bg-white dark:bg-white/10 dark:hover:bg-white/20 border-white/85 dark:border-white/15 text-slate-800 dark:text-slate-200'
                        }`}
                      >
                        {modeLabel(mode)}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      sounds.playClick();
                      updatePartySettings(party.id, { discoverable: !(party.discoverable !== false) });
                    }}
                    className="w-full p-3 rounded-2xl bg-white/70 hover:bg-white dark:bg-white/10 dark:hover:bg-white/15 border border-white dark:border-white/15 flex items-center justify-between text-xs font-bold text-slate-800 dark:text-slate-200 transition cursor-pointer"
                  >
                    <span>{isOnline ? 'Listed in Online Party' : 'Visible on Wi-Fi Scan'}</span>
                    <span className={party.discoverable !== false ? 'text-emerald-600 dark:text-emerald-300 font-black' : 'text-slate-500'}>
                      {party.discoverable !== false ? 'On' : 'Off'}
                    </span>
                  </button>
                </div>
              )}
            </div>

            {/* Map Selector for Host */}
            <div className="lg:col-span-7 p-5 rounded-3xl backdrop-blur-2xl bg-white/55 dark:bg-white/[0.08] border border-white/85 dark:border-white/20 shadow-xl flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-black uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  {isHost ? 'Pick Map to Play Together' : 'Selected Map'}
                </div>
                <span className="text-xs font-bold text-sky-700 dark:text-sky-300 truncate max-w-[200px]">
                  {party.mapData?.title}
                </span>
              </div>

              {isHost && (
                <div className="relative flex items-center">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
                  <input
                    type="text"
                    value={mapSearch}
                    onChange={(e) => setMapSearch(e.target.value)}
                    placeholder="Search your maps, built-in maps, or Explore..."
                    className="w-full pl-9 pr-3 py-2 rounded-xl bg-white/80 dark:bg-slate-900/50 border border-white dark:border-white/15 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-sky-400"
                  />
                </div>
              )}

              <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                {filteredMaps.slice(0, 40).map((m) => {
                  const isSelected = party.mapId === m.id || party.mapData?.id === m.id;
                  return (
                    <div
                      key={m.id}
                      data-gamepad-focusable={isHost ? 'true' : undefined}
                      onClick={() => {
                        if (!isHost) return;
                        sounds.playClick();
                        updatePartySettings(party.id, { mapData: m });
                      }}
                      className={`p-3 rounded-2xl border flex items-center justify-between gap-3 transition ${
                        isSelected
                          ? 'bg-sky-500/20 border-sky-400 shadow-sm'
                          : 'bg-white/70 dark:bg-white/[0.08] border-white dark:border-white/15'
                      } ${isHost ? 'cursor-pointer hover:bg-white dark:hover:bg-white/[0.15]' : ''}`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-black text-slate-900 dark:text-white truncate">
                          {m.title || 'Untitled Map'}
                        </div>
                        <div className="text-[11px] text-slate-600 dark:text-slate-300">
                          {m.theme} · {m.difficulty} · By {m.authorName || 'Creator'}
                        </div>
                      </div>
                      {isSelected && (
                        <span className="px-2.5 py-1 rounded-xl bg-sky-500 text-white text-[10px] font-black uppercase shrink-0">
                          Selected
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </FullScreenGlassShell>
  );
};
