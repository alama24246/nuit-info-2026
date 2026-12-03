"use client";

// Sélecteur de langue : Français, English, العربية (l'arabe passe la page de droite à gauche).

import { LANGS } from "@/lib/i18n/core";
import { useLang } from "@/lib/i18n/LangProvider";

export function LangSwitch() {
  const { lang, setLang, t } = useLang();
  return (
    <div role="radiogroup" aria-label={t("Langue")} className="flex rounded-xl border border-line p-0.5">
      {LANGS.map((l) => (
        <button
          key={l.id}
          role="radio"
          aria-checked={lang === l.id}
          lang={l.id}
          title={l.label}
          onClick={() => setLang(l.id)}
          className={`min-w-8 rounded-[0.6rem] px-2 py-1 font-mono text-xs font-semibold transition ${
            lang === l.id ? "bg-ember text-night" : "text-sand-dim hover:text-sand"
          }`}
        >
          {l.short}
        </button>
      ))}
    </div>
  );
}
