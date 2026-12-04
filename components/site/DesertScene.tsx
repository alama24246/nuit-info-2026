"use client";

import { useEffect, useState } from "react";
import { useTwin } from "@/components/twin/TwinProvider";
import { useLang } from "@/lib/i18n/LangProvider";
import type { Status } from "@/lib/twin/types";

// « Le désert vivant » : une scène animée qui raconte ce que vit l'explorateur, en direct.
// Tout vient des mesures du bracelet :
//  - l'heure de Namibie place le soleil (ou la lune et les étoiles) et colore le ciel ;
//  - la température de l'air fait onduler l'horizon (mirage de chaleur) ;
//  - le vent fait passer une tempête de sable plus ou moins forte ;
//  - le niveau d'alerte décide du comportement de l'explorateur : il marche, ralentit, ou court s'abriter sous la tente.

const W = 1200;
const H = 340;
const GROUND = 268; // hauteur du sol au premier plan
const TENT_X = 205;
const PATROL = [420, 600, 740, 520, 860, 660]; // points de sa marche (restent visibles sur téléphone)
const WELL_X = 1010;

/** heure de Namibie (UTC+2) en heures décimales */
const namibHour = (t: number) => (((t / 3_600_000 + 2) % 24) + 24) % 24;

/** pseudo-aléatoire stable (pas de Math.random pendant le rendu) */
const rnd = (i: number, k = 1) => {
  const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

type Sky = { top: string; bottom: string; sand: [string, string, string]; night: number };

function skyAt(h: number): Sky {
  if (h < 5 || h >= 20.5) return { top: "#050817", bottom: "#1b2240", sand: ["#2b2333", "#3a2c35", "#4a3736"], night: 1 };
  if (h < 7) return { top: "#2a2350", bottom: "#f29a5c", sand: ["#7a4a3a", "#9c5a3c", "#b86e43"], night: 0.35 };
  if (h < 17.5) {
    // en pleine journée, plus il est tard (après-midi) plus le ciel est blanchi par la chaleur
    return { top: "#3d8fd1", bottom: "#f6dcae", sand: ["#d58a4e", "#e49a57", "#f0b56f"], night: 0 };
  }
  return { top: "#3a2a5c", bottom: "#ff8a4c", sand: ["#9a4f34", "#bd6237", "#d8783f"], night: 0.25 };
}

function sunPos(h: number) {
  const p = (h - 6) / 13; // le soleil se lève vers 6 h et se couche vers 19 h en été austral
  return { x: 80 + p * (W - 160), y: 250 - Math.sin(Math.PI * Math.min(1, Math.max(0, p))) * 210, up: p > -0.03 && p < 1.03 };
}

function moonPos(h: number) {
  const nh = (h + 24 - 19) % 24; // la lune traverse le ciel de 19 h à 6 h
  const p = nh / 11;
  return { x: 80 + p * (W - 160), y: 230 - Math.sin(Math.PI * Math.min(1, p)) * 170, up: p <= 1 };
}

export function DesertScene() {
  const { last, simulateBreach, repair, anomalies } = useTwin();
  const { t, locale } = useLang();

  const status: Status = last?.status ?? "ok";
  const value = (id: string) => last?.readings.find((r) => r.sensorId === id)?.value ?? null;
  const air = value("air") ?? 30;
  const wind = value("vent") ?? 10;
  const body = value("corps") ?? 37;
  const danger = status === "crit";
  const careful = status === "warn";

  // l'explorateur choisit un nouveau point de marche toutes les quelques secondes
  const [step, setStep] = useState(0);
  // aperçu d'une autre heure (pour la démo : aube, midi, coucher, nuit) ; null = heure réelle
  const [preview, setPreview] = useState<number | null>(null);
  useEffect(() => {
    if (danger) return;
    const id = setInterval(() => setStep((s) => s + 1), careful ? 9000 : 6000);
    return () => clearInterval(id);
  }, [danger, careful]);

  if (!last) return <div className="skeleton h-[260px] rounded-2xl sm:h-[300px]" />;

  const h = preview ?? namibHour(last.t);
  const stormOn = anomalies.some((a) => a.sensorId === "vent");
  const sky = skyAt(h);
  const sun = sunPos(h);
  const moon = moonPos(h);

  const target = danger ? TENT_X + 4 : PATROL[step % PATROL.length];
  const prev = PATROL[(step + PATROL.length - 1) % PATROL.length];
  const facingLeft = target < prev || danger;
  const haze = Math.max(0, Math.min(14, (air - 31) * 1.6)); // mirage : plus il fait chaud, plus l'horizon ondule
  const storm = Math.max(0, Math.min(1, (wind - 15) / 25)); // 0 = calme, 1 = tempête de sable
  const grains = Math.round(18 + storm * 110);
  const sweating = body >= 37.8 || air >= 37;

  const story = danger
    ? t("Danger : il court s'abriter sous la tente et attend la consigne.")
    : careful
      ? t("Vigilance : il ralentit, boit de l'eau et reste près du camp.")
      : sky.night === 1
        ? t("Nuit calme : il marche à la fraîche vers le puits.")
        : t("Tout va bien : il poursuit sa marche dans les dunes.");

  const time =
    preview === null
      ? new Date(last.t).toLocaleTimeString(locale, { timeZone: "Africa/Windhoek", hour: "2-digit", minute: "2-digit" })
      : `${String(Math.floor(preview) % 24).padStart(2, "0")}:${String(Math.round((preview % 1) * 60)).padStart(2, "0")}`;

  return (
    <section
      className={`desert-scene panel relative overflow-hidden !p-0 ${danger ? "border-crit/60" : careful ? "border-warn/50" : ""}`}
      aria-label={t("Le désert vivant : la scène montre en direct ce que vit l'explorateur")}
    >
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMinYMid slice" className="block h-[260px] w-full sm:h-[300px]" role="img" aria-label={story}>
        <defs>
          <linearGradient id="ds-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" style={{ stopColor: sky.top, transition: "stop-color 2s" }} />
            <stop offset="1" style={{ stopColor: sky.bottom, transition: "stop-color 2s" }} />
          </linearGradient>
          <radialGradient id="ds-sun">
            <stop offset="0" stopColor="#fff7d6" />
            <stop offset="0.35" stopColor="#ffd36b" />
            <stop offset="1" stopColor="#ff9d3c" stopOpacity="0" />
          </radialGradient>
          <filter id="ds-haze" x="-5%" y="-20%" width="110%" height="140%">
            <feTurbulence type="fractalNoise" baseFrequency="0.008 0.09" numOctaves="1" seed="3">
              <animate attributeName="baseFrequency" dur="5s" values="0.008 0.09;0.01 0.12;0.008 0.09" repeatCount="indefinite" />
            </feTurbulence>
            <feDisplacementMap in="SourceGraphic" scale={haze} xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </defs>

        {/* ciel */}
        <rect width={W} height={H} fill="url(#ds-sky)" />

        {/* étoiles (la nuit) */}
        <g style={{ opacity: sky.night, transition: "opacity 2s" }}>
          {Array.from({ length: 70 }, (_, i) => (
            <circle
              key={i}
              cx={rnd(i) * W}
              cy={rnd(i, 2) * 190}
              r={rnd(i, 3) * 1.3 + 0.3}
              fill="#fff"
              className="ds-twinkle"
              style={{ animationDelay: `${rnd(i, 4) * 4}s` }}
            />
          ))}
        </g>

        {/* soleil ou lune */}
        {sun.up && sky.night < 1 && (
          <g style={{ transform: `translate(${sun.x}px, ${sun.y}px)`, transition: "transform 2s" }}>
            <circle r="90" fill="url(#ds-sun)" opacity={0.55 + Math.min(0.4, Math.max(0, air - 29) / 12)} />
            <circle r="26" fill="#fff3c4" />
          </g>
        )}
        {moon.up && sky.night > 0.3 && (
          <g style={{ transform: `translate(${moon.x}px, ${moon.y}px)`, transition: "transform 2s" }}>
            <circle r="40" fill="#cdd6ff" opacity="0.12" />
            <circle r="17" fill="#eef1ff" />
            <circle r="17" cx="7" cy="-4" fill={sky.top} opacity="0.9" />
          </g>
        )}

        {/* dunes lointaines (elles ondulent avec la chaleur) */}
        <g filter={haze > 0.5 ? "url(#ds-haze)" : undefined}>
          <path d={`M0 200 C 150 150, 260 170, 380 185 S 620 140, 760 170 S 1000 150, 1200 175 L1200 ${H} L0 ${H} Z`} fill={sky.sand[0]} style={{ transition: "fill 2s" }} />
          <path d={`M0 228 C 180 190, 330 215, 470 222 S 760 185, 900 212 S 1100 200, 1200 214 L1200 ${H} L0 ${H} Z`} fill={sky.sand[1]} style={{ transition: "fill 2s" }} />
        </g>

        {/* puits au loin : le but de sa marche */}
        <g transform={`translate(${WELL_X}, ${GROUND - 26})`} opacity="0.9">
          <rect x="-14" y="0" width="28" height="18" rx="3" fill="#6b4a33" />
          <path d="M-18 -18 L18 -18 M-12 -18 L-12 0 M12 -18 L12 0" stroke="#4a3322" strokeWidth="3" />
        </g>

        {/* sol du premier plan */}
        <path d={`M0 ${GROUND} C 220 248, 420 280, 640 262 S 1000 250, 1200 266 L1200 ${H} L0 ${H} Z`} fill={sky.sand[2]} style={{ transition: "fill 2s" }} />

        {/* tente (l'abri) */}
        <g transform={`translate(${TENT_X}, ${GROUND - 4})`}>
          <ellipse cx="0" cy="8" rx="95" ry="10" fill="#000" opacity="0.18" />
          <path d="M-80 6 L0 -78 L80 6 Z" fill="#e8dcc4" />
          <path d="M0 -78 L80 6 L30 6 Z" fill="#c9b796" />
          <path d="M-18 6 L0 -44 L18 6 Z" fill="#5b3f2a" />
          <path d="M0 -78 L0 -96" stroke="#6b4a33" strokeWidth="3" />
          <path d="M0 -96 L22 -90 L0 -84 Z" fill="#ff7a2f" className="ds-flag" />
          {danger && <circle cx="0" cy="-50" r="5" fill="#ff4d3d" className="animate-ping" />}
        </g>

        {/* l'explorateur */}
        <g
          style={{
            transform: `translate(${target}px, ${GROUND - 2}px)`,
            transition: `transform ${danger ? 2.4 : careful ? 8 : 5.5}s ${danger ? "cubic-bezier(.3,.1,.3,1)" : "linear"}`,
          }}
        >
          <g style={{ transform: `scaleX(${facingLeft ? -1 : 1})` }} className={danger ? "ds-sit" : "ds-walk"}>
            <ellipse cx="0" cy="2" rx="16" ry="3.5" fill="#000" opacity="0.2" />
            {/* jambes */}
            <path className="ds-leg-a" d="M0 -22 L-5 0" stroke="#3b2a20" strokeWidth="4" strokeLinecap="round" />
            <path className="ds-leg-b" d="M0 -22 L5 0" stroke="#2c2018" strokeWidth="4" strokeLinecap="round" />
            {/* sac à dos */}
            <rect x="-11" y="-42" width="8" height="15" rx="2" fill="#7a5235" />
            {/* corps */}
            <path d="M0 -44 L0 -22" stroke="#d9c39b" strokeWidth="9" strokeLinecap="round" />
            {/* bras */}
            <path className="ds-arm" d="M1 -40 L7 -28" stroke="#c9a77a" strokeWidth="3.5" strokeLinecap="round" />
            {/* tête et chapeau */}
            <circle cx="1" cy="-51" r="6" fill="#c08a5e" />
            <path d="M-9 -54 L11 -54 L6 -59 L-4 -59 Z" fill="#8a6a43" />
            {/* sueur quand il a trop chaud */}
            {sweating && (
              <>
                <path className="ds-sweat" d="M9 -50 q2 4 0 5 q-2 -1 0 -5z" fill="#8fd3ff" />
                <path className="ds-sweat ds-sweat-2" d="M-7 -48 q2 4 0 5 q-2 -1 0 -5z" fill="#8fd3ff" />
              </>
            )}
            {/* gourde quand il est en vigilance */}
            {careful && <rect x="6" y="-40" width="4" height="8" rx="1.5" fill="#4aa3d8" />}
          </g>
        </g>

        {/* traînée de sable du vent au ras du sol */}
        <g opacity={0.25 + storm * 0.5}>
          {Array.from({ length: 6 }, (_, i) => (
            <path
              key={i}
              d={`M-200 ${GROUND + 10 + i * 9} q 150 -8 300 0 t 300 0`}
              stroke="#f7e2bd"
              strokeWidth="1.5"
              fill="none"
              className="ds-gust"
              style={{ animationDuration: `${(6 - storm * 3.5) * (1 + rnd(i, 5))}s`, animationDelay: `${-rnd(i, 6) * 6}s` }}
            />
          ))}
        </g>

        {/* tempête de sable : grains qui traversent l'écran + voile ocre */}
        <rect width={W} height={H} fill="#c98a4b" style={{ opacity: storm * 0.42, transition: "opacity 1.5s" }} />
        <g>
          {Array.from({ length: grains }, (_, i) => (
            <circle
              key={i}
              cx={-20}
              cy={rnd(i, 7) * H}
              r={rnd(i, 8) * 1.8 + 0.6}
              fill="#f3d6a4"
              opacity={0.35 + rnd(i, 9) * 0.5}
              className="ds-grain"
              style={{
                animationDuration: `${(4.5 - storm * 3.2) * (0.6 + rnd(i, 10) * 0.8)}s`,
                animationDelay: `${-rnd(i, 11) * 5}s`,
              }}
            />
          ))}
        </g>
      </svg>

      {/* légende : ce qui se passe, en une phrase */}
      <div className="flex flex-wrap items-end justify-between gap-2 p-3 sm:pointer-events-none sm:absolute sm:inset-x-5 sm:bottom-4 sm:p-0">
        <p
          className={`max-w-xl rounded-xl px-3 py-2 text-sm font-semibold backdrop-blur-md sm:text-base ${
            danger ? "bg-crit/85 text-white" : careful ? "bg-warn/90 text-night" : "bg-night/65 text-sand"
          }`}
          aria-live="polite"
        >
          {story}
        </p>
        <p className="rounded-xl bg-night/65 px-3 py-1.5 font-mono text-xs text-sand backdrop-blur-md">
          {t("{time} en Namibie", { time })} · {Math.round(air)} °C · {t("vent {n} km/h", { n: Math.round(wind) })}
        </p>
      </div>
      <p className="eyebrow pointer-events-none absolute start-4 top-3 hidden rounded-md bg-night/55 px-2 py-1 !text-sand backdrop-blur-md sm:block">
        {preview === null ? t("Le désert vivant · en direct") : t("Le désert vivant · aperçu")}
      </p>

      {/* commandes de démo : voyager dans la journée, déclencher une tempête */}
      <div className="absolute end-3 top-3 flex flex-wrap items-center justify-end gap-2 sm:end-4">
        <label className="flex items-center gap-2 rounded-xl bg-night/65 px-3 py-1.5 text-xs text-sand backdrop-blur-md">
          <span className="hidden sm:inline">{t("Heure")}</span>
          <input
            type="range"
            min={0}
            max={23.75}
            step={0.25}
            value={h}
            onChange={(e) => setPreview(Number(e.target.value))}
            className="w-24 accent-ember sm:w-32"
            aria-label={t("Voir le désert à une autre heure")}
          />
          {preview !== null && (
            <button type="button" onClick={() => setPreview(null)} className="font-semibold text-ember hover:underline">
              {t("Direct")}
            </button>
          )}
        </label>
        <button
          type="button"
          onClick={() => (stormOn ? repair() : simulateBreach("vent"))}
          className="rounded-xl bg-night/65 px-3 py-1.5 text-xs font-semibold text-sand backdrop-blur-md hover:text-ember"
          aria-pressed={stormOn}
        >
          {stormOn ? t("Calmer le vent") : t("Tempête de sable")}
        </button>
      </div>
    </section>
  );
}
