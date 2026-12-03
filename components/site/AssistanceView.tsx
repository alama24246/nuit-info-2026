"use client";

// Télé-assistance vie : test de vigilance (réflexes + attention), surveillance passive,
// et rapport envoyé automatiquement au QG « Star Command » (/api/qg).

import { useCallback, useEffect, useRef, useState } from "react";
import { useTwin } from "@/components/twin/TwinProvider";
import { Card, EmptyState } from "@/components/twin/parts";
import { IconCheck, IconClock, IconEye, IconPulse, IconSignal } from "@/components/ui/Icons";

import {
  DEFAULT_BASELINE,
  GO_TRIALS,
  MISS_AFTER,
  assess,
  type Assessment,
  type Level,
  type Report,
  type TestResult,
} from "@/lib/assistance/vigilance";
import { useFatigue } from "@/lib/fatigue";
import { useLang } from "@/lib/i18n/LangProvider";
import type { Status } from "@/lib/twin/types";

const STORE = "namib-assistance-v1";

interface Receipt {
  receipt: string;
  receivedAt: number;
  level: Level;
  message: string;
}

interface Entry {
  result: TestResult;
  a: Assessment;
  receipt?: Receipt;
}

interface Saved {
  baseline: number | null;
  history: Entry[];
  autoSend: boolean;
}

type Phase = "idle" | "wait" | "go" | "nogo" | "done";

const LEVEL_UI: Record<Level, { title: string; tone: string; ring: string; bar: string }> = {
  ok: { title: "VIGILANT", tone: "text-ok", ring: "border-ok/40", bar: "bg-ok" },
  warn: { title: "FATIGUÉ", tone: "text-warn", ring: "border-warn/50", bar: "bg-warn" },
  crit: { title: "VIGILANCE BASSE", tone: "text-crit", ring: "border-crit/60 alarm-glow", bar: "bg-crit" },
};

// lu uniquement dans les gestionnaires d'événements et les minuteurs
const clock = () => Date.now();
const perf = () => performance.now();
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const hhmm = (t: number, locale: string) => new Date(t).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" });

function makeSequence(): ("go" | "nogo")[] {
  const seq: ("go" | "nogo")[] = Array(GO_TRIALS).fill("go");
  seq.splice(Math.floor(rand(2, GO_TRIALS)), 0, "nogo"); // le piège n'arrive jamais en premier
  return seq;
}

