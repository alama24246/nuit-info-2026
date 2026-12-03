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
  ok: { label: "Normal", dot: "bg-ok", badge: "border border-ok/40 text-ok" },
  warn: { label: "Alerte", dot: "bg-warn", badge: "border border-warn/50 bg-warn/10 text-warn" },
  crit: { label: "Critique", dot: "bg-crit", badge: "border border-crit/60 bg-crit/15 text-crit" },
  offline: { label: "Hors ligne", dot: "bg-sand-mute", badge: "border border-line text-sand-mute" },
};

const ANOMALIES: { kind: AnomalyKind; label: string; hint: string }[] = [
  { kind: "spike", label: "Pic brutal", hint: "Événement soudain (rafale, effort brutal, chute…)" },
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
    return <p className="p-8 text-center text-sand-mute">Connexion à l&apos;objet…</p>;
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
      <section className="grid gap-6 panel p-5 md:grid-cols-[180px_1fr]">
        <DeviceIllustration status={last.status} battery={last.battery} />
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-display text-3xl font-bold">{DEVICE.name}</h1>
            <span className={`rounded-full px-3 py-1 text-sm font-medium ${STATUS_UI[last.status].badge}`}>
              ● {STATUS_UI[last.status].label}
            </span>
            <span className="rounded-full border border-line px-3 py-1 font-mono text-xs text-sand-mute">
              {DEVICE.id}
            </span>
          </div>
          <p className="text-sand-dim">{DEVICE.purpose}</p>
          <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
            <Info k="Emplacement" v={DEVICE.location} />
            <Info k="Batterie" v={`${last.battery} %`} />
            <Info k="Signal radio" v={`${last.rssi} dBm`} />
            <Info k="Dernière mesure" v={time(last.t)} />
          </dl>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              onClick={simulateBreach}
              className="btn btn-alarm px-5 py-3 font-display text-base"
            >
              🚨 Simuler un dépassement
            </button>
            <span className="text-sm text-sand-dim">
              sur <strong>{breachSensor.label}</strong> ({thresholdText(breachSensor)})
            </span>
          </div>
          <div className="flex flex-wrap gap-2 text-sm">
            <button
              onClick={signals.toggleSound}
              aria-pressed={signals.soundOn}
              className={`btn ${signals.soundOn ? "border-sand bg-sand text-night" : ""}`}
            >
              {signals.soundOn ? "🔔 Bip d'alerte activé" : "🔕 Activer le bip d'alerte"}
            </button>
            {signals.notifSupported && (
              <button
                onClick={signals.toggleNotif}
                aria-pressed={signals.notifOn}
                className={`btn ${signals.notifOn ? "border-sand bg-sand text-night" : ""}`}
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
              ? "alarm-glow border-crit bg-crit/10 text-sand"
              : "border-warn/70 bg-warn/10 text-sand"
          }`}
        >
          <h2 className="font-display text-xl font-bold">
            {critical ? "🚨 Seuil critique dépassé" : "⚠️ Seuil d'alerte dépassé"}
          </h2>
          <ul className="mt-2 space-y-1 text-sm">
            {alerts.map(({ s, r }) => (
              <li key={s.id}>
                <strong>
                  {s.label} : {r.value!.toFixed(s.decimals)} {s.unit}
                </strong>{" "}
                ({thresholdText(s)})
                {s.alertAction && <span className="mt-0.5 block text-sand-dim">→ Action automatique : {s.alertAction}</span>}
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Carte d'identité de l'objet */}
      <section className="panel p-5">
        <h2 className="mb-3 font-display text-xl font-semibold">📇 Carte d&apos;identité de l&apos;objet</h2>
        <dl className="grid gap-4 text-sm md:grid-cols-2">
          <div>
            <dt className="eyebrow">Nom</dt>
            <dd className="font-medium">
              {DEVICE.name} <span className="font-mono text-xs text-sand-mute">({DEVICE.id})</span>
            </dd>
          </div>
          <div>
            <dt className="eyebrow">Où il serait installé</dt>
            <dd className="font-medium">{DEVICE.location}</dd>
          </div>
          <div className="md:col-span-2">
            <dt className="eyebrow">Ce qu&apos;il mesure</dt>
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
            <dt className="eyebrow">Pourquoi il est utile</dt>
            <dd className="font-medium">{DEVICE.why}</dd>
          </div>
        </dl>
      </section>

      {/* Cartes capteurs */}
      <section aria-label="Capteurs" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {DEVICE.sensors.map((s) => {
          const r = last.readings.find((x) => x.sensorId === s.id)!;
          const active = s.id === selected;
          return (
            <button
              key={s.id}
              onClick={() => setSelected(s.id)}
              aria-pressed={active}
              className={`panel p-4 text-left transition hover:-translate-y-0.5 ${
                active ? "!border-ember ring-2 ring-ember/20" : ""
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
                <span className="ml-1 text-base font-normal text-sand-mute">{s.unit}</span>
              </div>
              {r.anomaly && <p className="mt-1 text-xs text-crit">⚠ anomalie simulée : {ANOMALY_LABEL[r.anomaly]}</p>}
              <LineChart sensor={s} points={series(s.id).slice(-30)} height={60} compact />
            </button>
          );
        })}
      </section>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        {/* Graphique principal */}
        <section className="panel p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-xl font-semibold">
              {sel.label} <span className="font-normal text-sand-mute">— 6 dernières minutes ({sel.unit})</span>
            </h2>
            <div className="flex items-center gap-2 text-sm">
              <button
                onClick={() => setPaused((p) => !p)}
                className="btn"
              >
                {paused ? "▶ Reprendre" : "⏸ Pause"}
              </button>
              <label className="flex items-center gap-1">
                Vitesse
                <select
                  value={speed}
                  onChange={(e) => setSpeed(Number(e.target.value))}
                  className="field"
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
        <section className="space-y-3 panel p-5">
          <h2 className="font-display text-xl font-semibold">🧪 Laboratoire de pannes</h2>
          <p className="text-sm text-sand-dim">
            Le jumeau sert aussi à tester ce qui se passerait en vrai, sans rien casser.
          </p>
          <label className="block text-sm">
            Capteur ciblé
            <select
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              className="field mt-1 w-full"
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
                className="btn"
              >
                {a.label}
              </button>
            ))}
          </div>
          <button onClick={() => dispatch({ type: "repair" })} className="w-full text-sm text-sand-dim underline">
            Tout réparer
          </button>
          <hr className="border-line" />
          <button
            onClick={exportCSV}
            className="btn w-full"
          >
            ⬇ Exporter 1 h de données (CSV)
          </button>
          <a href="/api/twin?history=60" target="_blank" className="block text-center text-sm text-sand-dim underline">
            Voir l&apos;API JSON
          </a>
        </section>
      </div>

      {/* Journal */}
      <section className="panel p-5">
        <h2 className="mb-3 font-display text-xl font-semibold">📋 Journal des événements</h2>
        <ul aria-live="polite" className="max-h-56 space-y-1 overflow-auto font-mono text-sm">
          {log.length === 0 && <li className="text-sand-mute">Aucun changement d&apos;état pour l&apos;instant.</li>}
          {log.map((e) => (
            <li key={e.id} className="flex flex-wrap items-center gap-2">
              <span className="text-sand-mute">{time(e.t)}</span>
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
      <dt className="eyebrow">{k}</dt>
      <dd className="font-medium tabular-nums">{v}</dd>
    </div>
  );
}
