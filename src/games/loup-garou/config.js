import { WEREWOLF_ROLES } from './roles.js';

export const DEFAULT_WEREWOLF_SETTINGS = {
  nightDurationSec: 45,
  dayDurationSec: 90,
  enableSeer: true,
  enableWitch: true,
  enableHunter: false,
  wolfCountOverride: null, // null = calcul automatique selon le nombre de joueurs
};

/**
 * Calcule le nombre recommandé de loups selon l'effectif.
 */
export function getRecommendedWolfCount(playerCount, override = null) {
  if (typeof override === 'number' && override >= 1) {
    return Math.min(override, Math.max(1, Math.floor((playerCount - 1) / 2)));
  }
  if (playerCount <= 6) return 1;
  if (playerCount <= 10) return 2;
  return 3;
}

/**
 * Construit le paquet de rôles à distribuer pour N joueurs.
 */
export function buildRoleDeck(playerCount, settings = DEFAULT_WEREWOLF_SETTINGS) {
  const safeCount = Math.max(3, Number(playerCount) || 3);
  const cfg = { ...DEFAULT_WEREWOLF_SETTINGS, ...settings };

  const deck = [];
  const wolfCount = getRecommendedWolfCount(safeCount, cfg.wolfCountOverride);

  for (let i = 0; i < wolfCount; i += 1) {
    deck.push('WEREWOLF');
  }

  if (cfg.enableSeer && deck.length < safeCount) deck.push('SEER');
  if (cfg.enableWitch && deck.length < safeCount) deck.push('WITCH');
  if (cfg.enableHunter && deck.length < safeCount) deck.push('HUNTER');

  while (deck.length < safeCount) {
    deck.push('VILLAGER');
  }

  return deck.slice(0, safeCount);
}

/**
 * Mélange Fisher-Yates et attribue un rôle à chaque joueur.
 * Retourne { [playerId]: roleId }.
 */
export function assignRolesToPlayers(players = [], settings = DEFAULT_WEREWOLF_SETTINGS) {
  const deck = buildRoleDeck(players.length, settings);

  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }

  const assignments = {};
  players.forEach((player, index) => {
    assignments[player.id] = deck[index] || 'VILLAGER';
  });

  return assignments;
}

/**
 * Évalue la condition de victoire à partir des joueurs vivants et de leurs rôles.
 * Retourne null si la partie continue, ou { winner, label }.
 */
export function checkWerewolfWinner(players = [], assignments = {}) {
  const alivePlayers = players.filter((p) => p.isAlive !== false);
  const aliveWolves = alivePlayers.filter(
    (p) => WEREWOLF_ROLES[assignments[p.id]]?.team === 'wolves'
  ).length;
  const aliveVillage = alivePlayers.length - aliveWolves;

  if (aliveWolves === 0) {
    return {
      winner: 'village',
      label: 'Le Village remporte la partie !',
    };
  }

  if (aliveWolves >= aliveVillage) {
    return {
      winner: 'wolves',
      label: 'Les Loups-Garous ont pris le contrôle du village !',
    };
  }

  return null;
}