export function AssistanceView() {
  const { last } = useTwin();
  const { t, locale } = useLang();
  const [baseline, setBaseline] = useState<number | null>(null);
  const [history, setHistory] = useState<Entry[]>([]);
  const [autoSend, setAutoSend] = useState(true);
  const [loaded, setLoaded] = useState(false);

  const [phase, setPhase] = useState<Phase>("idle");
  const [trial, setTrial] = useState(0);
  const [pos, setPos] = useState({ x: 50, y: 50 });
  const [flash, setFlash] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [now, setNow] = useState(0);
  const [lastActivity, setLastActivity] = useState(0);

  const seq = useRef<("go" | "nogo")[]>([]);
  const times = useRef<number[]>([]);
  const errors = useRef(0);
  const shownAt = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const idx = useRef(0);

  const vitals = (id: string): Status | null => last?.readings.find((r) => r.sensorId === id)?.status ?? null;

  useEffect(() => {
    const id = setTimeout(() => {
      try {
        const s = JSON.parse(localStorage.getItem(STORE) ?? "null") as Saved | null;
        if (s) {
          setBaseline(s.baseline);
          setHistory(s.history);
          setAutoSend(s.autoSend);
        }
      } catch {}
      setLoaded(true);
      setNow(clock());
      setLastActivity(clock());
    }, 0);
    const tick = setInterval(() => setNow(clock()), 1000);
    const active = () => setLastActivity(clock());
    window.addEventListener("pointerdown", active);
    window.addEventListener("keydown", active);
    return () => {
      clearTimeout(id);
      clearInterval(tick);
      window.removeEventListener("pointerdown", active);
      window.removeEventListener("keydown", active);
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  useEffect(() => {
    if (loaded) localStorage.setItem(STORE, JSON.stringify({ baseline, history, autoSend } satisfies Saved));
  }, [loaded, baseline, history, autoSend]);

  const send = useCallback(async (entry: Entry) => {
    setSending(true);
    const report: Report = {
      explorer: "Explorateur — mission Seul dans le Namib",
      t: entry.result.t,
      meanMs: entry.a.mean,
      baselineMs: entry.result.baseline,
      errors: entry.result.errors,
      score: entry.a.score,
      level: entry.a.level,
      reasons: entry.a.reasons,
    };
    try {
      const res = await fetch("/api/qg", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(report) });
      if (res.ok) {
        const receipt = (await res.json()) as Receipt;
        setHistory((h) => h.map((e) => (e.result.t === entry.result.t ? { ...e, receipt } : e)));
      }
    } finally {
      setSending(false);
    }
  }, []);

  function finish() {
    setPhase("done");
    const result: TestResult = {
      t: clock(),
      times: times.current,
      errors: errors.current,
      baseline: baseline ?? DEFAULT_BASELINE,
      body: vitals("corps"),
      heart: vitals("coeur"),
    };
    const entry: Entry = { result, a: assess(result) };
    setHistory((h) => [entry, ...h].slice(0, 12));
    // le premier bon test sert de référence personnelle
    if (baseline === null && entry.a.level === "ok" && result.times.length) setBaseline(entry.a.mean);
    if (autoSend) void send(entry);
  }

  function nextTrial() {
    if (idx.current >= seq.current.length) return finish();
    setTrial(idx.current + 1);
    setPhase("wait");
    timer.current = setTimeout(() => {
      const kind = seq.current[idx.current];
      setPos({ x: rand(12, 88), y: rand(18, 82) });
      setPhase(kind);
      shownAt.current = perf();
      timer.current = setTimeout(() => {
        if (kind === "go") {
          errors.current++;
          setFlash(t("Raté : trop lent !"));
        } else setFlash(t("Bien vu, c'était un piège."));
        idx.current++;
        nextTrial();
      }, MISS_AFTER);
    }, rand(1100, 3000));
  }

  function start() {
    if (timer.current) clearTimeout(timer.current);
    seq.current = makeSequence();
    times.current = [];
    errors.current = 0;
    idx.current = 0;
    setFlash(null);
    nextTrial();
  }

  function press() {
    if (phase === "idle" || phase === "done") return;
    if (timer.current) clearTimeout(timer.current);
    if (phase === "wait") {
      errors.current++;
      setFlash(t("Trop tôt ! Attends la cible."));
      return nextTrial(); // même essai, nouvelle attente
    }
    if (phase === "go") {
      const rt = Math.round(perf() - shownAt.current);
      times.current.push(rt);
      setFlash(`${rt} ms`);
    } else {
      errors.current++;
      setFlash(t("Piège ! Il ne fallait pas toucher le rouge."));
    }
    idx.current++;
    nextTrial();
  }

  const latest = history[0];
  const idleMin = loaded ? Math.floor((now - lastActivity) / 60_000) : 0;
  const running = phase !== "idle" && phase !== "done";

  return (
    <div className="space-y-6">
      <div className="grid gap-6 xl:grid-cols-[1.3fr_1fr]">
        {/* ----- zone de test ----- */}
        <Card
          title={t("Test de vigilance")}
          icon={<IconPulse />}
          action={
            <span className="font-mono text-xs text-sand-mute">
              {running ? t("ESSAI {n}/{total}", { n: trial, total: GO_TRIALS + 1 }) : t("RÉFÉRENCE {ms} MS", { ms: baseline ?? DEFAULT_BASELINE })}
            </span>
          }
        >
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              press();
            }}
            onKeyDown={(e) => {
              if (e.key === " " || e.key === "Enter") {
                e.preventDefault();
                if (running) press();
                else start();
              }
            }}
            // detail === 0 : clic produit par le clavier, déjà traité dans onKeyDown
            onClick={(e) => e.detail !== 0 && !running && start()}
            aria-label={running ? t("Zone du test : touche quand la cible orange apparaît") : t("Commencer le test de vigilance")}
            className={`relative block aspect-[16/10] w-full touch-none overflow-hidden rounded-2xl border border-line bg-night-2 text-start select-none ${running ? "cursor-crosshair" : ""}`}
          >
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgb(255_122_47/0.08),transparent_70%)]" />
            {phase === "go" || phase === "nogo" ? (
              <span
                className={`absolute h-20 w-20 -translate-x-1/2 -translate-y-1/2 rounded-full sm:h-24 sm:w-24 ${
                  phase === "go" ? "bg-ember shadow-[0_0_40px_rgb(255_122_47/0.8)]" : "bg-crit shadow-[0_0_40px_rgb(255_77_61/0.8)]"
                }`}
                style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
              />
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center">
                {phase === "wait" ? (
                  <p className="font-display text-2xl font-semibold text-sand-dim">{t("Attends la cible…")}</p>
                ) : (
                  <>
                    <p className="font-display text-2xl font-bold sm:text-3xl">{phase === "done" ? t("Test terminé") : t("Prêt ?")}</p>
                    <p className="max-w-md text-sand-dim">
                      {t("Touche l'écran dès qu'un")} <span className="font-semibold text-ember">{t("cercle orange")}</span> {t("apparaît.")}{" "}
                      {t("Ne touche")} <span className="font-semibold text-crit">{t("pas")}</span> {t("le rouge. 6 essais, 20 secondes.")}
                    </p>
                    <span className="btn btn-ember mt-2">{phase === "done" ? t("Refaire le test") : t("Commencer")}</span>
                  </>
                )}
              </div>
            )}
            {flash && running && (
              <p className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-night/80 px-3 py-1 font-mono text-sm">{flash}</p>
            )}
          </button>
          <p className="mt-3 text-xs text-sand-mute">
            {t("Mesure le temps de réaction et l'attention, comme les tests de vigilance des astronautes. Clavier : barre d'espace.")}
          </p>
        </Card>

        {/* ----- verdict ----- */}
        {latest ? (
          <Verdict entry={latest} sending={sending} onSend={() => send(latest)} onBaseline={() => setBaseline(latest.a.mean)} />
        ) : (
          <section className="panel flex flex-col justify-center p-6">
            <EmptyState title="Aucun test pour l'instant" text="Fais un premier test : il devient ta référence personnelle, et chaque test suivant est comparé à elle." />
          </section>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card title={t("Surveillance passive")} icon={<IconSignal />}>
          <ul className="space-y-3 text-sm">
            <Row label={t("Dernière activité sur l'écran")} value={idleMin < 1 ? t("à l'instant") : t("il y a {n} min", { n: idleMin })} level={idleMin >= 10 ? "crit" : idleMin >= 5 ? "warn" : "ok"} />
            <Row label={t("Température corporelle")} value={t(statusText(vitals("corps")))} level={toLevel(vitals("corps"))} />
            <Row label={t("Rythme cardiaque")} value={t(statusText(vitals("coeur")))} level={toLevel(vitals("coeur"))} />
          </ul>
          <p className="mt-4 text-xs text-sand-mute">
            {t("Sans aucune action de l'explorateur : si l'écran reste inactif 10 minutes pendant une alerte, le QG est prévenu.")}
          </p>
        </Card>

        <Card title={t("Historique")} icon={<IconClock />}>
          <History history={history} baseline={baseline ?? DEFAULT_BASELINE} />
        </Card>

        <Card title={t("QG Star Command")}>
          <label className="flex cursor-pointer items-center justify-between gap-3 text-sm">
            <span>{t("Envoi automatique après chaque test")}</span>
            <input type="checkbox" checked={autoSend} onChange={(e) => setAutoSend(e.target.checked)} className="h-5 w-5 accent-[var(--color-ember)]" />
          </label>
          {latest?.receipt ? (
            <div className="mt-4 rounded-xl border border-line bg-night-2 p-4">
              <p className="font-mono text-xs text-sand-mute">
                {t("REÇU {id} · {time}", { id: latest.receipt.receipt, time: hhmm(latest.receipt.receivedAt, locale) })}
              </p>
              <p className={`mt-2 text-sm ${LEVEL_UI[latest.receipt.level].tone}`}>{t(latest.receipt.message)}</p>
            </div>
          ) : (
            <p className="mt-4 text-sm text-sand-mute">{t("Aucun rapport reçu par le QG pour l'instant.")}</p>
          )}
          <p className="mt-3 text-xs text-sand-mute" dir="auto">
            {t("Le rapport part en JSON vers /api/qg, qui répond par un accusé de réception et une consigne.")}
          </p>
        </Card>
      </div>
    </div>
  );
}

