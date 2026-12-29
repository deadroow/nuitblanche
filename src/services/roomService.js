const ROOMS_STORAGE_KEY = 'nuitblanche.rooms.v1';

const BOT_NAMES = ['LuneNoire', 'Villageois42', 'SorciereMiel', 'ChasseurBrume', 'VoyanteOr'];

function readRoomsMap() {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(ROOMS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeRoomsMap(roomsMap) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ROOMS_STORAGE_KEY, JSON.stringify(roomsMap));
  } catch {
    // Ignore les erreurs de stockage
  }
}

export function normalizeRoomCode(code) {
  return String(code || '').trim().toUpperCase();
}

export function getRoom(code) {
  const normalized = normalizeRoomCode(code);
  if (!normalized) return null;
  const rooms = readRoomsMap();
  return rooms[normalized] || null;
}

export function saveRoom(room) {
  const normalized = normalizeRoomCode(room?.code);
  if (!normalized) return null;
  const rooms = readRoomsMap();
  rooms[normalized] = { ...room, code: normalized };
  writeRoomsMap(rooms);
  return rooms[normalized];
}

export function createRoom({ code, hostId, hostName, gameId = 'loup-garou' }) {
  const normalized = normalizeRoomCode(code);
  const room = {
    code: normalized,
    hostId,
    gameId,
    status: 'lobby', // 'lobby' | 'playing' | 'ended'
    createdAt: Date.now(),
    bannedIds: [],
    players: [
      {
        id: hostId,
        name: hostName,
        isHost: true,
        isBot: false,
        ready: true,
        joinedAt: Date.now(),
      },
    ],
    settingsByGame: {
      'loup-garou': {
        nightDurationSec: 45,
        dayDurationSec: 90,
        allowHunter: true,
        allowWitch: true,
        allowSeer: true,
      },
    },
  };
  return saveRoom(room);
}

export function joinRoom({ code, playerId, playerName }) {
  const normalized = normalizeRoomCode(code);
  const existing = getRoom(normalized);

  if (!existing) {
    return {
      ok: false,
      error: `Aucune salle trouvée avec le code ${normalized}.`,
      room: null,
    };
  }

  if (existing.bannedIds?.includes(playerId)) {
    return {
      ok: false,
      error: 'Tu as été expulsé de cette salle par l’hôte.',
      room: null,
    };
  }

  const alreadyPresent = existing.players.some((p) => p.id === playerId);
  const updatedPlayers = alreadyPresent
    ? existing.players.map((p) => (p.id === playerId ? { ...p, name: playerName } : p))
    : [
        ...existing.players,
        {
          id: playerId,
          name: playerName,
          isHost: existing.hostId === playerId,
          isBot: false,
          ready: false,
          joinedAt: Date.now(),
        },
      ];

  const updatedRoom = saveRoom({
    ...existing,
    players: updatedPlayers,
  });

  return { ok: true, error: '', room: updatedRoom };
}

export function leaveRoom({ code, playerId }) {
  const existing = getRoom(code);
  if (!existing) return null;

  const remaining = existing.players.filter((p) => p.id !== playerId);
  if (remaining.length === 0) {
    const rooms = readRoomsMap();
    delete rooms[existing.code];
    writeRoomsMap(rooms);
    return null;
  }

  const nextHostId =
    existing.hostId === playerId ? remaining[0].id : existing.hostId;

  return saveRoom({
    ...existing,
    hostId: nextHostId,
    players: remaining.map((p) => ({ ...p, isHost: p.id === nextHostId })),
  });
}

export function kickPlayer({ code, requesterId, targetId }) {
  const existing = getRoom(code);
  if (!existing) {
    return { ok: false, error: 'Salle introuvable.', room: null };
  }

  if (existing.hostId !== requesterId) {
    return {
      ok: false,
      error: 'Seul l’hôte peut expulser un joueur.',
      room: existing,
    };
  }

  if (requesterId === targetId) {
    return {
      ok: false,
      error: 'Tu ne peux pas t’expulser toi-même.',
      room: existing,
    };
  }

  const updatedPlayers = existing.players.filter((p) => p.id !== targetId);
  const bannedIds = Array.from(new Set([...(existing.bannedIds || []), targetId]));

  const updatedRoom = saveRoom({
    ...existing,
    players: updatedPlayers,
    bannedIds,
  });

  return { ok: true, error: '', room: updatedRoom };
}

export function addSimulatedPlayer(code) {
  const existing = getRoom(code);
  if (!existing) return null;

  const usedNames = new Set(existing.players.map((p) => p.name));
  const baseName =
    BOT_NAMES.find((name) => !usedNames.has(name)) ||
    `Joueur${existing.players.length + 1}`;

  const bot = {
    id: `bot-${crypto.randomUUID().slice(0, 8)}`,
    name: baseName,
    isHost: false,
    isBot: true,
    ready: true,
    joinedAt: Date.now(),
  };

  return saveRoom({
    ...existing,
    players: [...existing.players, bot],
  });
}

export function setRoomGame(code, requesterId, gameId) {
  const existing = getRoom(code);
  if (!existing || existing.hostId !== requesterId) return existing;
  return saveRoom({ ...existing, gameId });
}

export function updateGameSettings(code, requesterId, gameId, partialSettings) {
  const existing = getRoom(code);
  if (!existing || existing.hostId !== requesterId) return existing;

  const currentSettings = existing.settingsByGame?.[gameId] || {};
  return saveRoom({
    ...existing,
    settingsByGame: {
      ...(existing.settingsByGame || {}),
      [gameId]: { ...currentSettings, ...partialSettings },
    },
  });
}

export function copyRoomCode(code) {
  const normalized = normalizeRoomCode(code);
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    return navigator.clipboard.writeText(normalized).then(() => true).catch(() => false);
  }
  return Promise.resolve(false);
}