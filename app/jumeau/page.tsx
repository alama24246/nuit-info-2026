import type { Metadata } from "next";
import { TwinDashboard } from "@/components/twin/TwinDashboard";
import { DEVICE } from "@/lib/twin/config";

export const metadata: Metadata = {
  title: `${DEVICE.name} — jumeau numérique · NAMIB·OS`,
  description: DEVICE.purpose,
};

export default function JumeauPage() {
  return (
    <main className="flex-1 py-4">
      <div className="mx-auto max-w-6xl px-4 pt-4 sm:px-6">
        <p className="eyebrow !text-ember">Défi Ctrl+Alt+Lab · jumeau numérique</p>
      </div>
      <TwinDashboard />
      <section className="mx-auto max-w-6xl px-4 pb-12 sm:px-6">
        <details className="panel p-5">
          <summary className="cursor-pointer font-display text-xl font-semibold">
            Comment fonctionne ce jumeau numérique ?
          </summary>
          <div className="mt-3 space-y-2 text-sm leading-relaxed text-sand-dim">
            <p>
              <strong className="text-sand">Un jumeau numérique</strong> est la copie virtuelle d&apos;un objet réel. Le
              bracelet KUISEB n&apos;existe pas encore : on simule ses mesures pour concevoir le service avant de
              fabriquer l&apos;objet, comme dans un vrai projet IoT.
            </p>
            <p>
              <strong className="text-sand">Des données crédibles :</strong> chaque mesure combine une valeur moyenne, un
              cycle jour/nuit calé sur l&apos;heure de Namibie (chaleur maximale vers 14-15 h, humidité plus forte la
              nuit), une dérive lente et un petit bruit de capteur. Les seuils suivent des repères santé : coup de
              chaleur au-delà de 39,5 °C de température corporelle, tempête de sable au-delà de 55 km/h.
            </p>
            <p>
              <strong className="text-sand">Déterministe :</strong> la valeur ne dépend que de l&apos;instant. Le serveur (
              <code className="font-mono text-ember">/api/twin</code>) et tous les visiteurs voient donc les mêmes
              données, sans base de données.
            </p>
            <p>
              <strong className="text-sand">Réaction au seuil :</strong> bandeau d&apos;alerte avec la consigne à suivre,
              bip sonore, notification, titre de l&apos;onglet qui clignote et journal des événements. Le bouton
              « Simuler un dépassement » déclenche tout cela immédiatement.
            </p>
          </div>
        </details>
      </section>
    </main>
  );
}
