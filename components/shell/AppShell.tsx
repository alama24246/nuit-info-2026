"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { useTwin } from "@/components/twin/TwinProvider";
import { Toasts } from "@/components/ui/Toasts";
import { IconBattery, IconMenu, IconReset, IconSignal, IconSiren, IconX } from "@/components/ui/Icons";
import { DEVICE } from "@/lib/twin/config";
import { STATUS_UI } from "@/lib/twin/ui";
import { useLang } from "@/lib/i18n/LangProvider";
import { FatigueToggle } from "./FatigueToggle";
import { JuryButton, JuryTour } from "./JuryTour";
import { LangSwitch } from "./LangSwitch";
import { NAV, isActive } from "./nav";
import { ThemeToggle } from "./ThemeToggle";
import { Welcome } from "./Welcome";

export function AppShell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [openedAt, setOpenedAt] = useState(path);
  // referme le menu mobile quand on change de page
  if (open && openedAt !== path) {
    setOpen(false);
    setOpenedAt(path);
  }
  const { t } = useLang();
  const current = NAV.find((n) => isActive(path, n.href));

  return (
    <div className="flex min-h-dvh">
      {/* Sidebar ordinateur */}
      <aside className="sticky top-0 hidden h-dvh w-[268px] shrink-0 border-e border-line/70 bg-night-2/60 backdrop-blur lg:block">
        <Sidebar path={path} />
      </aside>

      {/* Tiroir mobile */}
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label={t("Menu")}>
          <button className="absolute inset-0 bg-black/60" aria-label={t("Fermer le menu")} onClick={() => setOpen(false)} />
          <aside className="drawer-in absolute inset-y-0 start-0 w-[280px] border-e border-line bg-night-2">
            <button onClick={() => setOpen(false)} className="absolute end-3 top-4 rounded-lg p-2 text-sand-dim hover:text-sand" aria-label={t("Fermer le menu")}>
              <IconX />
            </button>
            <Sidebar path={path} />
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          title={current ? t(current.label) : "NAMIB·OS"}
          hint={current ? t(current.hint) : ""}
          onMenu={() => {
            setOpen(true);
            setOpenedAt(path);
          }}
        />
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">{children}</main>
        <footer className="border-t border-line/60 px-4 py-5 text-center text-xs text-sand-mute sm:px-8">
          NAMIB·OS — {t("Nuit de l'Info 2026 · Musée des réussites de l'Humanité, salle 12 immersive « Le désert du Namib » · défi Ctrl+Alt+Lab · toutes les mesures sont simulées")}
        </footer>
      </div>
      <Toasts />
      <JuryTour />
      <Welcome />
    </div>
  );
}

