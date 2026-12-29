import { getRoleById } from './roles.js';
import {
  DEFAULT_WEREWOLF_SETTINGS,
  assignRolesToPlayers,
  checkWerewolfWinner,
} from './config.js';

export const WEREWOLF_PHASES = {
  ROLE_REVEAL: 'ROLE_REVEAL',
  NIGHT_WOLVES: 'NIGHT_WOLVES',
  NIGHT_SEER: 'NIGHT_SEER',
  NIGHT_WITCH: 'NIGHT_WITCH',
  DAY_DISCUSSION: 'DAY_DISCUSSION',
  DAY_VOTE: 'DAY_VOTE',
  GAME_OVER: 'GAME_OVER',
};

function createLog(message, type = 'info') {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toISOString(),
    type,
    message,
  };
}

function cloneState(state) {
  return {
    ...state,
    settings: { ...state.settings },
    players: state.players.map((p) => ({ ...p })),
    assignments: { ...state.assignments },
    witchPotions: { ...state.witchPotions },
    nightActions: {
      wolfVotes: { ...(state.nightActions?.wolfVotes || {}) },
      wolfTargetId: state.nightActions?.wolfTargetId || null,
      seerTargetId: state.nightActions?.seerTargetId || null,
      seerResult: state.nightActions?.seerResult || null,
      witchSaveTargetId: state.nightActions?.witchSaveTargetId || null,
      witchKillTargetId: state.nightActions?.witchKillTargetId || null,
    },
    dayVotes: { ...(state.dayVotes || {}) },
    lastNightDeaths: [...(state.lastNightDeaths || [])],
    lastEliminatedId: state.lastEliminatedId || null,
    winner: state.winner ? { ...state.winner } : null,
    logs: [...(state.logs || [])],
  };
}

function getAlivePlayers(state) {
  return state.players.filter((p) => p.isAlive !== false);
}

function getMostVotedTargetId(votesMap = {}) {
  const counts = {};
  Object.values(votesMap).forEach((targetId) => {
    if (!targetId) return;
    counts[targetId] = (counts[targetId] || 0) + 1;
  });

  let bestId = null;
  let bestCount = 0;
  let tie = false;

  Object.entries(counts).forEach(([targetId, count]) => {
    if (count > bestCount) {
      bestId = targetId;
      bestCount = count;
      tie = false;
    } else if (count === bestCount && bestCount > 0) {
      tie = true;
    }
  });

  return tie ? null : bestId;
}

function finalizeIfWinner(state) {
  const win = checkWerewolfWinner(state.players, state.assignments);
  if (!win) return false;

  state.winner = win;
  state.phase = WEREWOLF_PHASES.GAME_OVER;
  state.logs.push(createLog(win.label, 'victory'));
  return true;
}

/**
 * Initialise une nouvelle partie de Loup-Garou.
 */
export function createWerewolfGameState(players = [], settings = {}) {
  const mergedSettings = { ...DEFAULT_WEREWOLF_SETTINGS, ...settings };
  const normalizedPlayers = players.map((p) => ({
    ...p,
    isAlive: true,
  }));
  const assignments = assignRolesToPlayers(normalizedPlayers, mergedSettings);

  return {
    gameId: 'werewolf',
    round: 1,
    phase: WEREWOLF_PHASES.ROLE_REVEAL,
    settings: mergedSettings,
    players: normalizedPlayers,
    assignments,
    witchPotions: {
      life: true,
      death: true,
    },
    nightActions: {
      wolfVotes: {},
      wolfTargetId: null,
      seerTargetId: null,
      seerResult: null,
      witchSaveTargetId: null,
      witchKillTargetId: null,
    },
    dayVotes: {},
    lastNightDeaths: [],
    lastEliminatedId: null,
    winner: null,
    logs: [
      createLog(
        `Partie initialisée avec ${normalizedPlayers.length} joueurs. Révélation des rôles en cours.`,
        'system'
      ),
    ],
  };
}

/**
 * Passe de la révélation des rôles à la première nuit.
 */
