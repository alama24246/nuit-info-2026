import Link from "next/link";
import { CockpitLive } from "@/components/site/CockpitLive";
import { DevicePresentation, RecentAlerts } from "@/components/site/DashboardParts";
import { AlertBanner, SensorCards, SimulateCard, Skeleton, WhenReady } from "@/components/twin/parts";
import { IconArrow } from "@/components/ui/Icons";

// Tableau de bord : supervision générale de l'explorateur et de son bracelet.

export default function Dashboard() {
  return (
    <div className="space-y-6">
      <div className="grid gap-6 xl:grid-cols-[1.25fr_1fr]">
        <CockpitLive />
        <DevicePresentation />
      </div>

      <AlertBanner />

      <section aria-label="Mesures en direct">
        <div className="mb-3 flex items-end justify-between">
          <h2 className="font-display text-xl font-semibold">Mesures en direct</h2>
          <Link href="/monitoring" className="flex items-center gap-1 text-sm text-sand-dim hover:text-ember">
            Surveillance détaillée <IconArrow />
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

      <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        <SimulateCard />
        <RecentAlerts />
      </div>
    </div>
  );
}
