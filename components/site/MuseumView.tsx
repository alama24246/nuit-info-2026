"use client";

import Link from "next/link";
import { OPEN_TOUR_EVENT } from "@/components/shell/JuryTour";
import { IconArrow, IconCheck } from "@/components/ui/Icons";
import { useLang } from "@/lib/i18n/LangProvider";

// Entrée de la salle 12 du « Musée des réussites de l'Humanité » (sujet 1 de l'équipe) :
// NAMIB·OS y est exposé comme une invention de 2030, et le visiteur peut la revivre en direct.

type Event = { year: string; title: string; text: string; future?: boolean; here?: boolean };

const TIMELINE: Event[] = [
  { year: "2012", title: "Les ciseaux génétiques", text: "CRISPR-Cas9 permet de corriger l'ADN avec précision." },
  { year: "2015", title: "L'accord de Paris", text: "Presque tous les pays s'engagent ensemble pour le climat." },
  { year: "2020", title: "Les vaccins à ARN messager", text: "Un vaccin conçu en quelques semaines protège des millions de personnes." },
  { year: "2022", title: "L'Univers primitif dévoilé", text: "Le télescope James-Webb photographie des galaxies nées il y a plus de 13 milliards d'années." },
  {
    year: "2030",
    title: "L'expédition Namib",
    text: "Un explorateur traverse seul le désert pendant 121 jours. Un bracelet connecté veille sur lui et le ramène vivant.",
    future: true,
    here: true,
  },
  { year: "2036", title: "Personne ne travaille plus seul dans la chaleur", text: "Les bracelets de veille protègent les ouvriers des chantiers et les agriculteurs.", future: true },
  { year: "2046", title: "Ouverture du musée", text: "La salle 12 fait revivre le désert du Namib à toutes et tous, protégés par leur bracelet.", future: true },
];

const ACTIVITIES = [
  { href: "/", title: "Revivre l'expédition en direct", text: "Le cockpit de la salle : ce que mesure votre bracelet, et comment la salle vous protège." },
  { href: "/sortie", title: "Préparer une sortie", text: "Comme l'explorateur : vérifier son sac, ses batteries et ses câbles avant de partir." },
  { href: "/assistance", title: "Tester sa vigilance", text: "Le test de réflexes que l'explorateur passait chaque jour, en 20 secondes." },
  { href: "/analytics", title: "Lire les données", text: "Courbes et statistiques sur 7 jours : comprendre le désert par les chiffres." },
];

const ACCESS = [
  "Trois langues : français, anglais, arabe",
  "Mode plein soleil très contrasté, texte agrandi en mode fatigue",
  "Consignes lues à voix haute",
  "Animations coupées si le visiteur le demande",
  "Application installable qui marche sans réseau",
];

