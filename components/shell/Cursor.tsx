"use client";

// Curseur « viseur radar » : un point précis + un anneau qui le suit avec inertie.
// Il grossit sur ce qui est cliquable, se resserre au clic, et passe au rouge pendant une alerte critique.
// Désactivé sur écran tactile et si l'utilisateur demande moins d'animations (accessibilité).

import { useEffect, useRef, useState } from "react";
import { useTwin } from "@/components/twin/TwinProvider";

const INTERACTIVE = "a, button, [role=button], [role=radio], input, select, textarea, label, summary";

export function Cursor() {
  const { last } = useTwin();
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const fine = matchMedia("(pointer: fine)");
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setEnabled(fine.matches && !calm.matches);
    const id = setTimeout(update, 0);
    fine.addEventListener("change", update);
    calm.addEventListener("change", update);
    return () => {
      clearTimeout(id);
      fine.removeEventListener("change", update);
      calm.removeEventListener("change", update);
    };
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const root = document.documentElement;
    root.classList.add("custom-cursor");
    const mouse = { x: -100, y: -100 };
    const pos = { x: -100, y: -100 };
    let frame = 0;

    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      const target = e.target instanceof Element ? e.target : null;
      const hot = !!target?.closest(INTERACTIVE);
      const typing = !!target?.closest("input[type=text], input[type=number], textarea, select");
      ring.current?.toggleAttribute("data-hot", hot);
      ring.current?.toggleAttribute("data-hidden", typing);
      dot.current?.toggleAttribute("data-hidden", typing);
      ring.current?.removeAttribute("data-out");
      dot.current?.removeAttribute("data-out");
    };
    const down = () => ring.current?.setAttribute("data-down", "");
    const up = () => ring.current?.removeAttribute("data-down");
    const leave = () => {
      ring.current?.setAttribute("data-out", "");
      dot.current?.setAttribute("data-out", "");
    };
    const loop = () => {
      // l'anneau rattrape la souris de 20 % de la distance à chaque image : effet d'inertie
      pos.x += (mouse.x - pos.x) * 0.2;
      pos.y += (mouse.y - pos.y) * 0.2;
      if (dot.current) dot.current.style.transform = `translate3d(${mouse.x}px, ${mouse.y}px, 0)`;
      if (ring.current) ring.current.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0)`;
      frame = requestAnimationFrame(loop);
    };

    window.addEventListener("pointermove", move);
    window.addEventListener("pointerdown", down);
    window.addEventListener("pointerup", up);
    document.addEventListener("pointerleave", leave);
    frame = requestAnimationFrame(loop);
    return () => {
      root.classList.remove("custom-cursor");
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      document.removeEventListener("pointerleave", leave);
      cancelAnimationFrame(frame);
    };
  }, [enabled]);

  if (!enabled) return null;
  const alarm = last?.status === "crit";

  return (
    <>
      <div ref={ring} className="cursor-ring" data-alarm={alarm || undefined} aria-hidden>
        <svg viewBox="0 0 48 48" width="100%" height="100%">
          <circle cx="24" cy="24" r="20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="4 5" className="cursor-sweep" />
          <path d="M24 0v7M24 41v7M0 24h7M41 24h7" stroke="currentColor" strokeWidth="2" />
        </svg>
      </div>
      <div ref={dot} className="cursor-dot" data-alarm={alarm || undefined} aria-hidden />
    </>
  );
}
