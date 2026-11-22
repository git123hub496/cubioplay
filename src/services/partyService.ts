// Party real-time multiplayer service (Wi-Fi LAN & Online WebRTC P2P + Relay Fallback, Zero cloud storage)
import { AvatarConfig, GameMap } from '../types';

export const DEFAULT_AVATAR: AvatarConfig = {
  name: 'Player',
  color: '#ffffff',
  eyeStyle: 'normal',
  hat: 'none',
  trail: 'none',
};

export type PartyScope = 'wifi' | 'online';
export type PartyGameMode = 'free' | 'coop' | 'race';
export type PartyStatus = 'waiting' | 'starting' | 'playing' | 'ended' | 'closed';
export type PartyTransportMode = 'websocket' | 'webrtc-p2p' | 'webrtc-serverless';

export interface PartyTransportStatus {
  mode: PartyTransportMode;
  p2pPeers: number;
}

export interface PlayerPosition {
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

export interface PartyPlayer {
  id: string;
  name: string;
  avatar: AvatarConfig;
  pos: PlayerPosition | null;
  joinedAt: number;
}

export interface PartyResults {
  winnerId?: string | null;
  winnerName?: string | null;
  hostFinished: boolean;
  guestFinished: boolean;
  hostTime?: number;
  guestTime?: number;
  mode: PartyGameMode;
  endedAt: number;
}

export interface PartyData {
  id: string;
  scope?: PartyScope;
  hostId: string;
  hostName: string;
  hostAvatar: AvatarConfig;
  guestId?: string | null;
  guestName?: string | null;
  guestAvatar?: AvatarConfig | null;
  players: Record<string, PartyPlayer>;
  playerCount?: number;
  discoverable?: boolean;
  gameMode: PartyGameMode;
  status: PartyStatus;
  mapId: string;
  mapData: GameMap;
  hostPos?: PlayerPosition | null;
  guestPos?: PlayerPosition | null;
  results?: PartyResults | null;
  createdAt: string;
  updatedAt: string;
}

export interface WifiDiscoverRoom {
  id: string;
  scope?: PartyScope;
  hostName: string;
  hostAvatar: AvatarConfig;
  mapTitle: string;
  mapTheme: string;
  gameMode: PartyGameMode;
  status: PartyStatus;
  playerCount: number;
  createdAt: string;
}

const SESSION_PLAYER_ID_KEY = 'cag_wifi_session_player_id';

const ICE_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun.cloudflare.com:3478' },
];

const PUBLIC_TRACKERS = [
  'wss://tracker.openwebtorrent.com',
  'wss://tracker.webtorrent.dev',
];

