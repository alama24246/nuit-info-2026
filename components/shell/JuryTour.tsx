"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useTwin } from "@/components/twin/TwinProvider";
import { useLang } from "@/lib/i18n/LangProvider";
import { IconArrow, IconCheck, IconX } from "@/components/ui/Icons";

// « Parcours jury » : une visite guidée en étapes, une par critère de la grille du défi Ctrl+Alt+Lab.
// Chaque étape met en lumière la partie de l'écran concernée (attribut data-tour) et propose
// l'action à essayer. S'ouvre avec le bouton « Présentation jury » ou le lien /?jury.

export const OPEN_TOUR_EVENT = "namib:jury-tour";

type Step = {
  target?: string; // valeur de data-tour à mettre en lumière
  tag: string;
  title: string;
  text: string;
  points?: string;
  action?: "breach" | "storm";
};

const STEPS: Step[] = [
  {
    tag: "Musée des réussites de l'Humanité · 2006 → 2046",
    title: "Salle 12 · Le désert du Namib",
    text: "Bienvenue dans notre musée de 2046. La salle 12 recrée le désert où un explorateur a survécu seul en 2030. Chaque visiteur y porte un bracelet connecté qui veille sur lui. Visite guidée en 5 étapes, une par critère du défi.",
  },
  {
    target: "scene",
    tag: "1 · L'idée",
    points: "Pertinence · 5 pts",
    title: "Un objet utile au musée",
    text: "Chaleur, vent et sable recréés : l'expérience est forte, mais risquée pour un enfant ou une personne âgée. Le bracelet KUISEB mesure la salle et le corps de chaque visiteur, et la salle réagit seule au danger. Grâce à lui, le musée ouvre cette salle à toutes et tous. La scène montre ce que la salle recrée, en direct.",
  },
  {
    target: "sensors",
    tag: "2 · Des données crédibles",
    points: "Crédibilité · 4 pts",
    title: "Pas du hasard : un vrai comportement de capteur",
    text: "Chaque mesure suit un cycle jour/nuit (la salle rejoue l'heure de Namibie), une dérive lente et un petit bruit de capteur. Les seuils sont prudents pour le public : surchauffe dès 37,8 °C, salle limitée à 39 °C.",
  },
  {
    target: "cockpit",
    tag: "3 · L'affichage en direct",
    points: "Affichage en direct · 4 pts",
    title: "Tout se met à jour seul, chaque seconde",
    text: "Le verdict géant SÛR / VIGILANCE / DANGER se lit en une seconde, même de loin par un médiateur. Les chiffres, courbes et jauges bougent sans recharger la page.",
  },
  {
    target: "scene",
    tag: "4 · La réaction au seuil",
    points: "Réaction au dépassement · 4 pts",
    title: "À vous : déclenchez une alerte",
    text: "Cliquez ci-dessous et regardez : la chaleur monte, le verdict passe en DANGER, et la salle réagit seule (chauffage baissé, air frais), avec son, notification et journal… et l'explorateur de la scène court s'abriter.",
    action: "breach",
  },
  {
    target: "options",
    tag: "5 · Le petit plus",
    points: "Originalité et finition · 3 pts",
    title: "Pensé pour la vraie vie",
    text: "Français, anglais et arabe ; mode plein soleil lisible dehors ; consignes lues à voix haute ; application installable qui marche sans réseau ; tempête de sable en direct.",
    action: "storm",
  },
  {
    tag: "Merci de votre visite",
    title: "Les 5 critères du défi, vus en direct",
    text: "Vous pouvez maintenant explorer librement la salle : le musée et sa frise 2006 → 2046, Surveillance, Analyses, Alertes, Check-list de sortie, Télé-assistance.",
  },
];

const CHECKS = [
  "Pertinence de l'objet par rapport au sujet",
  "Simulation crédible",
  "Affichage en direct et lisible",
  "Réaction au dépassement de seuil",
  "Originalité, interaction, finition",
];

type Rect = { x: number; y: number; w: number; h: number };

