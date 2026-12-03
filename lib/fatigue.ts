"use client";

// Mode « fatigue extrême » : texte agrandi, seuls le verdict, les consignes et les valeurs restent visibles.
// Gardé dans le navigateur ; la classe html.fatigue est posée avant l'affichage par le script de app/layout.tsx.

import { useCallback, useEffect, useSyncExternalStore } from "react";

export const FATIGUE_KEY = "namib-fatigue";
const listeners = new Set<() => void>();

function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}
function read() {
  try {
    return localStorage.getItem(FATIGUE_KEY) === "1";
  } catch {
    return false;
  }
}

export function useFatigue() {
  const on = useSyncExternalStore(subscribe, read, () => false);
  // garde la classe synchronisée (React la retire si <html> est recréé en développement)
  useEffect(() => {
    document.documentElement.classList.toggle("fatigue", on);
  }, [on]);
  const set = useCallback((v: boolean) => {
    try {
      localStorage.setItem(FATIGUE_KEY, v ? "1" : "0");
    } catch {}
    listeners.forEach((cb) => cb());
  }, []);
  return [on, set] as const;
}
