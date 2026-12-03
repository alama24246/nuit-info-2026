"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { DEVICE } from "@/lib/twin/config";
import { snapshot } from "@/lib/twin/simulator";
import type { DeviceSnapshot, Status } from "@/lib/twin/types";

// Panneau d'état en direct du cockpit : lit le jumeau du bracelet KUISEB chaque seconde.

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
    title: "ATTENTION",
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
  const [snap, setSnap] = useState<DeviceSnapshot | null>(null);

  useEffect(() => {
    const read = () => setSnap(snapshot(DEVICE, Date.now()));
    const first = setTimeout(read, 0);
    const id = setInterval(read, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, []);

  if (!snap) {
    return <div className="panel h-[340px] animate-pulse" aria-label="Connexion au bracelet…" />;
  }

  const v = VERDICT[snap.status];
  const day = Math.min(MISSION_DAYS, Math.max(1, Math.floor((snap.t - MISSION_START) / 86_400_000) + 1));
  const localTime = new Date(snap.t).toLocaleTimeString("fr-FR", {
    timeZone: "Africa/Windhoek",
    hour: "2-digit",
    minute: "2-digit",
  });
  const worst = snap.readings.find((r) => r.status === snap.status && snap.status !== "ok");
  const worstSensor = worst && DEVICE.sensors.find((s) => s.id === worst.sensorId);

  return (
    <div className="grid gap-4 lg:grid-cols-[1.1fr_1fr]">
      {/* Verdict géant : lisible en une seconde, même épuisé */}
      <section className={`panel relative overflow-hidden border-2 p-6 sm:p-8 ${v.ring}`} aria-live="polite">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
          <p className="eyebrow">État de l&apos;explorateur</p>
          <p className="font-mono text-xs text-sand-mute">
            JOUR {day}/{MISSION_DAYS} · {localTime} heure locale
          </p>
        </div>
        <p className={`mt-4 font-display text-6xl font-bold tracking-tight sm:text-7xl ${v.tone}`}>{v.title}</p>
        <p className="mt-3 max-w-md text-lg text-sand-dim">{v.text}</p>
        {worstSensor?.alertAction && (
          <p className="mt-4 rounded-xl border border-line bg-night-2 p-3 text-sm">
            <span className="eyebrow mr-2 !text-ember">Consigne</span>
            {worstSensor.alertAction}
          </p>
        )}
        <div className="mt-6 h-2 overflow-hidden rounded-full bg-night-2" aria-label={`Mission : jour ${day} sur ${MISSION_DAYS}`}>
          <div className="h-full rounded-full bg-gradient-to-r from-ember-deep to-ember" style={{ width: `${(day / MISSION_DAYS) * 100}%` }} />
        </div>
        <p className="mt-2 font-mono text-xs text-sand-mute">
          Progression de la mission « Seul dans le Namib » — {MISSION_DAYS - day} jours restants
        </p>
      </section>

      {/* Constantes en direct */}
      <section className="grid grid-cols-2 gap-3" aria-label="Mesures en direct du bracelet">
        {DEVICE.sensors.map((s) => {
          const r = snap.readings.find((x) => x.sensorId === s.id)!;
          const tone =
            r.status === "crit" ? "text-crit" : r.status === "warn" ? "text-warn" : r.status === "offline" ? "text-sand-mute" : "text-sand";
          return (
            <div key={s.id} className="panel p-4">
              <p className="eyebrow flex items-center gap-2">
                <span className="inline-block h-1.5 w-1.5 rounded-full" style={{ background: s.color }} />
                {s.label}
              </p>
              <p className={`mt-2 font-mono text-3xl font-semibold tabular-nums ${tone}`}>
                {r.value === null ? "—" : r.value.toFixed(s.decimals)}
                <span className="ml-1 text-sm font-normal text-sand-mute">{s.unit}</span>
              </p>
            </div>
          );
        })}
        <Link
          href="/jumeau"
          className="panel group flex flex-col justify-between p-4 transition hover:border-ember/60"
        >
          <p className="eyebrow !text-ember">Bracelet KUISEB</p>
          <p className="font-display text-lg font-semibold leading-tight">
            Ouvrir le jumeau numérique <span className="inline-block transition group-hover:translate-x-1">→</span>
          </p>
        </Link>
      </section>
    </div>
  );
}
