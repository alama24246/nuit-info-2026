import Link from "next/link";
import { CockpitLive } from "@/components/site/CockpitLive";

// Page d'accueil : le cockpit numérique de l'explorateur (sujet 2 de la Nuit de l'Info 2026).

const PILLARS = [
  {
    tag: "01",
    title: "Cockpit numérique",
    text: "Un seul écran pour l'environnement, le corps et la mission. Un verdict géant (SÛR / ATTENTION / DANGER) lisible en une seconde, même épuisé.",
    href: "/",
    status: "En ligne",
  },
  {
    tag: "02",
    title: "Bracelet connecté KUISEB",
    text: "Le jumeau numérique du bracelet : mesures en direct, seuils santé, alerte coup de chaleur, tempête de sable, et bouton de test d'alerte.",
    href: "/jumeau",
    status: "En ligne",
  },
  {
    tag: "03",
    title: "Check-list de sortie",
    text: "Avant de quitter le camp : eau, radio chargée, robot QrX16 prêt… vérifiés selon la durée et la difficulté de la sortie.",
    href: null,
    status: "En préparation",
  },
  {
    tag: "04",
    title: "Télé-assistance vie",
    text: "Test de vigilance automatique et rapport envoyé au QG « Star Command » : l'explorateur réagit-il toujours aussi vite ?",
    href: null,
    status: "En préparation",
  },
];

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-6xl space-y-14 px-4 py-10 sm:px-6 sm:py-14">
      {/* Accroche */}
      <section className="grid items-end gap-8 lg:grid-cols-[1.3fr_1fr]">
        <div>
          <p className="eyebrow !text-ember">Mission « Seul dans le Namib » · 121 jours en solitaire</p>
          <h1 className="mt-4 font-display text-5xl font-bold leading-[0.95] tracking-tight sm:text-7xl">
            Garde la tête
            <br />
            dans la mission.
            <br />
            <span className="text-ember">On surveille le reste.</span>
          </h1>
        </div>
        <div className="space-y-4">
          <p className="text-lg leading-relaxed text-sand-dim">
            +70 °C au sol, air presque sec, fatigue extrême : la vigilance de l&apos;explorateur baisse.{" "}
            <strong className="text-sand">NAMIB·OS</strong> surveille son environnement et son corps, et
            l&apos;alerte au bon moment, avec des consignes simples.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/jumeau" className="btn btn-ember">
              Voir le bracelet en direct →
            </Link>
            <a href="#piliers" className="btn">
              Ce que fait NAMIB·OS
            </a>
          </div>
        </div>
      </section>

      {/* État en direct */}
      <CockpitLive />

      {/* Piliers du sujet */}
      <section id="piliers" className="scroll-mt-24">
        <div className="mb-6 flex items-end justify-between gap-4">
          <h2 className="font-display text-3xl font-bold">Ce que fait NAMIB·OS</h2>
          <p className="eyebrow hidden sm:block">Sujet 2 — Nuit de l&apos;Info 2026</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {PILLARS.map((p) => {
            const body = (
              <>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-sm text-ember">{p.tag}</span>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 font-mono text-[0.68rem] uppercase tracking-wider ${
                      p.href ? "border-ok/40 text-ok" : "border-line text-sand-mute"
                    }`}
                  >
                    {p.status}
                  </span>
                </div>
                <h3 className="mt-4 font-display text-2xl font-semibold">{p.title}</h3>
                <p className="mt-2 leading-relaxed text-sand-dim">{p.text}</p>
              </>
            );
            return p.href ? (
              <Link key={p.tag} href={p.href} className="panel block p-6 transition hover:-translate-y-0.5 hover:border-ember/50">
                {body}
              </Link>
            ) : (
              <div key={p.tag} className="panel p-6 opacity-80">
                {body}
              </div>
            );
          })}
        </div>
      </section>
    </main>
  );
}
