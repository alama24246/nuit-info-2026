import type { Metadata } from "next";
import { AboutView } from "@/components/site/AboutView";

export const metadata: Metadata = { title: "À propos" };

export default function AboutPage() {
  return <AboutView />;
}
