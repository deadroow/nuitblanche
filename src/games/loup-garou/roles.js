export const WEREWOLF_ROLES = {
  WEREWOLF: {
    id: 'WEREWOLF',
    name: 'Loup-Garou',
    team: 'wolves',
    teamLabel: 'Camp des Loups',
    nightOrder: 2,
    description: 'Chaque nuit, les loups se concertent pour dévorer un villageois.',
  },
  SEER: {
    id: 'SEER',
    name: 'Voyante',
    team: 'village',
    teamLabel: 'Camp du Village',
    nightOrder: 1,
    description: 'Chaque nuit, elle découvre le rôle exact d’un joueur de son choix.',
  },
  WITCH: {
    id: 'WITCH',
    name: 'Sorcière',
    team: 'village',
    teamLabel: 'Camp du Village',
    nightOrder: 3,
    description: 'Elle dispose d’une potion de vie (1 usage) et d’une potion de mort (1 usage).',
  },
  HUNTER: {
    id: 'HUNTER',
    name: 'Chasseur',
    team: 'village',
    teamLabel: 'Camp du Village',
    nightOrder: null,
    description: 'S’il est éliminé, il peut emporter un joueur de son choix dans sa chute.',
  },
  VILLAGER: {
    id: 'VILLAGER',
    name: 'Simple Villageois',
    team: 'village',
    teamLabel: 'Camp du Village',
    nightOrder: null,
    description: 'Aucun pouvoir nocturne ; son vote et sa déduction sont ses meilleures armes.',
  },
};

export const ROLE_LIST = Object.values(WEREWOLF_ROLES);

export function getRoleById(roleId) {
  return WEREWOLF_ROLES[roleId] || WEREWOLF_ROLES.VILLAGER;
}