/* ---------- sous-composants ---------- */

function Verdict({ entry, sending, onSend, onBaseline }: { entry: Entry; sending: boolean; onSend: () => void; onBaseline: () => void }) {
  const { t, locale } = useLang();
  const [fatigue, setFatigue] = useFatigue();
  const ui = LEVEL_UI[entry.a.level];
  // raisons recalculées dans la langue affichée
  const reasons = assess(entry.result, t).reasons;
  return (
    <section className={`panel flex flex-col border-2 p-6 sm:p-8 ${ui.ring}`} aria-live="polite">
      <div className="flex items-center justify-between gap-2">
        <p className="eyebrow">{t("État de vigilance")}</p>
        <p className="font-mono text-xs text-sand-mute">{hhmm(entry.result.t, locale)}</p>
      </div>
      <div className="mt-3 flex items-end gap-4">
        <p className={`font-mono text-6xl leading-none font-semibold tabular-nums ${ui.tone}`}>{entry.a.score}</p>
        <p className="pb-1 text-sand-mute">/ 100</p>
      </div>
      <p className={`mt-2 font-display text-3xl font-bold tracking-tight ${ui.tone}`}>{t(ui.title)}</p>
      <div className="mt-4 h-2 overflow-hidden rounded-full bg-night-2" aria-hidden>
        <div className={`h-full rounded-full ${ui.bar}`} style={{ width: `${entry.a.score}%` }} />
      </div>
      <dl className="mt-5 grid grid-cols-3 gap-2 text-center">
        <Stat label={t("Réaction")} value={`${entry.a.mean} ms`} />
        <Stat label={t("Référence")} value={`${entry.result.baseline} ms`} />
        <Stat label={t("Erreurs")} value={String(entry.result.errors)} />
      </dl>
      <ul className="mt-4 space-y-1 text-sm text-sand-dim">
        {reasons.map((r) => (
          <li key={r}>• {r}</li>
        ))}
      </ul>
      <div className="mt-auto flex flex-wrap gap-2 pt-5">
        <button onClick={onSend} disabled={sending} className="btn btn-ember disabled:opacity-60">
          <IconSignal /> {sending ? t("Envoi…") : entry.receipt ? t("Renvoyer au QG") : t("Envoyer au QG")}
        </button>
        {entry.a.level !== "ok" && !fatigue && (
          <button onClick={() => setFatigue(true)} className="btn">
            <IconEye /> {t("Activer le mode fatigue")}
          </button>
        )}
        {entry.result.times.length > 0 && (
          <button onClick={onBaseline} className="btn">
            <IconCheck /> {t("En faire ma référence")}
          </button>
        )}
      </div>
    </section>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-night-2 px-2 py-2">
      <dt className="eyebrow">{label}</dt>
      <dd className="mt-1 font-mono text-sm font-semibold tabular-nums">{value}</dd>
    </div>
  );
}

