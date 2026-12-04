import type { MetadataRoute } from "next";

// Application installable (PWA) : icône sur l'écran d'accueil, plein écran comme une vraie app.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "NAMIB·OS — Salle 12 immersive du musée",
    short_name: "NAMIB·OS",
    description: "Salle 12 immersive du Musée des réussites de l'Humanité : le bracelet KUISEB veille sur chaque visiteur.",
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
