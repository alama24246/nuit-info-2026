import type { Metadata } from "next";
import { DeviceView } from "@/components/site/DeviceView";

export const metadata: Metadata = { title: "Fiche de l'appareil" };

export default function DevicePage() {
  return <DeviceView />;
}
