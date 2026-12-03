// QG « Star Command » : reçoit les rapports de vigilance de l'explorateur.
//   POST /api/qg   corps JSON = Report  -> accusé de réception + consigne du QG
//   GET  /api/qg                      -> description du service
// Démonstration : le rapport est vérifié puis acquitté, il n'est pas stocké (pas de base de données).
import { qgReply, type Level, type Report } from "@/lib/assistance/vigilance";

const LEVELS: Level[] = ["ok", "warn", "crit"];

export async function GET() {
  return Response.json({
    service: "Star Command — QG de la mission « Seul dans le Namib »",
    accepts: "POST application/json { explorer, t, meanMs, baselineMs, errors, score, level, reasons[] }",
  });
}

export async function POST(request: Request) {
  let body: Partial<Report>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "JSON invalide" }, { status: 400 });
  }

  const num = (v: unknown, lo: number, hi: number) => typeof v === "number" && Number.isFinite(v) && v >= lo && v <= hi;
  if (
    !num(body.meanMs, 0, 10_000) ||
    !num(body.baselineMs, 1, 10_000) ||
    !num(body.errors, 0, 100) ||
    !num(body.score, 0, 100) ||
    !LEVELS.includes(body.level as Level)
  ) {
    return Response.json({ error: "Rapport incomplet" }, { status: 422 });
  }

  const receivedAt = Date.now();
  return Response.json({
    receipt: `SC-${receivedAt.toString(36).toUpperCase().slice(-6)}`,
    receivedAt,
    level: body.level,
    message: qgReply(body.level as Level),
  });
}
