"use client";
import { useEffect, useRef } from "react";

/**
 * Giant word whose letters lift, stretch and tint as the cursor gets near,
 * and gently bob on their own when the pointer is away.
 */
export default function InteractiveWord({ text, className = "" }: { text: string; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;
    const letters = Array.from(el.querySelectorAll<HTMLSpanElement>("[data-l]"));
    const state = letters.map(() => ({ y: 0, s: 1 }));
    let mx = -9999, my = -9999;
    let raf = 0;
    let visible = false;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(el);
    const onMove = (e: PointerEvent) => {
      mx = e.clientX;
      my = e.clientY;
    };
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      if (!visible) return;
      letters.forEach((l, i) => {
        const r = l.getBoundingClientRect();
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        const d = Math.hypot(mx - cx, (my - cy) * 0.6);
        const near = Math.max(0, 1 - d / 360);
        const idle = Math.sin(t / 700 + i * 0.6) * 6;
        const ty = -near * 70 + idle * (1 - near);
        const ts = 1 + near * 0.28;
        state[i].y += (ty - state[i].y) * 0.14;
        state[i].s += (ts - state[i].s) * 0.14;
        l.style.transform = `translate3d(0, ${state[i].y}px, 0) scaleY(${state[i].s})`;
        l.style.color = near > 0.05 ? `color-mix(in srgb, var(--accent) ${Math.round(near * 100)}%, currentColor)` : "";
      });
    };
    raf = requestAnimationFrame(loop);
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("pointermove", onMove);
    };
  }, [text]);

  return (
    <div ref={ref} className={className} aria-label={text}>
      {text.split("").map((c, i) => (
        <span key={i} data-l aria-hidden className="inline-block origin-bottom will-change-transform">
          {c === " " ? " " : c}
        </span>
      ))}
    </div>
  );
}
