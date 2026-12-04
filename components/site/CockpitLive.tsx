"use client";

import { DEVICE } from "@/lib/twin/config";
import type { Status } from "@/lib/twin/types";
import { useTwin } from "@/components/twin/TwinProvider";
import { useLang } from "@/lib/i18n/LangProvider";

// Verdict géant du cockpit : l'état du visiteur de la salle 12, lisible en une seconde.
// Une séance immersive dure 20 minutes ; la salle rejoue la journée du Namib à l'heure de Namibie.

const SESSION_MIN = 20;

const VERDICT: Record<Status, { title: string; text: string; tone: string; ring: string }> = {
  ok: {
    title: "SÛR",
    text: "Tous les signaux sont dans le vert. Le visiteur profite de l'expédition.",
    tone: "text-ok",
    ring: "border-ok/40",
  },
  warn: {
    title: "VIGILANCE",
    text: "Un paramètre sort de la zone normale. La salle adoucit ses effets.",
    tone: "text-warn",
    ring: "border-warn/50",
  },
  crit: {
    title: "DANGER",
    text: "Seuil critique dépassé : la salle réagit toute seule et un médiateur arrive.",
    tone: "text-crit",
    ring: "border-crit/60 alarm-glow",
  },
  offline: {
    title: "SIGNAL PERDU",
    text: "Le bracelet ne répond plus. Un médiateur vérifie sa batterie et sa liaison radio.",
    tone: "text-sand-dim",
    ring: "border-line",
  },
};

export function CockpitLive() {
  const { last } = useTwin();
  const { t, locale } = useLang();
  if (!last) return <div className="skeleton h-[300px] rounded-2xl" aria-label={t("Connexion au bracelet…")} />;

  const v = VERDICT[last.status];
  const minute = Math.floor(last.t / 60_000) % SESSION_MIN; // minute écoulée dans la séance en cours
  const localTime = new Date(last.t).toLocaleTimeString(locale, {
    timeZone: "Africa/Windhoek",
    hour: "2-digit",
    minute: "2-digit",
  });
  const worst = last.readings.find((r) => r.status === last.status && last.status !== "ok");
  const worstSensor = worst && DEVICE.sensors.find((s) => s.id === worst.sensorId);

  return (
    <section className={`panel relative h-full overflow-hidden border-2 p-6 sm:p-8 ${v.ring}`} aria-live="polite">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <p className="eyebrow">{t("État du visiteur · salle 12")}</p>
        <p className="font-mono text-xs text-sand-mute">
          {t("{time} dans le Namib rejoué", { time: localTime })}
        </p>
      </div>
      <p className={`mt-4 font-display text-6xl font-bold tracking-tight transition-colors sm:text-7xl ${v.tone}`}>{t(v.title)}</p>
      <p className="mt-3 max-w-md text-lg text-sand-dim">{t(v.text)}</p>
      {worstSensor?.alertAction && (
        <p className="mt-4 rounded-xl border border-line bg-night-2 p-3 text-sm">
          <span className="eyebrow me-2 !text-ember">{t("Réaction de la salle")}</span>
          {t(worstSensor.alertAction)}
        </p>
      )}
      <div className="mt-6 h-2 overflow-hidden rounded-full bg-night-2" aria-label={t("Séance : minute {m} sur {total}", { m: minute + 1, total: SESSION_MIN })}>
        <div className="h-full rounded-full bg-gradient-to-r from-ember-deep to-ember rtl:bg-gradient-to-l" style={{ width: `${((minute + 1) / SESSION_MIN) * 100}%` }} />
      </div>
      <p className="mt-2 font-mono text-xs text-sand-mute">
        {t("Séance immersive de {total} min — {n} min restantes", { total: SESSION_MIN, n: SESSION_MIN - minute - 1 })}

      </p>
    </section>
  );
}