// Per-tab/device unique session ID so even two tabs on the same device play as distinct peers
export function getPartyPlayerId(): string {
  try {
    let id = sessionStorage.getItem(SESSION_PLAYER_ID_KEY);
    if (!id) {
      id = `ply_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
      sessionStorage.setItem(SESSION_PLAYER_ID_KEY, id);
    }
    return id;
  } catch {
    return `ply_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
  }
}

let ws: WebSocket | null = null;
let connectPromise: Promise<WebSocket> | null = null;
let pingTimer: number | null = null;
let reconnectTimer: number | null = null;
let intentionalLeave = false;
let lastAvatarUsed: AvatarConfig = DEFAULT_AVATAR;

let activeParty: PartyData | null = null;
const livePeerPositions: Record<string, PlayerPosition> = {};

// WebRTC Peer-to-Peer mesh state (used in 'online' scope)
interface RtcPeerEntry {
  pc: RTCPeerConnection;
  posChannel: RTCDataChannel | null;
  ctrlChannel: RTCDataChannel | null;
  makingOffer: boolean;
}
const rtcPeers = new Map<string, RtcPeerEntry>();
const pendingIceCandidates = new Map<string, RTCIceCandidateInit[]>();

// Optional serverless WebTorrent-tracker signaling sockets when Node WS is unreachable
const trackerSockets: WebSocket[] = [];
let serverlessMode = false;

type PartyListener = (party: PartyData | null) => void;
type PeerPosListener = (playerId: string, pos: PlayerPosition) => void;
type DiscoverListener = (rooms: WifiDiscoverRoom[]) => void;
type TransportListener = (status: PartyTransportStatus) => void;

const partyListeners = new Set<PartyListener>();
const peerPosListeners = new Set<PeerPosListener>();
const discoverListeners = new Set<DiscoverListener>();
const transportListeners = new Set<TransportListener>();

let pendingAction: {
  resolve: (party: PartyData) => void;
  reject: (err: Error) => void;
  timer: number;
} | null = null;

function clearPendingAction(errMsg?: string) {
  if (!pendingAction) return;
  window.clearTimeout(pendingAction.timer);
  const act = pendingAction;
  pendingAction = null;
  if (errMsg) {
    act.reject(new Error(errMsg));
  }
}

function getWsUrl(): string {
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${window.location.host}/ws/wifi-party`;
}

export function getTransportStatus(): PartyTransportStatus {
  let openP2pCount = 0;
  for (const entry of rtcPeers.values()) {
    if (entry.posChannel && entry.posChannel.readyState === 'open') {
      openP2pCount += 1;
    }
  }
  if (serverlessMode) {
    return { mode: 'webrtc-serverless', p2pPeers: openP2pCount };
  }
  if (openP2pCount > 0) {
    return { mode: 'webrtc-p2p', p2pPeers: openP2pCount };
  }
  return { mode: 'websocket', p2pPeers: 0 };
}

function notifyTransportListeners() {
  const status = getTransportStatus();
  for (const cb of transportListeners) {
    cb(status);
  }
}

function cleanupServerlessTrackers() {
  serverlessMode = false;
  while (trackerSockets.length > 0) {
    const sock = trackerSockets.pop();
    try {
      sock?.close();
    } catch {}
  }
}

function cleanupAllRtcPeers() {
  for (const entry of rtcPeers.values()) {
    try {
      entry.posChannel?.close();
    } catch {}
    try {
      entry.ctrlChannel?.close();
    } catch {}
    try {
      entry.pc.close();
    } catch {}
  }
  rtcPeers.clear();
  pendingIceCandidates.clear();
  cleanupServerlessTrackers();
  notifyTransportListeners();
}

function cleanupRtcPeer(peerId: string) {
  const entry = rtcPeers.get(peerId);
  if (!entry) return;
  try {
    entry.posChannel?.close();
  } catch {}
  try {
    entry.ctrlChannel?.close();
  } catch {}
  try {
    entry.pc.close();
  } catch {}
  rtcPeers.delete(peerId);
  pendingIceCandidates.delete(peerId);
  notifyTransportListeners();
}

function sendRtcSignal(targetId: string, signal: any) {
  if (!activeParty || !ws || ws.readyState !== WebSocket.OPEN) return;
  ws.send(
    JSON.stringify({
      type: 'rtc_signal',
      code: activeParty.id,
      fromId: getPartyPlayerId(),
      targetId,
      signal,
    })
  );
}

function bindDataChannels(peerId: string, entry: RtcPeerEntry, channel: RTCDataChannel) {
  if (channel.label === 'pos') {
    entry.posChannel = channel;
    channel.onopen = () => {
      notifyTransportListeners();
    };
    channel.onclose = () => {
      notifyTransportListeners();
    };
    channel.onmessage = (ev) => {
      try {
        const msg = JSON.parse(String(ev.data || ''));
        if (msg && msg.type === 'pos' && msg.pos) {
          const pos = msg.pos as PlayerPosition;
          livePeerPositions[peerId] = pos;
          for (const cb of peerPosListeners) {
            cb(peerId, pos);
          }
        }
      } catch {}
    };
  } else if (channel.label === 'ctrl') {
    entry.ctrlChannel = channel;
    channel.onopen = () => {
      // Host immediately shares authoritative room state over P2P
      if (activeParty && activeParty.hostId === getPartyPlayerId()) {
        try {
          channel.send(JSON.stringify({ type: 'host_party_sync', party: activeParty }));
        } catch {}
      }
      notifyTransportListeners();
    };
    channel.onclose = () => {
      notifyTransportListeners();
    };
    channel.onmessage = (ev) => {
      try {
        const msg = JSON.parse(String(ev.data || ''));
        if (msg?.type === 'host_party_sync' && msg.party && (!ws || ws.readyState !== WebSocket.OPEN)) {
          notifyPartyListeners(msg.party as PartyData);
        } else if (msg?.type === 'peer_join_serverless' && msg.player && activeParty) {
          const incoming = msg.player as PartyPlayer;
          const nextPlayers = { ...(activeParty.players || {}), [incoming.id]: incoming };
          const updated: PartyData = {
            ...activeParty,
            players: nextPlayers,
            playerCount: Object.keys(nextPlayers).length,
            updatedAt: new Date().toISOString(),
          };
          notifyPartyListeners(updated);
          try {
            channel.send(JSON.stringify({ type: 'host_party_sync', party: updated }));
          } catch {}
        }
      } catch {}
    };
  }
}

function ensureRtcPeer(peerId: string, initiateOffer: boolean): RtcPeerEntry {
  const existing = rtcPeers.get(peerId);
  if (existing) return existing;

  const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
  const entry: RtcPeerEntry = {
    pc,
    posChannel: null,
    ctrlChannel: null,
    makingOffer: false,
  };
  rtcPeers.set(peerId, entry);

  pc.onicecandidate = (ev) => {
    if (ev.candidate) {
      sendRtcSignal(peerId, { kind: 'ice', candidate: ev.candidate.toJSON() });
    }
  };

  pc.ondatachannel = (ev) => {
    bindDataChannels(peerId, entry, ev.channel);
  };

  pc.onconnectionstatechange = () => {
    if (pc.connectionState === 'failed' || pc.connectionState === 'closed') {
      notifyTransportListeners();
    }
  };

  if (initiateOffer) {
    const posCh = pc.createDataChannel('pos', { ordered: false, maxRetransmits: 0 });
    const ctrlCh = pc.createDataChannel('ctrl', { ordered: true });
    bindDataChannels(peerId, entry, posCh);
    bindDataChannels(peerId, entry, ctrlCh);

    entry.makingOffer = true;
    pc.createOffer()
      .then((offer) => pc.setLocalDescription(offer))
      .then(() => {
        if (pc.localDescription) {
          sendRtcSignal(peerId, { kind: 'sdp', description: pc.localDescription });
        }
      })
      .catch(() => {})
      .finally(() => {
        entry.makingOffer = false;
      });
  }

  return entry;
}

async function handleIncomingRtcSignal(fromId: string, signal: any) {
  if (!signal || typeof signal !== 'object') return;
  const myId = getPartyPlayerId();
  if (!fromId || fromId === myId) return;

  const entry = ensureRtcPeer(fromId, false);
  const pc = entry.pc;

  try {
    if (signal.kind === 'sdp' && signal.description) {
      const desc = signal.description as RTCSessionDescriptionInit;
      const polite = myId > fromId;
      const offerCollision =
        desc.type === 'offer' && (entry.makingOffer || pc.signalingState !== 'stable');
      if (offerCollision && !polite) {
        return;
      }

      await pc.setRemoteDescription(new RTCSessionDescription(desc));

      const queued = pendingIceCandidates.get(fromId);
      if (queued && queued.length > 0) {
        pendingIceCandidates.delete(fromId);
        for (const cand of queued) {
          await pc.addIceCandidate(new RTCIceCandidate(cand)).catch(() => {});
        }
      }

      if (desc.type === 'offer') {
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        if (pc.localDescription) {
          sendRtcSignal(fromId, { kind: 'sdp', description: pc.localDescription });
        }
      }
    } else if (signal.kind === 'ice' && signal.candidate) {
      if (!pc.remoteDescription) {
        const list = pendingIceCandidates.get(fromId) || [];
        list.push(signal.candidate);
        pendingIceCandidates.set(fromId, list);
      } else {
        await pc.addIceCandidate(new RTCIceCandidate(signal.candidate)).catch(() => {});
      }
    }
  } catch {
    // WebSocket fallback automatically covers peers unable to negotiate WebRTC
  }
}

function syncRtcMeshForParty(party: PartyData | null) {
  if (!party || party.scope !== 'online' || typeof RTCPeerConnection === 'undefined') {
    if (rtcPeers.size > 0 && (!party || party.scope !== 'online')) {
      cleanupAllRtcPeers();
    }
    return;
  }

  const myId = getPartyPlayerId();
  const peerIds = Object.keys(party.players || {}).filter((id) => id !== myId);
  const peerSet = new Set(peerIds);

  for (const existingId of Array.from(rtcPeers.keys())) {
    if (!peerSet.has(existingId)) {
      cleanupRtcPeer(existingId);
    }
  }

  for (const pid of peerIds) {
    if (!rtcPeers.has(pid)) {
      // Deterministic offerer avoids glare between any pair of online players
      const shouldInitiate = myId < pid;
      ensureRtcPeer(pid, shouldInitiate);
    }
  }
}

// Compute 20-byte WebTorrent binary info_hash string for serverless tracker signaling
async function computeInfoHashString(roomCode: string): Promise<string> {
  const bytes = new TextEncoder().encode(`levelcraft-online-party-v1:${roomCode.toUpperCase()}`);
  const digest = await crypto.subtle.digest('SHA-1', bytes);
  const arr = new Uint8Array(digest);
  let out = '';
  for (let i = 0; i < arr.length; i++) {
    out += String.fromCharCode(arr[i]);
  }
  return out;
}

async function connectServerlessTrackers(roomCode: string, myPlayer: PartyPlayer, isHostCreator: boolean): Promise<boolean> {
  if (typeof RTCPeerConnection === 'undefined' || !crypto?.subtle) return false;
  cleanupServerlessTrackers();
  serverlessMode = true;
  notifyTransportListeners();

  const infoHash = await computeInfoHashString(roomCode);
  const peerIdStr = (`LC${myPlayer.id}00000000000000000000`).slice(0, 20);
  const offeredMap = new Map<string, { pc: RTCPeerConnection; entry: RtcPeerEntry }>();

  const buildOfferBatch = async () => {
    const offers: Array<{ offer_id: string; offer: { type: string; sdp: string } }> = [];
    for (let k = 0; k < 2; k++) {
      const offerId = `off_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
      const entry: RtcPeerEntry = { pc, posChannel: null, ctrlChannel: null, makingOffer: false };
      const posCh = pc.createDataChannel('pos', { ordered: false, maxRetransmits: 0 });
      const ctrlCh = pc.createDataChannel('ctrl', { ordered: true });
      bindDataChannels(`srv_${offerId}`, entry, posCh);
      bindDataChannels(`srv_${offerId}`, entry, ctrlCh);

      await pc.setLocalDescription(await pc.createOffer());
      // Brief ICE gather wait so SDP carries public STUN candidates
      await new Promise<void>((res) => {
        if (pc.iceGatheringState === 'complete') return res();
        const t = window.setTimeout(res, 900);
        pc.onicegatheringstatechange = () => {
          if (pc.iceGatheringState === 'complete') {
            window.clearTimeout(t);
            res();
          }
        };
      });
      if (pc.localDescription?.sdp) {
        offeredMap.set(offerId, { pc, entry });
        offers.push({
          offer_id: offerId,
          offer: { type: 'offer', sdp: pc.localDescription.sdp },
        });
      }
    }
    return offers;
  };

  return new Promise<boolean>((resolve) => {
    let settled = false;
    const settle = (ok: boolean) => {
      if (settled) return;
      settled = true;
      resolve(ok);
    };

    const failTimer = window.setTimeout(() => settle(trackerSockets.some((s) => s.readyState === WebSocket.OPEN)), 4500);

    for (const url of PUBLIC_TRACKERS) {
      try {
        const tWs = new WebSocket(url);
        trackerSockets.push(tWs);

        tWs.onopen = async () => {
          window.clearTimeout(failTimer);
          settle(true);
          const offers = isHostCreator ? await buildOfferBatch() : await buildOfferBatch();
          if (tWs.readyState === WebSocket.OPEN) {
            tWs.send(
              JSON.stringify({
                action: 'announce',
                info_hash: infoHash,
                peer_id: peerIdStr,
                numwant: 8,
                uploaded: 0,
                downloaded: 0,
                left: 1,
                offers,
              })
            );
          }
        };

        tWs.onmessage = async (ev) => {
          let data: any;
          try {
            data = JSON.parse(String(ev.data || ''));
          } catch {
            return;
          }
          if (data.offer && data.offer_id && data.peer_id && data.peer_id !== peerIdStr) {
            const remoteKey = String(data.peer_id);
            const entry = ensureRtcPeer(remoteKey, false);
            await entry.pc.setRemoteDescription(new RTCSessionDescription(data.offer));
            const answer = await entry.pc.createAnswer();
            await entry.pc.setLocalDescription(answer);
            await new Promise<void>((res) => {
              if (entry.pc.iceGatheringState === 'complete') return res();
              const t = window.setTimeout(res, 900);
              entry.pc.onicegatheringstatechange = () => {
                if (entry.pc.iceGatheringState === 'complete') {
                  window.clearTimeout(t);
                  res();
                }
              };
            });
            if (tWs.readyState === WebSocket.OPEN && entry.pc.localDescription) {
              tWs.send(
                JSON.stringify({
                  action: 'announce',
                  info_hash: infoHash,
                  peer_id: peerIdStr,
                  to_peer_id: data.peer_id,
                  answer: { type: 'answer', sdp: entry.pc.localDescription.sdp },
                  offer_id: data.offer_id,
                })
              );
            }
          } else if (data.answer && data.offer_id && data.peer_id && data.peer_id !== peerIdStr) {
            const pending = offeredMap.get(String(data.offer_id));
            if (pending) {
              offeredMap.delete(String(data.offer_id));
              rtcPeers.set(String(data.peer_id), pending.entry);
              await pending.pc.setRemoteDescription(new RTCSessionDescription(data.answer)).catch(() => {});
              if (!isHostCreator && pending.entry.ctrlChannel?.readyState === 'open') {
                pending.entry.ctrlChannel.send(JSON.stringify({ type: 'peer_join_serverless', player: myPlayer }));
              }
            }
          }
        };
      } catch {}
    }
  });
}

