import { useState, useEffect } from 'react';
import { useSession } from './store/useSession';
import {
  getRoom,
  saveRoom,
  createRoom,
  joinRoom,
  leaveRoom,
  kickPlayer,
  addSimulatedPlayer,
  setRoomGame,
  updateGameSettings,
} from './services/roomService';
import {
  subscribeToRoom,
  broadcastRoomState,
  broadcastKick,
  saveRoomRemote,
  fetchRoomRemote,
} from './services/realtimeClient';
import {
  createWerewolfGameState,
  startFirstNight,
  submitWolfVote,
  advanceFromWolves,
  submitSeerInspect,
  advanceFromSeer,
  submitWitchActions,
  resolveNightPhase,
  startDayVote,
  castDayVote,
  resolveDayVote,
} from './games/loup-garou/engine.js';
import GameBoard from './games/loup-garou/GameBoard.jsx';
import LoginScreen from './screens/LoginScreen';
import HubScreen from './screens/HubScreen';
import LobbyScreen from './screens/LobbyScreen';

function applyWerewolfAction(currentState, action, actorId) {
  if (!currentState || !action?.type) return currentState;
  const { type, payload = {} } = action;

  switch (type) {
    case 'START_FIRST_NIGHT':
      return startFirstNight(currentState);
    case 'WOLF_VOTE':
      return submitWolfVote(currentState, actorId, payload.targetId);
    case 'ADVANCE_FROM_WOLVES':
      return advanceFromWolves(currentState);
    case 'SEER_INSPECT':
      return submitSeerInspect(currentState, actorId, payload.targetId);
    case 'ADVANCE_FROM_SEER':
      return advanceFromSeer(currentState);
    case 'WITCH_ACTION':
      return submitWitchActions(currentState, payload);
    case 'RESOLVE_NIGHT':
      return resolveNightPhase(currentState);
    case 'START_DAY_VOTE':
      return startDayVote(currentState);
    case 'DAY_VOTE':
      return castDayVote(currentState, actorId, payload.targetId);
    case 'RESOLVE_DAY_VOTE':
      return resolveDayVote(currentState);
    default:
      return currentState;
  }
}

