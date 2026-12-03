"use client";

// Source de vérité UNIQUE du jumeau numérique, partagée par toutes les pages.
// Placée dans le layout : la simulation, les anomalies injectées et l'historique
// des alertes survivent à la navigation entre les pages.

import { createContext, useContext, useEffect, useMemo, useReducer, useState, type ReactNode } from "react";
import { DEVICE } from "@/lib/twin/config";
import { history, snapshot } from "@/lib/twin/simulator";
import type { Anomaly, AnomalyKind, DeviceSnapshot, Status } from "@/lib/twin/types";
import { useAlertSignals } from "./useAlertSignals";

export const WINDOW = 72; // points affichés en direct (72 × 5 s = 6 min)
const RANK: Record<Status, number> = { ok: 0, offline: 1, warn: 2, crit: 3 };

export interface LogEntry {
  id: number;
  t: number;
  sensorId: string;
  sensor: string;
  from: Status;
  to: Status;
  value: string;
  /** consigne affichée quand la situation s'aggrave */
  advice?: string;
  acknowledged: boolean;
}

/** title et body sont des textes français à traduire à l'affichage (t), avec leurs paramètres */
export interface Toast {
  id: number;
  level: Status;
  title: string;
  body: string;
  params: Record<string, string>;
}

interface SimState {
  simTime: number | null;
  anomalies: Anomaly[];
  prevStatus: Record<string, Status>;
  log: LogEntry[];
  toasts: Toast[];
  nextId: number;
}

type Action =
  | { type: "init"; now: number }
  | { type: "tick"; ms: number }
  | { type: "inject"; kind: AnomalyKind; sensorId: string }
  | { type: "repair" }
  | { type: "ack"; id: number | "all" }
  | { type: "clearLog" }
  | { type: "dismissToast"; id: number };

const initialState: SimState = { simTime: null, anomalies: [], prevStatus: {}, log: [], toasts: [], nextId: 1 };

/** Recalcule l'état courant ; chaque changement de statut d'un capteur va au journal et peut créer une notification. */
function observe(state: SimState, simTime: number, anomalies: Anomaly[]): SimState {
  const snap = snapshot(DEVICE, simTime, anomalies);
  const prevStatus = { ...state.prevStatus };
  const entries: LogEntry[] = [];
  const toasts: Toast[] = [];
  let nextId = state.nextId;
  for (const r of snap.readings) {
    const before = prevStatus[r.sensorId];
    if (before && before !== r.status) {
      const s = DEVICE.sensors.find((x) => x.id === r.sensorId)!;
      const worse = RANK[r.status] > RANK[before];
      const value = r.value === null ? "—" : `${r.value.toFixed(s.decimals)} ${s.unit}`;
      entries.unshift({
        id: nextId++,
        t: snap.t,
        sensorId: s.id,
        sensor: s.label,
        from: before,
        to: r.status,
        value,
        advice: worse ? (r.status === "offline" ? "Vérifier la batterie et la liaison radio du bracelet." : s.alertAction) : undefined,
        acknowledged: !worse,
      });
      const params = { sensor: s.label, value, action: s.alertAction ?? "" };
      toasts.push(
        worse
          ? {
              id: nextId++,
              level: r.status,
              title: r.status === "crit" ? "Seuil critique — {sensor}" : r.status === "warn" ? "Vigilance — {sensor}" : "Signal perdu — {sensor}",
              body: r.status === "offline" ? "Plus aucune donnée reçue du capteur." : "{value}. {action}",
              params,
            }
          : { id: nextId++, level: "ok", title: "{sensor} : retour à la normale", body: "Valeur actuelle : {value}", params },
      );

    }
    prevStatus[r.sensorId] = r.status;
  }
  return {
    ...state,
    simTime,
    anomalies,
    prevStatus,
    nextId,
    log: entries.length ? [...entries, ...state.log].slice(0, 200) : state.log,
    toasts: toasts.length ? [...state.toasts, ...toasts].slice(-4) : state.toasts,
  };
}

