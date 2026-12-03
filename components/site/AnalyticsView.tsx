"use client";

import { useMemo, useState } from "react";
import { LineChart } from "@/components/twin/LineChart";
import { useTwin } from "@/components/twin/TwinProvider";
import { Card, Skeleton } from "@/components/twin/parts";
import { IconChart, SENSOR_ICON } from "@/components/ui/Icons";
import { useLang } from "@/lib/i18n/LangProvider";
import { DEVICE } from "@/lib/twin/config";
import { sampleSeries, statusOf } from "@/lib/twin/simulator";
import type { SensorConfig } from "@/lib/twin/types";
import { STATUS_UI, fmt, thresholdText } from "@/lib/twin/ui";

// Analyses : statistiques et tendances sur une période, comparées à une autre période.

const PERIODS = [
  { id: "1h", label: "1 heure", ms: 3_600_000 },
  { id: "6h", label: "6 heures", ms: 6 * 3_600_000 },
  { id: "24h", label: "24 heures", ms: 24 * 3_600_000 },
  { id: "7j", label: "7 jours", ms: 7 * 24 * 3_600_000 },
] as const;

const COMPARE = [
  { id: "prev", label: "Période précédente" },
  { id: "day", label: "Même période la veille" },
  { id: "none", label: "Aucune" },
] as const;

const N = 240; // points par courbe

type Pt = { t: number; v: number | null };

function stats(s: SensorConfig, pts: Pt[]) {
  const vals = pts.map((p) => p.v).filter((v): v is number => v !== null);
  const zones = { ok: 0, warn: 0, crit: 0, offline: 0 };
  let crossings = 0;
  let prevBad = false;
  for (const p of pts) {
    const st = statusOf(s, p.v);
    zones[st]++;
    const bad = st === "warn" || st === "crit";
    if (bad && !prevBad) crossings++;
    prevBad = bad;
  }
  const avg = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
  return {
    min: vals.length ? Math.min(...vals) : null,
    max: vals.length ? Math.max(...vals) : null,
    avg,
    zones,
    crossings,
    total: pts.length,
  };
}

const timeLabel = (t: number, span: number, locale: string) =>
  span > 24 * 3_600_000
    ? new Date(t).toLocaleDateString(locale, { weekday: "short", day: "numeric" })
    : new Date(t).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" });

