// Graphique SVG maison : aucune dépendance, léger (bon pour l'éco-conception).
import { useLang } from "@/lib/i18n/LangProvider";
import type { SensorConfig } from "@/lib/twin/types";

interface Props {
  sensor: SensorConfig;
  points: { t: number; v: number | null }[];
  height?: number;
  compact?: boolean;
  /** seconde série en pointillés (comparaison de périodes) */
  compare?: { t: number; v: number | null }[];
  /** libellés de l'axe du temps (début, fin) */
  xLabels?: [string, string];
}

export function LineChart({ sensor, points, height = 220, compact = false, compare, xLabels }: Props) {
  const { t } = useLang();
  const W = 600;
  const H = height;
  const pad = compact ? 2 : 32;
  const lo = sensor.min;
  const hi = sensor.max;
  // zoom vertical sur la plage utile (valeurs + seuils) pour bien voir les variations
  const vals = points.map((p) => p.v).filter((v): v is number => v !== null);
  const cmpVals = (compare ?? []).map((p) => p.v).filter((v): v is number => v !== null);
  const th = sensor.thresholds;
  const candidates = [...vals, ...cmpVals, ...(th && !compact ? [th.warn, th.crit] : [])];
  if (!candidates.length) candidates.push(lo, hi);
  const vMin = Math.max(lo, Math.min(...candidates) - (hi - lo) * 0.03);
  const vMax = Math.min(hi, Math.max(...candidates) + (hi - lo) * 0.03);
  const span = vMax - vMin || 1;

  const x = (i: number) => pad + (i / Math.max(points.length - 1, 1)) * (W - pad * 2);
  const y = (v: number) => H - pad - ((v - vMin) / span) * (H - pad * 2);

  // découpe la courbe en segments (une donnée manquante = trou dans la courbe)
  const toSegments = (pts: { v: number | null }[]) => {
    const xs = (i: number) => pad + (i / Math.max(pts.length - 1, 1)) * (W - pad * 2);
    const out: string[] = [];
    let cur = "";
    pts.forEach((p, i) => {
      if (p.v === null) {
        if (cur) out.push(cur);
        cur = "";
        return;
      }
      cur += `${cur ? "L" : "M"}${xs(i).toFixed(1)},${y(p.v).toFixed(1)}`;
    });
    if (cur) out.push(cur);
    return out;
  };
  const segments = toSegments(points);
  const cmpSegments = compare ? toSegments(compare) : [];
  // zone colorée sous la courbe (dernier segment continu)
  const lastSeg = segments[segments.length - 1];
  const area =
    !compact && lastSeg
      ? `${lastSeg}L${lastSeg.split("L").pop()!.replace(/^M/, "").split(",")[0]},${H - pad}L${lastSeg.replace(/^M/, "").split("L")[0].split(",")[0]},${H - pad}Z`
      : null;
  const gradId = `g-${sensor.id}-${compact ? "c" : "f"}`;

  const fmt = (v: number) => v.toFixed(sensor.decimals);
  const thLine = (v: number, color: string, label: string) =>
    v >= vMin && v <= vMax ? (
      <g key={label}>
        <line x1={pad} x2={W - pad} y1={y(v)} y2={y(v)} stroke={color} strokeDasharray="6 4" strokeWidth={1.5} />
        <text x={W - pad} y={y(v) - 4} textAnchor="end" fontSize={11} fill={color}>
          {label} {fmt(v)}
        </text>
      </g>
    ) : null;

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      style={{ direction: "ltr" }}
      className="h-auto w-full overflow-visible"
      role="img"
      aria-label={t("Courbe {sensor}, dernière valeur {value} {unit}", {
        sensor: t(sensor.label),
        value: vals.length ? fmt(vals[vals.length - 1]) : t("inconnue"),
        unit: sensor.unit,
      })}
    >
      {!compact && (
        <>
          {[0, 0.5, 1].map((k) => {
            const v = vMin + span * k;
            return (
              <g key={k}>
                <line x1={pad} x2={W - pad} y1={y(v)} y2={y(v)} stroke="currentColor" opacity={0.1} />
                <text x={pad - 4} y={y(v) + 4} textAnchor="end" fontSize={10} fill="currentColor" opacity={0.6}>
                  {fmt(v)}
                </text>
              </g>
            );
          })}
          {th && thLine(th.warn, "var(--color-warn)", t("alerte"))}
          {th && thLine(th.crit, "var(--color-crit)", t("critique"))}

        </>
      )}
      <defs>
        <linearGradient id={gradId} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={sensor.color} stopOpacity={0.28} />
          <stop offset="100%" stopColor={sensor.color} stopOpacity={0} />
        </linearGradient>
      </defs>
      {area && <path d={area} fill={`url(#${gradId})`} />}
      {cmpSegments.map((d, i) => (
        <path key={`c${i}`} d={d} fill="none" stroke="currentColor" strokeOpacity={0.45} strokeWidth={1.8} strokeDasharray="5 4" />
      ))}
      {xLabels && (
        <>
          <text x={pad} y={H - pad + 16} fontSize={10} fill="currentColor" opacity={0.55}>
            {xLabels[0]}
          </text>
          <text x={W - pad} y={H - pad + 16} fontSize={10} fill="currentColor" opacity={0.55} textAnchor="end">
            {xLabels[1]}
          </text>
        </>
      )}
      {segments.map((d, i) => (
        <path key={i} d={d} fill="none" stroke={sensor.color} strokeWidth={compact ? 2 : 2.5} strokeLinejoin="round" />
      ))}
      {!compact && points.length > 0 && points[points.length - 1].v !== null && (
        <circle
          cx={x(points.length - 1)}
          cy={y(points[points.length - 1].v as number)}
          r={4.5}
          fill={sensor.color}
          className="animate-pulse"
        />
      )}
    </svg>
  );
}