function notifyPartyListeners(nextParty: PartyData | null) {
  activeParty = nextParty;
  if (!nextParty) {
    for (const k of Object.keys(livePeerPositions)) {
      delete livePeerPositions[k];
    }
    cleanupAllRtcPeers();
  } else {
    if (nextParty.players) {
      const activeIds = new Set(Object.keys(nextParty.players));
      for (const existingId of Object.keys(livePeerPositions)) {
        if (!activeIds.has(existingId)) {
          delete livePeerPositions[existingId];
        }
      }
      for (const p of Object.values(nextParty.players)) {
        if (p.pos) {
          livePeerPositions[p.id] = p.pos;
        }
      }
    }
    syncRtcMeshForParty(nextParty);
  }

  for (const cb of partyListeners) {
    cb(nextParty);
  }
}

function scheduleAutoReconnect() {
  if (intentionalLeave || !activeParty || reconnectTimer !== null) return;
  const partySnapshot = activeParty;
  reconnectTimer = window.setTimeout(async () => {
    reconnectTimer = null;
    if (intentionalLeave || !activeParty) return;
    try {
      const socket = await ensureSocket();
      const myId = getPartyPlayerId();
      if (partySnapshot.hostId === myId) {
        socket.send(
          JSON.stringify({
            type: 'create_party',
            scope: partySnapshot.scope || 'wifi',
            requestedCode: partySnapshot.id,
            status: partySnapshot.status,
            playerId: myId,
            name: lastAvatarUsed.name || 'Host',
            avatar: lastAvatarUsed,
            mapData: partySnapshot.mapData,
            gameMode: partySnapshot.gameMode,
            discoverable: partySnapshot.discoverable !== false,
          })
        );
      } else {
        socket.send(
          JSON.stringify({
            type: 'join_party',
            code: partySnapshot.id,
            playerId: myId,
            name: lastAvatarUsed.name || 'Player',
            avatar: lastAvatarUsed,
          })
        );
      }
    } catch {
      scheduleAutoReconnect();
    }
  }, 1800);
}

