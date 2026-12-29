import { useState } from 'react';
import { Copy, Check, Crown, Bot, UserMinus, UserPlus, Users } from 'lucide-react';
import Card from './Card';
import Button from './Button';
import Modal from './Modal';
import { copyRoomCode } from '../services/roomService';

export default function PlayersWidget({
  roomCode,
  players = [],
  currentPlayerId,
  isHost = false,
  onKickPlayer,
  onSimulatePlayer,
  className = '',
}) {
  const [copied, setCopied] = useState(false);
  const [playerToKick, setPlayerToKick] = useState(null);

  const handleCopy = async () => {
    const ok = await copyRoomCode(roomCode);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  const confirmKick = () => {
    if (!playerToKick || !onKickPlayer) return;
    onKickPlayer(playerToKick.id);
    setPlayerToKick(null);
  };

  return (
    <>
      <Card className={`space-y-5 ${className}`}>
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-indigo-400" />
            <h2 className="text-base font-bold text-white">
              Joueurs ({players.length})
            </h2>
          </div>

          {isHost && onSimulatePlayer && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={onSimulatePlayer}
            >
              <UserPlus className="h-3.5 w-3.5" />
              Simuler
            </Button>
          )}
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950 p-3 flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold">
              Code d&apos;invitation
            </p>
            <p className="font-mono text-xl font-bold tracking-[0.28em] text-indigo-300">
              {roomCode}
            </p>
          </div>
          <Button type="button" variant="secondary" size="sm" onClick={handleCopy}>
            {copied ? (
              <>
                <Check className="h-4 w-4 text-emerald-400" />
                Copié
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                Copier
              </>
            )}
          </Button>
        </div>

        <ul className="space-y-2">
          {players.map((player) => {
            const isSelf = player.id === currentPlayerId;
            const canKick = isHost && !isSelf && !player.isHost;

            return (
              <li
                key={player.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-800/80 bg-slate-950/70 px-3.5 py-2.5"
              >
                <div className="min-w-0 flex items-center gap-2.5">
                  <span
                    className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                      player.isHost ? 'bg-amber-400' : 'bg-emerald-400'
                    }`}
                  />
                  <span className="truncate text-sm font-medium text-slate-100">
                    {player.name}
                  </span>

                  {player.isHost && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/15 px-1.5 py-0.5 text-[11px] font-medium text-amber-300 border border-amber-500/30">
                      <Crown className="h-3 w-3" />
                      Hôte
                    </span>
                  )}

                  {player.isBot && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-slate-800 px-1.5 py-0.5 text-[11px] font-medium text-slate-400">
                      <Bot className="h-3 w-3" />
                      Bot
                    </span>
                  )}

                  {isSelf && (
                    <span className="rounded-md bg-indigo-500/15 px-1.5 py-0.5 text-[11px] font-medium text-indigo-300">
                      Toi
                    </span>
                  )}
                </div>

                {canKick && (
                  <Button
                    type="button"
                    variant="danger"
                    size="sm"
                    onClick={() => setPlayerToKick(player)}
                    title={`Expulser ${player.name}`}
                  >
                    <UserMinus className="h-3.5 w-3.5" />
                    Expulser
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      </Card>

      <Modal
        isOpen={Boolean(playerToKick)}
        onClose={() => setPlayerToKick(null)}
        title="Expulser un joueur"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-300">
            Veux-tu vraiment expulser{' '}
            <span className="font-semibold text-white">{playerToKick?.name}</span>{' '}
            du salon ? Il ne pourra pas revenir avec ce code.
          </p>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setPlayerToKick(null)}
            >
              Annuler
            </Button>
            <Button type="button" variant="danger" onClick={confirmKick}>
              Confirmer l&apos;expulsion
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}