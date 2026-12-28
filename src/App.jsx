import { useState } from 'react';

export default function App() {
  const [username, setUsername] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!username.trim()) return;
    setSubmitted(true);
  };

  return (
    <main className="min-h-screen flex items-center justify-center p-4 bg-slate-950 text-slate-100">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-xl">
        <h1 className="text-2xl font-bold tracking-tight text-indigo-400">
          NuitBlanche
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Plateforme multi-jeux en ligne — en cours de construction.
        </p>

        {!submitted ? (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="pseudo" className="block text-sm font-medium text-slate-300">
                Ton pseudo
              </label>
              <input
                id="pseudo"
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Ex: LoupAlpha"
                className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-xl bg-indigo-600 py-2.5 font-semibold text-white hover:bg-indigo-500 transition"
            >
              Continuer
            </button>
          </form>
        ) : (
          <div className="mt-6 space-y-4">
            <p className="rounded-xl bg-slate-950 border border-slate-800 p-4 text-sm">
              Bienvenue <span className="font-semibold text-indigo-400">{username}</span> ! Le déploiement Vercel fonctionne.
            </p>
            <button
              onClick={() => setSubmitted(false)}
              className="w-full rounded-xl bg-slate-800 py-2 text-sm text-slate-200 hover:bg-slate-700 transition"
            >
              Changer de pseudo
            </button>
          </div>
        )}
      </div>
    </main>
  );
}