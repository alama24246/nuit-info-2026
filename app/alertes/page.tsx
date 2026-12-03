import type { Metadata } from "next";
import { AlertsView } from "@/components/site/AlertsView";

export const metadata: Metadata = { title: "Alertes" };

export default function AlertsPage() {
  return <AlertsView />;
}