function reducer(state: SimState, action: Action): SimState {
  switch (action.type) {
    case "init":
      return observe(state, action.now, state.anomalies);
    case "tick":
      return state.simTime === null ? state : observe(state, state.simTime + action.ms, state.anomalies);
    case "inject": {
      if (state.simTime === null) return state;
      const t = state.simTime;
      const step = DEVICE.sampleInterval * 1000;
      // début calé sur la dernière mesure affichée : l'effet est visible immédiatement
      const start = Math.floor(t / step) * step;
      const anomalies = [
        ...state.anomalies.filter((x) => x.start + x.duration > t - WINDOW * step && x.sensorId !== action.sensorId),
        { id: crypto.randomUUID(), kind: action.kind, sensorId: action.sensorId, start, duration: 75_000 },
      ];
      return observe(state, t, anomalies);
    }
    case "repair":
      return state.simTime === null ? state : observe(state, state.simTime, []);
    case "ack":
      return {
        ...state,
        log: state.log.map((e) => (action.id === "all" || e.id === action.id ? { ...e, acknowledged: true } : e)),
      };
    case "clearLog":
      return { ...state, log: [] };
    case "dismissToast":
      return { ...state, toasts: state.toasts.filter((t) => t.id !== action.id) };
  }
}

interface TwinContext {
  ready: boolean;
  simTime: number;
  rows: DeviceSnapshot[];
  last: DeviceSnapshot | null;
  anomalies: Anomaly[];
  log: LogEntry[];
  toasts: Toast[];
  unacknowledged: number;
  speed: number;
  paused: boolean;
  selected: string;
  setSpeed: (v: number) => void;
  setPaused: (v: boolean) => void;
  setSelected: (id: string) => void;
  inject: (kind: AnomalyKind, sensorId: string) => void;
  simulateBreach: (sensorId?: string) => void;
  repair: () => void;
  acknowledge: (id: number | "all") => void;
  clearLog: () => void;
  dismissToast: (id: number) => void;
  breachSensorId: string;
  signals: ReturnType<typeof useAlertSignals>;
}

const Ctx = createContext<TwinContext | null>(null);

export function useTwin(): TwinContext {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useTwin doit être utilisé dans <TwinProvider>");
  return ctx;
}

export function TwinProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const [speed, setSpeed] = useState(1);
  const [paused, setPaused] = useState(false);
  const [selected, setSelected] = useState(DEVICE.sensors[0].id);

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

  const { simTime, anomalies, log, toasts } = state;
  const rows = useMemo(
    () => (simTime === null ? [] : history(DEVICE, simTime, WINDOW, anomalies)),
    [simTime, anomalies],
  );
  const last = rows.length ? rows[rows.length - 1] : null;
  const signals = useAlertSignals(log, DEVICE.name, last?.status ?? null);

  // « Simuler un dépassement » vise le capteur sélectionné s'il a un seuil, sinon le premier qui en a un
  const breachSensorId = (
    DEVICE.sensors.find((s) => s.id === selected && s.thresholds) ??
    DEVICE.sensors.find((s) => s.thresholds) ??
    DEVICE.sensors[0]
  ).id;

  const value: TwinContext = {
    ready: last !== null,
    simTime: simTime ?? 0,
    rows,
    last,
    anomalies,
    log,
    toasts,
    unacknowledged: log.filter((e) => !e.acknowledged).length,
    speed,
    paused,
    selected,
    setSpeed,
    setPaused,
    setSelected,
    inject: (kind, sensorId) => dispatch({ type: "inject", kind, sensorId }),
    simulateBreach: (sensorId) => dispatch({ type: "inject", kind: "breach", sensorId: sensorId ?? breachSensorId }),
    repair: () => dispatch({ type: "repair" }),
    acknowledge: (id) => dispatch({ type: "ack", id }),
    clearLog: () => dispatch({ type: "clearLog" }),
    dismissToast: (id) => dispatch({ type: "dismissToast", id }),
    breachSensorId,
    signals,
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
