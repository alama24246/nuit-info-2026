// Textes et styles partagés par toutes les vues du jumeau numérique.
import type { AnomalyKind, SensorConfig, Status } from "./types";

export const STATUS_UI: Record<Status, { label: string; dot: string; badge: string; text: string }> = {
  ok: { label: "Normal", dot: "bg-ok", badge: "border border-ok/40 bg-ok/10 text-ok", text: "text-ok" },
  warn: { label: "Vigilance", dot: "bg-warn", badge: "border border-warn/50 bg-warn/10 text-warn", text: "text-warn" },
  crit: { label: "Critique", dot: "bg-crit", badge: "border border-crit/60 bg-crit/15 text-crit", text: "text-crit" },
  offline: { label: "Hors ligne", dot: "bg-sand-mute", badge: "border border-line text-sand-mute", text: "text-sand-mute" },
};

export const ANOMALIES: { kind: Exclude<AnomalyKind, "breach">; label: string; hint: string }[] = [
  { kind: "spike", label: "Pic brutal", hint: "Événement soudain (rafale, effort brutal, chute…)" },
  { kind: "drift", label: "Dérive", hint: "Capteur qui se décalibre peu à peu" },
  { kind: "stuck", label: "Capteur bloqué", hint: "La valeur ne bouge plus : panne silencieuse" },
  { kind: "dropout", label: "Perte de signal", hint: "Plus aucune donnée reçue" },
];

export const ANOMALY_LABEL: Record<AnomalyKind, string> = {
  spike: "pic brutal",
  drift: "dérive",
  stuck: "capteur bloqué",
  dropout: "perte de signal",
  breach: "dépassement de seuil",
};

/** Texte lisible du seuil d'un capteur, ex. « vigilance ≥ 42 °C · critique ≥ 46 °C ». */
export function thresholdText(s: SensorConfig): string {
  if (!s.thresholds) return "pas de seuil";
  const op = s.thresholds.direction === "high" ? "≥" : "≤";
  return `vigilance ${op} ${s.thresholds.warn} ${s.unit} · critique ${op} ${s.thresholds.crit} ${s.unit}`;
}

export function fmt(s: SensorConfig, v: number | null): string {
  return v === null ? "—" : v.toFixed(s.decimals);
}

export const timeFr = (t: number) => new Date(t).toLocaleTimeString("fr-FR");
