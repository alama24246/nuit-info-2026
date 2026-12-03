"use client";

// Briques d'interface du jumeau, réutilisées par toutes les pages.

import type { ReactNode } from "react";
import { useLang } from "@/lib/i18n/LangProvider";
import { DEVICE } from "@/lib/twin/config";
import { history, toCSV } from "@/lib/twin/simulator";
import type { Status } from "@/lib/twin/types";
import { ANOMALIES, ANOMALY_LABEL, STATUS_UI, fmt, thresholdText, timeFr } from "@/lib/twin/ui";
import {
  IconArrow,
  IconBell,
  IconBellOff,
  IconCheck,
  IconDownload,
  IconFlask,
  IconInbox,
  IconPause,
  IconPlay,
  IconReset,
  IconSiren,
  IconSpeaker,
  SENSOR_ICON,

} from "@/components/ui/Icons";
import { DeviceIllustration } from "./DeviceIllustration";
import { Gauge } from "./Gauge";
import { LineChart } from "./LineChart";
import { useTwin, type LogEntry } from "./TwinProvider";

export function StatusPill({ status, className = "" }: { status: Status; className?: string }) {
  const { t } = useLang();
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_UI[status].badge} ${className}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${STATUS_UI[status].dot}`} />
      {t(STATUS_UI[status].label)}
    </span>
  );
}

export function Card({ title, icon, action, children, className = "" }: { title?: string; icon?: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`panel p-5 ${className}`}>
      {(title || action) && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          {title && (
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
              {icon && <span className="text-ember">{icon}</span>}
              {title}
            </h2>
          )}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`skeleton rounded-2xl ${className}`} aria-hidden />;
}

/** Affiche un squelette tant que le jumeau n'a pas démarré */
export function WhenReady({ children, fallback }: { children: ReactNode; fallback: ReactNode }) {
  const { ready } = useTwin();
  return <>{ready ? children : fallback}</>;
}

/** title et text sont traduits ici : passer le texte français */
export function EmptyState({ title, text, icon }: { title: string; text: string; icon?: ReactNode }) {
  const { t } = useLang();
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-line px-6 py-10 text-center">
      <span className="text-3xl text-sand-mute">{icon ?? <IconInbox />}</span>
      <p className="font-display font-semibold">{t(title)}</p>
      <p className="max-w-sm text-sm text-sand-mute">{t(text)}</p>
    </div>
  );
}

/* ---------- Cartes capteurs (statistiques animées) ---------- */

export function SensorCards({ selectable = true }: { selectable?: boolean }) {
  const { last, rows, selected, setSelected } = useTwin();
  const { t } = useLang();
  if (!last) return null;
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
      {DEVICE.sensors.map((s) => {
        const r = last.readings.find((x) => x.sensorId === s.id)!;
        const Icon = SENSOR_ICON[s.id];
        const points = rows.slice(-30).map((row) => ({ t: row.t, v: row.readings.find((x) => x.sensorId === s.id)!.value }));
        const first = points.find((p) => p.v !== null)?.v ?? null;
        const trend = first !== null && r.value !== null ? r.value - first : 0;
        const active = selectable && s.id === selected;
        const body = (
          <>
            <div className="flex items-start justify-between gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl text-lg" style={{ background: `${s.color}22`, color: s.color }}>
                {Icon && <Icon />}
              </span>
              <StatusPill status={r.status} />
            </div>
            <p className="mt-3 text-sm text-sand-dim">{t(s.label)}</p>
            <p className={`font-mono text-3xl font-semibold tabular-nums transition-colors ${r.status === "ok" ? "text-sand" : STATUS_UI[r.status].text}`}>
              {fmt(s, r.value)}
              <span className="ms-1 text-sm font-normal text-sand-mute">{s.unit}</span>
            </p>
            <p className="mt-0.5 font-mono text-xs text-sand-mute">
              {trend === 0 ? t("stable") : `${trend > 0 ? "▲" : "▼"} ${Math.abs(trend).toFixed(s.decimals)} ${s.unit} / 2 min`}
            </p>
            {r.anomaly && <p className="mt-1 text-xs text-crit">⚠ {t("anomalie simulée : {kind}", { kind: t(ANOMALY_LABEL[r.anomaly]) })}</p>}
            <div className="fatigue-hide mt-2">
              <LineChart sensor={s} points={points} height={50} compact />

            </div>
          </>
        );
        const cls = `panel lift p-4 text-start ${active ? "!border-ember ring-2 ring-ember/20" : ""} ${r.status === "crit" ? "alarm-glow" : ""}`;
        return selectable ? (
          <button key={s.id} onClick={() => setSelected(s.id)} aria-pressed={active} className={cls}>
            {body}
          </button>
        ) : (
          <div key={s.id} className={cls}>
            {body}
          </div>
        );
      })}
    </div>
  );
}

/* ---------- Graphique principal + jauge ---------- */

export function LiveChartPanel() {
  const { last, rows, selected, setSelected, paused, setPaused, speed, setSpeed } = useTwin();
  const { t } = useLang();
  if (!last) return null;
  const sel = DEVICE.sensors.find((s) => s.id === selected)!;
  const r = last.readings.find((x) => x.sensorId === sel.id)!;
  const points = rows.map((row) => ({ t: row.t, v: row.readings.find((x) => x.sensorId === sel.id)!.value }));
  return (
    <Card
      title={t("{sensor} — 6 dernières minutes", { sensor: t(sel.label) })}
      action={
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <label className="sr-only" htmlFor="sensor-select">
            {t("Capteur affiché")}
          </label>
          <select id="sensor-select" value={selected} onChange={(e) => setSelected(e.target.value)} className="field">
            {DEVICE.sensors.map((s) => (
              <option key={s.id} value={s.id}>
                {t(s.label)}
              </option>
            ))}
          </select>
          <button onClick={() => setPaused(!paused)} className="btn" aria-pressed={paused}>
            {paused ? <IconPlay /> : <IconPause />} {paused ? t("Reprendre") : t("Pause")}
          </button>
          <label className="flex items-center gap-1 text-sand-dim">
            {t("Vitesse")}
            <select value={speed} onChange={(e) => setSpeed(Number(e.target.value))} className="field">
              {[1, 5, 20, 60].map((v) => (
                <option key={v} value={v}>
                  ×{v}
                </option>
              ))}
            </select>
          </label>
        </div>
      }
    >
      <div className="grid items-center gap-4 md:grid-cols-[210px_1fr]">
        <Gauge sensor={sel} value={r.value} status={r.status} />
        <LineChart sensor={sel} points={points} height={240} />
      </div>
      <p className="mt-2 text-xs text-sand-mute">{t("Seuils : {text}", { text: thresholdText(sel, t) })}</p>
    </Card>
  );
}

/* ---------- Bandeau d'alerte (réaction au seuil) ---------- */

export function AlertBanner() {
  const { last, repair, anomalies } = useTwin();
  const { t } = useLang();
  if (!last) return null;
  const alerts = DEVICE.sensors
    .map((s) => ({ s, r: last.readings.find((x) => x.sensorId === s.id)! }))
    .filter(({ r }) => r.status === "warn" || r.status === "crit");
  if (!alerts.length) return null;
  const critical = alerts.some(({ r }) => r.status === "crit");
  return (
    <section
      role="alert"
      className={`banner-in rounded-2xl border-2 p-5 ${critical ? "alarm-glow border-crit bg-crit/10" : "border-warn/70 bg-warn/10"}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h2 className={`flex items-center gap-2 font-display text-xl font-bold ${critical ? "text-crit" : "text-warn"}`}>
          <IconSiren /> {critical ? t("Seuil critique dépassé") : t("Seuil de vigilance dépassé")}
        </h2>
        {anomalies.length > 0 && (
          <button onClick={repair} className="btn">
            <IconReset /> {t("Revenir à la normale")}
          </button>
        )}
      </div>
      <ul className="mt-3 space-y-2 text-sm">
        {alerts.map(({ s, r }) => (
          <li key={s.id} className="rounded-xl border border-line/70 bg-night-2/70 p-3">
            <p>
              <strong>
                {t(s.label)} : {fmt(s, r.value)} {s.unit}
              </strong>{" "}
              <span className="text-sand-mute">({thresholdText(s, t)})</span>
            </p>
            {s.alertAction && (
              <p className="mt-1 text-sand-dim">
                <span className="font-semibold text-ember">{t("Que faire ?")}</span> {t(s.alertAction)}
              </p>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ---------- Bouton « Simuler un dépassement » + réglages des signaux ---------- */

export function SimulateCard() {
  const { last, simulateBreach, repair, anomalies, breachSensorId, signals } = useTwin();
  const sensor = DEVICE.sensors.find((s) => s.id === breachSensorId)!;
  const { t } = useLang();
  return (
    <Card title={t("Test d'alerte")} icon={<IconSiren />}>
      <p className="text-sm text-sand-dim">
        {t("Fait dépasser immédiatement le seuil critique de")} <strong className="text-sand">{t(sensor.label)}</strong> (
        {thresholdText(sensor, t)}). {t("Choisis un autre capteur en cliquant sur sa carte.")}
      </p>
      <div className="mt-4 grid gap-2">
        <button onClick={() => simulateBreach()} disabled={!last} className="btn btn-alarm py-3 font-display text-base whitespace-nowrap">
          <IconSiren /> {t("Simuler un dépassement")}
        </button>
        <button onClick={repair} disabled={!last || anomalies.length === 0} className="btn py-2.5 whitespace-nowrap disabled:opacity-40">
          <IconReset /> {t("Revenir à la normale")}
        </button>
      </div>
      <div className="mt-3 flex flex-wrap gap-2 text-sm">
        <button onClick={signals.toggleSound} aria-pressed={signals.soundOn} className={`btn ${signals.soundOn ? "border-sand bg-sand text-night" : ""}`}>
          {signals.soundOn ? <IconBell /> : <IconBellOff />} {signals.soundOn ? t("Bip activé") : t("Activer le bip")}
        </button>
        {signals.voiceSupported && (
          <button onClick={signals.toggleVoice} aria-pressed={signals.voiceOn} className={`btn ${signals.voiceOn ? "border-sand bg-sand text-night" : ""}`}>
            <IconSpeaker /> {signals.voiceOn ? t("Consignes vocales activées") : t("Lire les consignes à voix haute")}
          </button>
        )}
        {signals.notifSupported && (
          <button onClick={signals.toggleNotif} aria-pressed={signals.notifOn} className={`btn ${signals.notifOn ? "border-sand bg-sand text-night" : ""}`}>
            <IconBell /> {signals.notifOn ? t("Notifications système activées") : t("Notifications système")}
          </button>
        )}
      </div>
    </Card>
  );
}

/* ---------- Laboratoire de pannes ---------- */

export function FaultLab() {
  const { last, inject, repair, selected, setSelected } = useTwin();
  const { t } = useLang();
  return (
    <Card title={t("Laboratoire de pannes")} icon={<IconFlask />}>
      <p className="text-sm text-sand-dim">{t("Le jumeau sert aussi à tester ce qui se passerait en vrai, sans rien casser.")}</p>
      <label className="mt-3 block text-sm">
        {t("Capteur ciblé")}
        <select value={selected} onChange={(e) => setSelected(e.target.value)} className="field mt-1 w-full">
          {DEVICE.sensors.map((s) => (
            <option key={s.id} value={s.id}>
              {t(s.label)}
            </option>
          ))}
        </select>
      </label>
      <div className="mt-3 grid grid-cols-2 gap-2">
        {ANOMALIES.map((a) => (
          <button key={a.kind} onClick={() => inject(a.kind, selected)} disabled={!last} title={t(a.hint)} className="btn">
            {t(a.label)}
          </button>
        ))}
      </div>
      <button onClick={repair} className="mt-3 w-full text-sm text-sand-dim underline hover:text-sand">
        {t("Tout réparer")}
      </button>
    </Card>
  );
}

/* ---------- Carte d'identité de l'objet ---------- */

export function IdentityCard({ compact = false }: { compact?: boolean }) {
  const { last } = useTwin();
  const { t } = useLang();
  return (
    <Card title={t("Carte d'identité de l'objet")}>
      <div className={`grid gap-5 ${compact ? "" : "md:grid-cols-[180px_1fr]"}`}>
        {!compact && <DeviceIllustration status={last?.status ?? "offline"} battery={last?.battery ?? 0} />}
        <dl className="grid gap-4 text-sm sm:grid-cols-2">
          <Field k={t("Nom")} v={`${t(DEVICE.name)} (${DEVICE.id})`} />
          <Field k={t("Où il est installé")} v={t(DEVICE.location)} />
          <div className="sm:col-span-2">
            <dt className="eyebrow">{t("Ce qu'il mesure")}</dt>
            <dd className="mt-1 grid gap-1">
              {DEVICE.sensors.map((s) => (
                <span key={s.id}>
                  <span className="me-2 inline-block h-2 w-2 rounded-full" style={{ background: s.color }} />
                  <strong>{t(s.label)}</strong> {t("en {unit}", { unit: s.unit })} — <span className="text-sand-dim">{thresholdText(s, t)}</span>
                </span>
              ))}
            </dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="eyebrow">{t("Pourquoi il est utile")}</dt>
            <dd className="mt-1 leading-relaxed">{t(DEVICE.why)}</dd>
          </div>
        </dl>
      </div>
    </Card>
  );
}

function Field({ k, v }: { k: string; v: string }) {
  return (
    <div>
      <dt className="eyebrow">{k}</dt>
      <dd className="mt-1 font-medium">{v}</dd>
    </div>
  );
}

/* ---------- Historique des alertes ---------- */

export function EventList({ entries, limit, showAck = true }: { entries: LogEntry[]; limit?: number; showAck?: boolean }) {
  const { acknowledge } = useTwin();
  const { t, locale } = useLang();
  const list = limit ? entries.slice(0, limit) : entries;
  if (!list.length) {
    return (
      <EmptyState
        icon={<IconCheck />}
        title="Aucun événement"
        text="Tout est calme. Les changements d'état des capteurs apparaîtront ici, avec la consigne à suivre."
      />
    );
  }
  return (
    <ul className="divide-y divide-line/60" aria-live="polite">
      {list.map((e) => (
        <li key={e.id} className="flex flex-wrap items-start gap-3 py-3">
          <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${STATUS_UI[e.to].dot}`} />
          <div className="min-w-0 flex-1">
            <p className="text-sm">
              <strong>{t(e.sensor)}</strong> : {t(STATUS_UI[e.from].label)} <IconArrow className="inline rtl:-scale-x-100" /> <strong className={STATUS_UI[e.to].text}>{t(STATUS_UI[e.to].label)}</strong>{" "}
              <span className="font-mono text-sand-dim">({e.value})</span>
            </p>
            {e.advice && <p className="mt-0.5 text-sm text-sand-dim">→ {t(e.advice)}</p>}
          </div>
          <span className="font-mono text-xs text-sand-mute">{timeFr(e.t, locale)}</span>
          {showAck &&
            (e.acknowledged ? (
              <span className="flex items-center gap-1 text-xs text-ok">
                <IconCheck /> {t("traité")}
              </span>
            ) : (
              <button onClick={() => acknowledge(e.id)} className="btn !px-2.5 !py-1 text-xs">
                {t("Acquitter")}
              </button>
            ))}
        </li>
      ))}
    </ul>
  );
}

/* ---------- Export des données ---------- */

export function DataExport() {
  const { simTime, anomalies, ready } = useTwin();
  const { t } = useLang();
  const exportCSV = () => {
    const csv = toCSV(DEVICE, history(DEVICE, simTime, 720, anomalies));
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `${DEVICE.id}.csv` });
    a.click();
    URL.revokeObjectURL(url);
  };
  return (
    <div className="flex flex-wrap gap-2">
      <button onClick={exportCSV} disabled={!ready} className="btn">
        <IconDownload /> {t("Exporter 1 h de données (CSV)")}
      </button>
      <a href="/api/twin?history=60" target="_blank" rel="noreferrer" className="btn">
        API JSON <IconArrow className="rtl:-scale-x-100" />

      </a>
    </div>
  );
}
