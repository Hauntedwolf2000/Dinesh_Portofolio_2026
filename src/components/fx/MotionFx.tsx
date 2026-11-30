"use client";
import { useEffect, useRef } from "react";

/**
 * Small page-wide layer:
 *  - scroll progress bar along the top edge
 *  - 3D tilt + moving glare, but only on elements marked data-tilt
 *    (the project cards), so the effect stays unique to that section
 *  - animated film grain
 */
export default function MotionFx() {
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    let raf = 0;

    let tilted: HTMLElement | null = null;
    const reset = (el: HTMLElement) => {
      el.style.setProperty("--ang", "0deg");
      el.classList.remove("is-tilting");
    };
    const onMove = (e: PointerEvent) => {
      if (!fine || reduce) return;
      const card = (e.target as HTMLElement).closest<HTMLElement>("[data-tilt]");
      if (tilted && tilted !== card) reset(tilted);
      tilted = card;
      if (!card) return;
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      // One axis-angle rotation via the CSS `rotate` property, so it composes
      // with the transform framer-motion already sets on the card
      const rx = (0.5 - py) * 14;
      const ry = (px - 0.5) * 16;
      const ang = Math.hypot(rx, ry) || 0.0001;
      card.classList.add("is-tilting");
      card.style.setProperty("--ax", (rx / ang).toFixed(3));
      card.style.setProperty("--ay", (ry / ang).toFixed(3));
      card.style.setProperty("--ang", `${ang.toFixed(2)}deg`);
      card.style.setProperty("--gx", `${px * 100}%`);
      card.style.setProperty("--gy", `${py * 100}%`);
    };
    const onLeave = () => tilted && reset(tilted);

    const loop = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (barRef.current) barRef.current.style.transform = `scaleX(${max > 0 ? window.scrollY / max : 0})`;
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <>
      <div ref={barRef} className="scroll-progress" aria-hidden />
      <div className="grain" aria-hidden />
    </>
  );
}
