import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

const hasSupabaseConfig = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

export const supabase = hasSupabaseConfig
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      realtime: { params: { eventsPerSecond: 10 } },
    })
  : null;

export function isRealtimeEnabled() {
  return hasSupabaseConfig;
}

/**
 * Abonne un client au canal temps réel d'une salle.
 * Retourne une fonction cleanup pour se désabonner proprement.
 */
export function subscribeToRoom(roomCode, { onRoomSync, onPlayerKicked }) {
  const normalizedCode = String(roomCode || '').trim().toUpperCase();
  if (!normalizedCode) return () => {};

  const channelName = `nuitblanche:room:${normalizedCode}`;

  // Mode local (fallback sans clés Supabase) : sync entre onglets du même navigateur
  if (!supabase) {
    if (typeof BroadcastChannel === 'undefined') {
      return () => {};
    }

    const bc = new BroadcastChannel(channelName);
    const handleMessage = (event) => {
      const payload = event.data;
      if (!payload || typeof payload !== 'object') return;

      if (payload.type === 'ROOM_SYNC' && payload.room) {
        onRoomSync?.(payload.room);
      } else if (payload.type === 'PLAYER_KICKED') {
        onPlayerKicked?.(payload);
      }
    };

    bc.addEventListener('message', handleMessage);
    return () => {
      bc.removeEventListener('message', handleMessage);
      bc.close();
    };
  }

  // Mode Supabase Realtime (Broadcast)
  const channel = supabase
    .channel(channelName, { config: { broadcast: { ack: false } } })
    .on('broadcast', { event: 'ROOM_SYNC' }, ({ payload }) => {
      if (payload?.room) {
        onRoomSync?.(payload.room);
      }
    })
    .on('broadcast', { event: 'PLAYER_KICKED' }, ({ payload }) => {
      if (payload) {
        onPlayerKicked?.(payload);
      }
    })
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}

/**
 * Diffuse l'état complet d'une salle aux autres joueurs connectés.
 */
export async function broadcastRoomState(room) {
  if (!room?.code) return;
  const channelName = `nuitblanche:room:${room.code.toUpperCase()}`;

  if (!supabase) {
    if (typeof BroadcastChannel !== 'undefined') {
      const bc = new BroadcastChannel(channelName);
      bc.postMessage({ type: 'ROOM_SYNC', room });
      bc.close();
    }
    return;
  }

  const channel = supabase.channel(channelName);
  await channel.subscribe((status) => {
    if (status === 'SUBSCRIBED') {
      channel.send({
        type: 'broadcast',
        event: 'ROOM_SYNC',
        payload: { room },
      });
      window.setTimeout(() => {
        supabase.removeChannel(channel);
      }, 300);
    }
  });
}

/**
 * Notifie l'expulsion d'un joueur précis.
 */
export async function broadcastKick(roomCode, targetPlayerId, room) {
  if (!roomCode || !targetPlayerId) return;
  const channelName = `nuitblanche:room:${roomCode.toUpperCase()}`;

  if (!supabase) {
    if (typeof BroadcastChannel !== 'undefined') {
      const bc = new BroadcastChannel(channelName);
      bc.postMessage({ type: 'PLAYER_KICKED', targetPlayerId, room });
      bc.close();
    }
    return;
  }

  const channel = supabase.channel(channelName);
  await channel.subscribe((status) => {
    if (status === 'SUBSCRIBED') {
      channel.send({
        type: 'broadcast',
        event: 'PLAYER_KICKED',
        payload: { targetPlayerId, room },
      });
      window.setTimeout(() => {
        supabase.removeChannel(channel);
      }, 300);
    }
  });
}
export async function saveRoomRemote(room) {
  if (!supabase || !room?.code) return;
  const code = String(room.code).trim().toUpperCase();
  await supabase
    .from('rooms')
    .upsert({ code, data: room, updated_at: new Date().toISOString() }, { onConflict: 'code' });
}

export async function fetchRoomRemote(roomCode) {
  if (!supabase || !roomCode) return null;
  const code = String(roomCode).trim().toUpperCase();
  const { data, error } = await supabase
    .from('rooms')
    .select('data')
    .eq('code', code)
    .maybeSingle();

  if (error || !data?.data) return null;
  return data.data;
}