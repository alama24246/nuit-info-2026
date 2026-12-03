"use client";

import { useState } from "react";
import { useTwin } from "@/components/twin/TwinProvider";
import { AlertBanner, Card, EventList, SimulateCard } from "@/components/twin/parts";
import { IconBell, IconCheck, SENSOR_ICON } from "@/components/ui/Icons";
import { useLang } from "@/lib/i18n/LangProvider";
import { DEVICE } from "@/lib/twin/config";
import { STATUS_UI, fmt, thresholdText } from "@/lib/twin/ui";

// Gestion des alertes : alertes en cours, historique filtrable, acquittement.

const FILTERS = [
  { id: "all", label: "Toutes" },
  { id: "todo", label: "À traiter" },
  { id: "crit", label: "Critiques" },
  { id: "warn", label: "Vigilance" },
  { id: "offline", label: "Signal perdu" },
  { id: "ok", label: "Retours à la normale" },
] as const;

export function AlertsView() {
  const { log, last, acknowledge, clearLog, unacknowledged } = useTwin();
  const { t } = useLang();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["id"]>("all");

  const filtered = log.filter((e) =>
    filter === "all" ? true : filter === "todo" ? !e.acknowledged : e.to === filter,
  );
  const count = (to: string) => log.filter((e) => e.to === to).length;
  const activeAlerts = last ? last.readings.filter((r) => r.status !== "ok").length : 0;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Counter label={t("Alertes en cours")} value={activeAlerts} tone={activeAlerts ? "text-crit" : "text-ok"} />
        <Counter label={t("À traiter")} value={unacknowledged} tone={unacknowledged ? "text-warn" : "text-ok"} />
        <Counter label={t("Critiques (session)")} value={count("crit")} tone="text-crit" />
        <Counter label={t("Vigilance (session)")} value={count("warn")} tone="text-warn" />
      </div>

      <AlertBanner />

      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <Card
          title={t("Historique des alertes")}
          icon={<IconBell />}
          action={
            <div className="flex flex-wrap gap-2">
              <button onClick={() => acknowledge("all")} disabled={!unacknowledged} className="btn text-sm disabled:opacity-40">
                <IconCheck /> {t("Tout acquitter")}
              </button>
              <button onClick={clearLog} disabled={!log.length} className="btn text-sm disabled:opacity-40">
                {t("Vider l'historique")}
              </button>
            </div>
          }
        >
          <div role="group" aria-label={t("Filtrer les alertes")} className="mb-3 flex flex-wrap gap-1.5">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                onClick={() => setFilter(f.id)}
                aria-pressed={filter === f.id}
                className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                  filter === f.id ? "border-sand bg-sand text-night" : "border-line text-sand-dim hover:text-sand"
                }`}
              >
                {t(f.label)}
              </button>
            ))}
          </div>
          <EventList entries={filtered} />
        </Card>

        <div className="space-y-6">
          <SimulateCard />
          <Card title={t("Seuils configurés")}>
            <ul className="space-y-3 text-sm">
              {DEVICE.sensors.map((s) => {
                const r = last?.readings.find((x) => x.sensorId === s.id);
                const Icon = SENSOR_ICON[s.id];
                return (
                  <li key={s.id} className="flex items-start gap-3">
                    <span className="mt-0.5" style={{ color: s.color }}>
                      {Icon && <Icon />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">
                        {t(s.label)}{" "}
                        {r && (
                          <span className={`font-mono font-normal ${STATUS_UI[r.status].text}`}>
                            {fmt(s, r.value)} {s.unit}
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-sand-mute">{thresholdText(s, t)}</p>

                    </div>
                  </li>
                );
              })}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}

function Counter({ label, value, tone }: { label: string; value: number; tone: string }) {
  return (
    <div className="panel p-4">
      <p className="eyebrow">{label}</p>
      <p className={`mt-2 font-mono text-3xl font-semibold tabular-nums ${tone}`}>{value}</p>
    </div>
  );
}
