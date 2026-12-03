import type { Metadata } from "next";
import { AssistanceView } from "@/components/site/AssistanceView";

export const metadata: Metadata = { title: "Télé-assistance vie" };

export default function AssistancePage() {
  return <AssistanceView />;
}
