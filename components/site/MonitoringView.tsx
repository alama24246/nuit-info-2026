"use client";

import { useTwin } from "@/components/twin/TwinProvider";
import {
  AlertBanner,
  Card,
  EventList,
  FaultLab,
  LiveChartPanel,
  SensorCards,
  SimulateCard,
  Skeleton,
  WhenReady,
} from "@/components/twin/parts";
import { IconPulse } from "@/components/ui/Icons";
import { useLang } from "@/lib/i18n/LangProvider";

export function MonitoringView() {
  const { log } = useTwin();
  const { t } = useLang();
  return (
    <div className="space-y-6">
      <AlertBanner />
      <WhenReady
        fallback={
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
              {Array.from({ length: 5 }, (_, i) => (
                <Skeleton key={i} className="h-[190px]" />
              ))}
            </div>
            <Skeleton className="h-[360px]" />
          </div>
        }
      >
        <SensorCards />
        <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_360px]">
          <LiveChartPanel />
          <div className="space-y-6">
            <SimulateCard />
            <FaultLab />
          </div>
        </div>
      </WhenReady>
      <Card title={t("Journal en direct")}
 icon={<IconPulse />}>
        <EventList entries={log} limit={12} />
      </Card>
    </div>
  );
}
