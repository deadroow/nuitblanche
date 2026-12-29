export const GAMES_REGISTRY = [
  {
    id: 'loup-garou',
    name: 'Loup-Garou',
    tagline: 'Déduction, bluff et survie au village',
    minPlayers: 4,
    maxPlayers: 16,
    duration: '15–30 min',
    available: true,
    accent: 'indigo',
  },
  {
    id: 'undercover',
    name: 'Undercover',
    tagline: 'Trouve l’intrus qui n’a pas le même mot',
    minPlayers: 3,
    maxPlayers: 12,
    duration: '10–20 min',
    available: false,
    accent: 'emerald',
  },
];

export function getGameById(gameId) {
  return GAMES_REGISTRY.find((game) => game.id === gameId) || GAMES_REGISTRY[0];
}