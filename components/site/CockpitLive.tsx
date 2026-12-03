"use client";

import { DEVICE } from "@/lib/twin/config";
import type { Status } from "@/lib/twin/types";
import { useTwin } from "@/components/twin/TwinProvider";
import { useLang } from "@/lib/i18n/LangProvider";

// Verdict géant du cockpit : lisible en une seconde, même épuisé.

const MISSION_START = Date.UTC(2026, 10, 1); // 1er novembre 2026
const MISSION_DAYS = 121;

const VERDICT: Record<Status, { title: string; text: string; tone: string; ring: string }> = {
  ok: {
    title: "SÛR",
    text: "Tous les signaux sont dans le vert. Tu peux te concentrer sur ta mission.",
    tone: "text-ok",
    ring: "border-ok/40",
  },
  warn: {
    title: "VIGILANCE",
    text: "Un paramètre sort de la zone normale. Lis la consigne ci-dessous.",
    tone: "text-warn",
    ring: "border-warn/50",
  },
  crit: {
    title: "DANGER",
    text: "Seuil critique dépassé. Applique la consigne tout de suite, le QG est prévenu.",
    tone: "text-crit",
    ring: "border-crit/60 alarm-glow",
  },
  offline: {
    title: "SIGNAL PERDU",
    text: "Le bracelet ne répond plus. Vérifie sa batterie et sa liaison radio.",
    tone: "text-sand-dim",
    ring: "border-line",
  },
};

export function CockpitLive() {
  const { last } = useTwin();
  const { t, locale } = useLang();
  if (!last) return <div className="skeleton h-[300px] rounded-2xl" aria-label={t("Connexion au bracelet…")} />;

  const v = VERDICT[last.status];
  const day = Math.min(MISSION_DAYS, Math.max(1, Math.floor((last.t - MISSION_START) / 86_400_000) + 1));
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
        <p className="eyebrow">{t("État de l'explorateur")}</p>
        <p className="font-mono text-xs text-sand-mute">
          {t("JOUR {day}/{total} · {time} en Namibie", { day, total: MISSION_DAYS, time: localTime })}
        </p>
      </div>
      <p className={`mt-4 font-display text-6xl font-bold tracking-tight transition-colors sm:text-7xl ${v.tone}`}>{t(v.title)}</p>
      <p className="mt-3 max-w-md text-lg text-sand-dim">{t(v.text)}</p>
      {worstSensor?.alertAction && (
        <p className="mt-4 rounded-xl border border-line bg-night-2 p-3 text-sm">
          <span className="eyebrow me-2 !text-ember">{t("Consigne")}</span>
          {t(worstSensor.alertAction)}
        </p>
      )}
      <div className="mt-6 h-2 overflow-hidden rounded-full bg-night-2" aria-label={t("Mission : jour {day} sur {total}", { day, total: MISSION_DAYS })}>
        <div className="h-full rounded-full bg-gradient-to-r from-ember-deep to-ember rtl:bg-gradient-to-l" style={{ width: `${(day / MISSION_DAYS) * 100}%` }} />
      </div>
      <p className="mt-2 font-mono text-xs text-sand-mute">
        {t("Mission « Seul dans le Namib » — {n} jours restants", { n: MISSION_DAYS - day })}

      </p>
    </section>
  );
}