export function MuseumView() {
  const { t } = useLang();
  return (
    <div className="space-y-10">
      {/* entrée de la salle */}
      <section className="panel relative overflow-hidden p-6 sm:p-10">
        <div className="pointer-events-none absolute -end-20 -top-24 h-72 w-72 rounded-full bg-ember/15 blur-3xl" />
        <p className="eyebrow !text-ember">{t("Musée des réussites de l'Humanité · 2006 → 2046")}</p>
        <h2 className="mt-4 max-w-3xl font-display text-4xl leading-[0.95] font-bold tracking-tight sm:text-6xl">
          {t("Salle 12")} <span className="text-sand-mute">·</span> <span className="text-ember">{t("L'expédition Namib, 2030")}</span>
        </h2>
        <p className="mt-5 max-w-2xl text-lg leading-relaxed text-sand-dim">
          {t("En 2030, un explorateur traverse seul le désert du Namib pendant 121 jours, et en revient vivant. Cette salle immersive recrée son désert : chaleur, vent, sable. Pour que chacun la vive sans danger, chaque visiteur porte un bracelet KUISEB qui veille sur lui et fait réagir la salle.")}
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Link href="/" className="btn !border-ember !bg-ember !px-5 !py-3 text-base !text-night">
            {t("Revivre l'expédition en direct")} <IconArrow className="rtl:-scale-x-100" />
          </Link>
          <button onClick={() => window.dispatchEvent(new Event(OPEN_TOUR_EVENT))} className="btn !px-5 !py-3 text-base">
            ▶ {t("Visite guidée")}
          </button>
        </div>
      </section>

      {/* frise des réussites */}
      <section>
        <h2 className="font-display text-2xl font-bold">{t("40 ans de réussites")}</h2>
        <p className="mt-1 text-sm text-sand-mute">{t("Les dates en pointillés sont des souvenirs du futur, rapportés de 2046.")}</p>
        <ol className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
          {TIMELINE.map((e) => (
            <li
              key={e.year}
              className={`relative rounded-2xl border p-4 ${
                e.here
                  ? "border-ember bg-ember/10 shadow-[0_0_40px_-12px] shadow-ember xl:col-span-2"
                  : e.future
                    ? "border-dashed border-line"
                    : "border-line bg-panel/60"
              }`}
            >
              <p className={`font-mono text-2xl font-bold ${e.here ? "text-ember" : "text-sand-dim"}`}>{e.year}</p>
              <h3 className="mt-2 font-display text-lg leading-tight font-semibold">{t(e.title)}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-sand-dim">{t(e.text)}</p>
              {e.here && (
                <span className="mt-3 inline-block rounded-full bg-ember px-2.5 py-0.5 font-mono text-[0.68rem] tracking-wider text-night uppercase">
                  {t("Vous êtes ici")}
                </span>
              )}
            </li>
          ))}
        </ol>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        {/* cartel de l'œuvre, comme dans un vrai musée */}
        <section className="panel p-6">
          <p className="eyebrow">{t("Cartel de la salle")}</p>
          <h2 className="mt-2 font-display text-2xl font-bold">NAMIB·OS & {t("bracelet KUISEB")}</h2>
          <dl className="mt-4 divide-y divide-line/60 text-sm">
            {[
              ["Date", "2046 · expédition de 2030"],
              ["Lieu", "Salle 12, Musée des réussites de l'Humanité"],
              ["Matériaux", "Chauffage, souffleries, brumisateurs, bracelets connectés, application web"],
              ["Origine", "Prototype imaginé en 2026 par des étudiants, pendant la Nuit de l'Info"],
              ["Pourquoi cette salle", "Pour faire ressentir une réussite humaine, pas seulement la raconter, sans mettre aucun visiteur en danger."],
            ].map(([k, v]) => (
              <div key={k} className="grid grid-cols-[8.5rem_1fr] gap-3 py-2.5">
                <dt className="text-sand-mute">{t(k)}</dt>
                <dd>{t(v)}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* ce que le visiteur peut faire */}
        <section>
          <h2 className="font-display text-2xl font-bold">{t("Dans cette salle, vous pouvez…")}</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {ACTIVITIES.map((a) => (
              <Link key={a.href} href={a.href} className="panel lift block p-5">
                <h3 className="flex items-center justify-between gap-2 font-display text-lg font-semibold">
                  {t(a.title)} <IconArrow className="shrink-0 text-ember rtl:-scale-x-100" />
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-sand-dim">{t(a.text)}</p>
              </Link>
            ))}
          </div>
        </section>
      </div>

      {/* accessibilité : le sujet demande un musée ouvert à toutes et tous */}
      <section className="panel p-6">
        <p className="eyebrow !text-ember">{t("Un musée ouvert à toutes et tous")}</p>
        <h2 className="mt-2 font-display text-2xl font-bold">{t("Chaque visiteur peut vivre l'expédition")}</h2>
        <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {ACCESS.map((a) => (
            <li key={a} className="flex items-center gap-2 text-sm">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-ok/15 text-ok">
                <IconCheck />
              </span>
              {t(a)}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
