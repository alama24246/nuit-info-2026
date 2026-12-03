// ⚡ Objet connecté du défi Ctrl+Alt+Lab, adapté au sujet 2 :
// « L'assistance numérique d'un explorateur en conditions extrêmes » (mission Seul dans le Namib).
// Cycles calés sur l'heure de Namibie (UTC+2) : chaleur maximale vers 14-15 h.
// Seuils inspirés des repères santé/chaleur : coup de chaleur > 40 °C de température corporelle,
// tempête de sable au-delà de ~50 km/h, tachycardie d'effort au-delà de ~150 bpm.

import type { DeviceConfig } from "./types";

export const DEVICE: DeviceConfig = {
  id: "kuiseb-01",
  name: "Bracelet KUISEB",
  purpose:
    "Bracelet de survie porté au poignet : il mesure en continu la chaleur, l'air, le vent et le corps de l'explorateur, et donne l'alerte avant le coup de chaleur.",
  location: "Poignet de l'explorateur — désert du Namib (Namibie)",
  why:
    "Seul pendant 121 jours, l'explorateur perd sa vigilance à cause de la fatigue et de la chaleur. Le bracelet surveille à sa place : il détecte un coup de chaleur, une tempête ou un malaise, alerte par vibration et son, et prévient le QG automatiquement.",
  sampleInterval: 5, // une mesure toutes les 5 s simulées
  sensors: [
    {
      id: "air",
      label: "Température air",
      unit: "°C",
      min: 5,
      max: 55,
      base: 33,
      cycleAmplitude: 11, // nuits fraîches, après-midi brûlants
      cyclePeriod: 86400,
      cyclePhase: 0.73,
      driftAmplitude: 1.5,
      noise: 0.3,
      decimals: 1,
      thresholds: { warn: 42, crit: 46, direction: "high" },
      color: "#ff8a3d",
      alertAction: "Le bracelet vibre et conseille de rester à l'ombre du camp jusqu'au soir.",
    },
    {
      id: "corps",
      label: "Température corporelle",
      unit: "°C",
      min: 35,
      max: 42,
      base: 37.1,
      cycleAmplitude: 0.4,
      cyclePeriod: 86400,
      cyclePhase: 0.73,
      driftAmplitude: 0.25,
      noise: 0.05,
      decimals: 1,
      thresholds: { warn: 38.5, crit: 39.5, direction: "high" },
      color: "#ff5a6e",
      alertAction: "Risque de coup de chaleur : boire 50 cl, se mettre à l'ombre. Le QG est prévenu.",
    },
    {
      id: "coeur",
      label: "Rythme cardiaque",
      unit: "bpm",
      min: 40,
      max: 200,
      base: 84,
      cycleAmplitude: 14, // plus haut pendant la marche de la journée
      cyclePeriod: 86400,
      cyclePhase: 0.79,
      driftAmplitude: 8,
      noise: 2.5,
      decimals: 0,
      thresholds: { warn: 130, crit: 155, direction: "high" },
      color: "#e9c46a",
      alertAction: "Effort trop intense : le bracelet impose une pause de 15 minutes.",
    },
    {
      id: "vent",
      label: "Vent",
      unit: "km/h",
      min: 0,
      max: 110,
      base: 18,
      cycleAmplitude: 8,
      cyclePeriod: 86400,
      cyclePhase: 0.625,
      driftAmplitude: 9,
      noise: 3,
      decimals: 0,
      thresholds: { warn: 40, crit: 55, direction: "high" },
      color: "#7fc8d6",
      alertAction: "Tempête de sable probable : rappeler le robot QrX16 et s'abriter.",
    },
    {
      id: "hygro",
      label: "Humidité",
      unit: "%",
      min: 1,
      max: 60,
      base: 16,
      cycleAmplitude: 6, // plus humide la nuit (brouillard côtier du Namib)
      cyclePeriod: 86400,
      cyclePhase: 0.125,
      driftAmplitude: 3,
      noise: 0.6,
      decimals: 0,
      thresholds: { warn: 8, crit: 5, direction: "low" },
      color: "#b8a6ff",
      alertAction: "Air extrêmement sec : déshydratation rapide, doubler les rations d'eau.",
    },
  ],
};
