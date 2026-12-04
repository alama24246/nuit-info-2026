// ⚡ Objet connecté du défi Ctrl+Alt+Lab, au service du sujet 1 de l'équipe :
// « Musée des réussites de l'Humanité 2006 → 2046 ». La salle 12 est une salle immersive qui recrée
// le désert du Namib (chaleur, vent, sable) pour revivre l'expédition de 2030. Chaque visiteur porte
// un bracelet KUISEB : il mesure la salle et le corps du visiteur, et la salle réagit toute seule.
// La salle rejoue la journée du Namib à l'heure de Namibie (UTC+2), en version adoucie pour le public :
// chaleur maximale vers 14-15 h. Seuils prudents pour un public large (enfants, personnes âgées) :
// fièvre/surchauffe dès 37,8 °C, chaleur de salle limitée à 39 °C, souffleries limitées à 40 km/h.

import type { DeviceConfig } from "./types";

export const DEVICE: DeviceConfig = {
  id: "kuiseb-01",
  name: "Bracelet KUISEB",
  purpose:
    "Bracelet prêté à chaque visiteur de la salle immersive : il mesure la chaleur, le vent et l'air de la salle, ainsi que le corps du visiteur, et fait réagir la salle avant tout malaise.",
  location: "Poignet du visiteur — salle 12 immersive « Le désert du Namib », Musée des réussites de l'Humanité (2046)",
  why:
    "La salle 12 fait revivre l'expédition Namib de 2030 : chaleur, vent et sable recréés. C'est fort, mais risqué pour un enfant, une personne âgée ou fragile. Le bracelet veille sur chaque visiteur : au moindre danger, la salle baisse ses effets toute seule et appelle un médiateur. Le musée peut ainsi ouvrir cette expérience à toutes et tous, en sécurité.",
  sampleInterval: 5, // une mesure toutes les 5 s simulées
  sensors: [
    {
      id: "air",
      label: "Température air",
      unit: "°C",
      min: 15,
      max: 48,
      base: 30,
      cycleAmplitude: 6, // la salle rejoue le jour du Namib, adouci : 24 °C la nuit, ~36 °C l'après-midi
      cyclePeriod: 86400,
      cyclePhase: 0.73,
      driftAmplitude: 1.2,
      noise: 0.3,
      decimals: 1,
      thresholds: { warn: 37, crit: 39, direction: "high" },
      color: "#ff8a3d",
      alertAction: "La salle baisse son chauffage et souffle de l'air frais. Les visiteurs sont invités vers la zone d'ombre.",
    },
    {
      id: "corps",
      label: "Température corporelle",
      unit: "°C",
      min: 35,
      max: 41,
      base: 36.9,
      cycleAmplitude: 0.3,
      cyclePeriod: 86400,
      cyclePhase: 0.73,
      driftAmplitude: 0.25,
      noise: 0.05,
      decimals: 1,
      thresholds: { warn: 37.8, crit: 38.5, direction: "high" },
      color: "#ff5a6e",
      alertAction: "Visiteur en surchauffe : la salle coupe ses effets et un médiateur lui apporte de l'eau.",
    },
    {
      id: "coeur",
      label: "Rythme cardiaque",
      unit: "bpm",
      min: 40,
      max: 200,
      base: 82,
      cycleAmplitude: 10, // plus haut aux heures chaudes de la séance
      cyclePeriod: 86400,
      cyclePhase: 0.79,
      driftAmplitude: 8,
      noise: 2.5,
      decimals: 0,
      thresholds: { warn: 125, crit: 145, direction: "high" },
      color: "#e9c46a",
      alertAction: "Cœur trop rapide : vent et son sont coupés, le visiteur est invité à s'asseoir. Un médiateur arrive.",
    },
    {
      id: "vent",
      label: "Vent",
      unit: "km/h",
      min: 0,
      max: 70,
      base: 12,
      cycleAmplitude: 5, // souffleries de la salle
      cyclePeriod: 86400,
      cyclePhase: 0.625,
      driftAmplitude: 5,
      noise: 2,
      decimals: 0,
      thresholds: { warn: 30, crit: 40, direction: "high" },
      color: "#7fc8d6",
      alertAction: "Souffleries trop fortes : la tempête de sable de la salle s'arrête automatiquement.",
    },
    {
      id: "hygro",
      label: "Humidité",
      unit: "%",
      min: 1,
      max: 60,
      base: 28,
      cycleAmplitude: 5, // plus humide la nuit (comme le brouillard côtier du Namib)
      cyclePeriod: 86400,
      cyclePhase: 0.125,
      driftAmplitude: 3,
      noise: 0.6,
      decimals: 0,
      thresholds: { warn: 18, crit: 14, direction: "low" },
      color: "#b8a6ff",
      alertAction: "Air trop sec pour les visiteurs : les brumisateurs de la salle se mettent en marche.",
    },
  ],
};
