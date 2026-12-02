// API du jumeau numérique — comme le ferait un vrai objet connecté (passerelle IoT).
//   GET /api/twin                  -> dernière mesure (JSON)
//   GET /api/twin?history=120      -> 120 dernières mesures
//   GET /api/twin?history=720&format=csv -> export CSV
import { DEVICE } from "@/lib/twin/config";
import { history, snapshot, toCSV } from "@/lib/twin/simulator";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const now = Date.now();
  const n = Math.min(Math.max(Number(url.searchParams.get("history")) || 0, 0), 2000);
  const format = url.searchParams.get("format");

  if (n > 0) {
    const rows = history(DEVICE, now, n);
    if (format === "csv") {
      return new Response(toCSV(DEVICE, rows), {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="${DEVICE.id}.csv"`,
        },
      });
    }
    return Response.json({ device: describe(), history: rows });
  }

  return Response.json({ device: describe(), current: snapshot(DEVICE, now) });
}

function describe() {
  return {
    id: DEVICE.id,
    name: DEVICE.name,
    location: DEVICE.location,
    sampleInterval: DEVICE.sampleInterval,
    sensors: DEVICE.sensors.map(({ id, label, unit, min, max, thresholds }) => ({
      id,
      label,
      unit,
      min,
      max,
      thresholds,
    })),
  };
}
