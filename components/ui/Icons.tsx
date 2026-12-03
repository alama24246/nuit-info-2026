// Jeu d'icônes maison (trait 1.8 px, style cohérent) : aucune dépendance à installer.
import type { SVGProps } from "react";

type P = SVGProps<SVGSVGElement>;

function Base({ children, ...p }: P) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden width="1em" height="1em" {...p}>
      {children}
    </svg>
  );
}

export const IconDashboard = (p: P) => (
  <Base {...p}>
    <rect x="3" y="3" width="7" height="9" rx="2" />
    <rect x="14" y="3" width="7" height="5" rx="2" />
    <rect x="14" y="12" width="7" height="9" rx="2" />
    <rect x="3" y="16" width="7" height="5" rx="2" />
  </Base>
);
export const IconPulse = (p: P) => (
  <Base {...p}>
    <path d="M3 12h4l2.5-6 4 12 2.5-6H21" />
  </Base>
);
export const IconChart = (p: P) => (
  <Base {...p}>
    <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
  </Base>
);
export const IconBell = (p: P) => (
  <Base {...p}>
    <path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15z" />
    <path d="M10 20a2 2 0 0 0 4 0" />
  </Base>
);
export const IconBellOff = (p: P) => (
  <Base {...p}>
    <path d="M8.5 5.2A6 6 0 0 1 18 11v4M6 11v5l-1.5 2H17" />
    <path d="M10 20a2 2 0 0 0 4 0M3 3l18 18" />
  </Base>
);
export const IconWatch = (p: P) => (
  <Base {...p}>
    <rect x="6" y="6" width="12" height="12" rx="3.5" />
    <path d="M9 6l1-3h4l1 3M9 18l1 3h4l1-3M12 9.5V12l1.5 1.5" />
  </Base>
);
export const IconMuseum = (p: P) => (
  <Base {...p}>
    <path d="M3 9.5 12 4l9 5.5M4.5 20h15M5 10.5h14" />
    <path d="M7 10.5v7M10.3 10.5v7M13.7 10.5v7M17 10.5v7M4 20v-2.5h16V20" />
  </Base>
);
export const IconInfo = (p: P) => (
  <Base {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 11v5M12 7.5v.5" />
  </Base>
);
export const IconSiren = (p: P) => (
  <Base {...p}>
    <path d="M7 18v-6a5 5 0 0 1 10 0v6" />
    <path d="M5 21h14M12 3v1.5M4.2 6.2l1 1M19.8 6.2l-1 1" />
    <path d="M10 18v-5" />
  </Base>
);
export const IconReset = (p: P) => (
  <Base {...p}>
    <path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.5" />
    <path d="M4 4v4.5h4.5" />
  </Base>
);
export const IconSignal = (p: P) => (
  <Base {...p}>
    <path d="M5 18v-2M9.5 18v-5M14 18V9M18.5 18V5" />
  </Base>
);
export const IconBattery = (p: P) => (
  <Base {...p}>
    <rect x="2.5" y="7" width="17" height="10" rx="2.5" />
    <path d="M22 11v2" />
  </Base>
);
export const IconClock = (p: P) => (
  <Base {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </Base>
);
export const IconCheck = (p: P) => (
  <Base {...p}>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </Base>
);
export const IconX = (p: P) => (
  <Base {...p}>
    <path d="M6 6l12 12M18 6L6 18" />
  </Base>
);
export const IconMenu = (p: P) => (
  <Base {...p}>
    <path d="M4 7h16M4 12h16M4 17h16" />
  </Base>
);
export const IconDownload = (p: P) => (
  <Base {...p}>
    <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />
  </Base>
);
export const IconPause = (p: P) => (
  <Base {...p}>
    <path d="M9 5v14M15 5v14" />
  </Base>
);
export const IconPlay = (p: P) => (
  <Base {...p}>
    <path d="M7 5l12 7-12 7z" />
  </Base>
);
export const IconFlask = (p: P) => (
  <Base {...p}>
    <path d="M9 3h6M10 3v6L4.5 18.5A2 2 0 0 0 6.3 21h11.4a2 2 0 0 0 1.8-2.5L14 9V3" />
    <path d="M7 15h10" />
  </Base>
);
export const IconThermo = (p: P) => (
  <Base {...p}>
    <path d="M14 14.8V5a2 2 0 1 0-4 0v9.8a4 4 0 1 0 4 0z" />
  </Base>
);
export const IconHeart = (p: P) => (
  <Base {...p}>
    <path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 7.5 2.8C19.5 15.4 12 20 12 20z" />
  </Base>
);
export const IconWind = (p: P) => (
  <Base {...p}>
    <path d="M3 9h11a3 3 0 1 0-3-3M3 15h15a3 3 0 1 1-3 3M3 12h7" />
  </Base>
);
export const IconDrop = (p: P) => (
  <Base {...p}>
    <path d="M12 3s6 6.6 6 11a6 6 0 0 1-12 0c0-4.4 6-11 6-11z" />
  </Base>
);
export const IconBody = (p: P) => (
  <Base {...p}>
    <circle cx="12" cy="5" r="2" />
    <path d="M8 21l2-7-3-3 5-3 5 3-3 3 2 7" />
  </Base>
);
export const IconArrow = (p: P) => (
  <Base {...p}>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </Base>
);
export const IconInbox = (p: P) => (
  <Base {...p}>
    <path d="M3 13l3-8h12l3 8v6H3z" />
    <path d="M3 13h5l1.5 2.5h5L16 13h5" />
  </Base>
);

/** icône associée à chaque capteur du bracelet */
export const SENSOR_ICON: Record<string, (p: P) => React.ReactElement> = {
  air: IconThermo,
  corps: IconBody,
  coeur: IconHeart,
  vent: IconWind,
  hygro: IconDrop,
};
export const IconClipboard = (p: P) => (
  <Base {...p}>
    <rect x="5" y="4" width="14" height="17" rx="2.5" />
    <path d="M9 4.5V3h6v1.5M8.5 11l2 2 4-4M8.5 17h7" />
  </Base>
);
export const IconSatellite = (p: P) => (
  <Base {...p}>
    <path d="M5 19a9 9 0 0 1 0-12.7M8 16a4.6 4.6 0 0 1 0-6.5" />
    <circle cx="12" cy="13" r="1.6" />
    <path d="M13.2 11.8L19 6M16 4h4v4" />
  </Base>
);
export const IconSun = (p: P) => (
  <Base {...p}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
  </Base>
);
export const IconMoon = (p: P) => (
  <Base {...p}>
    <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" />
  </Base>
);
export const IconSpeaker = (p: P) => (
  <Base {...p}>
    <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
    <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />
  </Base>
);
export const IconEye = (p: P) => (
  <Base {...p}>
    <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
    <circle cx="12" cy="12" r="3" />
  </Base>
);
