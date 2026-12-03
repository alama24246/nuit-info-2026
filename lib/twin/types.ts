// Types du jumeau numérique (défi Ctrl+Alt+Lab).
// Un "capteur" décrit COMMENT une mesure se comporte ; le simulateur en tire des valeurs réalistes.

export type Status = "ok" | "warn" | "crit" | "offline";

export interface SensorConfig {
  id: string;
  label: string;
  unit: string;
  /** bornes physiques : la valeur ne sort jamais de [min, max] */
  min: number;
  max: number;
  /** valeur moyenne autour de laquelle le capteur oscille */
  base: number;
  /** amplitude du cycle (jour/nuit, affluence...) */
  cycleAmplitude: number;
  /** durée d'un cycle en secondes simulées (86400 = une journée) */
  cyclePeriod: number;
  /** décalage du cycle (0..1) : 0.25 = pic à 6h si période = 1 jour */
  cyclePhase?: number;
  /** dérive lente (variations sur plusieurs minutes) */
  driftAmplitude: number;
  /** bruit de mesure (petites variations rapides) */
  noise: number;
  /** nombre de décimales affichées */
  decimals: number;
  /** seuils d'alerte ; direction "high" = alerte quand ça monte trop */
  thresholds?: { warn: number; crit: number; direction: "high" | "low" };
  /** couleur de la courbe (classe CSS hex) */
  color: string;
  /** action automatique déclenchée par l'objet quand le seuil est dépassé (affichée dans l'alerte) */
  alertAction?: string;
}

export interface DeviceConfig {
  id: string;
  name: string;
  /** à quoi sert l'objet : phrase affichée au jury */
  purpose: string;
  location: string;
  /** pourquoi l'objet est utile au regard du sujet national (carte d'identité) */
  why: string;
  /** intervalle entre deux mesures, en secondes simulées */
  sampleInterval: number;
  sensors: SensorConfig[];
}

/** "breach" = dépassement de seuil immédiat (bouton « Simuler un dépassement ») */
export type AnomalyKind = "spike" | "stuck" | "dropout" | "drift" | "breach";

export interface Anomaly {
  id: string;
  kind: AnomalyKind;
  sensorId: string;
  /** temps simulé (ms) de début */
  start: number;
  /** durée en ms simulées */
  duration: number;
}

export interface Reading {
  sensorId: string;
  t: number; // timestamp ms
  value: number | null; // null = pas de donnée (capteur hors ligne)
  status: Status;
  anomaly?: AnomalyKind;
}

export interface DeviceSnapshot {
  deviceId: string;
  t: number;
  battery: number; // %
  rssi: number; // dBm (qualité radio)
  readings: Reading[];
  status: Status; // pire statut des capteurs
}
