// Télé-assistance vie (sujet 2) : « vérifier qu'il est toujours aussi actif, conscient,
// réagit toujours aussi promptement ». Logique pure, partagée par la page et l'API du QG.

import { tFr, type T } from "@/lib/i18n/core";
import type { Status } from "@/lib/twin/types";

/** Temps de réaction de référence par défaut (ms) tant que l'explorateur n'a pas fait de test. */
export const DEFAULT_BASELINE = 350;
/** Nombre d'essais d'un test : 5 cibles à toucher + 1 piège à NE PAS toucher. */
export const GO_TRIALS = 5;
export const MISS_AFTER = 1500; // ms : cible non touchée = raté

export type Level = Exclude<Status, "offline">;

export interface TestResult {
  t: number;
  /** temps de réaction des cibles touchées (ms) */
  times: number[];
  /** touché trop tôt, touché le piège, ou cible ratée */
  errors: number;
  baseline: number;
  /** vitales au moment du test (bracelet KUISEB) */
  body: Status | null;
  heart: Status | null;
}

export interface Assessment {
  mean: number;
  ratio: number;
  score: number;
  level: Level;
  reasons: string[];
}

export const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : MISS_AFTER);

export function assess(r: TestResult, t: T = tFr): Assessment {
  const m = mean(r.times);
  const ratio = m / r.baseline;
  const reasons: string[] = [];
  let score = 100;

  const slow = Math.max(0, ratio - 1) * 120;
  score -= slow;
  if (ratio >= 1.2) reasons.push(t("Réflexes {pct} % plus lents que d'habitude", { pct: Math.round((ratio - 1) * 100) }));
  score -= r.errors * 15;
  if (r.errors) reasons.push(t(r.errors > 1 ? "{n} erreurs d'attention" : "{n} erreur d'attention", { n: r.errors }));

  const penalty = { ok: 0, warn: 1, crit: 2, offline: 0 } as const;
  if (r.body) {
    score -= [0, 10, 25][penalty[r.body]];
    if (r.body === "warn" || r.body === "crit") reasons.push(t("Température corporelle élevée"));
  }
  if (r.heart) {
    score -= [0, 5, 15][penalty[r.heart]];
    if (r.heart === "warn" || r.heart === "crit") reasons.push(t("Rythme cardiaque élevé"));
  }

  score = Math.round(Math.max(0, Math.min(100, score)));
  const level: Level = score >= 75 ? "ok" : score >= 50 ? "warn" : "crit";
  if (!reasons.length) reasons.push(t("Réflexes et attention normaux"));

  return { mean: Math.round(m), ratio, score, level, reasons };
}

/** Rapport envoyé au QG « Star Command ». */
export interface Report {
  explorer: string;
  t: number;
  meanMs: number;
  baselineMs: number;
  errors: number;
  score: number;
  level: Level;
  reasons: string[];
}

export function qgReply(level: Level): string {
  if (level === "crit")
    return "Vigilance très basse : le QG t'appelle par téléphone satellite. Arrête-toi à l'ombre, bois, et ne repars pas seul. QrX16 est mis en alerte retour.";
  if (level === "warn")
    return "Vigilance en baisse : fais une pause de 20 minutes à l'ombre et bois 50 cl. Nouveau test demandé dans 1 heure.";
  return "Tout va bien, explorateur. Prochain contrôle automatique dans 4 heures. Vers l'infini et au-delà !";
}