export default function App() {
  const {
    playerId,
    username,
    roomCode,
    hasUsername,
    setUsername,
    enterRoom,
    leaveRoom: clearSessionRoom,
  } = useSession();

  const [room, setRoom] = useState(() => (roomCode ? getRoom(roomCode) : null));
  const [hubError, setHubError] = useState('');
  const [isEditingUsername, setIsEditingUsername] = useState(false);

  // Recharge la salle en local puis via Supabase après un rafraîchissement
  useEffect(() => {
    let cancelled = false;

    async function restoreRoom() {
      if (!roomCode) {
        if (!cancelled) setRoom(null);
        return;
      }

      const existing = getRoom(roomCode);
      if (existing) {
        if (!cancelled) setRoom(existing);
        return;
      }

      const remoteRoom = await fetchRoomRemote(roomCode);
      if (cancelled) return;

      if (!remoteRoom) {
        clearSessionRoom();
        setRoom(null);
        return;
      }

      saveRoom(remoteRoom);
      setRoom(remoteRoom);
    }

    restoreRoom();
    return () => {
      cancelled = true;
    };
  }, [roomCode, clearSessionRoom]);

  // Synchronisation temps réel (Supabase ou fallback local multi-onglets)
  useEffect(() => {
    if (!room?.code) return undefined;

    const unsubscribe = subscribeToRoom(room.code, {
      onRoomSync: (incomingRoom) => {
        if (!incomingRoom?.code) return;
        saveRoom(incomingRoom);
        setRoom(incomingRoom);
      },
      onPlayerKicked: ({ targetPlayerId, room: updatedRoom }) => {
        if (targetPlayerId === playerId) {
          setRoom(null);
          clearSessionRoom();
          setHubError('Tu as été expulsé de cette salle par l’hôte.');
          return;
        }
        if (updatedRoom) {
          saveRoom(updatedRoom);
          setRoom(updatedRoom);
        }
      },
    });

    return () => unsubscribe();
  }, [room?.code, playerId, clearSessionRoom]);

  const syncRoom = (nextRoom) => {
    if (!nextRoom?.code) return;
    saveRoom(nextRoom);
    setRoom(nextRoom);
    saveRoomRemote(nextRoom);
    broadcastRoomState(nextRoom);
  };

  const handleLoginContinue = (pseudo) => {
    setUsername(pseudo);
    setIsEditingUsername(false);
    setHubError('');
  };

  const handleCreateRoom = (code) => {
    setHubError('');
    const newRoom = createRoom({
      code,
      hostId: playerId,
      hostName: username,
    });
    setRoom(newRoom);
    enterRoom(newRoom.code, true);
    saveRoomRemote(newRoom);
    broadcastRoomState(newRoom);
  };

  const handleJoinRoom = async (code) => {
    setHubError('');
    let result = joinRoom({
      code,
      playerId,
      playerName: username,
    });

    if (!result.ok) {
      const remoteRoom = await fetchRoomRemote(code);
      if (remoteRoom) {
        saveRoom(remoteRoom);
        result = joinRoom({
          code,
          playerId,
          playerName: username,
        });
      }
    }

    if (!result.ok) {
      setHubError(result.error);
      return;
    }

    setRoom(result.room);
    enterRoom(result.room.code, result.room.hostId === playerId);
    saveRoomRemote(result.room);
    broadcastRoomState(result.room);
  };

  const handleLeaveRoom = () => {
    if (room?.code) {
      const updated = leaveRoom({ code: room.code, playerId });
      if (updated) {
        saveRoomRemote(updated);
        broadcastRoomState(updated);
      }
    }
    setRoom(null);
    clearSessionRoom();
    setHubError('');
  };

  const handleSelectGame = (gameId) => {
    if (!room?.code) return;
    const updated = setRoomGame(room.code, playerId, gameId);
    if (updated) {
      syncRoom({ ...updated, gameState: null });
    }
  };

  const handleUpdateSettings = (gameId, partialSettings) => {
    if (!room?.code) return;
    const updated = updateGameSettings(room.code, playerId, gameId, partialSettings);
    if (updated) {
      syncRoom(updated);
    }
  };

  const handleKickPlayer = (targetId) => {
    if (!room?.code) return;
    const result = kickPlayer({
      code: room.code,
      requesterId: playerId,
      targetId,
    });
    if (result.ok && result.room) {
      setRoom(result.room);
      saveRoomRemote(result.room);
      broadcastKick(room.code, targetId, result.room);
    }
  };

  const handleSimulatePlayer = () => {
    if (!room?.code) return;
    const updated = addSimulatedPlayer(room.code);
    if (updated) {
      syncRoom(updated);
    }
  };

  const handleStartGame = () => {
    if (!room || room.hostId !== playerId) return;
    if (room.players.length < 3) {
      setHubError('Il faut au moins 3 joueurs pour lancer une partie de Loup-Garou.');
      return;
    }

    const werewolfSettings = room.settings?.werewolf || room.settings?.[room.gameId] || {};
    const gameState = createWerewolfGameState(room.players, werewolfSettings);
    syncRoom({
      ...room,
      status: 'in_game',
      gameState,
    });
  };

  const handleGameAction = (action) => {
    if (!room?.gameState) return;
    const nextGameState = applyWerewolfAction(room.gameState, action, playerId);
    if (nextGameState === room.gameState) return;

    syncRoom({
      ...room,
      gameState: nextGameState,
    });
  };

  const handleBackToLobby = () => {
    if (!room) return;
    syncRoom({
      ...room,
      status: 'lobby',
      gameState: null,
    });
  };

  if (!hasUsername || isEditingUsername) {
    return (
      <LoginScreen
        initialUsername={username}
        onContinue={handleLoginContinue}
      />
    );
  }

  if (!room) {
    return (
      <HubScreen
        username={username}
        onEditUsername={() => setIsEditingUsername(true)}
        onCreateRoom={handleCreateRoom}
        onJoinRoom={handleJoinRoom}
        errorMessage={hubError}
      />
    );
  }

  const currentUserIsHost = room.hostId === playerId;

  if (room.gameState) {
    return (
      <GameBoard
        gameState={room.gameState}
        currentPlayerId={playerId}
        isHost={currentUserIsHost}
        onAction={handleGameAction}
        onBackToLobby={handleBackToLobby}
      />
    );
  }

  return (
    <LobbyScreen
      room={room}
      currentPlayerId={playerId}
      isHost={currentUserIsHost}
      onLeaveRoom={handleLeaveRoom}
      onSelectGame={handleSelectGame}
      onUpdateSettings={handleUpdateSettings}
      onKickPlayer={handleKickPlayer}
      onSimulatePlayer={handleSimulatePlayer}
      onStartGame={handleStartGame}
    />
  );
}