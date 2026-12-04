"use client";

import Link from "next/link";
import { IconArrow, IconMuseum } from "@/components/ui/Icons";
import { useLang } from "@/lib/i18n/LangProvider";
import { OPEN_WELCOME_EVENT } from "@/components/shell/Welcome";

/** Rappelle au visiteur où il est : une salle du Musée des réussites de l'Humanité (sujet 1). */
export function MuseumBanner() {
  const { t } = useLang();
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-ember/30 bg-ember/[0.07] px-4 py-3">
      <IconMuseum className="shrink-0 text-xl text-ember" />
      <p className="min-w-0 flex-1 text-sm">
        <strong className="font-display">{t("Musée 2046 · Salle 12")}</strong>{" "}
        <span className="text-sand-dim">
          {t("Salle immersive : chaque visiteur porte le bracelet KUISEB, qui fait réagir la salle en cas de danger.")}
        </span>
      </p>
      <button
        onClick={() => window.dispatchEvent(new Event(OPEN_WELCOME_EVENT))}
        className="rounded-full border border-ember/40 px-3 py-1 text-sm font-semibold text-ember hover:bg-ember/10"
      >
        {t("C'est quoi ce site ?")}
      </button>
      <Link href="/musee" className="flex items-center gap-1 text-sm font-semibold text-ember hover:underline">
        {t("Découvrir la salle")} <IconArrow className="rtl:-scale-x-100" />
      </Link>
    </div>
  );
}
