import {
  IconBell,
  IconChart,
  IconClipboard,
  IconSatellite,
  IconDashboard,
  IconInfo,
  IconMuseum,
  IconPulse,
  IconWatch,
} from "@/components/ui/Icons";

export const NAV = [
  { href: "/musee", label: "Le musée", hint: "Salle 12 · L'expédition Namib (2030)", Icon: IconMuseum },
  { href: "/", label: "Tableau de bord", hint: "Revivre l'expédition en direct", Icon: IconDashboard },
  { href: "/monitoring", label: "Surveillance", hint: "Mesures en temps réel", Icon: IconPulse },
  { href: "/analytics", label: "Analyses", hint: "Statistiques et tendances", Icon: IconChart },
  { href: "/alertes", label: "Alertes", hint: "Historique et acquittement", Icon: IconBell },
  { href: "/sortie", label: "Check-list de sortie", hint: "Paquetage vérifié avant de quitter le camp", Icon: IconClipboard },
  { href: "/assistance", label: "Télé-assistance", hint: "Test de vigilance et rapport au QG", Icon: IconSatellite },
  { href: "/appareil", label: "Appareil", hint: "Fiche du bracelet KUISEB", Icon: IconWatch },
  { href: "/a-propos", label: "À propos", hint: "Le projet et son utilité", Icon: IconInfo },
] as const;

export function isActive(path: string, href: string) {
  return href === "/" ? path === "/" : path.startsWith(href);
}
