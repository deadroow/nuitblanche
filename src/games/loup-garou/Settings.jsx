import { DEFAULT_WEREWOLF_SETTINGS, getRecommendedWolfCount } from './config.js';

export default function Settings({
  settings = DEFAULT_WEREWOLF_SETTINGS,
  playerCount = 4,
  isHost = false,
  onChange,
}) {
  const cfg = { ...DEFAULT_WEREWOLF_SETTINGS, ...settings };
  const recommendedWolves = getRecommendedWolfCount(playerCount, cfg.wolfCountOverride);

  const updateField = (patch) => {
    if (!isHost || !onChange) return;
    onChange({ ...cfg, ...patch });
  };

  return (
    <div className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/70 p-4 text-slate-100">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-amber-300">
          Paramètres — Loup-Garou
        </h3>
        <span className="text-xs text-slate-400">
          {recommendedWolves} loup{recommendedWolves > 1 ? 's' : ''} estimé{recommendedWolves > 1 ? 's' : ''}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-xs text-slate-300">
          Durée nuit (secondes)
          <input
            type="number"
            min={15}
            max={180}
            step={5}
            disabled={!isHost}
            value={cfg.nightDurationSec}
            onChange={(e) => updateField({ nightDurationSec: Number(e.target.value) || 45 })}
            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white disabled:opacity-60"
          />
        </label>

        <label className="flex flex-col gap-1 text-xs text-slate-300">
          Durée jour (secondes)
          <input
            type="number"
            min={20}
            max={300}
            step={10}
            disabled={!isHost}
            value={cfg.dayDurationSec}
            onChange={(e) => updateField({ dayDurationSec: Number(e.target.value) || 90 })}
            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white disabled:opacity-60"
          />
        </label>
      </div>

      <div className="space-y-2 pt-1 text-sm">
        <label className="flex items-center justify-between gap-3">
          <span>Voyante</span>
          <input
            type="checkbox"
            disabled={!isHost}
            checked={Boolean(cfg.enableSeer)}
            onChange={(e) => updateField({ enableSeer: e.target.checked })}
          />
        </label>

        <label className="flex items-center justify-between gap-3">
          <span>Sorcière</span>
          <input
            type="checkbox"
            disabled={!isHost}
            checked={Boolean(cfg.enableWitch)}
            onChange={(e) => updateField({ enableWitch: e.target.checked })}
          />
        </label>

        <label className="flex items-center justify-between gap-3">
          <span>Chasseur</span>
          <input
            type="checkbox"
            disabled={!isHost}
            checked={Boolean(cfg.enableHunter)}
            onChange={(e) => updateField({ enableHunter: e.target.checked })}
          />
        </label>
      </div>

      {!isHost && (
        <p className="text-xs text-slate-400">
          Seul l’hôte du salon peut modifier ces paramètres.
        </p>
      )}
    </div>
  );
}