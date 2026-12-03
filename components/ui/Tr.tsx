"use client";

// Texte traduit utilisable dans une page serveur : <Tr>Texte en français</Tr>
import { useLang } from "@/lib/i18n/LangProvider";

export function Tr({ children }: { children: string }) {
  const { t } = useLang();
  return <>{t(children)}</>;
}
