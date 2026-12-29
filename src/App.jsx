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
} from './services/realtimeClient';
import LoginScreen from './screens/LoginScreen';
import HubScreen from './screens/HubScreen';
import LobbyScreen from './screens/LobbyScreen';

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

  // Recharge la salle si un roomCode est déjà en session après un rafraîchissement
  useEffect(() => {
    if (!roomCode) {
      setRoom(null);
      return;
    }
    const existing = getRoom(roomCode);
    if (!existing) {
      clearSessionRoom();
      setRoom(null);
      return;
    }
    setRoom(existing);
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
    broadcastRoomState(newRoom);
  };

  const handleJoinRoom = (code) => {
    setHubError('');
    const result = joinRoom({
      code,
      playerId,
      playerName: username,
    });

    if (!result.ok) {
      setHubError(result.error);
      return;
    }

    setRoom(result.room);
    enterRoom(result.room.code, result.room.hostId === playerId);
    broadcastRoomState(result.room);
  };

  const handleLeaveRoom = () => {
    if (room?.code) {
      const updated = leaveRoom({ code: room.code, playerId });
      if (updated) {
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
      setRoom(updated);
      broadcastRoomState(updated);
    }
  };

  const handleUpdateSettings = (gameId, partialSettings) => {
    if (!room?.code) return;
    const updated = updateGameSettings(room.code, playerId, gameId, partialSettings);
    if (updated) {
      setRoom(updated);
      broadcastRoomState(updated);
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
      broadcastKick(room.code, targetId, result.room);
    }
  };

  const handleSimulatePlayer = () => {
    if (!room?.code) return;
    const updated = addSimulatedPlayer(room.code);
    if (updated) {
      setRoom(updated);
      broadcastRoomState(updated);
    }
  };

  const handleStartGame = () => {
    if (!room) return;
    window.alert(
      `La partie "${room.gameId}" est prête avec ${room.players.length} joueurs ! Le plateau de jeu arrive en T11–T13.`
    );
  };

  // Écran 1 : Identification obligatoire
  if (!hasUsername || isEditingUsername) {
    return (
      <LoginScreen
        initialUsername={username}
        onContinue={handleLoginContinue}
      />
    );
  }

  // Écran 2 : Hub (Créer / Rejoindre)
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

  // Écran 3 : Lobby & Paramètres
  const currentUserIsHost = room.hostId === playerId;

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