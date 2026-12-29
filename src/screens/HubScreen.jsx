import { useState } from 'react';
import { Plus, LogIn, UserPen, Sparkles, Users } from 'lucide-react';
import Card from '../components/Card';
import Button from '../components/Button';

function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 5; i += 1) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export default function HubScreen({
  username,
  onEditUsername,
  onCreateRoom,
  onJoinRoom,
  isLoading = false,
  errorMessage = '',
}) {
  const [joinCode, setJoinCode] = useState('');
  const [localError, setLocalError] = useState('');

  const handleCreate = () => {
    setLocalError('');
    const code = generateRoomCode();
    onCreateRoom(code);
  };

  const handleJoin = (e) => {
    e.preventDefault();
    const cleaned = joinCode.trim().toUpperCase();

    if (cleaned.length !== 5) {
      setLocalError('Le code de la salle doit contenir exactement 5 caractères.');
      return;
    }

    setLocalError('');
    onJoinRoom(cleaned);
  };

  const displayError = localError || errorMessage;

  return (
    <main className="min-h-screen flex items-center justify-center p-4 bg-slate-950 text-slate-100">
      <div className="w-full max-w-2xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/70 px-5 py-4">
          <div>
            <p className="text-xs uppercase tracking-wider text-indigo-400 font-semibold">
              NuitBlanche — Hub
            </p>
            <h1 className="text-xl font-bold text-white">
              Salut, <span className="text-indigo-300">{username}</span>
            </h1>
          </div>

          <Button variant="secondary" size="sm" onClick={onEditUsername}>
            <UserPen className="h-4 w-4" />
            Changer de pseudo
          </Button>
        </header>

        <div className="grid gap-4 md:grid-cols-2">
          <Card className="flex flex-col justify-between space-y-5">
            <div className="space-y-2">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600/20 border border-indigo-500/30 text-indigo-400">
                <Sparkles className="h-5 w-5" />
              </div>
              <h2 className="text-lg font-bold text-white">Créer une partie</h2>
              <p className="text-sm text-slate-400">
                Génère un code à 5 caractères, deviens l&apos;hôte du salon et choisis le jeu.
              </p>
            </div>

            <Button
              size="lg"
              className="w-full"
              onClick={handleCreate}
              disabled={isLoading}
            >
              <Plus className="h-4 w-4" />
              Créer un salon
            </Button>
          </Card>

          <Card className="flex flex-col justify-between space-y-5">
            <form onSubmit={handleJoin} className="space-y-4">
              <div className="space-y-2">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600/20 border border-emerald-500/30 text-emerald-400">
                  <Users className="h-5 w-5" />
                </div>
                <h2 className="text-lg font-bold text-white">Rejoindre une partie</h2>
                <p className="text-sm text-slate-400">
                  Entre le code partagé par l&apos;hôte pour entrer directement dans le lobby.
                </p>
              </div>

              <div>
                <label htmlFor="room-code" className="sr-only">
                  Code de la salle
                </label>
                <input
                  id="room-code"
                  type="text"
                  maxLength={5}
                  value={joinCode}
                  onChange={(e) => {
                    setJoinCode(e.target.value.toUpperCase());
                    if (localError) setLocalError('');
                  }}
                  placeholder="EX: A7K9P"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 text-center font-mono text-lg tracking-[0.3em] text-white uppercase placeholder-slate-600 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition"
                />
              </div>

              <Button
                type="submit"
                variant="secondary"
                size="lg"
                className="w-full"
                disabled={isLoading}
              >
                <LogIn className="h-4 w-4" />
                Rejoindre
              </Button>
            </form>
          </Card>
        </div>

        {displayError && (
          <p className="rounded-xl border border-rose-500/30 bg-rose-950/40 px-4 py-3 text-sm text-rose-300">
            {displayError}
          </p>
        )}
      </div>
    </main>
  );
}