function ensureSocket(): Promise<WebSocket> {
  if (ws && ws.readyState === WebSocket.OPEN) {
    return Promise.resolve(ws);
  }
  if (connectPromise) return connectPromise;

  connectPromise = new Promise((resolve, reject) => {
    const socket = new WebSocket(getWsUrl());
    ws = socket;

    const timeout = window.setTimeout(() => {
      connectPromise = null;
      try {
        socket.close();
      } catch {}
      reject(new Error('Could not connect to Party server.'));
    }, 6000);

    socket.onopen = () => {
      window.clearTimeout(timeout);
      connectPromise = null;
      serverlessMode = false;
      if (pingTimer !== null) window.clearInterval(pingTimer);
      pingTimer = window.setInterval(() => {
        if (ws && ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'ping' }));
        }
      }, 20000);
      resolve(socket);
    };

    socket.onmessage = (event) => {
      let msg: any;
      try {
        msg = JSON.parse(String(event.data || ''));
      } catch {
        return;
      }
      if (!msg || typeof msg.type !== 'string') return;

      if (msg.type === 'party_state' && msg.party) {
        const partyData = msg.party as PartyData;
        notifyPartyListeners(partyData);
        if (pendingAction) {
          window.clearTimeout(pendingAction.timer);
          const act = pendingAction;
          pendingAction = null;
          act.resolve(partyData);
        }
        return;
      }

      if (msg.type === 'rtc_signal' && msg.fromId && msg.signal) {
        handleIncomingRtcSignal(String(msg.fromId), msg.signal);
        return;
      }

      if (msg.type === 'peer_pos' && msg.playerId && msg.pos) {
        const pos = msg.pos as PlayerPosition;
        livePeerPositions[String(msg.playerId)] = pos;
        for (const cb of peerPosListeners) {
          cb(String(msg.playerId), pos);
        }
        return;
      }

      if (msg.type === 'discover_list' && Array.isArray(msg.rooms)) {
        for (const cb of discoverListeners) {
          cb(msg.rooms as WifiDiscoverRoom[]);
        }
        return;
      }

      if (msg.type === 'party_closed') {
        notifyPartyListeners(null);
        return;
      }

      if (msg.type === 'error') {
        clearPendingAction(String(msg.message || 'Party error.'));
      }
    };

    socket.onerror = () => {
      window.clearTimeout(timeout);
      connectPromise = null;
      clearPendingAction('Connection failed.');
    };

    socket.onclose = () => {
      window.clearTimeout(timeout);
      connectPromise = null;
      if (pingTimer !== null) {
        window.clearInterval(pingTimer);
        pingTimer = null;
      }
      if (ws === socket) {
        ws = null;
      }
      clearPendingAction('Connection closed.');
      scheduleAutoReconnect();
    };
  });

  return connectPromise;
}

