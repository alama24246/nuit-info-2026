// Check-list de sortie (sujet 2 : « Comment être sûr d'avoir pris tout ce dont il a besoin ? »).
// Logique pure, sans React : la liste du paquetage est CALCULÉE selon la sortie
// (durée, difficulté, à pied ou avec le robot QrX16) et la chaleur mesurée par le bracelet.

import type { Status } from "@/lib/twin/types";

export type Mode = "pied" | "robot";
export type Difficulty = "facile" | "moyenne" | "extreme";
export type Category = "eau" | "comm" | "secu" | "sante" | "tech";
export type Connector = "USB-C" | "micro-USB";

export interface Plan {
  mode: Mode;
  durationH: number;
  difficulty: Difficulty;
}

export const DEFAULT_PLAN: Plan = { mode: "robot", durationH: 96, difficulty: "extreme" };

export const MODES: { id: Mode; label: string; sub: string }[] = [
  { id: "pied", label: "À pied", sub: "tout dans le sac" },
  { id: "robot", label: "Avec QrX16", sub: "le robot porte" },
];

export const DURATIONS: { h: number; label: string; sub: string }[] = [
  { h: 3, label: "Courte", sub: "3 h" },
  { h: 10, label: "Journée", sub: "10 h" },
  { h: 48, label: "Bivouac", sub: "2 jours" },
  { h: 96, label: "Raid", sub: "4 jours" },
];

export const DIFFICULTIES: { id: Difficulty; label: string; sub: string; factor: number }[] = [
  { id: "facile", label: "Facile", sub: "piste connue", factor: 1 },
  { id: "moyenne", label: "Moyenne", sub: "dunes", factor: 1.2 },
  { id: "extreme", label: "Extrême", sub: "hors piste", factor: 1.45 },
];

export const CATEGORIES: Record<Category, string> = {
  eau: "Eau et vivres",
  comm: "Communication",
  secu: "Sécurité",
  sante: "Santé",
  tech: "Énergie et connectique",
};

/** Appareil électrique : on vérifie sa batterie et son câble de recharge. */
export interface DeviceSpec {
  /** charge actuelle simulée (%) */
  battery: number;
  /** consommation (% par heure) */
  drainPerH: number;
  connector: Connector;
}

export interface Item {
  id: string;
  label: string;
  category: Category;
  qty?: string;
  weightKg: number;
  why: string;
  device?: DeviceSpec;
  /** le câble que cet objet représente (pour le contrôle de connectique) */
  cable?: Connector;
}

/** Objets que le scan RFID ne trouve pas dans le sac (simulation d'oublis réalistes). */
export const NOT_FOUND_BY_SCAN = new Set(["antivenin", "cable-micro"]);

export const ROBOT_MAX_KG = 120;
export const BACKPACK_MAX_KG = 22;
/** marge de sécurité sur l'autonomie des appareils */
export const MARGIN = 1.2;

const round05 = (x: number) => Math.ceil(x * 2) / 2;

export function waterLitres(plan: Plan, airTemp: number) {
  const diff = DIFFICULTIES.find((d) => d.id === plan.difficulty)!.factor;
  const heat = 1 + Math.max(0, airTemp - 35) * 0.04; // +4 % par degré au-dessus de 35 °C
  const perDay = 6 * diff * heat;
  return { litres: Math.max(1.5, round05((perDay * plan.durationH) / 24)), perDay: Math.round(perDay * 10) / 10 };
}

/** La sortie dure plus d'une journée : il faut pouvoir recharger sur place. */
export const needsRecharge = (plan: Plan) => plan.durationH > 24;

