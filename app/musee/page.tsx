import type { Metadata } from "next";
import { MuseumView } from "@/components/site/MuseumView";

export const metadata: Metadata = { title: "Le musée · Salle 12" };

export default function MuseumPage() {
  return <MuseumView />;
}
