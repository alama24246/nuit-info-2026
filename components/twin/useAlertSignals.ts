"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useLang } from "@/lib/i18n/LangProvider";
import type { Status } from "@/lib/twin/types";

// Réactions "physiques" au dépassement de seuil : bip sonore, notification du navigateur,
// et titre de l'onglet qui clignote. Tout est optionnel et activé par l'utilisateur.

export interface AlertEvent {
  id: number;
  sensor: string;
  to: Status;
  value: string;
  /** consigne à suivre (texte français, traduit à la lecture) */
  advice?: string;
}

const VOICE_LANG = { fr: "fr-FR", en: "en-GB", ar: "ar-SA" } as const;

const RANK: Record<Status, number> = { ok: 0, offline: 1, warn: 2, crit: 3 };

export function useAlertSignals(events: (AlertEvent & { from: Status })[], deviceName: string, current: Status | null) {
  const [soundOn, setSoundOn] = useState(false);
  const [notifOn, setNotifOn] = useState(false);
  const [voiceOn, setVoiceOn] = useState(false);
  const audio = useRef<AudioContext | null>(null);
  const lastSeen = useRef(0);
  const { t, lang } = useLang();

  // lit un texte à voix haute dans la langue de l'interface (synthèse vocale du navigateur, rien à installer)
  const speak = (text: string) => {
    if (typeof speechSynthesis === "undefined") return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = VOICE_LANG[lang];
    const voice = speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith(lang));
    if (voice) u.voice = voice;
    u.rate = 0.95;
    speechSynthesis.speak(u);
  };

  const beep = (crit: boolean) => {
    const ctx = audio.current;
    if (!ctx) return;
    const count = crit ? 3 : 1;
    for (let i = 0; i < count; i++) {
      const t = ctx.currentTime + i * 0.25;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "square";
      osc.frequency.value = crit ? 880 : 620;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.15, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.2);
    }
  };

  // Nouveaux événements où un capteur s'aggrave jusqu'à "alerte" ou "critique"
  useEffect(() => {
    const fresh = events.filter((e) => e.id > lastSeen.current);
    if (!fresh.length) return;
    lastSeen.current = Math.max(...fresh.map((e) => e.id));
    const worse = fresh.filter((e) => (e.to === "warn" || e.to === "crit") && RANK[e.to] > RANK[e.from]);
    if (!worse.length) return;
    const crit = worse.some((e) => e.to === "crit");
    if (soundOn) beep(crit);
    if (voiceOn) {
      const e = worse.find((x) => x.to === "crit") ?? worse[0];
      speak(`${t(e.to === "crit" ? "Danger" : "Attention")}. ${t(e.sensor)}. ${e.advice ? t(e.advice) : ""}`);
    }
    if (notifOn && typeof Notification !== "undefined" && Notification.permission === "granted") {
      const e = worse[0];
      new Notification(`${crit ? `🚨 ${t("Seuil critique")}` : `⚠️ ${t("Alerte")}`} — ${t(deviceName)}`, {
        body: `${t(e.sensor)} : ${e.value}`,
        tag: "jumeau-alerte",
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- t change seulement avec la langue
  }, [events, soundOn, notifOn, voiceOn, deviceName]);

  // Titre de l'onglet qui clignote tant qu'un seuil critique est dépassé
  useEffect(() => {
    const prefix = `🚨 ${t("ALERTE")} — `;
    const base = document.title.replace(/^🚨 [^—]+ — /, "");
    if (current !== "crit") {
      document.title = base;
      return;
    }
    let on = false;
    const id = setInterval(() => {
      on = !on;
      document.title = on ? prefix + base : base;
    }, 800);
    return () => {
      clearInterval(id);
      document.title = base;
    };
  }, [current, t]);


  const toggleSound = () => {
    if (!audio.current) audio.current = new AudioContext(); // créé au clic (exigé par les navigateurs)
    void audio.current.resume();
    if (!soundOn) beep(false); // petit bip de test
    setSoundOn(!soundOn);
  };

  const toggleVoice = () => {
    if (!voiceOn) speak(t("Consignes vocales activées."));
    else if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
    setVoiceOn(!voiceOn);
  };

  const toggleNotif = async () => {
    if (typeof Notification === "undefined") return;
    if (!notifOn && Notification.permission !== "granted") {
      const res = await Notification.requestPermission();
      if (res !== "granted") return;
    }
    setNotifOn((v) => !v);
  };

  // false au rendu serveur puis vrai dans le navigateur, sans écart d'hydratation
  const notifSupported = useSyncExternalStore(
    noopSubscribe,
    () => "Notification" in window,
    () => false,
  );

  const voiceSupported = useSyncExternalStore(
    noopSubscribe,
    () => "speechSynthesis" in window,
    () => false,
  );

  return { soundOn, notifOn, voiceOn, toggleSound, toggleNotif, toggleVoice, notifSupported, voiceSupported };

}

const noopSubscribe = () => () => {};