export function startFirstNight(state) {
  const next = cloneState(state);
  next.phase = WEREWOLF_PHASES.NIGHT_WOLVES;
  next.nightActions = {
    wolfVotes: {},
    wolfTargetId: null,
    seerTargetId: null,
    seerResult: null,
    witchSaveTargetId: null,
    witchKillTargetId: null,
  };
  next.logs.push(createLog(`Nuit ${next.round} : les Loups-Garous se réveillent.`, 'night'));
  return next;
}

/**
 * Enregistre le vote nocturne d'un Loup-Garou.
 */
export function submitWolfVote(state, wolfPlayerId, targetPlayerId) {
  const next = cloneState(state);
  if (next.phase !== WEREWOLF_PHASES.NIGHT_WOLVES) return next;

  const voterRole = next.assignments[wolfPlayerId];
  const voterAlive = next.players.some((p) => p.id === wolfPlayerId && p.isAlive);
  if (voterRole !== 'WEREWOLF' || !voterAlive) return next;

  next.nightActions.wolfVotes[wolfPlayerId] = targetPlayerId;
  next.nightActions.wolfTargetId = getMostVotedTargetId(next.nightActions.wolfVotes);
  return next;
}

/**
 * Valide la phase des Loups et passe à la Voyante (ou directement à la Sorcière / au Jour).
 */
export function advanceFromWolves(state) {
  const next = cloneState(state);
  if (next.phase !== WEREWOLF_PHASES.NIGHT_WOLVES) return next;

  if (!next.nightActions.wolfTargetId) {
    next.nightActions.wolfTargetId = getMostVotedTargetId(next.nightActions.wolfVotes);
  }

  const alivePlayers = getAlivePlayers(next);
  const hasAliveSeer =
    next.settings.enableSeer &&
    alivePlayers.some((p) => next.assignments[p.id] === 'SEER');

  if (hasAliveSeer) {
    next.phase = WEREWOLF_PHASES.NIGHT_SEER;
    next.logs.push(createLog('La Voyante ouvre les yeux...', 'night'));
    return next;
  }

  return advanceFromSeer(next);
}

/**
 * Enregistre l'observation de la Voyante pour la nuit courante.
 */
export function submitSeerInspect(state, seerPlayerId, targetPlayerId) {
  const next = cloneState(state);
  if (next.phase !== WEREWOLF_PHASES.NIGHT_SEER) return next;
  if (next.assignments[seerPlayerId] !== 'SEER') return next;

  const target = next.players.find((p) => p.id === targetPlayerId);
  if (!target) return next;

  const role = getRoleById(next.assignments[targetPlayerId]);
  next.nightActions.seerTargetId = targetPlayerId;
  next.nightActions.seerResult = {
    targetId: targetPlayerId,
    targetName: target.name,
    roleId: role.id,
    roleName: role.name,
    team: role.team,
  };
  return next;
}

/**
 * Valide la phase Voyante et passe à la Sorcière (ou résout la nuit).
 */
export function advanceFromSeer(state) {
  const next = state.phase === WEREWOLF_PHASES.NIGHT_SEER ? cloneState(state) : state;

  const alivePlayers = getAlivePlayers(next);
  const hasAliveWitch =
    next.settings.enableWitch &&
    alivePlayers.some((p) => next.assignments[p.id] === 'WITCH') &&
    (next.witchPotions.life || next.witchPotions.death);

  if (hasAliveWitch) {
    next.phase = WEREWOLF_PHASES.NIGHT_WITCH;
    next.logs.push(createLog('La Sorcière prépare ses potions...', 'night'));
    return next;
  }

  return resolveNightPhase(next);
}

/**
 * Enregistre les choix de potion de la Sorcière pour cette nuit.
 */
export function submitWitchActions(state, { saveTarget = false, killTargetId = null } = {}) {
  const next = cloneState(state);
  if (next.phase !== WEREWOLF_PHASES.NIGHT_WITCH) return next;

  if (saveTarget && next.witchPotions.life && next.nightActions.wolfTargetId) {
    next.nightActions.witchSaveTargetId = next.nightActions.wolfTargetId;
    next.witchPotions.life = false;
  }

  if (killTargetId && next.witchPotions.death) {
    next.nightActions.witchKillTargetId = killTargetId;
    next.witchPotions.death = false;
  }

  return next;
}