function Sidebar({ path }: { path: string }) {
  const { last, unacknowledged, simulateBreach, repair, anomalies, breachSensorId } = useTwin();
  const { t } = useLang();
  const status = last?.status ?? "offline";
  const breachSensor = DEVICE.sensors.find((s) => s.id === breachSensorId)!;
  return (
    <div className="flex h-full flex-col gap-6 overflow-y-auto p-5">
      <Link href="/" className="flex items-center gap-3">
        <Logo />
        <div>
          <p className="font-display text-lg leading-none font-bold tracking-wide">
            NAMIB<span className="text-ember">·</span>OS
          </p>
          <p className="mt-1 font-mono text-[0.65rem] tracking-widest text-sand-mute uppercase">{t("Musée 2046 · Salle 12")}</p>
        </div>
      </Link>

      <nav aria-label={t("Navigation principale")} className="flex flex-col gap-1">
        {NAV.map(({ href, label, Icon }) => {
          const active = isActive(path, href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={`group relative flex items-center gap-3 rounded-xl px-3 py-2.5 font-display text-[0.95rem] font-semibold transition ${
                active ? "bg-panel-2 text-sand" : "text-sand-dim hover:bg-panel/70 hover:text-sand"
              }`}
            >
              {active && <span className="absolute start-0 top-2 bottom-2 w-[3px] rounded-full bg-ember" />}
              <Icon className={`text-lg ${active ? "text-ember" : "text-sand-mute group-hover:text-sand-dim"}`} />
              {t(label)}
              {href === "/alertes" && unacknowledged > 0 && (
                <span className="ms-auto rounded-full bg-crit px-2 py-0.5 font-mono text-[0.7rem] text-white">{unacknowledged}</span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto">
        <FatigueToggle />
      </div>

      {/* Mini-carte de l'appareil + actions de simulation */}
      <div className="panel fatigue-hide space-y-3 p-4">

        <div className="flex items-center justify-between">
          <p className="eyebrow">{t("Appareil")}</p>
          <span className={`rounded-full px-2 py-0.5 text-[0.7rem] font-semibold ${STATUS_UI[status].badge}`}>
            {t(STATUS_UI[status].label)}
          </span>
        </div>
        <p className="font-display font-semibold">{t(DEVICE.name)}</p>

        <button onClick={() => simulateBreach()} disabled={!last} className="btn btn-alarm w-full !px-2 text-[0.84rem] whitespace-nowrap">
          <IconSiren /> {t("Simuler un dépassement")}
        </button>
        <p className="text-center text-[0.7rem] text-sand-mute">{t("sur {sensor}", { sensor: t(breachSensor.label) })}</p>
        <button onClick={repair} disabled={!last || anomalies.length === 0} className="btn w-full !px-2 text-[0.84rem] whitespace-nowrap disabled:opacity-40">
          <IconReset /> {t("Revenir à la normale")}
        </button>
      </div>
    </div>
  );
}

function Header({ title, hint, onMenu }: { title: string; hint: string; onMenu: () => void }) {
  const { last, simTime, ready } = useTwin();
  const { t, locale } = useLang();
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, []);

  const offline = !!last && last.readings.every((r) => r.status === "offline");
  const syncAgo = last ? Math.max(0, Math.round((simTime - last.t) / 1000)) : null;

  return (
    <header className="sticky top-0 z-30 border-b border-line/70 bg-night/80 backdrop-blur-md">
      <div className="flex items-center gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <button onClick={onMenu} className="rounded-xl border border-line p-2 text-xl lg:hidden" aria-label={t("Ouvrir le menu")}>
          <IconMenu />
        </button>
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-display text-xl font-bold sm:text-2xl">{title}</h1>
          <p className="hidden truncate text-sm text-sand-mute sm:block">{hint}</p>
        </div>

        <div className="flex items-center gap-2 sm:gap-3" data-tour="options">
          <JuryButton />
          <LangSwitch />
          <ThemeToggle />
          <div className="hidden text-end md:block">
            <p className="font-mono text-sm tabular-nums">
              {now ? new Date(now).toLocaleTimeString(locale) : "--:--:--"}
            </p>
            <p className="text-xs text-sand-mute capitalize">
              {now
                ? new Date(now).toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long" })
                : "…"}
            </p>
          </div>
          <div
            className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-sm ${
              !ready ? "border-line text-sand-mute" : offline ? "border-crit/50 text-crit" : "border-ok/40 text-ok"
            }`}
            title={t("Liaison radio avec le bracelet")}
          >
            <span className="relative flex h-2.5 w-2.5">
              {ready && !offline && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-ok opacity-60" />}
              <span className={`relative inline-flex h-2.5 w-2.5 rounded-full ${!ready ? "bg-sand-mute" : offline ? "bg-crit" : "bg-ok"}`} />
            </span>
            <span className="hidden font-semibold sm:inline">{!ready ? t("Connexion…")
 : offline ? t("Liaison perdue") : t("Connecté")}</span>
            {last && (
              <span className="hidden items-center gap-3 border-s border-line ps-3 font-mono text-xs text-sand-dim sm:flex">
                <span className="flex items-center gap-1">
                  <IconSignal /> {last.rssi} dBm
                </span>
                <span className="flex items-center gap-1">
                  <IconBattery /> {last.battery} %
                </span>
                <span>{syncAgo === 0 ? t("synchro à l'instant") : t("synchro il y a {n} s", { n: syncAgo ?? 0 })}</span>

              </span>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

/** Logo : soleil couchant sur une dune */
export function Logo({ size = 40 }: { size?: number }) {
  return (
    <svg viewBox="0 0 40 40" width={size} height={size} aria-hidden>
      <rect width="40" height="40" rx="11" fill="#1c1512" stroke="#3a2c22" />
      <circle cx="24" cy="18" r="7" fill="#ff7a2f" />
      <path d="M3 30 C 12 20, 20 26, 26 24 S 36 22, 37 24 L37 37 L3 37 Z" fill="#c9481a" />
      <path d="M3 33 C 14 27, 24 33, 37 29 L37 37 L3 37 Z" fill="#f3e4c8" opacity="0.9" />
    </svg>
  );
}
