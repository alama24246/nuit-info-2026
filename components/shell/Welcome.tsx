"use client";

import { useEffect, useState } from "react";
import { IconHeart, IconPulse, IconSiren, IconWatch } from "@/components/ui/Icons";
import { useLang } from "@/lib/i18n/LangProvider";
import { OPEN_TOUR_EVENT } from "./JuryTour";

// Accueil de 10 secondes, à la première visite : le visiteur (ou le jury) comprend le site
// sans que personne n'ait à l'expliquer. Rouvrable avec l'événement OPEN_WELCOME_EVENT.

const SEEN_KEY = "namib:welcome-seen";
export const OPEN_WELCOME_EVENT = "namib:welcome";

const STEPS = [
  { Icon: IconWatch, title: "1. Le bracelet mesure", text: "Chaleur, température du corps, cœur, vent : une mesure chaque seconde." },
  { Icon: IconPulse, title: "2. Le site l'affiche en direct", text: "Son jumeau numérique : une copie vivante du bracelet, à l'écran." },
  { Icon: IconSiren, title: "3. Il alerte en cas de danger", text: "Une valeur dépasse la limite ? Alarme visuelle, son, voix et alerte enregistrée." },
];

export function Welcome() {
  const { t } = useLang();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener(OPEN_WELCOME_EVENT, show);
    let seen = true;
    try {
      seen = localStorage.getItem(SEEN_KEY) === "1";
    } catch {}
    // /?jury ouvre directement la visite guidée : pas d'accueil en plus
    if (!seen && !new URLSearchParams(window.location.search).has("jury")) show();
    return () => window.removeEventListener(OPEN_WELCOME_EVENT, show);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!open) return null;

  function close() {
    try {
      localStorage.setItem(SEEN_KEY, "1");
    } catch {}
    setOpen(false);
  }
  const startTour = () => {
    close();
    window.dispatchEvent(new Event(OPEN_TOUR_EVENT));
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-3" role="dialog" aria-modal="true" aria-labelledby="welcome-title">
      <div className="absolute inset-0 bg-night/85 backdrop-blur-sm" onClick={close} />
      <div className="panel relative max-h-[92vh] w-full max-w-2xl overflow-y-auto p-6 sm:p-8">
        <p className="eyebrow !text-ember">{t("Musée des réussites de l'Humanité · Salle 12")}</p>
        <h2 id="welcome-title" className="mt-3 font-display text-3xl leading-tight font-bold sm:text-4xl">
          {t("Le bracelet qui a ramené un explorateur vivant du désert")}
        </h2>
        <p className="mt-3 leading-relaxed text-sand-dim">
          {t("En 2030, un explorateur traverse seul le désert du Namib. Ce site est le jumeau numérique de son bracelet : vous voyez en direct ce que le bracelet mesure, et comment il réagit au danger.")}
        </p>

        <ol className="mt-6 grid gap-3 sm:grid-cols-3">
          {STEPS.map(({ Icon, title, text }) => (
            <li key={title} className="rounded-2xl border border-line bg-night-2/60 p-4">
              <Icon className="text-2xl text-ember" />
              <h3 className="mt-2 font-display text-lg leading-tight font-semibold">{t(title)}</h3>
              <p className="mt-1 text-sm leading-relaxed text-sand-dim">{t(text)}</p>
            </li>
          ))}
        </ol>

        <p className="mt-5 flex items-start gap-2 rounded-xl border border-ember/30 bg-ember/[0.07] p-3 text-sm">
          <IconHeart className="mt-0.5 shrink-0 text-ember" />
          <span>
            {t("À essayer : le bouton rouge « Simuler un dépassement » sur le tableau de bord. Les mesures sont simulées, mais réalistes.")}
          </span>
        </p>

        <div className="mt-6 flex flex-col gap-2 sm:flex-row-reverse">
          <button onClick={startTour} className="btn flex-1 !border-ember !bg-ember !py-3 text-base font-semibold !text-night" autoFocus>
            ▶ {t("Visite guidée (2 min)")}
          </button>
          <button onClick={close} className="btn flex-1 !py-3 text-base">
            {t("Explorer seul")}
          </button>
        </div>
      </div>
    </div>
  );
}

/** Petite phrase au-dessus d'une zone : « ce que vous voyez ici ». */
export function Hint({ children }: { children: string }) {
  const { t } = useLang();
  return (
    <p className="fatigue-hide mb-2 flex items-center gap-2 text-sm text-sand-mute">
      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-ember/40 font-mono text-[0.7rem] text-ember">
        ?
      </span>
      {t(children)}
    </p>
  );
}
