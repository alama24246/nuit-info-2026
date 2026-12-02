import type { Metadata } from "next";
import { TwinDashboard } from "@/components/twin/TwinDashboard";
import { DEVICE } from "@/lib/twin/config";

export const metadata: Metadata = {
  title: `Jumeau numérique — ${DEVICE.name}`,
  description: DEVICE.purpose,
};

export default function JumeauPage() {
  return (
    <main className="flex-1 bg-zinc-50 dark:bg-zinc-950">
      <TwinDashboard />
      <section className="mx-auto max-w-6xl px-4 pb-12 sm:px-6">
        <details className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
          <summary className="cursor-pointer text-lg font-semibold">
            Comment fonctionne ce jumeau numérique ?
          </summary>
          <div className="mt-3 space-y-2 text-sm leading-relaxed opacity-80">
            <p>
              <strong>Un jumeau numérique</strong> est la copie virtuelle d&apos;un objet réel. Ici l&apos;objet
              n&apos;existe pas encore : on simule ses mesures pour concevoir le service avant de fabriquer le boîtier.
            </p>
            <p>
              <strong>Des données réalistes :</strong> chaque mesure combine une valeur moyenne, un cycle (jour/nuit,
              heures de cours), une dérive lente et un bruit de capteur. Les seuils viennent de recommandations réelles.
            </p>
            <p>
              <strong>Déterministe :</strong> la valeur ne dépend que de l&apos;instant. Le serveur (
              <code>/api/twin</code>) et tous les visiteurs voient donc les mêmes données, sans base de données.
            </p>
            <p>
              <strong>Laboratoire de pannes :</strong> on peut provoquer un pic, une dérive, un capteur bloqué ou une
              perte de signal pour vérifier que les alertes réagissent correctement.
            </p>
          </div>
        </details>
      </section>
    </main>
  );
}
