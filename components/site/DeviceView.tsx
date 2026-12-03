"use client";

import { useTwin } from "@/components/twin/TwinProvider";
import { Card, DataExport, FaultLab, IdentityCard, StatusPill } from "@/components/twin/parts";
import { IconWatch, SENSOR_ICON } from "@/components/ui/Icons";
import { DEVICE } from "@/lib/twin/config";
import { fmt } from "@/lib/twin/ui";

// Fiche détaillée du bracelet : identité, capteurs, liaison, données.

export function DeviceView() {
  const { last } = useTwin();
  return (
    <div className="space-y-6">
      <IdentityCard />

      <Card title="Capteurs embarqués" icon={<IconWatch />}>
        <div className="-mx-5 overflow-x-auto px-5">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-line text-xs text-sand-mute uppercase">
                <th className="py-2 pr-3 font-medium">Capteur</th>
                <th className="py-2 pr-3 font-medium">Plage</th>
                <th className="py-2 pr-3 font-medium">Vigilance</th>
                <th className="py-2 pr-3 font-medium">Critique</th>
                <th className="py-2 pr-3 font-medium">Valeur</th>
                <th className="py-2 font-medium">État</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/60">
              {DEVICE.sensors.map((s) => {
                const r = last?.readings.find((x) => x.sensorId === s.id);
                const Icon = SENSOR_ICON[s.id];
                const op = s.thresholds?.direction === "low" ? "≤" : "≥";
                return (
                  <tr key={s.id}>
                    <td className="py-3 pr-3">
                      <span className="flex items-center gap-2 font-semibold">
                        <span style={{ color: s.color }}>{Icon && <Icon />}</span>
                        {s.label}
                      </span>
                    </td>
                    <td className="py-3 pr-3 font-mono text-sand-dim">
                      {s.min} – {s.max} {s.unit}
                    </td>
                    <td className="py-3 pr-3 font-mono text-warn">{s.thresholds ? `${op} ${s.thresholds.warn}` : "—"}</td>
                    <td className="py-3 pr-3 font-mono text-crit">{s.thresholds ? `${op} ${s.thresholds.crit}` : "—"}</td>
                    <td className="py-3 pr-3 font-mono tabular-nums">
                      {r ? `${fmt(s, r.value)} ${s.unit}` : "…"}
                    </td>
                    <td className="py-3">{r ? <StatusPill status={r.status} /> : "…"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Liaison et énergie">
          <dl className="grid grid-cols-2 gap-4 text-sm">
            <Item k="Identifiant" v={DEVICE.id} />
            <Item k="Fréquence de mesure" v={`toutes les ${DEVICE.sampleInterval} s`} />
            <Item k="Batterie" v={last ? `${last.battery} %` : "…"} />
            <Item k="Signal radio" v={last ? `${last.rssi} dBm` : "…"} />
          </dl>
          {last && (
            <div className="mt-4">
              <div className="h-2 overflow-hidden rounded-full bg-night-2">
                <div
                  className={`h-full rounded-full transition-all duration-700 ${last.battery < 25 ? "bg-crit" : "bg-ok"}`}
                  style={{ width: `${last.battery}%` }}
                />
              </div>
              <p className="mt-2 text-xs text-sand-mute">
                La batterie se décharge sur la journée et se recharge en fin d&apos;après-midi grâce à un petit panneau
                solaire (simulé).
              </p>
            </div>
          )}
        </Card>
        <Card title="Données">
          <p className="mb-4 text-sm text-sand-dim">
            Comme une vraie passerelle IoT, le jumeau expose ses mesures : export CSV pour le QG, ou API JSON pour
            d&apos;autres applications.
          </p>
          <DataExport />
        </Card>
      </div>

      <FaultLab />
    </div>
  );
}

function Item({ k, v }: { k: string; v: string }) {
  return (
    <div>
      <dt className="eyebrow">{k}</dt>
      <dd className="mt-1 font-mono font-medium">{v}</dd>
    </div>
  );
}
