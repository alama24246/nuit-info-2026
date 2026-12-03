import type { Metadata } from "next";
import { SortieView } from "@/components/site/SortieView";

export const metadata: Metadata = { title: "Check-list de sortie" };

export default function SortiePage() {
  return <SortieView />;
}
