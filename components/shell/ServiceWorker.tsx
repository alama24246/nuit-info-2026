"use client";

import { useEffect } from "react";

// Enregistre le service worker (mode hors ligne) — seulement en production,
// pour ne pas garder d'anciennes pages en cache pendant le développement.
export function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {});
  }, []);
  return null;
}
