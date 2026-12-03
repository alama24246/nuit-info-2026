// Simulateur DÉTERMINISTE : la valeur d'un capteur ne dépend que de (capteur, instant).
// Avantage : le serveur (API) et tous les navigateurs voient exactement les mêmes
// mesures sans base de données, et on peut recalculer l'historique instantanément.

import type {
  Anomaly,
  DeviceConfig,
  DeviceSnapshot,
  Reading,
  SensorConfig,
  Status,
} from "./types";

/** Hash entier -> nombre pseudo-aléatoire dans [0, 1). */
function hash01(n: number): number {
  let x = Math.imul(n | 0, 0x2c1b3c6d) ^ 0x297a2d39;
  x = Math.imul(x ^ (x >>> 15), 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
}

function seedOf(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h | 0;
}

/** Bruit "lisse" (value noise) : varie doucement dans le temps, dans [-1, 1]. */
function smoothNoise(seed: number, x: number): number {
  const i = Math.floor(x);
  const f = x - i;
  const a = hash01(seed + i) * 2 - 1;
  const b = hash01(seed + i + 1) * 2 - 1;
  const s = f * f * (3 - 2 * f); // interpolation douce
  return a + (b - a) * s;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Valeur "normale" d'un capteur à l'instant t (ms), sans anomalie. */
export function baseValue(sensor: SensorConfig, t: number): number {
  const sec = t / 1000;
  const seed = seedOf(sensor.id);
  const cycle =
    sensor.cycleAmplitude *
    Math.sin(2 * Math.PI * (sec / sensor.cyclePeriod + (sensor.cyclePhase ?? 0)));
  const drift = sensor.driftAmplitude * smoothNoise(seed, sec / 600); // ~10 min
  const noise = sensor.noise * smoothNoise(seed + 7919, sec / 4); // ~4 s
  return clamp(sensor.base + cycle + drift + noise, sensor.min, sensor.max);
}

export function statusOf(sensor: SensorConfig, value: number | null): Status {
  if (value === null) return "offline";
  const th = sensor.thresholds;
  if (!th) return "ok";
  if (th.direction === "high") {
    if (value >= th.crit) return "crit";
    if (value >= th.warn) return "warn";
  } else {
    if (value <= th.crit) return "crit";
    if (value <= th.warn) return "warn";
  }
  return "ok";
}

/** Lecture d'un capteur, anomalies injectées comprises. */
export function readSensor(
  sensor: SensorConfig,
  t: number,
  anomalies: Anomaly[] = [],
): Reading {
  const normal = baseValue(sensor, t);
  let value: number | null = normal;
  let kind: Anomaly["kind"] | undefined;

  for (const a of anomalies) {
    if (a.sensorId !== sensor.id || t < a.start || t > a.start + a.duration) continue;
    kind = a.kind;
    const progress = (t - a.start) / a.duration; // 0 -> 1
    const range = sensor.max - sensor.min;
    switch (a.kind) {
      case "spike": // pic brutal puis retour
        value = clamp(normal + range * 0.6 * Math.sin(Math.PI * progress), sensor.min, sensor.max);
        break;
      case "drift": // capteur qui se décalibre progressivement
        value = clamp(normal + range * 0.4 * progress, sensor.min, sensor.max);
        break;
      case "stuck": // capteur bloqué sur la valeur du début
        value = baseValue(sensor, a.start);
        break;
      case "dropout": // plus de signal
        value = null;
        break;
      case "breach": // dépassement immédiat du seuil critique, maintenu, puis retour progressif
        value = breachValue(sensor, normal, progress);
        break;
    }
  }

  return { sensorId: sensor.id, t, value, status: statusOf(sensor, value), anomaly: kind };
}

/** Valeur pendant un dépassement simulé : franchit le seuil critique dès le début. */
function breachValue(sensor: SensorConfig, normal: number, progress: number): number {
  const th = sensor.thresholds;
  const range = sensor.max - sensor.min;
  if (!th) return clamp(normal + range * 0.5, sensor.min, sensor.max);
  const sign = th.direction === "high" ? 1 : -1;
  const margin = Math.max(Math.abs(th.crit - th.warn) * 0.5, range * 0.03);
  // garde le petit bruit naturel du capteur pour que la courbe reste crédible
  const target = clamp(th.crit + sign * margin + (normal - sensor.base) * 0.3, sensor.min, sensor.max);
  if (progress < 0.8) return target;
  const back = (progress - 0.8) / 0.2; // 0 -> 1 : retour à la normale
  const ease = back * back * (3 - 2 * back);
  return target + (normal - target) * ease;
}

const STATUS_RANK: Record<Status, number> = { ok: 0, warn: 1, offline: 2, crit: 3 };

export function worstStatus(list: Status[]): Status {
  return list.reduce<Status>((w, s) => (STATUS_RANK[s] > STATUS_RANK[w] ? s : w), "ok");
}

/** Batterie : se décharge sur 24 h simulées puis se recharge (panneau solaire fictif). */
export function batteryAt(device: DeviceConfig, t: number): number {
  const day = 86400_000;
  const p = (t % day) / day;
  const level = p < 0.85 ? 100 - p * 90 : 23.5 + ((p - 0.85) / 0.15) * 76.5;
  return Math.round(clamp(level, 0, 100));
}

export function rssiAt(device: DeviceConfig, t: number): number {
  return Math.round(-62 + 12 * smoothNoise(seedOf(device.id), t / 1000 / 30));
}

export function snapshot(
  device: DeviceConfig,
  t: number,
  anomalies: Anomaly[] = [],
): DeviceSnapshot {
  const readings = device.sensors.map((s) => readSensor(s, t, anomalies));
  return {
    deviceId: device.id,
    t,
    battery: batteryAt(device, t),
    rssi: rssiAt(device, t),
    readings,
    status: worstStatus(readings.map((r) => r.status)),
  };
}

/** Historique : `count` mesures se terminant à t, espacées de sampleInterval. */
export function history(
  device: DeviceConfig,
  t: number,
  count: number,
  anomalies: Anomaly[] = [],
): DeviceSnapshot[] {
  const step = device.sampleInterval * 1000;
  const end = Math.floor(t / step) * step;
  const out: DeviceSnapshot[] = [];
  for (let i = count - 1; i >= 0; i--) out.push(snapshot(device, end - i * step, anomalies));
  return out;
}

export function toCSV(device: DeviceConfig, rows: DeviceSnapshot[]): string {
  const head = ["timestamp", "battery_pct", "rssi_dbm", ...device.sensors.map((s) => `${s.id}_${s.unit}`)];
  const lines = rows.map((r) =>
    [
      new Date(r.t).toISOString(),
      r.battery,
      r.rssi,
      ...r.readings.map((x) => (x.value === null ? "" : x.value.toFixed(3))),
    ].join(","),
  );
  return [head.join(","), ...lines].join("\n");
}

/** `count` valeurs d'un capteur réparties entre `from` et `to` (ms) — pour les analyses sur de longues périodes. */
export function sampleSeries(
  sensor: SensorConfig,
  from: number,
  to: number,
  count: number,
  anomalies: Anomaly[] = [],
): { t: number; v: number | null }[] {
  const out: { t: number; v: number | null }[] = [];
  const step = (to - from) / Math.max(count - 1, 1);
  for (let i = 0; i < count; i++) {
    const t = from + i * step;
    out.push({ t, v: readSensor(sensor, t, anomalies).value });
  }
  return out;
}
