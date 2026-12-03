import { redirect } from "next/navigation";

// Ancienne adresse du jumeau numérique : on redirige vers la page de surveillance.
export default function JumeauPage() {
  redirect("/monitoring");
}
