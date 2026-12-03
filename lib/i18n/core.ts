// Traduction FR / EN / AR. Le français est la langue source : chaque texte s'écrit en français
// dans le code, t("Texte") cherche sa traduction dans DICT (et retombe sur le français si elle manque).
// Paramètres : t("{n} erreurs", { n: 3 }).

import { DICT } from "./dict";

export type Lang = "fr" | "en" | "ar";
export type Params = Record<string, string | number>;
export type T = (s: string, p?: Params) => string;

export const LANG_KEY = "namib-lang";

export const LANGS: { id: Lang; short: string; label: string }[] = [
  { id: "fr", short: "FR", label: "Français" },
  { id: "en", short: "EN", label: "English" },
  { id: "ar", short: "ع", label: "العربية" },
];

/** format des dates et heures ; chiffres latins aussi en arabe (plus lisibles sur un cockpit) */
export const LOCALE: Record<Lang, string> = { fr: "fr-FR", en: "en-GB", ar: "ar-u-nu-latn" };

export const isLang = (v: unknown): v is Lang => v === "fr" || v === "en" || v === "ar";

export function format(s: string, p?: Params) {
  return p ? s.replace(/\{(\w+)\}/g, (m, k: string) => (k in p ? String(p[k]) : m)) : s;
}

export function translate(lang: Lang, s: string, p?: Params) {
  return format(lang === "fr" ? s : (DICT[s]?.[lang] ?? s), p);
}

/** traduction française (serveur, API) */
export const tFr: T = (s, p) => format(s, p);
