// Dessin de l'objet connecté : la LED et l'écran reflètent l'état réel du jumeau.
import type { Status } from "@/lib/twin/types";

const LED: Record<Status, string> = {
  ok: "#10b981",
  warn: "#eab308",
  crit: "#dc2626",
  offline: "#a1a1aa",
};

export function DeviceIllustration({ status, battery }: { status: Status; battery: number }) {
  const color = LED[status];
  const blink = status === "crit" ? "animate-ping" : "";
  return (
    <svg viewBox="0 0 160 180" className="mx-auto h-44 w-auto" role="img" aria-label={`Objet connecté, état ${status}`}>
      {/* antenne + ondes */}
      <line x1="80" y1="34" x2="80" y2="12" stroke="currentColor" strokeWidth="3" opacity="0.6" />
      <circle cx="80" cy="10" r="4" fill="currentColor" opacity="0.6" />
      {status !== "offline" &&
        [14, 24].map((r) => (
          <path
            key={r}
            d={`M${80 - r},${10 - r / 2} A${r},${r} 0 0 1 ${80 + r},${10 - r / 2}`}
            fill="none"
            stroke={color}
            strokeWidth="2"
            opacity="0.7"
            className="animate-pulse"
          />
        ))}
      {/* boîtier */}
      <rect x="25" y="34" width="110" height="130" rx="18" fill="currentColor" opacity="0.08" />
      <rect x="25" y="34" width="110" height="130" rx="18" fill="none" stroke="currentColor" strokeWidth="2.5" opacity="0.5" />
      {/* écran */}
      <rect x="40" y="52" width="80" height="44" rx="6" fill={color} opacity="0.18" />
      <text x="80" y="80" textAnchor="middle" fontSize="15" fontWeight="700" fill={color}>
        {status === "ok" ? "OK" : status === "warn" ? "AÉRER" : status === "crit" ? "ALERTE" : "---"}
      </text>
      {/* grille d'aération */}
      {[110, 118, 126].map((y) => (
        <line key={y} x1="50" x2="110" y1={y} y2={y} stroke="currentColor" strokeWidth="3" strokeLinecap="round" opacity="0.25" />
      ))}
      {/* LED */}
      <circle cx="58" cy="146" r="6" fill={color} />
      <circle cx="58" cy="146" r="6" fill={color} className={blink} opacity="0.6" />
      {/* batterie */}
      <rect x="82" y="140" width="34" height="13" rx="3" fill="none" stroke="currentColor" strokeWidth="1.5" opacity="0.6" />
      <rect x="116" y="144" width="3" height="5" fill="currentColor" opacity="0.6" />
      <rect
        x="84"
        y="142"
        width={(30 * battery) / 100}
        height="9"
        rx="1.5"
        fill={battery < 25 ? "#dc2626" : "#10b981"}
      />
    </svg>
  );
}