export function buildItems(plan: Plan, airTemp: number): Item[] {
  const h = plan.durationH;
  const long = needsRecharge(plan);
  const hard = plan.difficulty !== "facile";
  const { litres, perDay } = waterLitres(plan, airTemp);
  const meals = Math.max(1, Math.ceil((h / 24) * 3));
  const items: Item[] = [];
  const add = (it: Item, when = true) => when && items.push(it);

  // Eau et vivres
  add({
    id: "eau",
    label: "Eau potable",
    category: "eau",
    qty: `${litres} L`,
    weightKg: litres,
    why: `${perDay} L par jour à ${Math.round(airTemp)} °C, effort ${plan.difficulty === "extreme" ? "extrême" : plan.difficulty}`,
  });
  add({ id: "electrolytes", label: "Sels de réhydratation", category: "eau", qty: `${Math.ceil(litres / 2)} sachets`, weightKg: 0.1, why: "Compenser le sel perdu en transpirant" });
  add({ id: "rations", label: "Rations lyophilisées", category: "eau", qty: `${meals} repas`, weightKg: meals * 0.35, why: "3 repas par jour de sortie" }, h >= 10);
  add({ id: "barres", label: "Barres énergétiques", category: "eau", qty: `${Math.max(2, Math.ceil(h / 4))}`, weightKg: 0.2, why: "Collation toutes les 4 heures" });
  add({ id: "filtre", label: "Filtre à eau", category: "eau", weightKg: 0.3, why: "Si la réserve d'eau est perdue ou percée" }, long);

  // Communication
  add({ id: "radio", label: "Radio VHF", category: "comm", weightKg: 0.4, why: "Contact avec le camp", device: { battery: 34, drainPerH: 1.2, connector: "USB-C" } });
  add({ id: "satphone", label: "Téléphone satellite", category: "comm", weightKg: 0.3, why: "Appel au QG hors de portée radio", device: { battery: 78, drainPerH: 1.5, connector: "USB-C" } }, h >= 10 || plan.difficulty === "extreme");
  add({ id: "balise", label: "Balise SOS GPS", category: "comm", weightKg: 0.15, why: "Position envoyée aux secours en un bouton", device: { battery: 92, drainPerH: 0.3, connector: "micro-USB" } });
  add({ id: "kuiseb", label: "Bracelet KUISEB", category: "comm", weightKg: 0.05, why: "Surveillance du corps et alertes", device: { battery: 64, drainPerH: 1, connector: "USB-C" } });

  // Sécurité
  add({ id: "carte", label: "Carte et boussole", category: "secu", weightKg: 0.2, why: "Se repérer si le GPS tombe en panne" });
  add({ id: "frontale", label: "Lampe frontale", category: "secu", weightKg: 0.1, why: "Marcher de nuit, quand il fait moins chaud", device: { battery: 55, drainPerH: 2.5, connector: "USB-C" } }, h >= 10);
  add({ id: "couverture", label: "Couverture de survie", category: "secu", weightKg: 0.06, why: "Ombre le jour, chaleur la nuit" });
  add({ id: "fusees", label: "Fusées de détresse", category: "secu", qty: "3", weightKg: 0.3, why: "Être vu par l'hélicoptère" }, h >= 10 || plan.difficulty === "extreme");
  add({ id: "corde", label: "Corde 20 m", category: "secu", weightKg: 1.2, why: "Passages difficiles, tirer le robot" }, hard);
  add({ id: "bivouac", label: "Tente légère et duvet", category: "secu", weightKg: 2.5, why: "Nuits dans le désert (jusqu'à 5 °C)" }, h >= 48);

  // Santé
  add({ id: "trousse", label: "Trousse de secours", category: "sante", weightKg: 0.5, why: "Blessures, ampoules, brûlures" });
  add({ id: "antivenin", label: "Kit anti-venin", category: "sante", weightKg: 0.1, why: "Serpents détectés autour du camp (CH2019)" });
  add({ id: "solaire", label: "Chapeau, lunettes, crème solaire", category: "sante", weightKg: 0.3, why: "Soleil et sable" });

  // Énergie et connectique
  add({ id: "powerbank", label: "Batterie externe 20 000 mAh", category: "tech", weightKg: 0.45, why: "Recharger les appareils chaque soir" }, long);
  add({ id: "panneau", label: "Panneau solaire pliable", category: "tech", weightKg: 0.6, why: "Recharger la batterie externe le jour" }, long);
  add({ id: "cable-usbc", label: "Câble USB-C", category: "tech", weightKg: 0.05, why: "Recharge radio, téléphone, bracelet, lampe", cable: "USB-C" }, long);
  add({ id: "cable-micro", label: "Câble micro-USB", category: "tech", weightKg: 0.05, why: "Recharge de la balise SOS", cable: "micro-USB" }, long);
  add({ id: "qrx16", label: "Robot QrX16", category: "tech", weightKg: 0, why: "Porte la charge, ramène au camp en cas de malaise", device: { battery: 81, drainPerH: 0.9, connector: "USB-C" } }, plan.mode === "robot");

  return items;
}

/** Heures d'autonomie nécessaires : avec un kit de recharge, une journée suffit. */
export function requiredHours(plan: Plan, item: Item) {
  const base = needsRecharge(plan) ? 24 : plan.durationH;
  // le robot a ses propres panneaux solaires
  return (item.id === "qrx16" ? Math.min(plan.durationH, 24) : base) * MARGIN;
}

