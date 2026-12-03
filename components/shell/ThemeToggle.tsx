"use client";

// Bouton mode nuit / mode plein soleil. Le choix est gardé dans le navigateur ;
// le script de app/layout.tsx l'applique avant l'affichage (pas de flash blanc).

import { useEffect, useLayoutEffect, useState } from "react";
import { IconMoon, IconSun } from "@/components/ui/Icons";
import { useLang } from "@/lib/i18n/LangProvider";

export type Theme = "dark" | "light";
export const THEME_KEY = "namib-theme";

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme | null>(null);
  const { t } = useLang();

  // ré-applique le thème : en développement, React efface l'attribut posé par le script en remontant <html>
  useLayoutEffect(() => {
    let t: Theme = matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === "light" || saved === "dark") t = saved;
    } catch {}
    document.documentElement.dataset.theme = t;
  }, []);

  useEffect(() => {
    const id = setTimeout(() => setTheme(document.documentElement.dataset.theme === "light" ? "light" : "dark"), 0);
    return () => clearTimeout(id);
  }, []);

  function toggle() {
    const next: Theme = theme === "light" ? "dark" : "light";
    document.documentElement.dataset.theme = next;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", next === "light" ? "#f4ecdd" : "#0f0b09");
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {}
    setTheme(next);
  }

  const light = theme === "light";
  return (
    <button
      onClick={toggle}
      className="rounded-xl border border-line p-2 text-xl text-sand-dim transition hover:text-ember"
      aria-label={light ? t("Passer en mode nuit") : t("Passer en mode plein soleil")}
      title={light ? t("Mode nuit") : t("Mode plein soleil")}

    >
      {light ? <IconMoon /> : <IconSun />}
    </button>
  );
}
