import { ArrowLeft, Play, Lock, Settings2, Clock, Users } from 'lucide-react';
import Card from '../components/Card';
import Button from '../components/Button';
import PlayersWidget from '../components/PlayersWidget';
import { GAMES_REGISTRY, getGameById } from '../games/registry';

export default function LobbyScreen({
  room,
  currentPlayerId,
  isHost,
  onLeaveRoom,
  onSelectGame,
  onUpdateSettings,
  onKickPlayer,
  onSimulatePlayer,
  onStartGame,
}) {
  const selectedGame = getGameById(room.gameId);
  const currentSettings = room.settingsByGame?.[selectedGame.id] || {};
  const canStart =
    selectedGame.available && room.players.length >= selectedGame.minPlayers;

  const handleToggle = (key) => {
    if (!isHost || !onUpdateSettings) return;
    onUpdateSettings(selectedGame.id, { [key]: !currentSettings[key] });
  };

  const handleNumberChange = (key, value) => {
    if (!isHost || !onUpdateSettings) return;
    onUpdateSettings(selectedGame.id, { [key]: Number(value) });
  };

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 p-4 md:p-6">
      <div className="mx-auto max-w-6xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/80 px-5 py-4">
          <div className="flex items-center gap-3">
            <Button variant="secondary" size="sm" onClick={onLeaveRoom}>
              <ArrowLeft className="h-4 w-4" />
              Quitter
            </Button>
            <div>
              <p className="text-xs uppercase tracking-wider text-indigo-400 font-semibold">
                Salon #{room.code}
              </p>
              <h1 className="text-lg font-bold text-white">
                {selectedGame.name} — Lobby
              </h1>
            </div>
          </div>

          {isHost ? (
            <Button
              size="md"
              onClick={onStartGame}
              disabled={!canStart}
              title={
                canStart
                  ? 'Lancer la partie'
                  : `Il faut au moins ${selectedGame.minPlayers} joueurs`
              }
            >
              <Play className="h-4 w-4" />
              Lancer la partie
            </Button>
          ) : (
            <span className="rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2 text-xs font-medium text-slate-400">
              En attente de l&apos;hôte pour lancer…
            </span>
          )}
        </header>

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <section className="space-y-3">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400">
                Choisir un jeu
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                {GAMES_REGISTRY.map((game) => {
                  const isSelected = game.id === selectedGame.id;
                  return (
                    <button
                      key={game.id}
                      type="button"
                      disabled={!game.available || !isHost}
                      onClick={() => onSelectGame?.(game.id)}
                      className={`text-left rounded-2xl border p-5 transition ${
                        isSelected
                          ? 'border-indigo-500 bg-indigo-950/30 shadow-lg shadow-indigo-950/40'
                          : 'border-slate-800 bg-slate-900/80 hover:border-slate-700'
                      } ${!game.available || !isHost ? 'cursor-default opacity-75' : 'cursor-pointer'}`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="text-base font-bold text-white">{game.name}</h3>
                        {!game.available && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-slate-800 px-2 py-0.5 text-[11px] font-medium text-slate-400">
                            <Lock className="h-3 w-3" />
                            Bientôt
                          </span>
                        )}
                      </div>
                      <p className="mt-1.5 text-sm text-slate-400">{game.tagline}</p>
                      <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <Users className="h-3.5 w-3.5" />
                          {game.minPlayers}–{game.maxPlayers} joueurs
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" />
                          {game.duration}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            <Card className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Settings2 className="h-5 w-5 text-indigo-400" />
                  <h2 className="text-base font-bold text-white">
                    Paramètres — {selectedGame.name}
                  </h2>
                </div>
                {!isHost && (
                  <span className="text-xs text-slate-500">Lecture seule</span>
                )}
              </div>

              {selectedGame.id === 'loup-garou' && (
                <div className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block space-y-1.5">
                      <span className="text-xs font-medium text-slate-300">
                        Durée de la nuit (secondes)
                      </span>
                      <select
                        disabled={!isHost}
                        value={currentSettings.nightDurationSec ?? 45}
                        onChange={(e) =>
                          handleNumberChange('nightDurationSec', e.target.value)
                        }
                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 disabled:opacity-60"
                      >
                        <option value={30}>30s (rapide)</option>
                        <option value={45}>45s (standard)</option>
                        <option value={60}>60s (confort)</option>
                      </select>
                    </label>

                    <label className="block space-y-1.5">
                      <span className="text-xs font-medium text-slate-300">
                        Durée du jour / débat (secondes)
                      </span>
                      <select
                        disabled={!isHost}
                        value={currentSettings.dayDurationSec ?? 90}
                        onChange={(e) =>
                          handleNumberChange('dayDurationSec', e.target.value)
                        }
                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 disabled:opacity-60"
                      >
                        <option value={60}>60s (rapide)</option>
                        <option value={90}>90s (standard)</option>
                        <option value={120}>120s (long)</option>
                      </select>
                    </label>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-1">
                    {[
                      { key: 'allowSeer', label: 'Voyante' },
                      { key: 'allowWitch', label: 'Sorcière' },
                      { key: 'allowHunter', label: 'Chasseur' },
                    ].map((role) => {
                      const active = Boolean(currentSettings[role.key]);
                      return (
                        <button
                          key={role.key}
                          type="button"
                          disabled={!isHost}
                          onClick={() => handleToggle(role.key)}
                          className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                            active
                              ? 'border-indigo-500/50 bg-indigo-500/20 text-indigo-200'
                              : 'border-slate-800 bg-slate-950 text-slate-500'
                          } disabled:cursor-default`}
                        >
                          {active ? '✓ ' : '+ '}
                          {role.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {!canStart && (
                <p className="rounded-xl border border-amber-500/20 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
                  Il faut au moins {selectedGame.minPlayers} joueurs pour lancer{' '}
                  {selectedGame.name}. Utilise le bouton <strong>Simuler</strong>{' '}
                  à droite pour tester rapidement !
                </p>
              )}
            </Card>
          </div>

          <aside className="lg:col-span-1">
            <PlayersWidget
              roomCode={room.code}
              players={room.players}
              currentPlayerId={currentPlayerId}
              isHost={isHost}
              onKickPlayer={onKickPlayer}
              onSimulatePlayer={onSimulatePlayer}
            />
          </aside>
        </div>
      </div>
    </main>
  );
}