async function sendWsPayload(payload: Record<string, any>) {
  const socket = await ensureSocket();
  if (socket.readyState === WebSocket.OPEN) {
    socket.send(JSON.stringify(payload));
  }
}

export function getActiveParty(): PartyData | null {
  return activeParty;
}

export function getLivePeerPositions(): Record<string, PlayerPosition> {
  return livePeerPositions;
}

export function subscribeActiveParty(callback: PartyListener): () => void {
  partyListeners.add(callback);
  callback(activeParty);
  return () => {
    partyListeners.delete(callback);
  };
}

export function subscribeTransportStatus(callback: TransportListener): () => void {
  transportListeners.add(callback);
  callback(getTransportStatus());
  return () => {
    transportListeners.delete(callback);
  };
}

export function subscribeToParty(_code: string, callback: PartyListener): () => void {
  return subscribeActiveParty(callback);
}

export function subscribePeerPositions(
  _code: string,
  callback: PeerPosListener
): () => void {
  peerPosListeners.add(callback);
  return () => {
    peerPosListeners.delete(callback);
  };
}

export function subscribeDiscoverRooms(callback: DiscoverListener): () => void {
  discoverListeners.add(callback);
  return () => {
    discoverListeners.delete(callback);
  };
}

export async function discoverWifiParties(scope: PartyScope = 'wifi'): Promise<WifiDiscoverRoom[]> {
  try {
    const resp = await fetch(`/api/wifi-party/discover?scope=${encodeURIComponent(scope)}`, {
      cache: 'no-store',
    });
    if (resp.ok) {
      const data = await resp.json();
      const rooms = Array.isArray(data?.rooms) ? (data.rooms as WifiDiscoverRoom[]) : [];
      for (const cb of discoverListeners) {
        cb(rooms);
      }
      return rooms;
    }
  } catch {}
  return [];
}

