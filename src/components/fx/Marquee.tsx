"use client";
import { useEffect, useRef } from "react";

/**
 * Infinite marquee that never stops. Scrolling the page speeds it up,
 * flips its direction with the scroll direction, and skews it slightly.
 */
export default function Marquee({
  items,
  speed = 60,
  reverse = false,
  className = "",
  itemClassName = "",
  separator = "✦",
}: {
  items: string[];
  speed?: number; // px per second at rest
  reverse?: boolean;
  className?: string;
  itemClassName?: string;
  separator?: string;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const track = trackRef.current;
    const wrap = wrapRef.current;
    if (!track || !wrap) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let x = 0;
    let dir = reverse ? 1 : -1;
    let boost = 0;
    let skew = 0;
    let lastY = window.scrollY;
    let last = performance.now();
    let raf = 0;
    let visible = true;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(wrap);

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const y = window.scrollY;
      const dy = y - lastY;
      lastY = y;
      if (!visible) return;

      if (Math.abs(dy) > 0.5) dir = (dy > 0 ? -1 : 1) * (reverse ? -1 : 1);
      boost += (Math.min(Math.abs(dy) * 18, 900) - boost) * 0.1;
      skew += (Math.max(-8, Math.min(8, dy * 0.35)) - skew) * 0.12;

      const half = track.scrollWidth / 2;
      x += dir * (speed + (reduce ? 0 : boost)) * dt;
      if (x <= -half) x += half;
      if (x > 0) x -= half;
      track.style.transform = `translate3d(${x}px,0,0) skewX(${reduce ? 0 : skew}deg)`;
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, [speed, reverse]);

  // Two copies back to back so the loop is seamless
  const row = (key: string) => (
    <div key={key} className="flex shrink-0 items-center" aria-hidden={key === "b"}>
      {items.map((t, i) => (
        <span key={i} className={`flex items-center whitespace-nowrap ${itemClassName}`}>
          {t}
          <span className="marquee-sep mx-[0.5em] inline-block text-[var(--accent)]">{separator}</span>
        </span>
      ))}
    </div>
  );

  return (
    <div ref={wrapRef} className={`relative overflow-hidden ${className}`}>
      <div ref={trackRef} className="flex w-max will-change-transform">
        {row("a")}
        {row("b")}
      </div>
    </div>
  );
}
