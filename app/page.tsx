import Link from "next/link";
import { CockpitLive } from "@/components/site/CockpitLive";
import { DesertScene } from "@/components/site/DesertScene";
import { MuseumBanner } from "@/components/site/MuseumBanner";
import { DevicePresentation, RecentAlerts } from "@/components/site/DashboardParts";
import { AlertBanner, SensorCards, SimulateCard, Skeleton, WhenReady } from "@/components/twin/parts";
import { IconArrow } from "@/components/ui/Icons";
import { Tr } from "@/components/ui/Tr";

// Tableau de bord : supervision générale de l'explorateur et de son bracelet.

export default function Dashboard() {
  return (
    <div className="space-y-6">
      <div className="fatigue-hide">
        <MuseumBanner />
      </div>

      <div className="fatigue-hide" data-tour="scene">
        <DesertScene />
      </div>

      <div className="fatigue-full grid gap-6 xl:grid-cols-[1.25fr_1fr]">
        <div data-tour="cockpit">
          <CockpitLive />
        </div>
        <div className="fatigue-hide">
          <DevicePresentation />
        </div>
      </div>

      <AlertBanner />

      <section data-tour="sensors">
        <div className="mb-3 flex items-end justify-between">
          <h2 className="font-display text-xl font-semibold"><Tr>Mesures en direct</Tr></h2>
          <Link href="/monitoring" className="flex items-center gap-1 text-sm text-sand-dim hover:text-ember">
            <Tr>Surveillance détaillée</Tr> <IconArrow className="rtl:-scale-x-100" />

          </Link>
        </div>
        <WhenReady
          fallback={
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
              {Array.from({ length: 5 }, (_, i) => (
                <Skeleton key={i} className="h-[190px]" />
              ))}
            </div>
          }
        >
          <SensorCards />
        </WhenReady>
      </section>

      <div className="fatigue-hide grid gap-6 lg:grid-cols-[1fr_1.2fr]">

        <SimulateCard />
        <RecentAlerts />
      </div>
    </div>
  );
}
