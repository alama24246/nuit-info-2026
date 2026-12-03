"use client";

import Link from "next/link";
import { DeviceIllustration } from "@/components/twin/DeviceIllustration";
import { useTwin } from "@/components/twin/TwinProvider";
import { Card, EventList, StatusPill } from "@/components/twin/parts";
import { IconArrow, IconBattery, IconBell, IconClock, IconSignal } from "@/components/ui/Icons";
import { DEVICE } from "@/lib/twin/config";
import { timeFr } from "@/lib/twin/ui";

/** Présentation de l'objet connecté sur le tableau de bord */
export function DevicePresentation() {
  const { last } = useTwin();
  if (!last) return <div className="skeleton h-[300px] rounded-2xl" />;
  const online = last.readings.filter((r) => r.status !== "offline").length;
  return (
    <section className="panel flex h-full flex-col gap-5 p-6 sm:flex-row sm:items-center">
      <div className="shrink-0">
        <DeviceIllustration status={last.status} battery={last.battery} />
      </div>
      <div className="min-w-0 flex-1 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="font-display text-2xl font-bold">{DEVICE.name}</h2>
          <StatusPill status={last.status} />
        </div>
        <p className="text-sm leading-relaxed text-sand-dim">{DEVICE.purpose}</p>
        <dl className="grid grid-cols-2 gap-3 text-sm">
          <Stat icon={<IconBattery />} k="Batterie" v={`${last.battery} %`} warn={last.battery < 25} />
          <Stat icon={<IconSignal />} k="Signal radio" v={`${last.rssi} dBm`} />
          <Stat icon={<IconClock />} k="Dernière synchro" v={timeFr(last.t)} />
          <Stat icon={<IconBell />} k="Capteurs actifs" v={`${online}/${DEVICE.sensors.length}`} warn={online < DEVICE.sensors.length} />
        </dl>
        <Link href="/appareil" className="inline-flex items-center gap-1 text-sm text-ember hover:underline">
          Fiche complète de l&apos;appareil <IconArrow />
        </Link>
      </div>
    </section>
  );
}

function Stat({ icon, k, v, warn = false }: { icon: React.ReactNode; k: string; v: string; warn?: boolean }) {
  return (
    <div className="rounded-xl border border-line/70 bg-night-2/60 p-2.5">
      <dt className="flex items-center gap-1.5 text-xs text-sand-mute">
        {icon} {k}
      </dt>
      <dd className={`mt-0.5 font-mono font-semibold tabular-nums ${warn ? "text-warn" : ""}`}>{v}</dd>
    </div>
  );
}

export function RecentAlerts() {
  const { log, unacknowledged } = useTwin();
  return (
    <Card
      title="Dernières alertes"
      icon={<IconBell />}
      action={
        <Link href="/alertes" className="flex items-center gap-1 text-sm text-sand-dim hover:text-ember">
          {unacknowledged > 0 ? `${unacknowledged} à traiter` : "Tout l'historique"} <IconArrow />
        </Link>
      }
    >
      <EventList entries={log} limit={5} />
    </Card>
  );
}
