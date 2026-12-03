import type { MetadataRoute } from "next";

// Application installable (PWA) : icône sur l'écran d'accueil, plein écran comme une vraie app.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "NAMIB·OS — Cockpit de l'explorateur",
    short_name: "NAMIB·OS",
    description: "Assistance numérique d'un explorateur en conditions extrêmes : cockpit, check-list de sortie, télé-assistance.",
    lang: "fr",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#0f0b09",
    theme_color: "#0f0b09",
    categories: ["health", "utilities"],
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Check-list de sortie", url: "/sortie", icons: [{ src: "/icon-192.png", sizes: "192x192" }] },
      { name: "Télé-assistance", url: "/assistance", icons: [{ src: "/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
