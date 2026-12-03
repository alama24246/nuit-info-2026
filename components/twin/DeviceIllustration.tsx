// Dessin du bracelet KUISEB : l'écran, la LED et le bracelet reflètent l'état réel du jumeau.
import type { Status } from "@/lib/twin/types";

const LED: Record<Status, string> = {
  ok: "#6fdc8c",
  warn: "#ffc53d",
  crit: "#ff4d3d",
  offline: "#7d6c58",
};

const SCREEN: Record<Status, string> = {
  ok: "OK",
  warn: "ATTENTION",
  crit: "DANGER",
  offline: "---",
};

export function DeviceIllustration({ status, battery }: { status: Status; battery: number }) {
  const color = LED[status];
  const pulse = status === "crit" ? "animate-ping" : "";
  return (
    <svg viewBox="0 0 160 190" className="mx-auto h-48 w-auto" role="img" aria-label={`Bracelet connecté, état ${SCREEN[status]}`}>
      {/* sangle */}
      <rect x="52" y="0" width="56" height="190" rx="14" fill="#3a2c22" />
      {[14, 26, 38, 152, 164, 176].map((y) => (
        <rect key={y} x="74" y={y} width="12" height="5" rx="2.5" fill="#0f0b09" opacity="0.7" />
      ))}
      {/* ondes radio vers le QG */}
      {status !== "offline" &&
        [62, 72].map((r) => (
          <path
            key={r}
            d={`M${80 + r * 0.55},${95 - r * 0.55} A${r},${r} 0 0 1 ${80 + r * 0.55},${95 + r * 0.55}`}
            fill="none"
            stroke={color}
            strokeWidth="2"
            opacity="0.55"
            className="animate-pulse"
          />
        ))}
      {/* boîtier */}
      <rect x="28" y="45" width="104" height="100" rx="26" fill="#241b16" stroke="#7d6c58" strokeWidth="2" />
      <rect x="132" y="78" width="6" height="16" rx="3" fill="#7d6c58" />
      {/* écran */}
      <rect x="40" y="57" width="80" height="76" rx="18" fill="#0f0b09" />
      <rect x="40" y="57" width="80" height="76" rx="18" fill={color} opacity="0.12" />
      <text x="80" y="88" textAnchor="middle" fontSize={status === "warn" ? 11 : 15} fontWeight="700" fill={color} fontFamily="var(--font-chakra)">
        {SCREEN[status]}
      </text>
      {/* tracé cardiaque */}
      <path
        d="M48 106 L62 106 L67 97 L73 115 L78 101 L82 106 L112 106"
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinejoin="round"
        opacity="0.8"
      />
      {/* batterie */}
      <rect x="64" y="116" width="28" height="9" rx="2" fill="none" stroke="#b8a385" strokeWidth="1.2" />
      <rect x="92" y="119" width="2" height="3" fill="#b8a385" />
      <rect x="65.5" y="117.5" width={(25 * battery) / 100} height="6" rx="1" fill={battery < 25 ? "#ff4d3d" : "#6fdc8c"} />
      {/* LED */}
      <circle cx="80" cy="50" r="3.5" fill={color} />
      <circle cx="80" cy="50" r="3.5" fill={color} className={pulse} opacity="0.6" />
    </svg>
  );
}
