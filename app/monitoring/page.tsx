import type { Metadata } from "next";
import { MonitoringView } from "@/components/site/MonitoringView";

export const metadata: Metadata = { title: "Surveillance en temps réel" };

export default function MonitoringPage() {
  return <MonitoringView />;
}
