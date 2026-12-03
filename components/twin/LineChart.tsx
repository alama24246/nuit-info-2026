// Graphique SVG maison : aucune dépendance, léger (bon pour l'éco-conception).
import type { SensorConfig } from "@/lib/twin/types";

interface Props {
  sensor: SensorConfig;
  points: { t: number; v: number | null }[];
  height?: number;
  compact?: boolean;
}

export function LineChart({ sensor, points, height = 220, compact = false }: Props) {
  const W = 600;
  const H = height;
  const pad = compact ? 2 : 32;
  const lo = sensor.min;
  const hi = sensor.max;
  // zoom vertical sur la plage utile (valeurs + seuils) pour bien voir les variations
  const vals = points.map((p) => p.v).filter((v): v is number => v !== null);
  const th = sensor.thresholds;
  const candidates = [...vals, ...(th && !compact ? [th.warn, th.crit] : [])];
  const vMin = Math.max(lo, Math.min(...candidates) - (hi - lo) * 0.03);
  const vMax = Math.min(hi, Math.max(...candidates) + (hi - lo) * 0.03);
  const span = vMax - vMin || 1;

  const x = (i: number) => pad + (i / Math.max(points.length - 1, 1)) * (W - pad * 2);
  const y = (v: number) => H - pad - ((v - vMin) / span) * (H - pad * 2);

  // découpe la courbe en segments (une donnée manquante = trou dans la courbe)
  const segments: string[] = [];
  let cur = "";
  points.forEach((p, i) => {
    if (p.v === null) {
      if (cur) segments.push(cur);
      cur = "";
      return;
    }
    cur += `${cur ? "L" : "M"}${x(i).toFixed(1)},${y(p.v).toFixed(1)}`;
  });
  if (cur) segments.push(cur);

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
      className="w-full h-auto"
      role="img"
      aria-label={`Courbe ${sensor.label}, dernière valeur ${
        vals.length ? fmt(vals[vals.length - 1]) : "inconnue"
      } ${sensor.unit}`}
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
          {th && thLine(th.warn, "#ffc53d", "alerte")}
          {th && thLine(th.crit, "#ff4d3d", "critique")}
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
