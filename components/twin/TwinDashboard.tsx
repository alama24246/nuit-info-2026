"use client";

import { useEffect, useMemo, useReducer, useState } from "react";
import { DEVICE } from "@/lib/twin/config";
import { history, snapshot, toCSV } from "@/lib/twin/simulator";
import type { Anomaly, AnomalyKind, DeviceSnapshot, SensorConfig, Status } from "@/lib/twin/types";
import { LineChart } from "./LineChart";
import { DeviceIllustration } from "./DeviceIllustration";
import { Gauge } from "./Gauge";
import { useAlertSignals } from "./useAlertSignals";

const WINDOW = 72; // nb de points affichés (72 × 5 s = 6 min)

export const STATUS_UI: Record<Status, { label: string; dot: string; badge: string }> = {
  ok: { label: "Normal", dot: "bg-emerald-500", badge: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300" },
  warn: { label: "Alerte", dot: "bg-yellow-500", badge: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-300" },
  crit: { label: "Critique", dot: "bg-red-600", badge: "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300" },
  offline: { label: "Hors ligne", dot: "bg-zinc-400", badge: "bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300" },
};

const ANOMALIES: { kind: AnomalyKind; label: string; hint: string }[] = [
  { kind: "spike", label: "Pic brutal", hint: "Événement soudain (porte, foule, incendie…)" },
  { kind: "drift", label: "Dérive", hint: "Capteur qui se décalibre peu à peu" },
  { kind: "stuck", label: "Capteur bloqué", hint: "La valeur ne bouge plus : panne silencieuse" },
  { kind: "dropout", label: "Perte de signal", hint: "Plus aucune donnée reçue" },
];

const ANOMALY_LABEL: Record<AnomalyKind, string> = {
  spike: "pic brutal",
  drift: "dérive",
  stuck: "capteur bloqué",
  dropout: "perte de signal",
  breach: "dépassement de seuil",
};

/** Texte lisible du seuil d'un capteur, ex. « alerte ≥ 1000 ppm · critique ≥ 1500 ppm ». */
function thresholdText(s: SensorConfig): string {
  if (!s.thresholds) return "pas de seuil";
  const op = s.thresholds.direction === "high" ? "≥" : "≤";
  return `alerte ${op} ${s.thresholds.warn} ${s.unit} · critique ${op} ${s.thresholds.crit} ${s.unit}`;
}

interface LogEntry {
  id: number;
  t: number;
  sensor: string;
  from: Status;
  to: Status;
  value: string;
}

// --- État de la simulation, géré par un reducer (une seule source de vérité) ---
interface SimState {
  simTime: number | null;
  anomalies: Anomaly[];
  prevStatus: Record<string, Status>;
  log: LogEntry[];
  nextLogId: number;
}

type Action =
  | { type: "init"; now: number }
  | { type: "tick"; ms: number }
  | { type: "inject"; kind: AnomalyKind; sensorId: string }
  | { type: "repair" };

const initialState: SimState = { simTime: null, anomalies: [], prevStatus: {}, log: [], nextLogId: 1 };

/** Recalcule l'état courant et ajoute au journal chaque changement de statut d'un capteur. */
function observe(state: SimState, simTime: number, anomalies: Anomaly[]): SimState {
  const snap = snapshot(DEVICE, simTime, anomalies);
  const prevStatus = { ...state.prevStatus };
  const entries: LogEntry[] = [];
  let nextLogId = state.nextLogId;
  for (const r of snap.readings) {
    const before = prevStatus[r.sensorId];
    if (before && before !== r.status) {
      const s = DEVICE.sensors.find((x) => x.id === r.sensorId)!;
      entries.unshift({
        id: nextLogId++,
        t: snap.t,
        sensor: s.label,
        from: before,
        to: r.status,
        value: r.value === null ? "—" : `${r.value.toFixed(s.decimals)} ${s.unit}`,
      });
    }
    prevStatus[r.sensorId] = r.status;
  }
  return {
    simTime,
    anomalies,
    prevStatus,
    nextLogId,
    log: entries.length ? [...entries, ...state.log].slice(0, 40) : state.log,
  };
}

function reducer(state: SimState, action: Action): SimState {
  switch (action.type) {
    case "init":
      return observe(state, action.now, state.anomalies);
    case "tick":
      if (state.simTime === null) return state;
      return observe(state, state.simTime + action.ms, state.anomalies);
    case "inject": {
      if (state.simTime === null) return state;
      const t = state.simTime;
      const step = DEVICE.sampleInterval * 1000;
      const horizon = t - WINDOW * step;
      // début calé sur la dernière mesure affichée : l'effet est visible immédiatement
      const start = Math.floor(t / step) * step;
      const anomalies = [
        ...state.anomalies.filter((x) => x.start + x.duration > horizon && x.sensorId !== action.sensorId),
        { id: crypto.randomUUID(), kind: action.kind, sensorId: action.sensorId, start, duration: 75_000 },
      ];
      return observe(state, t, anomalies);
    }
    case "repair":
      return state.simTime === null ? state : observe(state, state.simTime, []);
  }
}

export function TwinDashboard() {
  const [{ simTime, anomalies, log }, dispatch] = useReducer(reducer, initialState);
  const [speed, setSpeed] = useState(1);
  const [paused, setPaused] = useState(false);
  const [selected, setSelected] = useState(DEVICE.sensors[0].id);
  const [target, setTarget] = useState(DEVICE.sensors[0].id);

  // horloge simulée : démarre côté navigateur (évite un écart d'heure avec le rendu serveur)
  useEffect(() => {
    const id = setTimeout(() => dispatch({ type: "init", now: Date.now() }), 0);
    return () => clearTimeout(id);
  }, []);
  useEffect(() => {
    if (paused) return;
    const id = setInterval(() => dispatch({ type: "tick", ms: 1000 * speed }), 1000);
    return () => clearInterval(id);
  }, [paused, speed]);

  const rows: DeviceSnapshot[] = useMemo(
    () => (simTime === null ? [] : history(DEVICE, simTime, WINDOW, anomalies)),
    [simTime, anomalies],
  );
  const last = rows[rows.length - 1];
  const signals = useAlertSignals(log, DEVICE.name, last?.status ?? null);

  if (!last || simTime === null) {
    return <p className="p-8 text-center opacity-60">Connexion à l&apos;objet…</p>;
  }

  const inject = (kind: AnomalyKind) => dispatch({ type: "inject", kind, sensorId: target });

  // « Simuler un dépassement » vise le capteur affiché dans le grand graphique (s'il a un seuil)
  const breachSensor =
    DEVICE.sensors.find((s) => s.id === selected && s.thresholds) ??
    DEVICE.sensors.find((s) => s.thresholds) ??
    DEVICE.sensors[0];
  const simulateBreach = () => dispatch({ type: "inject", kind: "breach", sensorId: breachSensor.id });

  // capteurs actuellement au-delà d'un seuil -> bandeau d'alerte
  const alerts = DEVICE.sensors
    .map((s) => ({ s, r: last.readings.find((x) => x.sensorId === s.id)! }))
    .filter(({ r }) => r.status === "warn" || r.status === "crit");
  const critical = alerts.some(({ r }) => r.status === "crit");

  const exportCSV = () => {
    const csv = toCSV(DEVICE, history(DEVICE, simTime, 720, anomalies));
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `${DEVICE.id}.csv` });
    a.click();
    URL.revokeObjectURL(url);
  };

  const sel = DEVICE.sensors.find((s) => s.id === selected)!;
  const series = (id: string) =>
    rows.map((r) => ({ t: r.t, v: r.readings.find((x) => x.sensorId === id)!.value }));
  const time = (t: number) => new Date(t).toLocaleTimeString("fr-FR");

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 p-4 sm:p-6">
      {/* En-tête objet */}
      <section className="grid gap-6 rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900 md:grid-cols-[180px_1fr]">
        <DeviceIllustration status={last.status} battery={last.battery} />
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold">{DEVICE.name}</h1>
            <span className={`rounded-full px-3 py-1 text-sm font-medium ${STATUS_UI[last.status].badge}`}>
              ● {STATUS_UI[last.status].label}
            </span>
            <span className="rounded-full bg-zinc-100 px-3 py-1 text-xs font-mono dark:bg-zinc-800">
              {DEVICE.id}
            </span>
          </div>
          <p className="opacity-80">{DEVICE.purpose}</p>
          <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
            <Info k="Emplacement" v={DEVICE.location} />
            <Info k="Batterie" v={`${last.battery} %`} />
            <Info k="Signal radio" v={`${last.rssi} dBm`} />
            <Info k="Dernière mesure" v={time(last.t)} />
          </dl>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              onClick={simulateBreach}
              className="rounded-xl bg-red-600 px-5 py-2.5 font-semibold text-white shadow-sm transition hover:bg-red-700 active:scale-95"
            >
              🚨 Simuler un dépassement
            </button>
            <span className="text-sm opacity-70">
              sur <strong>{breachSensor.label}</strong> ({thresholdText(breachSensor)})
            </span>
          </div>
          <div className="flex flex-wrap gap-2 text-sm">
            <button
              onClick={signals.toggleSound}
              aria-pressed={signals.soundOn}
              className={`rounded-lg border px-3 py-1.5 ${signals.soundOn ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900" : "border-zinc-300 dark:border-zinc-700"}`}
            >
              {signals.soundOn ? "🔔 Bip d'alerte activé" : "🔕 Activer le bip d'alerte"}
            </button>
            {signals.notifSupported && (
              <button
                onClick={signals.toggleNotif}
                aria-pressed={signals.notifOn}
                className={`rounded-lg border px-3 py-1.5 ${signals.notifOn ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900" : "border-zinc-300 dark:border-zinc-700"}`}
              >
                {signals.notifOn ? "📲 Notifications activées" : "📲 Activer les notifications"}
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Réaction au dépassement de seuil */}
      {alerts.length > 0 && (
        <section
          role="alert"
          className={`rounded-2xl border-2 p-5 shadow-sm ${
            critical
              ? "animate-pulse border-red-600 bg-red-50 text-red-900 dark:bg-red-950/60 dark:text-red-100"
              : "border-yellow-500 bg-yellow-50 text-yellow-900 dark:bg-yellow-950/50 dark:text-yellow-100"
          }`}
        >
          <h2 className="text-lg font-bold">
            {critical ? "🚨 Seuil critique dépassé" : "⚠️ Seuil d'alerte dépassé"}
          </h2>
          <ul className="mt-2 space-y-1 text-sm">
            {alerts.map(({ s, r }) => (
              <li key={s.id}>
                <strong>
                  {s.label} : {r.value!.toFixed(s.decimals)} {s.unit}
                </strong>{" "}
                ({thresholdText(s)})
                {s.alertAction && <span className="block opacity-90">→ Action automatique : {s.alertAction}</span>}
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Carte d'identité de l'objet */}
      <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="mb-3 text-lg font-semibold">📇 Carte d&apos;identité de l&apos;objet</h2>
        <dl className="grid gap-4 text-sm md:grid-cols-2">
          <div>
            <dt className="text-xs uppercase tracking-wide opacity-60">Nom</dt>
            <dd className="font-medium">
              {DEVICE.name} <span className="font-mono text-xs opacity-60">({DEVICE.id})</span>
            </dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide opacity-60">Où il serait installé</dt>
            <dd className="font-medium">{DEVICE.location}</dd>
          </div>
          <div className="md:col-span-2">
            <dt className="text-xs uppercase tracking-wide opacity-60">Ce qu&apos;il mesure</dt>
            <dd>
              <ul className="mt-1 space-y-1">
                {DEVICE.sensors.map((s) => (
                  <li key={s.id}>
                    <span className="mr-2 inline-block h-2 w-2 rounded-full" style={{ background: s.color }} />
                    <strong>{s.label}</strong> en {s.unit} — {thresholdText(s)}
                  </li>
                ))}
              </ul>
            </dd>
          </div>
          <div className="md:col-span-2">
            <dt className="text-xs uppercase tracking-wide opacity-60">Pourquoi il est utile</dt>
            <dd className="font-medium">{DEVICE.why}</dd>
          </div>
        </dl>
      </section>

      {/* Cartes capteurs */}
      <section aria-label="Capteurs" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {DEVICE.sensors.map((s) => {
          const r = last.readings.find((x) => x.sensorId === s.id)!;
          const active = s.id === selected;
          return (
            <button
              key={s.id}
              onClick={() => setSelected(s.id)}
              aria-pressed={active}
              className={`rounded-2xl border bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 dark:bg-zinc-900 ${
                active ? "border-zinc-900 ring-2 ring-zinc-900/10 dark:border-zinc-100" : "border-zinc-200 dark:border-zinc-800"
              }`}
            >
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium">{s.label}</span>
                <span className={`rounded-full px-2 py-0.5 text-xs ${STATUS_UI[r.status].badge}`}>
                  {STATUS_UI[r.status].label}
                </span>
              </div>
              <div className="mt-2 text-3xl font-bold tabular-nums">
                {r.value === null ? "—" : r.value.toFixed(s.decimals)}
                <span className="ml-1 text-base font-normal opacity-60">{s.unit}</span>
              </div>
              {r.anomaly && <p className="mt-1 text-xs text-red-600">⚠ anomalie simulée : {ANOMALY_LABEL[r.anomaly]}</p>}
              <LineChart sensor={s} points={series(s.id).slice(-30)} height={60} compact />
            </button>
          );
        })}
      </section>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        {/* Graphique principal */}
        <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">
              {sel.label} <span className="font-normal opacity-60">— 6 dernières minutes ({sel.unit})</span>
            </h2>
            <div className="flex items-center gap-2 text-sm">
              <button
                onClick={() => setPaused((p) => !p)}
                className="rounded-lg border border-zinc-300 px-3 py-1.5 dark:border-zinc-700"
              >
                {paused ? "▶ Reprendre" : "⏸ Pause"}
              </button>
              <label className="flex items-center gap-1">
                Vitesse
                <select
                  value={speed}
                  onChange={(e) => setSpeed(Number(e.target.value))}
                  className="rounded-lg border border-zinc-300 bg-transparent px-2 py-1.5 dark:border-zinc-700"
                >
                  {[1, 5, 20, 60].map((v) => (
                    <option key={v} value={v}>
                      ×{v}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>
          <div className="grid items-center gap-4 md:grid-cols-[200px_1fr]">
            <Gauge
              sensor={sel}
              value={last.readings.find((x) => x.sensorId === sel.id)!.value}
              status={last.readings.find((x) => x.sensorId === sel.id)!.status}
            />
            <LineChart sensor={sel} points={series(sel.id)} />
          </div>
        </section>

        {/* Simulation de pannes */}
        <section className="space-y-3 rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <h2 className="text-lg font-semibold">🧪 Laboratoire de pannes</h2>
          <p className="text-sm opacity-70">
            Le jumeau sert aussi à tester ce qui se passerait en vrai, sans rien casser.
          </p>
          <label className="block text-sm">
            Capteur ciblé
            <select
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              className="mt-1 w-full rounded-lg border border-zinc-300 bg-transparent px-2 py-1.5 dark:border-zinc-700"
            >
              {DEVICE.sensors.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
          <div className="grid grid-cols-2 gap-2">
            {ANOMALIES.map((a) => (
              <button
                key={a.kind}
                onClick={() => inject(a.kind)}
                title={a.hint}
                className="rounded-lg bg-zinc-900 px-3 py-2 text-sm text-white hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900"
              >
                {a.label}
              </button>
            ))}
          </div>
          <button onClick={() => dispatch({ type: "repair" })} className="w-full text-sm underline opacity-70">
            Tout réparer
          </button>
          <hr className="border-zinc-200 dark:border-zinc-800" />
          <button
            onClick={exportCSV}
            className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-700"
          >
            ⬇ Exporter 1 h de données (CSV)
          </button>
          <a href="/api/twin?history=60" target="_blank" className="block text-center text-sm underline opacity-70">
            Voir l&apos;API JSON
          </a>
        </section>
      </div>

      {/* Journal */}
      <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="mb-3 text-lg font-semibold">📋 Journal des événements</h2>
        <ul aria-live="polite" className="max-h-56 space-y-1 overflow-auto font-mono text-sm">
          {log.length === 0 && <li className="opacity-60">Aucun changement d&apos;état pour l&apos;instant.</li>}
          {log.map((e) => (
            <li key={e.id} className="flex flex-wrap items-center gap-2">
              <span className="opacity-60">{time(e.t)}</span>
              <span className={`inline-block h-2 w-2 rounded-full ${STATUS_UI[e.to].dot}`} />
              <span>
                {e.sensor} : {STATUS_UI[e.from].label} → <strong>{STATUS_UI[e.to].label}</strong> ({e.value})
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function Info({ k, v }: { k: string; v: string }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide opacity-60">{k}</dt>
      <dd className="font-medium tabular-nums">{v}</dd>
    </div>
  );
}
