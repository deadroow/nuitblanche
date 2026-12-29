import { useState, useEffect, useCallback } from 'react';

const STORAGE_KEY = 'nuitblanche.session.v1';

function getOrCreatePlayerId() {
  if (typeof window === 'undefined') return '';
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.playerId) return parsed.playerId;
    }
  } catch {
    // Ignore les erreurs de stockage privé/corrompu
  }
  return crypto.randomUUID();
}

function loadInitialSession() {
  const playerId = getOrCreatePlayerId();
  if (typeof window === 'undefined') {
    return { playerId, username: '', roomCode: null, isHost: false };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { playerId, username: '', roomCode: null, isHost: false };
    const parsed = JSON.parse(raw);
    return {
      playerId,
      username: typeof parsed.username === 'string' ? parsed.username : '',
      roomCode: typeof parsed.roomCode === 'string' ? parsed.roomCode : null,
      isHost: Boolean(parsed.isHost),
    };
  } catch {
    return { playerId, username: '', roomCode: null, isHost: false };
  }
}

export function useSession() {
  const [session, setSession] = useState(loadInitialSession);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    } catch {
      // Ignore si le quota ou l'accès storage est bloqué
    }
  }, [session]);

  const setUsername = useCallback((username) => {
    const cleaned = username.trim().slice(0, 24);
    setSession((prev) => ({ ...prev, username: cleaned }));
  }, []);

  const enterRoom = useCallback((roomCode, isHost = false) => {
    setSession((prev) => ({
      ...prev,
      roomCode: roomCode ? roomCode.toUpperCase() : null,
      isHost: Boolean(isHost),
    }));
  }, []);

  const leaveRoom = useCallback(() => {
    setSession((prev) => ({
      ...prev,
      roomCode: null,
      isHost: false,
    }));
  }, []);

  const resetSession = useCallback(() => {
    setSession((prev) => ({
      playerId: prev.playerId || crypto.randomUUID(),
      username: '',
      roomCode: null,
      isHost: false,
    }));
  }, []);

  return {
    playerId: session.playerId,
    username: session.username,
    roomCode: session.roomCode,
    isHost: session.isHost,
    hasUsername: session.username.trim().length >= 2,
    setUsername,
    enterRoom,
    leaveRoom,
    resetSession,
  };
}