"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useSyncExternalStore, type ReactNode } from "react";
import { LANG_KEY, LOCALE, isLang, translate, type Lang, type T } from "./core";

interface LangContext {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: T;
  locale: string;
  dir: "ltr" | "rtl";
}

const Ctx = createContext<LangContext | null>(null);

export function useLang(): LangContext {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useLang doit être utilisé dans <LangProvider>");
  return ctx;
}

function apply(lang: Lang) {
  const html = document.documentElement;
  html.lang = lang;
  html.dir = lang === "ar" ? "rtl" : "ltr";
}

// La langue est rangée dans localStorage ; React la lit comme une source externe.
// Rendu serveur (et hydratation) en français, puis bascule tout de suite vers la langue enregistrée.
const listeners = new Set<() => void>();
function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}
function readLang(): Lang {
  try {
    const v = localStorage.getItem(LANG_KEY);
    return isLang(v) ? v : "fr";
  } catch {
    return "fr";
  }
}
const serverLang = (): Lang => "fr";

export function LangProvider({ children }: { children: ReactNode }) {
  const lang = useSyncExternalStore(subscribe, readLang, serverLang);

  // html lang/dir suivent la langue ; la page est rendue visible une fois traduite
  useEffect(() => {
    apply(lang);
    document.documentElement.classList.remove("i18n-wait");
  }, [lang]);

  const setLang = useCallback((l: Lang) => {
    try {
      localStorage.setItem(LANG_KEY, l);
    } catch {}
    listeners.forEach((cb) => cb());
  }, []);


  const value = useMemo<LangContext>(
    () => ({
      lang,
      setLang,
      t: (s, p) => translate(lang, s, p),
      locale: LOCALE[lang],
      dir: lang === "ar" ? "rtl" : "ltr",
    }),
    [lang, setLang],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
