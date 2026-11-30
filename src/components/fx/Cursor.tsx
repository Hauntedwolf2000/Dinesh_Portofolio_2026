"use client";
import { useEffect, useRef } from "react";

/**
 * Custom cursor: a precise dot plus a trailing ring.
 * - Grows over links and buttons; shows a label over elements with data-cursor-label.
 * - Elements with data-magnetic are pulled toward the pointer.
 * Only runs on devices with a fine pointer that can hover.
 */
export default function Cursor() {
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const dot = dotRef.current;
    const ring = ringRef.current;
    const label = labelRef.current;
    if (!fine || !dot || !ring || !label) return;

    const root = document.documentElement;
    root.classList.add("has-cursor");

    let mx = -100, my = -100, rx = -100, ry = -100;
    let visible = false;
    let magnet: HTMLElement | null = null;
    let raf = 0;

    const setState = (state: string, text = "") => {
      ring.dataset.state = state;
      label.textContent = text;
    };

    const onMove = (e: PointerEvent) => {
      mx = e.clientX;
      my = e.clientY;
      if (!visible) {
        visible = true;
        rx = mx;
        ry = my;
        root.classList.add("cursor-visible");
      }
      dot.style.transform = `translate3d(${mx}px, ${my}px, 0)`;

      // Magnetic pull
      const m = (e.target as HTMLElement).closest<HTMLElement>("[data-magnetic]");
      if (magnet && magnet !== m) {
        magnet.style.transform = "";
        magnet = null;
      }
      if (m) {
        magnet = m;
        const r = m.getBoundingClientRect();
        const strength = Number(m.dataset.magnetic) || 0.35;
        const dx = (mx - (r.left + r.width / 2)) * strength;
        const dy = (my - (r.top + r.height / 2)) * strength;
        m.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
      }
    };

    const onOver = (e: PointerEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest("input, textarea, [contenteditable=true]")) return setState("text");
      // Real controls win over a labelled container (e.g. links inside a project card)
      if (t.closest("a, button, select, label[for], [role=button], [data-cursor=hover]"))
        return setState("hover");
      const labelled = t.closest<HTMLElement>("[data-cursor-label]");
      if (labelled) return setState("label", labelled.dataset.cursorLabel);
      setState("");
    };

    const onDown = () => ring.classList.add("is-down");
    const onUp = () => ring.classList.remove("is-down");
    const onLeave = () => {
      visible = false;
      root.classList.remove("cursor-visible");
    };

    const loop = () => {
      rx += (mx - rx) * 0.16;
      ry += (my - ry) * 0.16;
      ring.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerover", onOver, { passive: true });
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    document.documentElement.addEventListener("pointerleave", onLeave);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerover", onOver);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      if (magnet) magnet.style.transform = "";
      root.classList.remove("has-cursor", "cursor-visible");
    };
  }, []);

  return (
    <>
      <div ref={ringRef} className="cursor-ring" aria-hidden>
        <div className="cursor-ring__shape">
          <span ref={labelRef} className="cursor-ring__label" />
        </div>
      </div>
      <div ref={dotRef} className="cursor-dot" aria-hidden />
    </>
  );
}
