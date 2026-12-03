// ⚡ LE SEUL FICHIER À MODIFIER JEUDI SOIR pour coller au sujet national.
// 1. Renommer l'objet (name, purpose, location, why = lien avec le sujet).
// 2. Remplacer les capteurs par ceux qui ont du sens pour le sujet.
// 3. Régler base / min / max / seuils avec des valeurs réalistes (chercher les normes !).

import type { DeviceConfig } from "./types";

export const DEVICE: DeviceConfig = {
  id: "balise-01",
  name: "Balise Aéra",
  purpose:
    "Surveille la qualité de l'air d'une salle de classe et prévient quand il faut aérer.",
  location: "Salle B204 — 2e étage",
  why: "À ADAPTER AU SUJET : un air trop chargé en CO₂ fait baisser la concentration ; la balise rend ce problème invisible enfin visible.",
  sampleInterval: 5, // une mesure toutes les 5 s simulées
  sensors: [
    {
      id: "co2",
      label: "CO₂",
      unit: "ppm",
      min: 400,
      max: 3000,
      base: 850,
      cycleAmplitude: 350,
      cyclePeriod: 3600, // monte et descend au rythme des cours (1 h)
      cyclePhase: 0.75,
      driftAmplitude: 120,
      noise: 25,
      decimals: 0,
      thresholds: { warn: 1000, crit: 1500, direction: "high" }, // repères ANSES / HCSP
      color: "#f97316",
      alertAction: "La balise passe au rouge et demande d'ouvrir les fenêtres.",
    },
    {
      id: "temp",
      label: "Température",
      unit: "°C",
      min: 10,
      max: 35,
      base: 21,
      cycleAmplitude: 2,
      cyclePeriod: 86400,
      cyclePhase: 0.6,
      driftAmplitude: 0.8,
      noise: 0.15,
      decimals: 1,
      thresholds: { warn: 25, crit: 28, direction: "high" },
      color: "#ef4444",
      alertAction: "La balise conseille de baisser le chauffage ou d'aérer.",
    },
    {
      id: "hum",
      label: "Humidité",
      unit: "%",
      min: 15,
      max: 90,
      base: 48,
      cycleAmplitude: 6,
      cyclePeriod: 86400,
      cyclePhase: 0.1,
      driftAmplitude: 5,
      noise: 0.8,
      decimals: 0,
      thresholds: { warn: 30, crit: 22, direction: "low" },
      color: "#3b82f6",
      alertAction: "La balise signale un air trop sec (risque d'irritations).",
    },
    {
      id: "noise",
      label: "Bruit",
      unit: "dB",
      min: 30,
      max: 100,
      base: 55,
      cycleAmplitude: 8,
      cyclePeriod: 3600,
      cyclePhase: 0.75,
      driftAmplitude: 6,
      noise: 3,
      decimals: 0,
      thresholds: { warn: 70, crit: 80, direction: "high" },
      color: "#a855f7",
      alertAction: "La balise affiche un pictogramme « Silence » dans la salle.",
    },
  ],
};