const toLevel = (s: Status | null): Level | null => (s === "ok" || s === "warn" || s === "crit" ? s : null);
const statusText = (s: Status | null) => (s === "ok" ? "normal" : s === "warn" ? "vigilance" : s === "crit" ? "critique" : "—");

function Row({ label, value, level }: { label: string; value: string; level: Level | null }) {
  const tone = level ? LEVEL_UI[level].tone : "text-sand-mute";
  return (
    <li className="flex items-center justify-between gap-3">
      <span className="text-sand-dim">{label}</span>
      <span className={`font-mono font-semibold ${tone}`}>{value}</span>
    </li>
  );
}

function History({ history, baseline }: { history: Entry[]; baseline: number }) {
  const { t, locale } = useLang();
  if (!history.length) return <p className="text-sm text-sand-mute">{t("Les tests apparaîtront ici, du plus ancien au plus récent.")}</p>;
  const list = [...history].reverse();
  const max = Math.max(baseline * 1.8, ...list.map((e) => e.a.mean));
  return (
    <div>
      <div className="relative flex h-32 items-end gap-1.5" role="img" aria-label={t("Temps de réaction des derniers tests")}>
        <div className="absolute inset-x-0 border-t border-dashed border-sand-mute/60" style={{ bottom: `${(baseline / max) * 100}%` }} />
        {list.map((e) => (
          <div
            key={e.result.t}
            className={`max-w-8 flex-1 rounded-t-md ${LEVEL_UI[e.a.level].bar}`}
            style={{ height: `${(e.a.mean / max) * 100}%` }}
            title={`${hhmm(e.result.t, locale)} · ${e.a.mean} ms · score ${e.a.score}`}
          />
        ))}
      </div>
      <p className="mt-2 text-xs text-sand-mute">{t("Pointillés : ta référence ({ms} ms). Plus la barre est haute, plus les réflexes sont lents.", { ms: baseline })}</p>

    </div>
  );
}