export function JuryTour() {
  const { t } = useLang();
  const { simulateBreach, repair, last } = useTwin();
  const router = useRouter();
  const path = usePathname();
  const [step, setStep] = useState<number | null>(null);
  const [rect, setRect] = useState<Rect | null>(null);
  const [done, setDone] = useState<Record<string, boolean>>({});
  const cardRef = useRef<HTMLDivElement>(null);

  // ouverture : bouton de l'en-tête (événement) ou lien partagé /?jury
  useEffect(() => {
    const open = () => {
      setDone({});
      setStep(0);
    };
    window.addEventListener(OPEN_TOUR_EVENT, open);
    if (new URLSearchParams(window.location.search).has("jury")) open();
    return () => window.removeEventListener(OPEN_TOUR_EVENT, open);
  }, []);

  // la visite se passe sur le tableau de bord
  useEffect(() => {
    if (step !== null && path !== "/") router.push("/");
  }, [step, path, router]);

  // suit la position de la zone mise en lumière (défilement, redimensionnement, mise en page)
  const target = step === null ? undefined : STEPS[step].target;
  useEffect(() => {
    if (!target) return;
    let raf = 0;
    let scrolled = false;
    const loop = () => {
      const el = document.querySelector<HTMLElement>(`[data-tour="${target}"]`);
      if (el) {
        if (!scrolled) {
          // amène la zone en haut de l'écran (sous l'en-tête) : la carte de la visite reste en bas
          if (target !== "options") {
            const header = document.querySelector("header")?.getBoundingClientRect().height ?? 72;
            window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - header - 20, behavior: "smooth" });
          }
          scrolled = true;
        }
        const r = el.getBoundingClientRect();
        setRect((old) => (old && old.x === r.x && old.y === r.y && old.w === r.width && old.h === r.height ? old : { x: r.x, y: r.y, w: r.width, h: r.height }));
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [target]);

  // clavier : flèches pour avancer/reculer, Échap pour fermer
  useEffect(() => {
    if (step === null) return;
    cardRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setStep(null);
      if (e.key === "ArrowRight") setStep((s) => (s === null ? s : Math.min(STEPS.length - 1, s + 1)));
      if (e.key === "ArrowLeft") setStep((s) => (s === null ? s : Math.max(0, s - 1)));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [step]);

  if (step === null) return null;
  const s = STEPS[step];
  const last_ = step === STEPS.length - 1;
  const spot = s.target && rect;
  const pad = 10;

  const runAction = () => {
    if (s.action === "breach") simulateBreach();
    if (s.action === "storm") simulateBreach("vent");
    setDone((d) => ({ ...d, [s.action!]: true }));
  };

  const close = () => {
    if (done.breach || done.storm) repair();
    setStep(null);
  };

  return (
    <div className="fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-label={t("Présentation pour le jury")}>
      {/* voile sombre avec une « fenêtre » sur la zone expliquée */}
      {spot ? (
        <div
          className="pointer-events-none fixed rounded-2xl ring-2 ring-ember transition-all duration-500"
          style={{
            left: rect.x - pad,
            top: rect.y - pad,
            width: rect.w + pad * 2,
            height: rect.h + pad * 2,
            boxShadow: "0 0 0 9999px rgb(5 4 3 / 0.68), 0 0 40px 6px rgb(255 122 47 / 0.35)",
          }}
        />
      ) : (
        <div className="fixed inset-0 bg-night/80 backdrop-blur-sm" />
      )}

      <div
        ref={cardRef}
        tabIndex={-1}
        className={`panel fixed inset-x-3 bottom-3 mx-auto max-w-xl p-5 outline-none sm:bottom-6 sm:p-6 ${
          spot ? "" : "top-1/2 bottom-auto -translate-y-1/2 sm:bottom-auto"
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="eyebrow !text-ember">{t(s.tag)}</span>
            {s.points && (
              <span className="rounded-full border border-ember/40 px-2 py-0.5 font-mono text-[0.68rem] text-ember">{t(s.points)}</span>
            )}
          </div>
          <button onClick={close} className="rounded-lg p-1.5 text-sand-dim hover:text-sand" aria-label={t("Fermer la présentation")}>
            <IconX />
          </button>
        </div>

        <h2 className="mt-3 font-display text-2xl leading-tight font-bold sm:text-[1.7rem]">{t(s.title)}</h2>
        <p className="mt-2 leading-relaxed text-sand-dim">{t(s.text)}</p>

        {step === 0 && (
          <p className="mt-4 rounded-xl border border-line bg-night-2 p-3 font-mono text-xs leading-relaxed text-sand-dim">
            {t("Cartel de l'œuvre")} — NAMIB·OS · {t("bracelet KUISEB et son cockpit")} · {t("salle immersive, 2046")} ·{" "}
            {t("Nuit de l'Info 2026, défi Ctrl+Alt+Lab")}
          </p>
        )}

        {last_ && (
          <ul className="mt-4 space-y-2">
            {CHECKS.map((c) => (
              <li key={c} className="flex items-center gap-2 text-sm">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-ok/15 text-ok">
                  <IconCheck />
                </span>
                {t(c)}
              </li>
            ))}
          </ul>
        )}

        {s.action && (
          <button onClick={runAction} disabled={!last} className="btn mt-4 w-full !border-crit/60 !bg-crit !py-3 text-base !text-white hover:!bg-crit/90">
            {s.action === "breach" ? t("Simuler un dépassement") : t("Déclencher une tempête de sable")}
          </button>
        )}
        {s.action && done[s.action] && (
          <p className="mt-2 text-center text-sm text-ok">{t("Regardez la zone en lumière : la réaction est immédiate.")}</p>
        )}

        <div className="mt-5 flex items-center justify-between gap-3">
          <div className="flex gap-1.5" aria-hidden>
            {STEPS.map((_, i) => (
              <span key={i} className={`h-1.5 rounded-full transition-all ${i === step ? "w-6 bg-ember" : "w-1.5 bg-line"}`} />
            ))}
          </div>
          <div className="flex gap-2">
            {step > 0 && (
              <button onClick={() => setStep(step - 1)} className="btn">
                {t("Retour")}
              </button>
            )}
            <button
              onClick={() => (last_ ? close() : setStep(step + 1))}
              className="btn !border-ember !bg-ember font-semibold !text-night"
            >
              {last_ ? t("Explorer le site") : step === 0 ? t("Commencer la visite") : t("Suivant")}
              {!last_ && <IconArrow className="rtl:-scale-x-100" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Bouton de l'en-tête qui lance la présentation */
export function JuryButton() {
  const { t } = useLang();
  return (
    <button
      onClick={() => window.dispatchEvent(new Event(OPEN_TOUR_EVENT))}
      className="btn !border-ember/60 !bg-ember/10 !px-3 font-semibold text-ember hover:!bg-ember/20"
      title={t("Visite guidée en 5 étapes, une par critère du défi")}
      aria-label={t("Présentation pour le jury")}
    >
      <span aria-hidden>▶</span>
      <span className="hidden lg:inline">{t("Présentation jury")}</span>
      <span className="hidden sm:inline lg:hidden">{t("Jury")}</span>
    </button>
  );
}