/**
 * Résout les morts de la nuit, vérifie la victoire et bascule en journée.
 */
export function resolveNightPhase(state) {
  const next = cloneState(state);
  const deaths = [];

  const wolfTargetId = next.nightActions.wolfTargetId;
  const savedId = next.nightActions.witchSaveTargetId;
  const witchKillId = next.nightActions.witchKillTargetId;

  if (wolfTargetId && wolfTargetId !== savedId) {
    deaths.push(wolfTargetId);
  }
  if (witchKillId && !deaths.includes(witchKillId)) {
    deaths.push(witchKillId);
  }

  next.players = next.players.map((player) =>
    deaths.includes(player.id) ? { ...player, isAlive: false } : player
  );
  next.lastNightDeaths = deaths;

  if (deaths.length === 0) {
    next.logs.push(createLog(`Aube du jour ${next.round} : personne n'a péri cette nuit.`, 'day'));
  } else {
    const names = deaths
      .map((id) => next.players.find((p) => p.id === id)?.name || 'Un joueur')
      .join(', ');
    next.logs.push(createLog(`Aube du jour ${next.round} : ${names} a/ont été éliminé(s).`, 'death'));
  }

  if (finalizeIfWinner(next)) {
    return next;
  }

  next.phase = WEREWOLF_PHASES.DAY_DISCUSSION;
  next.dayVotes = {};
  next.lastEliminatedId = null;
  return next;
}

/**
 * Passe de la discussion du jour à la phase de vote.
 */
export function startDayVote(state) {
  const next = cloneState(state);
  if (next.phase !== WEREWOLF_PHASES.DAY_DISCUSSION) return next;

  next.phase = WEREWOLF_PHASES.DAY_VOTE;
  next.dayVotes = {};
  next.logs.push(createLog(`Le village vote pour éliminer un suspect (Jour ${next.round}).`, 'day'));
  return next;
}

/**
 * Enregistre le vote d'un joueur vivant pendant la journée.
 */
export function castDayVote(state, voterId, targetId) {
  const next = cloneState(state);
  if (next.phase !== WEREWOLF_PHASES.DAY_VOTE) return next;

  const voterAlive = next.players.some((p) => p.id === voterId && p.isAlive);
  const targetAlive = next.players.some((p) => p.id === targetId && p.isAlive);
  if (!voterAlive || !targetAlive) return next;

  next.dayVotes[voterId] = targetId;
  return next;
}

/**
 * Résout le vote du jour, vérifie la victoire, ou lance la nuit suivante.
 */
export function resolveDayVote(state) {
  const next = cloneState(state);
  if (next.phase !== WEREWOLF_PHASES.DAY_VOTE) return next;

  const eliminatedId = getMostVotedTargetId(next.dayVotes);
  next.lastEliminatedId = eliminatedId;

  if (!eliminatedId) {
    next.logs.push(createLog('Égalité ou absence de vote : personne n’est éliminé aujourd’hui.', 'day'));
  } else {
    const target = next.players.find((p) => p.id === eliminatedId);
    next.players = next.players.map((player) =>
      player.id === eliminatedId ? { ...player, isAlive: false } : player
    );
    const role = getRoleById(next.assignments[eliminatedId]);
    next.logs.push(
      createLog(
        `Le village a éliminé ${target?.name || 'un joueur'} (${role.name}).`,
        'death'
      )
    );
  }

  if (finalizeIfWinner(next)) {
    return next;
  }

  next.round += 1;
  next.phase = WEREWOLF_PHASES.NIGHT_WOLVES;
  next.nightActions = {
    wolfVotes: {},
    wolfTargetId: null,
    seerTargetId: null,
    seerResult: null,
    witchSaveTargetId: null,
    witchKillTargetId: null,
  };
  next.logs.push(createLog(`Nuit ${next.round} : les Loups-Garous se réveillent.`, 'night'));
  return next;
}