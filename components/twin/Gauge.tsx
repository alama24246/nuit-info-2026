import { useLang } from "@/lib/i18n/LangProvider";
import type { SensorConfig, Status } from "@/lib/twin/types";

// Jauge en demi-cercle : zones normale / alerte / critique tirées des seuils du capteur.

const ZONE = { ok: "var(--color-ok)", warn: "var(--color-warn)", crit: "var(--color-crit)" };
const R = 80;
const CX = 100;
const CY = 100;

/** position (0..1) d'une valeur sur la jauge */
function ratio(s: SensorConfig, v: number) {
  return Math.min(1, Math.max(0, (v - s.min) / (s.max - s.min)));
}

/** point sur l'arc : 0 = gauche, 1 = droite */
function point(p: number, r = R) {
  const a = Math.PI * (1 - p);
  return { x: CX + r * Math.cos(a), y: CY - r * Math.sin(a) };
}

function arc(from: number, to: number) {
  const a = point(from);
  const b = point(to);
  return `M ${a.x} ${a.y} A ${R} ${R} 0 0 1 ${b.x} ${b.y}`;
}

export function Gauge({ sensor, value, status }: { sensor: SensorConfig; value: number | null; status: Status }) {
  const { t } = useLang();
  const th = sensor.thresholds;
  // zones dans l'ordre de gauche à droite
  let zones: { from: number; to: number; color: string }[] = [{ from: 0, to: 1, color: ZONE.ok }];
  if (th) {
    const w = ratio(sensor, th.warn);
    const c = ratio(sensor, th.crit);
    zones =
      th.direction === "high"
        ? [
            { from: 0, to: w, color: ZONE.ok },
            { from: w, to: c, color: ZONE.warn },
            { from: c, to: 1, color: ZONE.crit },
          ]
        : [
            { from: 0, to: c, color: ZONE.crit },
            { from: c, to: w, color: ZONE.warn },
            { from: w, to: 1, color: ZONE.ok },
          ];
  }

  const p = value === null ? null : ratio(sensor, value);
  const tip = p === null ? null : point(p, R - 18);

  return (
    <figure className="flex flex-col items-center">
      <svg viewBox="0 0 200 120" style={{ direction: "ltr" }} className="w-full max-w-[260px]" role="img"
        aria-label={`${t(sensor.label)} : ${value === null ? t("pas de donnée") : `${value.toFixed(sensor.decimals)} ${sensor.unit}`}`}>
        {zones.map((z, i) => (
          <path key={i} d={arc(z.from, z.to)} stroke={z.color} strokeWidth={14} fill="none" opacity={0.85} />
        ))}
        {tip && (
          <line
            x1={CX} y1={CY} x2={tip.x} y2={tip.y}
            stroke="currentColor" strokeWidth={4} strokeLinecap="round"
            style={{ transition: "all 0.6s ease-out" }}
          />
        )}
        <circle cx={CX} cy={CY} r={7} fill="currentColor" />
        <text x={CX - R} y={CY + 16} fontSize={10} textAnchor="middle" fill="currentColor" opacity={0.6}>{sensor.min}</text>
        <text x={CX + R} y={CY + 16} fontSize={10} textAnchor="middle" fill="currentColor" opacity={0.6}>{sensor.max}</text>
      </svg>
      <figcaption className="-mt-1 text-center">
        <span className="text-3xl font-bold tabular-nums" style={{ color: status === "warn" || status === "crit" ? ZONE[status] : undefined }}>
          {value === null ? "—" : value.toFixed(sensor.decimals)}
        </span>
        <span className="ms-1 opacity-60">
{sensor.unit}</span>
      </figcaption>
    </figure>
  );
}
