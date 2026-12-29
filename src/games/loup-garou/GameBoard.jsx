import { useState } from 'react';
import { getRoleById } from './roles.js';
import { WEREWOLF_PHASES } from './engine.js';

const PHASE_LABELS = {
  [WEREWOLF_PHASES.ROLE_REVEAL]: 'Découverte des rôles',
  [WEREWOLF_PHASES.NIGHT_WOLVES]: 'Nuit — Vote des Loups',
  [WEREWOLF_PHASES.NIGHT_SEER]: 'Nuit — Voyante',
  [WEREWOLF_PHASES.NIGHT_WITCH]: 'Nuit — Sorcière',
  [WEREWOLF_PHASES.DAY_DISCUSSION]: 'Jour — Débat',
  [WEREWOLF_PHASES.DAY_VOTE]: 'Jour — Vote du village',
  [WEREWOLF_PHASES.GAME_OVER]: 'Fin de partie',
};

export default function GameBoard({
  gameState,
  currentPlayerId,
  isHost = false,
  onAction,
  onBackToLobby,
}) {
  const [selectedTargetId, setSelectedTargetId] = useState('');
  const [saveWithPotion, setSaveWithPotion] = useState(false);
  const [poisonTargetId, setPoisonTargetId] = useState('');

  if (!gameState) return null;

  const myRoleId = gameState.assignments?.[currentPlayerId] || 'VILLAGER';
  const myRole = getRoleById(myRoleId);
  const me = gameState.players.find((p) => p.id === currentPlayerId);
  const alivePlayers = gameState.players.filter((p) => p.isAlive !== false);
  const wolfVictim = gameState.players.find(
    (p) => p.id === gameState.nightActions?.wolfTargetId
  );

  const emit = (type, payload = {}) => {
    onAction?.({ type, payload });
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5 p-4 text-slate-100">
      {/* En-tête de phase */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900 p-4">
        <div>
          <p className="text-xs uppercase tracking-wider text-amber-300">
            Manche {gameState.round}
          </p>
          <h2 className="text-xl font-bold">
            {PHASE_LABELS[gameState.phase] || gameState.phase}
          </h2>
        </div>

        <div className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-right">
          <p className="text-[11px] text-slate-400">Ton rôle</p>
          <p className="text-sm font-semibold text-amber-200">{myRole.name}</p>
        </div>
      </div>

      {/* Carte rôle personnelle */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 text-sm">
        <p className="font-medium text-slate-200">
          {myRole.teamLabel} —{' '}
          <span className={me?.isAlive === false ? 'text-rose-400' : 'text-emerald-400'}>
            {me?.isAlive === false ? 'Éliminé' : 'En vie'}
          </span>
        </p>
        <p className="mt-1 text-slate-400">{myRole.description}</p>
      </div>

      {/* Liste des joueurs */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {gameState.players.map((player) => {
          const isAlive = player.isAlive !== false;
          const isSelected = selectedTargetId === player.id;
          return (
            <button
              key={player.id}
              type="button"
              disabled={!isAlive}
              onClick={() => setSelectedTargetId(player.id)}
              className={`rounded-lg border p-3 text-left text-sm transition ${
                isSelected
                  ? 'border-amber-400 bg-amber-500/15'
                  : 'border-slate-800 bg-slate-900'
              } ${!isAlive ? 'opacity-45 line-through' : ''}`}
            >
              <div className="font-medium">{player.name}</div>
              <div className="text-xs text-slate-400">
                {player.id === currentPlayerId ? 'Toi' : isAlive ? 'Vivant' : 'Mort'}
              </div>
            </button>
          );
        })}
      </div>

      {/* Actions contextuelles selon la phase */}
      {gameState.phase === WEREWOLF_PHASES.NIGHT_WOLVES && myRoleId === 'WEREWOLF' && me?.isAlive && (
        <div className="flex items-center justify-between rounded-xl border border-rose-900/60 bg-rose-950/30 p-4">
          <span className="text-sm">Voter pour dévorer la cible sélectionnée</span>
          <button
            type="button"
            disabled={!selectedTargetId}
            onClick={() => emit('WOLF_VOTE', { targetId: selectedTargetId })}
            className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold disabled:opacity-40"
          >
            Voter
          </button>
        </div>
      )}

      {gameState.phase === WEREWOLF_PHASES.NIGHT_SEER && myRoleId === 'SEER' && me?.isAlive && (
        <div className="space-y-3 rounded-xl border border-indigo-900/60 bg-indigo-950/30 p-4">
          <div className="flex items-center justify-between">
            <span className="text-sm">Observer le rôle d’un joueur</span>
            <button
              type="button"
              disabled={!selectedTargetId}
              onClick={() => emit('SEER_INSPECT', { targetId: selectedTargetId })}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold disabled:opacity-40"
            >
              Sonder
            </button>
          </div>
          {gameState.nightActions?.seerResult && (
            <p className="text-sm text-indigo-200">
              Résultat : <strong>{gameState.nightActions.seerResult.targetName}</strong> est{' '}
              <strong>{gameState.nightActions.seerResult.roleName}</strong>.
            </p>
          )}
        </div>
      )}

      {gameState.phase === WEREWOLF_PHASES.NIGHT_WITCH && myRoleId === 'WITCH' && me?.isAlive && (
        <div className="space-y-3 rounded-xl border border-purple-900/60 bg-purple-950/30 p-4 text-sm">
          <p>
            Victime des loups : <strong>{wolfVictim?.name || 'Aucune'}</strong>
          </p>
          {gameState.witchPotions?.life && wolfVictim && (
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={saveWithPotion}
                onChange={(e) => setSaveWithPotion(e.target.checked)}
              />
              Utiliser la potion de vie pour sauver {wolfVictim.name}
            </label>
          )}
          {gameState.witchPotions?.death && (
            <label className="flex flex-col gap-1">
              Potion de mort (optionnel)
              <select
                value={poisonTargetId}
                onChange={(e) => setPoisonTargetId(e.target.value)}
                className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2"
              >
                <option value="">Ne pas empoisonner</option>
                {alivePlayers.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <button
            type="button"
            onClick={() =>
              emit('WITCH_ACTION', {
                saveTarget: saveWithPotion,
                killTargetId: poisonTargetId || null,
              })
            }
            className="rounded-lg bg-purple-600 px-4 py-2 font-semibold"
          >
            Valider les potions
          </button>
        </div>
      )}

      {gameState.phase === WEREWOLF_PHASES.DAY_VOTE && me?.isAlive && (
        <div className="flex items-center justify-between rounded-xl border border-amber-900/60 bg-amber-950/30 p-4">
          <span className="text-sm">Voter pour éliminer un joueur</span>
          <button
            type="button"
            disabled={!selectedTargetId}
            onClick={() => emit('DAY_VOTE', { targetId: selectedTargetId })}
            className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-slate-950 disabled:opacity-40"
          >
            Voter
          </button>
        </div>
      )}

      {/* Contrôles de l'hôte */}
      {isHost && gameState.phase !== WEREWOLF_PHASES.GAME_OVER && (
        <div className="flex flex-wrap gap-2">
          {gameState.phase === WEREWOLF_PHASES.ROLE_REVEAL && (
            <button
              type="button"
              onClick={() => emit('START_FIRST_NIGHT')}
              className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold"
            >
              Lancer la première nuit
            </button>
          )}
          {gameState.phase === WEREWOLF_PHASES.NIGHT_WOLVES && (
            <button
              type="button"
              onClick={() => emit('ADVANCE_FROM_WOLVES')}
              className="rounded-lg bg-slate-700 px-4 py-2 text-sm font-semibold"
            >
              Passer la phase Loups
            </button>
          )}
          {gameState.phase === WEREWOLF_PHASES.NIGHT_SEER && (
            <button
              type="button"
              onClick={() => emit('ADVANCE_FROM_SEER')}
              className="rounded-lg bg-slate-700 px-4 py-2 text-sm font-semibold"
            >
              Passer la phase Voyante
            </button>
          )}
          {gameState.phase === WEREWOLF_PHASES.NIGHT_WITCH && (
            <button
              type="button"
              onClick={() => emit('RESOLVE_NIGHT')}
              className="rounded-lg bg-slate-700 px-4 py-2 text-sm font-semibold"
            >
              Résoudre la nuit
            </button>
          )}
          {gameState.phase === WEREWOLF_PHASES.DAY_DISCUSSION && (
            <button
              type="button"
              onClick={() => emit('START_DAY_VOTE')}
              className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-slate-950"
            >
              Ouvrir le vote du jour
            </button>
          )}
          {gameState.phase === WEREWOLF_PHASES.DAY_VOTE && (
            <button
              type="button"
              onClick={() => emit('RESOLVE_DAY_VOTE')}
              className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold"
            >
              Clôturer les votes
            </button>
          )}
        </div>
      )}

      {gameState.phase === WEREWOLF_PHASES.GAME_OVER && (
        <div className="space-y-3 rounded-xl border border-amber-500/50 bg-amber-500/10 p-4">
          <p className="text-lg font-bold text-amber-200">{gameState.winner?.label}</p>
          {onBackToLobby && (
            <button
              type="button"
              onClick={onBackToLobby}
              className="rounded-lg bg-slate-800 px-4 py-2 text-sm font-semibold"
            >
              Retour au salon
            </button>
          )}
        </div>
      )}

      {/* Journal */}
      <div className="space-y-1.5 rounded-xl border border-slate-800 bg-slate-950/70 p-4">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          Journal de partie
        </h3>
        <ul className="max-h-44 space-y-1 overflow-y-auto text-xs text-slate-300">
          {(gameState.logs || []).map((entry) => (
            <li key={entry.id}>• {entry.message}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}