export type Presence = "unknown" | "present" | "missing";

export interface Issue {
  level: Exclude<Status, "ok" | "offline">;
  text: string;
  /** objet concerné : un clic sur l'alerte peut y mener */
  itemId?: string;
}

export interface Conditions {
  air: { value: number; status: Status } | null;
  wind: { value: number; status: Status } | null;
  body: { value: number; status: Status } | null;
  global: Status | null;
}

export function evaluate(
  plan: Plan,
  items: Item[],
  presence: Record<string, Presence>,
  battery: Record<string, number>,
  cond: Conditions,
) {
  const issues: Issue[] = [];

  // 1. conditions du moment (bracelet KUISEB)
  if (cond.global === "crit") issues.push({ level: "crit", text: "Le bracelet signale un DANGER en ce moment : reporte ton départ." });
  else if (cond.global === "warn") issues.push({ level: "warn", text: "Le bracelet signale une vigilance : pars plus tard ou choisis une sortie plus courte." });

  // 2. présence dans le sac
  for (const it of items) {
    // les câbles sont signalés par le contrôle de connectique (point 4)
    if (it.id === "qrx16" || (it.cable && needsRecharge(plan))) continue;
    const p = presence[it.id] ?? "unknown";
    if (p === "missing") issues.push({ level: "crit", text: `${it.label} : absent du paquetage.`, itemId: it.id });
  }

  // 3. état des appareils : batterie suffisante pour la durée de la sortie ?
  for (const it of items) {
    if (!it.device) continue;
    const pct = battery[it.id] ?? it.device.battery;
    const autonomy = pct / it.device.drainPerH;
    const need = requiredHours(plan, it);
    if (autonomy < need)
      issues.push({
        level: "crit",
        text: `${it.label} : ${Math.floor(autonomy)} h d'autonomie pour ${Math.ceil(need)} h nécessaires. Recharge avant de partir.`,
        itemId: it.id,
      });
  }

  // 4. connectique : chaque appareil a-t-il son câble dans le sac ?
  if (needsRecharge(plan)) {
    for (const c of connectors(items)) {
      const cable = items.find((i) => i.cable === c.connector);
      if (cable && presence[cable.id] === "missing")
        issues.push({ level: "crit", text: `Connectique : ${c.devices.join(", ")} se recharge en ${c.connector}, câble absent.`, itemId: cable.id });
    }
  }

  // 5. poids
  const weight = totalWeight(items);
  if (plan.mode === "pied" && weight > BACKPACK_MAX_KG)
    issues.push({ level: "warn", text: `Sac de ${weight.toFixed(1)} kg à pied (conseillé : ${BACKPACK_MAX_KG} kg max). Prends le robot QrX16.` });
  if (plan.mode === "robot" && weight > ROBOT_MAX_KG)
    issues.push({ level: "crit", text: `Charge de ${weight.toFixed(1)} kg : trop lourd pour QrX16 (${ROBOT_MAX_KG} kg max).` });

  // 6. vent fort pendant une longue sortie
  if (cond.wind && cond.wind.status !== "ok" && plan.durationH >= 10 && cond.global !== "crit")
    issues.push({ level: "warn", text: "Vent fort : risque de tempête de sable, garde les lunettes et la carte à portée de main." });

  const toCheck = items.filter((i) => i.id !== "qrx16");
  const checked = toCheck.filter((i) => presence[i.id] === "present").length;
  const unknown = toCheck.filter((i) => (presence[i.id] ?? "unknown") === "unknown").length;

  const crit = issues.some((i) => i.level === "crit");
  const verdict: "go" | "caution" | "nogo" | "todo" = crit ? "nogo" : unknown > 0 ? "todo" : issues.length ? "caution" : "go";

  return { issues, verdict, checked, total: toCheck.length, unknown, weight };
}

export function totalWeight(items: Item[]) {
  return items.reduce((s, i) => s + i.weightKg, 0);
}

export function connectors(items: Item[]) {
  const map = new Map<Connector, string[]>();
  for (const it of items) {
    if (!it.device || it.id === "qrx16") continue;
    map.set(it.device.connector, [...(map.get(it.device.connector) ?? []), it.label]);
  }
  return [...map].map(([connector, devices]) => ({ connector, devices }));
}

export function durationLabel(h: number) {
  return h < 24 ? `${h} h` : `${h / 24} jours`;
}
