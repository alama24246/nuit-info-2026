"use client";

import { useEffect } from "react";
import { useTwin, type Toast } from "@/components/twin/TwinProvider";
import { useLang } from "@/lib/i18n/LangProvider";
import { IconCheck, IconSiren, IconX } from "./Icons";

// Notifications « toast » en bas à droite, générées par le jumeau à chaque changement d'état.

const STYLE: Record<Toast["level"], string> = {
  ok: "border-ok/50 text-ok",
  warn: "border-warn/60 text-warn",
  crit: "border-crit/70 text-crit",
  offline: "border-line text-sand-dim",
};

export function Toasts() {
  const { toasts, dismissToast } = useTwin();
  return (
    <div className="pointer-events-none fixed end-4 bottom-4 z-50 flex w-[min(380px,calc(100vw-2rem))] flex-col gap-2" aria-live="assertive">
      {toasts.map((t) => (
        <ToastItem key={t.id} toast={t} onClose={() => dismissToast(t.id)} />
      ))}
    </div>
  );
}

function ToastItem({ toast, onClose }: { toast: Toast; onClose: () => void }) {
  const { t } = useLang();
  // les paramètres (nom du capteur, consigne) sont eux aussi traduits
  const p = Object.fromEntries(Object.entries(toast.params).map(([k, v]) => [k, t(v)]));
  useEffect(() => {
    const id = setTimeout(onClose, toast.level === "crit" ? 9000 : 6000);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toast.id]);
  return (
    <div
      role="status"
      className={`toast-in pointer-events-auto flex items-start gap-3 rounded-2xl border bg-panel-2/95 p-4 shadow-2xl backdrop-blur ${STYLE[toast.level]}`}
    >
      <span className="mt-0.5 text-xl">{toast.level === "ok" ? <IconCheck /> : <IconSiren />}</span>
      <div className="min-w-0 flex-1">
        <p className="font-display font-semibold">{t(toast.title, p)}</p>
        <p className="mt-0.5 text-sm text-sand-dim">{t(toast.body, p)}</p>
      </div>
      <button onClick={onClose} className="rounded-lg p-1 text-sand-mute hover:bg-night-2 hover:text-sand" aria-label={t("Fermer la notification")}>

        <IconX />
      </button>
    </div>
  );
}
