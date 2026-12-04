"use client";

import Link from "next/link";
import { IconArrow, IconCheck } from "@/components/ui/Icons";
import { useLang } from "@/lib/i18n/LangProvider";
import { DEVICE } from "@/lib/twin/config";

const PILLARS = [
  {
    tag: "01",
    title: "Cockpit numérique",
    text: "Un seul écran pour l'environnement, le corps et la mission, avec un verdict géant SÛR / VIGILANCE / DANGER lisible en une seconde, même épuisé.",
    href: "/",
    done: true,
  },
  {
    tag: "02",
    title: `${DEVICE.name}`,
    text: "Le jumeau numérique du bracelet : mesures en direct, seuils santé, alertes coup de chaleur et tempête de sable, analyses et historique.",
    href: "/monitoring",
    done: true,
  },
  {
    tag: "03",
    title: "Check-list de sortie",
    text: "Avant de quitter le camp : paquetage calculé selon la durée, la difficulté et la chaleur, scan RFID du sac, batteries et câbles contrôlés, verdict de départ et suivi du retour.",
    href: "/sortie",
    done: true,
  },
  {
    tag: "04",
    title: "Télé-assistance vie",
    text: "Test de vigilance (réflexes et attention) comparé à sa référence, surveillance passive de l'activité et des vitales, rapport envoyé automatiquement au QG « Star Command ».",
    href: "/assistance",
    done: true,
  },
];

const CTRL_ALT_LAB = [
  { req: "Une identité : nom, ce qu'il mesure, où il est installé, pourquoi il est utile", where: "/appareil", label: "Fiche de l'appareil" },
  { req: "Des données simulées crédibles qui évoluent dans le temps (cycles, dérive, bruit, pics)", where: "/analytics", label: "Analyses" },
  { req: "Un affichage en direct qui se met à jour tout seul (jauge, courbes, tableau de bord)", where: "/monitoring", label: "Surveillance" },
  { req: "Une réaction au dépassement de seuil (alerte, consigne, son, notification, journal)", where: "/alertes", label: "Alertes" },
  { req: "Un bouton « Simuler un dépassement » qui déclenche immédiatement la réaction", where: "/", label: "Tableau de bord" },
];

export function AboutView() {
  const { t } = useLang();
  return (
    <div className="space-y-10">
      <section className="grid items-end gap-8 lg:grid-cols-[1.3fr_1fr]">
        <div>
          <p className="eyebrow !text-ember">{t("Mission « Seul dans le Namib » · 121 jours en solitaire")}</p>
          <h2 className="mt-4 font-display text-4xl leading-[0.95] font-bold tracking-tight sm:text-6xl">
            {t("Garde la tête dans la mission.")}
            <br />
            <span className="text-ember">{t("On surveille le reste.")}</span>
          </h2>
        </div>
        <p className="text-lg leading-relaxed text-sand-dim">
          {t("+70 °C au sol, air presque sec, fatigue extrême : la vigilance de l'explorateur baisse.")}{" "}
          <strong className="text-sand">NAMIB·OS</strong>{" "}
          {t("surveille son environnement et son corps grâce au bracelet connecté {device}, et l'alerte au bon moment avec des consignes simples.", { device: t(DEVICE.name) })}
        </p>
      </section>

      <section>
        <h2 className="mb-4 font-display text-2xl font-bold">{t("Ce que fait NAMIB·OS")}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {PILLARS.map((p) => {
            const body = (
              <>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-sm text-ember">{p.tag}</span>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 font-mono text-[0.68rem] tracking-wider uppercase ${
                      p.done ? "border-ok/40 text-ok" : "border-line text-sand-mute"
                    }`}
                  >
                    {p.done ? t("En ligne") : t("En préparation")}
                  </span>
                </div>
                <h3 className="mt-4 font-display text-xl font-semibold">{t(p.title)}</h3>
                <p className="mt-2 leading-relaxed text-sand-dim">{t(p.text)}</p>
              </>
            );
            return p.href ? (
              <Link key={p.tag} href={p.href} className="panel lift block p-6">
                {body}
              </Link>
            ) : (
              <div key={p.tag} className="panel p-6 opacity-75">
                {body}
              </div>
            );
          })}
        </div>
      </section>

      <section className="panel p-6">
        <p className="eyebrow !text-ember">{t("Défi Ctrl+Alt+Lab — myDiL Lille")}</p>
        <h2 className="mt-2 font-display text-2xl font-bold">{t("Ce que demande le défi, et où le voir")}</h2>
        <ul className="mt-5 divide-y divide-line/60">
          {CTRL_ALT_LAB.map((c) => (
            <li key={c.req} className="flex flex-wrap items-center gap-3 py-3">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-ok/15 text-ok">
                <IconCheck />
              </span>
              <p className="min-w-0 flex-1 text-sm">{t(c.req)}</p>
              <Link href={c.where} className="flex items-center gap-1 text-sm text-ember hover:underline">
                {t(c.label)} <IconArrow className="rtl:-scale-x-100" />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <Explain title={t("Un vrai jumeau numérique")}>
          {t("Le bracelet n'existe pas encore : on simule ses mesures pour concevoir le service avant de fabriquer l'objet, comme dans un vrai projet IoT.")}
        </Explain>
        <Explain title={t("Des données crédibles")}>
          {t("Chaque mesure combine une moyenne, un cycle jour/nuit calé sur l'heure de Namibie, une dérive lente et un bruit de capteur. Les seuils suivent des repères santé.")}
        </Explain>
        <Explain title={t("Déterministe et sobre")}>
          {t("La valeur ne dépend que de l'instant : serveur et visiteurs voient les mêmes données (/api/twin), sans base de données ni bibliothèque de graphiques.")}
        </Explain>

      </section>
    </div>
  );
}

function Explain({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="panel p-5">
      <h3 className="font-display text-lg font-semibold">{title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-sand-dim">{children}</p>
    </div>
  );
}