export function AnalyticsView() {
  const { ready, simTime, anomalies, selected, setSelected } = useTwin();
  const { t, locale } = useLang();
  const [period, setPeriod] = useState<(typeof PERIODS)[number]["id"]>("24h");
  const [compare, setCompare] = useState<(typeof COMPARE)[number]["id"]>("prev");
  // on recalcule au rythme des mesures (toutes les 5 s simulées), pas à chaque seconde
  const bucket = Math.floor(simTime / (DEVICE.sampleInterval * 1000));

  const span = PERIODS.find((p) => p.id === period)!.ms;
  const sensor = DEVICE.sensors.find((s) => s.id === selected)!;

  const data = useMemo(() => {
    if (!ready) return null;
    const end = bucket * DEVICE.sampleInterval * 1000;
    const from = end - span;
    const offset = compare === "prev" ? span : 24 * 3_600_000;
    const all = DEVICE.sensors.map((s) => {
      const pts = sampleSeries(s, from, end, N, anomalies);
      const cmp = compare === "none" ? null : sampleSeries(s, from - offset, end - offset, N, anomalies);
      return { s, pts, cmp, st: stats(s, pts), cmpSt: cmp ? stats(s, cmp) : null };
    });
    return { from, end, all };
  }, [ready, bucket, span, compare, anomalies]);

  if (!data) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-[70px]" />
        <Skeleton className="h-[380px]" />
        <Skeleton className="h-[260px]" />
      </div>
    );
  }

  const cur = data.all.find((d) => d.s.id === sensor.id)!;
  const delta = cur.st.avg !== null && cur.cmpSt?.avg != null ? cur.st.avg - cur.cmpSt.avg : null;

  return (
    <div className="space-y-6">
      {/* Filtres */}
      <div className="panel flex flex-wrap items-center gap-3 p-3">
        <div role="group" aria-label={t("Période")} className="flex flex-wrap gap-1 rounded-xl bg-night-2 p-1">
          {PERIODS.map((p) => (
            <button
              key={p.id}
              onClick={() => setPeriod(p.id)}
              aria-pressed={period === p.id}
              className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition ${period === p.id ? "bg-sand text-night" : "text-sand-dim hover:text-sand"}`}
            >
              {t(p.label)}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2 text-sm text-sand-dim">
          {t("Comparer à")}
          <select value={compare} onChange={(e) => setCompare(e.target.value as typeof compare)} className="field">
            {COMPARE.map((c) => (
              <option key={c.id} value={c.id}>
                {t(c.label)}
              </option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-2 text-sm text-sand-dim sm:ms-auto">
          {t("Capteur")}
          <select value={selected} onChange={(e) => setSelected(e.target.value)} className="field">
            {DEVICE.sensors.map((s) => (
              <option key={s.id} value={s.id}>
                {t(s.label)}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* KPI de la période */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label={t("Moyenne")} value={cur.st.avg} s={sensor} sub={delta === null ? "—" : `${delta >= 0 ? "▲" : "▼"} ${Math.abs(delta).toFixed(sensor.decimals)} ${sensor.unit} ${t("vs comparaison")}`} />
        <Kpi label={t("Minimum")} value={cur.st.min} s={sensor} sub={t("sur la période")} />
        <Kpi label={t("Maximum")} value={cur.st.max} s={sensor} sub={t("sur la période")} />
        <div className="panel p-4">
          <p className="eyebrow">{t("Passages hors zone")}</p>
          <p className="mt-2 font-mono text-3xl font-semibold tabular-nums">{cur.st.crossings}</p>
          <p className="mt-1 text-xs text-sand-mute">
            {cur.cmpSt ? t("{n} sur la période comparée", { n: cur.cmpSt.crossings }) : t("dépassements de seuil")}
          </p>
        </div>
      </div>

      {/* Courbe + comparaison */}
      <Card
        title={t("Évolution — {sensor} sur {period}", { sensor: t(sensor.label), period: t(PERIODS.find((p) => p.id === period)!.label) })}
        icon={<IconChart />}
        action={
          <div className="flex items-center gap-4 text-xs text-sand-dim">
            <span className="flex items-center gap-1.5">
              <span className="h-0.5 w-5 rounded" style={{ background: sensor.color }} /> {t("Période actuelle")}
            </span>
            {compare !== "none" && (
              <span className="flex items-center gap-1.5">
                <span className="h-0 w-5 border-t-2 border-dashed border-sand-dim" /> {t(COMPARE.find((c) => c.id === compare)!.label)}
              </span>
            )}
          </div>
        }
      >
        <LineChart
          sensor={sensor}
          points={cur.pts}
          compare={cur.cmp ?? undefined}
          height={280}
          xLabels={[timeLabel(data.from, span, locale), timeLabel(data.end, span, locale)]}
        />
        <p className="mt-3 text-xs text-sand-mute">{t("Seuils : {text}", { text: thresholdText(sensor, t) })}</p>
      </Card>

      {/* Répartition du temps par zone, pour chaque capteur */}
      <Card title={t("Temps passé dans chaque zone")} icon={<IconChart />}>
        <div className="space-y-4">
          {data.all.map(({ s, st }) => {
            const Icon = SENSOR_ICON[s.id];
            return (
              <button
                key={s.id}
                onClick={() => setSelected(s.id)}
                className={`grid w-full items-center gap-3 rounded-xl p-2 text-start transition hover:bg-night-2 sm:grid-cols-[190px_1fr_190px] ${s.id === selected ? "bg-night-2" : ""}`}
              >
                <span className="flex items-center gap-2 text-sm font-semibold">
                  <span style={{ color: s.color }}>{Icon && <Icon />}</span>
                  {t(s.label)}
                </span>
                <span className="flex h-3 overflow-hidden rounded-full bg-night-2" aria-label={t("{sensor} : {pct} % du temps en zone normale", { sensor: t(s.label), pct: Math.round((st.zones.ok / st.total) * 100) })}>
                  {(["ok", "warn", "crit", "offline"] as const).map((z) =>
                    st.zones[z] ? (
                      <span key={z} className={`${STATUS_UI[z].dot} h-full transition-all duration-500`} style={{ width: `${(st.zones[z] / st.total) * 100}%` }} />
                    ) : null,
                  )}
                </span>
                <span className="font-mono text-xs text-sand-dim">
                  {t("moy. {avg} {unit} · {pct} % normal", { avg: fmt(s, st.avg), unit: s.unit, pct: Math.round((st.zones.ok / st.total) * 100) })}
                </span>
              </button>
            );
          })}
        </div>
        <div className="mt-4 flex flex-wrap gap-4 text-xs text-sand-mute">
          {(["ok", "warn", "crit", "offline"] as const).map((z) => (
            <span key={z} className="flex items-center gap-1.5">
              <span className={`h-2.5 w-2.5 rounded-sm ${STATUS_UI[z].dot}`} /> {t(STATUS_UI[z].label)}
            </span>
          ))}
        </div>
      </Card>
    </div>
  );
}

function Kpi({ label, value, s, sub }: { label: string; value: number | null; s: SensorConfig; sub: string }) {
  const st = statusOf(s, value);
  return (
    <div className="panel p-4">
      <p className="eyebrow">{label}</p>
      <p className={`mt-2 font-mono text-3xl font-semibold tabular-nums ${st === "ok" ? "" : STATUS_UI[st].text}`}>
        {fmt(s, value)}
        <span className="ms-1 text-sm font-normal text-sand-mute">{s.unit}</span>

      </p>
      <p className="mt-1 text-xs text-sand-mute">{sub}</p>
    </div>
  );
}
