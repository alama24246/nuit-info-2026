"use client";

// Check-list de sortie : avant de quitter le camp, l'explorateur choisit sa sortie,
// le paquetage est calculé, scanné (puces RFID simulées), les batteries et les câbles
// sont contrôlés, puis NAMIB·OS donne un verdict de départ et suit la sortie.

import { useEffect, useMemo, useRef, useState } from "react";
import { useTwin } from "@/components/twin/TwinProvider";
import { Card, EmptyState } from "@/components/twin/parts";
import { IconCheck, IconClock, IconReset, IconSignal, IconX } from "@/components/ui/Icons";
import {
  BACKPACK_MAX_KG,
  CATEGORIES,
  DEFAULT_PLAN,
  DIFFICULTIES,
  DURATIONS,
  MODES,
  NOT_FOUND_BY_SCAN,
  ROBOT_MAX_KG,
  buildItems,
  connectors,
  durationLabel,
  evaluate,
  needsRecharge,
  requiredHours,
  type Category,
  type Conditions,
  type Item,
  type Plan,
  type Presence,
} from "@/lib/sortie/checklist";
import { useLang } from "@/lib/i18n/LangProvider";
import type { Status } from "@/lib/twin/types";

const STORE = "namib-sortie-v1";

interface Trip {
  id: number;
  start: number;
  returnBy: number;
  plan: Plan;
  reserves: number;
  returnedAt?: number;
}

interface Saved {
  plan: Plan;
  presence: Record<string, Presence>;
  battery: Record<string, number>;
  trips: Trip[];
}

const VERDICT = {
  todo: { title: "À VÉRIFIER", text: "Scanne le paquetage ou coche chaque objet.", tone: "text-sand", ring: "border-line" },
  nogo: { title: "NE PARS PAS", text: "Au moins un problème bloque la sortie. Corrige-le ci-dessous.", tone: "text-crit", ring: "border-crit/60 alarm-glow" },
  caution: { title: "PRUDENCE", text: "Tu peux partir, mais lis les points de vigilance.", tone: "text-warn", ring: "border-warn/50" },
  go: { title: "PRÊT À PARTIR", text: "Tout est dans le sac et chargé. Bonne sortie !", tone: "text-ok", ring: "border-ok/40" },
} as const;

// heure réelle, lue seulement dans les gestionnaires de clic
const clock = () => Date.now();
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const hhmm = (t: number, locale: string) => new Date(t).toLocaleString(locale, { weekday: "short", hour: "2-digit", minute: "2-digit" });