export async function createWifiParty(
  avatar: AvatarConfig,
  mapData: GameMap,
  gameMode: PartyGameMode = 'free',
  discoverable = true,
  scope: PartyScope = 'wifi'
): Promise<PartyData> {
  intentionalLeave = false;
  lastAvatarUsed = avatar;
  const playerId = getPartyPlayerId();

  try {
    const socket = await ensureSocket();
    clearPendingAction();

    return await new Promise<PartyData>((resolve, reject) => {
      const timer = window.setTimeout(() => {
        if (pendingAction) {
          pendingAction = null;
          reject(new Error(`Timed out creating ${scope === 'online' ? 'Online' : 'Wi-Fi'} Party.`));
        }
      }, 6000);
      pendingAction = { resolve, reject, timer };
      socket.send(
        JSON.stringify({
          type: 'create_party',
          scope,
          playerId,
          name: avatar.name || 'Player',
          avatar,
          mapData,
          gameMode,
          discoverable,
        })
      );
    });
  } catch (wsErr) {
    // Serverless P2P fallback if Node WebSocket server is unavailable in Online mode
    if (scope === 'online') {
      const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
      let code = '';
      for (let i = 0; i < 5; i++) code += chars[Math.floor(Math.random() * chars.length)];
      const nowIso = new Date().toISOString();
      const hostPlayer: PartyPlayer = {
        id: playerId,
        name: avatar.name || 'Host',
        avatar,
        pos: null,
        joinedAt: Date.now(),
      };
      const localParty: PartyData = {
        id: code,
        scope: 'online',
        hostId: playerId,
        hostName: hostPlayer.name,
        hostAvatar: avatar,
        players: { [playerId]: hostPlayer },
        playerCount: 1,
        discoverable,
        gameMode,
        status: 'waiting',
        mapId: mapData.id,
        mapData,
        results: null,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      const trackerOk = await connectServerlessTrackers(code, hostPlayer, true);
      if (trackerOk) {
        notifyPartyListeners(localParty);
        return localParty;
      }
    }
    throw wsErr;
  }
}

export async function joinWifiParty(
  code: string,
  avatar: AvatarConfig,
  scopeHint: PartyScope = 'wifi'
): Promise<PartyData> {
  const cleanCode = code.trim().toUpperCase();
  if (!cleanCode) {
    throw new Error('Enter a Party code.');
  }
  intentionalLeave = false;
  lastAvatarUsed = avatar;
  const playerId = getPartyPlayerId();

  try {
    const socket = await ensureSocket();
    clearPendingAction();

    return await new Promise<PartyData>((resolve, reject) => {
      const timer = window.setTimeout(() => {
        if (pendingAction) {
          pendingAction = null;
          reject(new Error('Timed out joining Party.'));
        }
      }, 6000);
      pendingAction = { resolve, reject, timer };
      socket.send(
        JSON.stringify({
          type: 'join_party',
          code: cleanCode,
          playerId,
          name: avatar.name || 'Player',
          avatar,
        })
      );
    });
  } catch (wsErr) {
    if (scopeHint === 'online') {
      const myPlayer: PartyPlayer = {
        id: playerId,
        name: avatar.name || 'Player',
        avatar,
        pos: null,
        joinedAt: Date.now(),
      };
      const trackerOk = await connectServerlessTrackers(cleanCode, myPlayer, false);
      if (trackerOk) {
        return await new Promise<PartyData>((resolve, reject) => {
          const t = window.setTimeout(() => reject(new Error('Could not find Online Party.')), 7000);
          const unsub = subscribeActiveParty((p) => {
            if (p && p.id === cleanCode) {
              window.clearTimeout(t);
              unsub();
              resolve(p);
            }
          });
        });
      }
    }
    throw wsErr;
  }
}

let lastWsFallbackPosAt = 0;

export function updatePlayerPosition(
  partyCode: string,
  _isHost: boolean,
  pos: PlayerPosition
) {
  if (!partyCode) return;
  const party = activeParty;
  let allPeersReachedDirect = false;

  // Send low-latency position directly over open WebRTC DataChannels first (Online Party)
  if (party?.scope === 'online' && rtcPeers.size > 0) {
    const peerIds = Object.keys(party.players || {}).filter((id) => id !== getPartyPlayerId());
    let sentCount = 0;
    const raw = JSON.stringify({ type: 'pos', pos });
    for (const pid of peerIds) {
      const ch = rtcPeers.get(pid)?.posChannel;
      if (ch && ch.readyState === 'open') {
        try {
          ch.send(raw);
          sentCount += 1;
        } catch {}
      }
    }
    allPeersReachedDirect = peerIds.length > 0 && sentCount >= peerIds.length;
  }

  // Automatic WebSocket relay fallback (used for Wi-Fi mode, NAT-blocked peers, or periodic sync)
  const now = performance.now();
  if (!allPeersReachedDirect || now - lastWsFallbackPosAt > 400) {
    if (ws && ws.readyState === WebSocket.OPEN) {
      lastWsFallbackPosAt = now;
      ws.send(
        JSON.stringify({
          type: 'update_pos',
          code: partyCode,
          playerId: getPartyPlayerId(),
          pos,
        })
      );
    }
  }
}

export async function reportPartyPlayerFinish(
  partyCode: string,
  _isHost: boolean,
  clearTimeMs: number,
  playerName: string
) {
  if (!partyCode) return;
  await sendWsPayload({
    type: 'player_finish',
    code: partyCode,
    playerId: getPartyPlayerId(),
    clearTimeMs,
    playerName,
  });
}

export async function updatePartySettings(
  partyCode: string,
  updates: {
    gameMode?: PartyGameMode;
    mapData?: GameMap;
    discoverable?: boolean;
  }
) {
  if (!partyCode) return;
  if (ws && ws.readyState === WebSocket.OPEN) {
    await sendWsPayload({
      type: 'update_settings',
      code: partyCode,
      playerId: getPartyPlayerId(),
      ...updates,
    });
  } else if (activeParty && activeParty.hostId === getPartyPlayerId()) {
    const updated: PartyData = {
      ...activeParty,
      ...updates,
      mapId: updates.mapData ? updates.mapData.id : activeParty.mapId,
      updatedAt: new Date().toISOString(),
    };
    notifyPartyListeners(updated);
    for (const entry of rtcPeers.values()) {
      if (entry.ctrlChannel?.readyState === 'open') {
        try {
          entry.ctrlChannel.send(JSON.stringify({ type: 'host_party_sync', party: updated }));
        } catch {}
      }
    }
  }
}

export async function startPartyGame(partyCode: string, mapData?: GameMap) {
  if (!partyCode) return;
  if (ws && ws.readyState === WebSocket.OPEN) {
    await sendWsPayload({
      type: 'start_game',
      code: partyCode,
      playerId: getPartyPlayerId(),
      ...(mapData ? { mapData } : {}),
    });
  } else if (activeParty && activeParty.hostId === getPartyPlayerId()) {
    const updated: PartyData = {
      ...activeParty,
      ...(mapData ? { mapData, mapId: mapData.id } : {}),
      status: 'playing',
      results: null,
      updatedAt: new Date().toISOString(),
    };
    notifyPartyListeners(updated);
    for (const entry of rtcPeers.values()) {
      if (entry.ctrlChannel?.readyState === 'open') {
        try {
          entry.ctrlChannel.send(JSON.stringify({ type: 'host_party_sync', party: updated }));
        } catch {}
      }
    }
  }
}

export async function returnPartyToLobby(partyCode: string) {
  if (!partyCode) return;
  if (ws && ws.readyState === WebSocket.OPEN) {
    await sendWsPayload({
      type: 'return_lobby',
      code: partyCode,
      playerId: getPartyPlayerId(),
    });
  } else if (activeParty && activeParty.hostId === getPartyPlayerId()) {
    const updated: PartyData = {
      ...activeParty,
      status: 'waiting',
      results: null,
      updatedAt: new Date().toISOString(),
    };
    notifyPartyListeners(updated);
    for (const entry of rtcPeers.values()) {
      if (entry.ctrlChannel?.readyState === 'open') {
        try {
          entry.ctrlChannel.send(JSON.stringify({ type: 'host_party_sync', party: updated }));
        } catch {}
      }
    }
  }
}

export function leaveParty(partyCode?: string) {
  intentionalLeave = true;
  if (reconnectTimer !== null) {
    window.clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }
  const code = partyCode || activeParty?.id;
  if (ws && ws.readyState === WebSocket.OPEN && code) {
    ws.send(
      JSON.stringify({
        type: 'leave_party',
        code,
        playerId: getPartyPlayerId(),
      })
    );
  }
  notifyPartyListeners(null);
}
