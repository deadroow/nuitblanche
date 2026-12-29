import { useState } from 'react';
import { Moon, ArrowRight } from 'lucide-react';
import Card from '../components/Card';
import Button from '../components/Button';

export default function LoginScreen({ initialUsername = '', onContinue }) {
  const [pseudo, setPseudo] = useState(initialUsername);
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleaned = pseudo.trim();

    if (cleaned.length < 2) {
      setError('Ton pseudo doit contenir au moins 2 caractères.');
      return;
    }

    setError('');
    onContinue(cleaned);
  };

  return (
    <main className="min-h-screen flex items-center justify-center p-4 bg-slate-950 text-slate-100">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-600/20 border border-indigo-500/30 text-indigo-400">
            <Moon className="h-6 w-6" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-white">
            NuitBlanche
          </h1>
          <p className="text-sm text-slate-400">
            Jeux de soirée multijoueurs en ligne
          </p>
        </div>

        <Card>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="pseudo"
                className="block text-sm font-medium text-slate-300"
              >
                Choisis ton pseudo <span className="text-rose-400">*</span>
              </label>
              <input
                id="pseudo"
                type="text"
                autoFocus
                maxLength={24}
                value={pseudo}
                onChange={(e) => {
                  setPseudo(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Ex: LoupAlpha"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition"
              />
              {error ? (
                <p className="text-xs text-rose-400">{error}</p>
              ) : (
                <p className="text-xs text-slate-500">
                  Visible par les autres joueurs dans la partie (2 à 24 caractères).
                </p>
              )}
            </div>

            <Button type="submit" size="lg" className="w-full">
              Continuer
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>
        </Card>
      </div>
    </main>
  );
}