export function SortieView() {
  const { last } = useTwin();
  const { t } = useLang();
  const [plan, setPlan] = useState<Plan>(DEFAULT_PLAN);
  const [presence, setPresence] = useState<Record<string, Presence>>({});
  const [battery, setBattery] = useState<Record<string, number>>({});
  const [trips, setTrips] = useState<Trip[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [scanning, setScanning] = useState<string | null>(null);
  const [charging, setCharging] = useState<Record<string, boolean>>({});
  const [now, setNow] = useState(0);
  const timers = useRef<ReturnType<typeof setInterval>[]>([]);

  // relit la check-list sauvegardée (après le premier rendu : pas d'écart avec le serveur)
  useEffect(() => {
    const id = setTimeout(() => {
      try {
        const s = JSON.parse(localStorage.getItem(STORE) ?? "null") as Saved | null;
        if (s) {
          setPlan(s.plan);
          setPresence(s.presence);
          setBattery(s.battery);
          setTrips(s.trips);
        }
      } catch {}
      setLoaded(true);
      setNow(Date.now());
    }, 0);
    const clock = setInterval(() => setNow(Date.now()), 15_000);
    const pending = timers.current;
    return () => {
      clearTimeout(id);
      clearInterval(clock);
      pending.forEach(clearInterval);
    };
  }, []);

  useEffect(() => {
    if (loaded) localStorage.setItem(STORE, JSON.stringify({ plan, presence, battery, trips } satisfies Saved));
  }, [loaded, plan, presence, battery, trips]);

  // conditions actuelles mesurées par le bracelet
  const cond: Conditions = useMemo(() => {
    const pick = (id: string) => {
      const r = last?.readings.find((x) => x.sensorId === id);
      return r && r.value !== null ? { value: r.value, status: r.status } : null;
    };
    return { air: pick("air"), wind: pick("vent"), body: pick("corps"), global: last?.status ?? null };
  }, [last]);

  const airTemp = cond.air?.value ?? 40;
  // la quantité d'eau suit la température arrondie au degré : la liste ne bouge pas à chaque mesure
  const items = useMemo(() => buildItems(plan, Math.round(airTemp), t), [plan, airTemp, t]);
  const result = evaluate(plan, items, presence, battery, cond, t);
  const v = VERDICT[result.verdict];
  const activeTrip = trips.find((trip) => !trip.returnedAt);

  const setP = (id: string, p: Presence) => setPresence((s) => ({ ...s, [id]: p }));

  async function scan() {
    const list = items.filter((i) => i.id !== "qrx16");
    setPresence((s) => {
      const next = { ...s };
      for (const it of list) next[it.id] = "unknown";
      return next;
    });
    for (const it of list) {
      setScanning(it.id);
      await sleep(110);
      setP(it.id, NOT_FOUND_BY_SCAN.has(it.id) ? "missing" : "present");
    }
    setScanning(null);
  }

  function charge(it: Item) {
    if (!it.device || charging[it.id]) return;
    setCharging((c) => ({ ...c, [it.id]: true }));
    const timer = setInterval(() => {
      setBattery((b) => {
        const cur = b[it.id] ?? it.device!.battery;
        const next = Math.min(100, cur + 3);
        if (next >= 100) {
          clearInterval(timer);
          setCharging((c) => ({ ...c, [it.id]: false }));
        }
        return { ...b, [it.id]: next };
      });
    }, 50);
    timers.current.push(timer);
  }

  function reset() {
    setPresence({});
    setBattery({});
  }

  function depart() {
    const start = clock();
    setTrips((t) => [
      { id: start, start, returnBy: start + plan.durationH * 3_600_000, plan, reserves: result.issues.length },
      ...t,
    ].slice(0, 10));
    setNow(start);
  }

  function comeBack(id: number) {
    const t = clock();
    setTrips((all) => all.map((x) => (x.id === id ? { ...x, returnedAt: t } : x)));
    setNow(t);
  }

  const grouped = (Object.keys(CATEGORIES) as Category[])
    .map((c) => ({ c, list: items.filter((i) => i.category === c) }))
    .filter((g) => g.list.length);

  return (
    <div className="space-y-6">
      <div className="grid gap-6 xl:grid-cols-[1fr_1.1fr]">
        {/* ----- choix de la sortie ----- */}
        <Card title={t("Ma sortie")}>
          <div className="space-y-5">
            <Segment label={t("Déplacement")} value={plan.mode} options={MODES.map((m) => ({ id: m.id, label: t(m.label), sub: t(m.sub) }))} onChange={(mode) => setPlan({ ...plan, mode })} />
            <Segment label={t("Durée")} value={plan.durationH} options={DURATIONS.map((d) => ({ id: d.h, label: t(d.label), sub: t(d.sub) }))} onChange={(durationH) => setPlan({ ...plan, durationH })} />
            <Segment label={t("Difficulté")} value={plan.difficulty} options={DIFFICULTIES.map((d) => ({ id: d.id, label: t(d.label), sub: t(d.sub) }))} onChange={(difficulty) => setPlan({ ...plan, difficulty })} />
            <div className="grid grid-cols-3 gap-2 border-t border-line/60 pt-4">
              <Cond label={t("Air")} value={cond.air && `${cond.air.value.toFixed(1)} °C`} status={cond.air?.status} />
              <Cond label={t("Vent")} value={cond.wind && `${Math.round(cond.wind.value)} km/h`} status={cond.wind?.status} />
              <Cond label={t("Corps")} value={cond.body && `${cond.body.value.toFixed(1)} °C`} status={cond.body?.status} />
            </div>
            <p className="text-xs text-sand-mute">
              {t("Mesures en direct du bracelet KUISEB : la quantité d'eau et le verdict s'adaptent à la chaleur et au vent.")}
            </p>
          </div>
        </Card>

        {/* ----- verdict ----- */}
        <section className={`panel order-first flex flex-col border-2 p-6 sm:p-8 xl:order-none ${v.ring}`} aria-live="polite">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="eyebrow">{t("Verdict de départ")}</p>
            <p className="font-mono text-xs text-sand-mute">
              {t("{n}/{total} OBJETS · {w} KG", { n: result.checked, total: result.total, w: result.weight.toFixed(1) })}
            </p>
          </div>
          <p className={`mt-3 font-display text-5xl leading-none font-bold tracking-tight sm:text-6xl ${v.tone}`}>{t(v.title)}</p>
          <p className="mt-3 text-sand-dim">{t(v.text)}</p>

          <div className="mt-4 h-2 overflow-hidden rounded-full bg-night-2" aria-hidden>
            <div className="h-full rounded-full bg-ember transition-all duration-300" style={{ width: `${(result.checked / Math.max(1, result.total)) * 100}%` }} />
          </div>

          {result.issues.length > 0 && (
            <ul className="mt-5 space-y-2">
              {result.issues.map((i) => (
                <li key={i.text} className="flex gap-2 text-sm">
                  <span className={`mt-0.5 shrink-0 ${i.level === "crit" ? "text-crit" : "text-warn"}`}>{i.level === "crit" ? <IconX /> : "!"}</span>
                  {i.itemId ? (
                    <a href={`#item-${i.itemId}`} className="hover:underline">
                      {i.text}
                    </a>
                  ) : (
                    <span>{i.text}</span>
                  )}
                </li>
              ))}
            </ul>
          )}

          <div className="mt-auto flex flex-wrap gap-2 pt-6">
            <button onClick={scan} disabled={!!scanning} className="btn btn-ember disabled:opacity-60">
              <IconSignal /> {scanning ? t("Scan en cours…") : t("Scanner le paquetage")}
            </button>
            <button
              onClick={depart}
              disabled={result.verdict === "nogo" || result.verdict === "todo" || !!activeTrip}
              className="btn disabled:opacity-40"
              title={activeTrip ? t("Une sortie est déjà en cours") : undefined}
            >
              <IconCheck /> {t("Valider le départ")}
            </button>
            <button onClick={reset} className="btn">
              <IconReset /> {t("Recommencer")}
            </button>
          </div>
        </section>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        {/* ----- le paquetage ----- */}
        <Card title={`${t("Paquetage")} · ${durationLabel(plan.durationH, t)}`}>
          <p className="mb-4 text-sm text-sand-mute">
            {t("Chaque objet porte une puce RFID : le scan vérifie qu'il est dans le sac. Touche un objet pour le cocher à la main.")}
          </p>
          <div className="space-y-6">
            {grouped.map(({ c, list }) => (
              <div key={c}>
                <h3 className="eyebrow mb-2 !text-ember">{t(CATEGORIES[c])}</h3>
                <ul className="divide-y divide-line/50">
                  {list.map((it) => (
                    <ItemRow
                      key={it.id}
                      item={it}
                      plan={plan}
                      presence={presence[it.id] ?? "unknown"}
                      battery={battery[it.id] ?? it.device?.battery}
                      scanning={scanning === it.id}
                      charging={!!charging[it.id]}
                      onToggle={() => setP(it.id, presence[it.id] === "present" ? "missing" : "present")}
                      onCharge={() => charge(it)}
                    />
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Card>

        <div className="space-y-6">
          <TripCard trips={trips} active={activeTrip} now={now} onReturn={comeBack} />

          <Card title={t("Poids")}>
            <Weight weight={result.weight} mode={plan.mode} />
          </Card>

          <Card title={t("Connectique")}>
            {needsRecharge(plan) ? (
              <ul className="space-y-3 text-sm">
                {connectors(items).map((c) => {
                  const cable = items.find((i) => i.cable === c.connector);
                  const p = cable ? (presence[cable.id] ?? "unknown") : "unknown";
                  return (
                    <li key={c.connector} className="flex items-start gap-3">
                      <PresenceDot p={p} />
                      <div>
                        <p className="font-semibold">
                          {t("Câble {c}", { c: c.connector })}{" "}
                          <span className="font-normal text-sand-mute">{p === "present" ? t("dans le sac") : p === "missing" ? t("absent") : t("à vérifier")}</span>
                        </p>
                        <p className="text-xs text-sand-mute">{c.devices.join(" · ")}</p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-sm text-sand-mute">{t("Sortie de moins de 24 h : pas de recharge prévue, les batteries doivent tenir toute la sortie.")}</p>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}

/* ---------- sous-composants ---------- */

function Segment<T extends string | number>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { id: T; label: string; sub: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div role="radiogroup" aria-label={label}>
      <p className="eyebrow mb-2">{label}</p>
      <div className={`grid gap-2 ${options.length > 3 ? "grid-cols-2 sm:grid-cols-4" : options.length === 3 ? "grid-cols-3" : "grid-cols-2"}`}>
        {options.map((o) => {
          const on = o.id === value;
          return (
            <button
              key={String(o.id)}
              role="radio"
              aria-checked={on}
              onClick={() => onChange(o.id)}
              className={`rounded-xl border px-3 py-2 text-start transition ${on ? "border-ember bg-ember/10" : "border-line hover:border-sand-mute"}`}
            >
              <span className={`block font-display font-semibold ${on ? "text-ember" : ""}`}>{o.label}</span>
              <span className="block text-xs text-sand-mute">{o.sub}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

const STATUS_TEXT: Record<Status, string> = { ok: "text-ok", warn: "text-warn", crit: "text-crit", offline: "text-sand-mute" };

function Cond({ label, value, status }: { label: string; value: string | null; status?: Status }) {
  return (
    <div className="rounded-xl bg-night-2 px-3 py-2">
      <p className="eyebrow">{label}</p>
      <p className={`mt-1 font-mono text-sm font-semibold tabular-nums ${status ? STATUS_TEXT[status] : "text-sand-mute"}`}>{value ?? "—"}</p>
    </div>
  );
}

function PresenceDot({ p, busy = false }: { p: Presence; busy?: boolean }) {
  const cls =
    p === "present" ? "border-ok bg-ok text-night" : p === "missing" ? "border-crit bg-crit/15 text-crit" : "border-line text-transparent";
  return (
    <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2 text-sm transition ${cls} ${busy ? "animate-pulse border-ember" : ""}`}>
      {p === "missing" ? <IconX /> : <IconCheck />}
    </span>
  );
}

function ItemRow({
  item,
  plan,
  presence,
  battery,
  scanning,
  charging,
  onToggle,
  onCharge,
}: {
  item: Item;
  plan: Plan;
  presence: Presence;
  battery?: number;
  scanning: boolean;
  charging: boolean;
  onToggle: () => void;
  onCharge: () => void;
}) {
  const { t } = useLang();
  const isRobot = item.id === "qrx16";
  const dev = item.device;
  const autonomy = dev && battery !== undefined ? battery / dev.drainPerH : 0;
  const need = dev ? requiredHours(plan, item) : 0;
  const enough = autonomy >= need;

  return (
    <li id={`item-${item.id}`} className={`scroll-mt-24 py-3 transition ${scanning ? "bg-ember/5" : ""}`}>
      <div className="flex items-start gap-3">
        {isRobot ? (
          <span className="flex h-6 w-6 shrink-0 items-center justify-center text-sky">
            <IconSignal />
          </span>
        ) : (
          <button onClick={onToggle} aria-label={`${item.label} : ${presence === "present" ? t("présent") : presence === "missing" ? t("absent") : t("non vérifié")}`}>
            <PresenceDot p={presence} busy={scanning} />
          </button>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3">
            <p className={`font-semibold ${presence === "missing" ? "text-crit" : ""}`}>
              {item.label} {item.qty && <span className="font-mono text-sm font-normal text-ember">{item.qty}</span>}
            </p>
            {item.weightKg > 0 && <span className="font-mono text-xs text-sand-mute">{item.weightKg.toFixed(item.weightKg < 1 ? 2 : 1)} kg</span>}
          </div>
          <p className="text-xs text-sand-mute">
            {presence === "missing" && !isRobot ? t("Non détecté par le scan : ajoute-le au sac puis coche-le.") + " " : ""}
            {item.why}
          </p>

          {dev && battery !== undefined && (
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <div className="h-2 w-28 overflow-hidden rounded-full bg-night-2" aria-hidden>
                <div
                  className={`h-full rounded-full transition-all ${enough ? "bg-ok" : battery < 40 ? "bg-crit" : "bg-warn"}`}
                  style={{ width: `${battery}%` }}
                />
              </div>
              <span className={`font-mono text-xs tabular-nums ${enough ? "text-ok" : "text-crit"}`}>
                {Math.round(battery)} % · {Math.floor(autonomy)} h / {Math.ceil(need)} h
              </span>
              <span className="font-mono text-[0.68rem] text-sand-mute">{dev.connector}</span>
              {!enough && (
                <button onClick={onCharge} disabled={charging} className="btn px-2.5 py-1 text-xs disabled:opacity-60">
                  {charging ? t("Recharge…") : t("Recharger")}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </li>
  );
}

function Weight({ weight, mode }: { weight: number; mode: Plan["mode"] }) {
  const max = mode === "pied" ? BACKPACK_MAX_KG : ROBOT_MAX_KG;
  const pct = Math.min(100, (weight / max) * 100);
  const over = weight > max;
  const { t } = useLang();
  return (
    <div>
      <p className="flex items-baseline justify-between">
        <span className={`font-mono text-3xl font-semibold tabular-nums ${over ? "text-warn" : "text-sand"}`}>{weight.toFixed(1)} kg</span>
        <span className="text-sm text-sand-mute">
          {mode === "pied" ? t("sac à dos") : t("porté par QrX16")} · max {max} kg
        </span>
      </p>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-night-2" aria-hidden>
        <div className={`h-full rounded-full transition-all ${over ? "bg-warn" : "bg-sky"}`} style={{ width: `${pct}%` }} />
      </div>
      {mode === "pied" && over && <p className="mt-2 text-xs text-warn">{t("Trop lourd pour marcher dans les dunes : passe en mode « Avec QrX16 ».")}</p>}
    </div>
  );
}

function TripCard({ trips, active, now, onReturn }: { trips: Trip[]; active?: Trip; now: number; onReturn: (id: number) => void }) {
  const late = active && now > active.returnBy;
  const { t, locale } = useLang();
  return (
    <Card title={t("Suivi des sorties")} icon={<IconClock />}>
      {active ? (
        <div className={`rounded-xl border p-4 ${late ? "border-crit/60 bg-crit/10" : "border-ok/40 bg-ok/5"}`}>
          <p className={`font-display text-lg font-semibold ${late ? "text-crit" : "text-ok"}`}>{late ? t("En retard : le QG est prévenu") : t("Sortie en cours")}</p>
          <p className="mt-1 text-sm text-sand-dim">
            {t("Départ {start} · retour prévu {end}", { start: hhmm(active.start, locale), end: hhmm(active.returnBy, locale) })}
          </p>
          <p className="text-xs text-sand-mute">
            {durationLabel(active.plan.durationH, t)} · {active.plan.mode === "robot" ? t("avec QrX16") : t("à pied")}
            {active.reserves ? ` · ${t("{n} point(s) de vigilance au départ", { n: active.reserves })}` : ""}
          </p>
          <button onClick={() => onReturn(active.id)} className="btn mt-3 text-sm">
            <IconCheck /> {t("Je suis rentré au camp")}
          </button>
        </div>
      ) : (
        trips.length === 0 && <EmptyState title="Aucune sortie" text="Valide un départ quand le verdict le permet : le retour prévu sera suivi ici." />
      )}
      {trips.some((trip) => trip.returnedAt) && (
        <ul className="mt-4 space-y-2 text-sm">
          {trips
            .filter((trip) => trip.returnedAt)
            .map((trip) => (
              <li key={trip.id} className="flex justify-between gap-3 border-t border-line/50 pt-2">
                <span>
                  {durationLabel(trip.plan.durationH, t)} · {trip.plan.mode === "robot" ? "QrX16" : t("à pied")}
                </span>
                <span className="font-mono text-xs text-sand-mute">{t("rentré {time}", { time: hhmm(trip.returnedAt!, locale) })}</span>

              </li>
            ))}
        </ul>
      )}
    </Card>
  );
}
