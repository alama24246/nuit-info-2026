"use client";

import { IconEye } from "@/components/ui/Icons";
import { useFatigue } from "@/lib/fatigue";
import { useLang } from "@/lib/i18n/LangProvider";

export function FatigueToggle() {
  const [on, set] = useFatigue();
  const { t } = useLang();
  return (
    <button
      onClick={() => set(!on)}
      aria-pressed={on}
      className={`btn w-full justify-start !px-3 text-[0.84rem] ${on ? "!border-ember bg-ember/15 text-ember" : ""}`}
      title={t("Texte agrandi, seulement l'essentiel")}
    >
      <IconEye /> {on ? t("Mode fatigue activé") : t("Mode fatigue extrême")}
    </button>
  );
}
