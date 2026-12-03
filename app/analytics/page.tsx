import type { Metadata } from "next";
import { AnalyticsView } from "@/components/site/AnalyticsView";

export const metadata: Metadata = { title: "Analyses" };

export default function AnalyticsPage() {
  return <AnalyticsView />;
}
