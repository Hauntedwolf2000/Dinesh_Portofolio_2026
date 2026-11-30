"use client";
import { useEffect, useRef } from "react";
import { motion, useScroll, useTransform, useVelocity, useSpring } from "framer-motion";

/* ──────────────────────────────────────────────────────────
 * One signature effect per section. Each is used exactly once.
 * ────────────────────────────────────────────────────────── */

const reduced = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * ABOUT — cursor depth parallax. The block tilts in 3D toward the pointer and
 * every child with data-depth floats at its own depth, like layered paper.
 */
export function DepthParallax({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || reduced()) return;
    const layers = Array.from(el.querySelectorAll<HTMLElement>("[data-depth]"));
    let tx = 0, ty = 0, cx = 0, cy = 0, raf = 0;
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      tx = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (window.innerWidth / 2)));
      ty = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / (window.innerHeight / 2)));
    };
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      cx += (tx - cx) * 0.07;
      cy += (ty - cy) * 0.07;
      el.style.transform = `perspective(900px) rotateY(${cx * 14}deg) rotateX(${-cy * 10}deg)`;
      layers.forEach((l, i) => {
        const d = Number(l.dataset.depth) || 0;
        const bob = Math.sin(t / 900 + i) * 4;
        l.style.transform = `translate3d(${cx * d * 40}px, ${cy * d * 40 + bob}px, ${d * 60}px)`;
      });
    };
    raf = requestAnimationFrame(loop);
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);
  return (
    <div ref={ref} className={`[transform-style:preserve-3d] will-change-transform ${className}`}>
      {children}
    </div>
  );
}

/**
 * SKILLS — magnetic cloud. Every skill is a floating pill drifting in its own
 * orbit; the cursor acts as a magnet that pulls nearby pills toward it.
 */
export function MagnetCloud({ items }: { items: string[] }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const pills = Array.from(el.querySelectorAll<HTMLElement>("[data-pill]"));
    const st = pills.map((_, i) => ({ x: 0, y: 0, vx: 0, vy: 0, ph: i * 1.7 }));
    let mx = -9999, my = -9999, raf = 0, visible = false;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(el);
    const onMove = (e: PointerEvent) => {
      mx = e.clientX;
      my = e.clientY;
    };
    const rm = reduced();
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      if (!visible || rm) return;
      pills.forEach((p, i) => {
        const s = st[i];
        // Lazy orbit
        const ox = Math.sin(t / 1600 + s.ph) * 10;
        const oy = Math.cos(t / 1300 + s.ph * 1.3) * 8;
        const r = p.getBoundingClientRect();
        const cx = r.left + r.width / 2 - s.x;
        const cy = r.top + r.height / 2 - s.y;
        const dx = mx - cx, dy = my - cy;
        const d = Math.hypot(dx, dy);
        let gx = ox, gy = oy;
        if (d < 260) {
          const f = (1 - d / 260) ** 2;
          gx += dx * f * 0.55;
          gy += dy * f * 0.55;
        }
        s.vx += (gx - s.x) * 0.06;
        s.vy += (gy - s.y) * 0.06;
        s.vx *= 0.82;
        s.vy *= 0.82;
        s.x += s.vx;
        s.y += s.vy;
        const pull = Math.min(1, Math.hypot(s.x - ox, s.y - oy) / 60);
        p.style.transform = `translate3d(${s.x}px, ${s.y}px, 0) rotate(${s.vx * 1.5}deg) scale(${1 + pull * 0.15})`;
        p.style.setProperty("--pull", pull.toFixed(2));
      });
    };
    raf = requestAnimationFrame(loop);
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("pointermove", onMove);
    };
  }, [items]);
  return (
    <div ref={ref} className="flex flex-wrap justify-center gap-x-3 gap-y-4 py-6 sm:gap-x-4">
      {items.map((s, i) => (
        <span key={i} data-pill className="magnet-pill font-display text-lg sm:text-2xl">
          {s}
        </span>
      ))}
    </div>
  );
}

/**
 * BAND — spotlight reveal. Giant outlined words; a circle of filled text
 * follows the cursor like a torch, and the band drifts with scroll.
 */
export function SpotlightText({ text }: { text: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const x = useTransform(scrollYProgress, [0, 1], ["8%", "-22%"]);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fill = el.querySelector<HTMLElement>(".spotlight-fill");
    if (!fill) return;
    let mx = -9999, my = -9999, cx = -9999, cy = -9999, r = 0, raf = 0;
    const onMove = (e: PointerEvent) => {
      mx = e.clientX;
      my = e.clientY;
      if (cx < -9000) { cx = mx; cy = my; }
    };
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      cx += (mx - cx) * 0.12;
      cy += (my - cy) * 0.12;
      // Mask coordinates are relative to the (scroll-shifted) fill layer
      const b = fill.getBoundingClientRect();
      const box = el.getBoundingClientRect();
      const inside = my > box.top - 80 && my < box.bottom + 80;
      // Breathe a little even when idle
      r += ((inside ? 170 : 0) + Math.sin(t / 500) * 12 - r) * 0.1;
      fill.style.setProperty("--sx", `${cx - b.left}px`);
      fill.style.setProperty("--sy", `${cy - b.top}px`);
      fill.style.setProperty("--sr", `${Math.max(0, r)}px`);
    };
    raf = requestAnimationFrame(loop);
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);
  const cls = "font-display text-[18vw] sm:text-[13vw] leading-[0.9] tracking-[-0.05em] whitespace-nowrap";
  return (
    <div ref={ref} className="spotlight-band relative overflow-hidden py-8 sm:py-12" data-cursor-label="Look">
      <motion.div style={{ x }} className="relative">
        <div className={`${cls} text-transparent [-webkit-text-stroke:2px_currentColor] opacity-75`}>{text}</div>
        <div className={`${cls} spotlight-fill absolute inset-0`} aria-hidden>
          {text}
        </div>
      </motion.div>
    </div>
  );
}

/**
 * BAND — scroll fill. Outlined sentence that fills with colour from left to
 * right as you scroll through it.
 */
export function ScrollFillText({ text }: { text: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const scrollYProgress = useScroll({ target: ref, offset: ["start 0.9", "end 0.35"] }).scrollYProgress;
  const clip = useTransform(scrollYProgress, (v) => `inset(0 ${100 - Math.min(1, Math.max(0, v)) * 100}% 0 0)`);
  const cls = "font-display text-[13vw] sm:text-[9vw] leading-[0.95] tracking-[-0.05em]";
  return (
    <div ref={ref} className="relative mx-auto max-w-[1400px] px-5 py-10 sm:px-8">
      <div className={`${cls} text-transparent [-webkit-text-stroke:1.5px_var(--fg-muted)]`}>{text}</div>
      <motion.div style={{ clipPath: clip }} className={`${cls} absolute inset-0 px-5 py-10 sm:px-8 text-[var(--fg)]`} aria-hidden>
        {text}
      </motion.div>
    </div>
  );
}

/**
 * RESUME — zoom reveal. The block grows from a small rounded card to full
 * size as it scrolls into view.
 */
export function ZoomReveal({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const scrollYProgress = useScroll({ target: ref, offset: ["start end", "center center"] }).scrollYProgress;
  const scale = useTransform(scrollYProgress, [0, 1], [0.72, 1]);
  const rotate = useTransform(scrollYProgress, [0, 1], [-4, 0]);
  const radius = useTransform(scrollYProgress, [0, 1], [80, 24]);
  return (
    <motion.div ref={ref} style={{ scale, rotate, borderRadius: radius }} className="overflow-hidden will-change-transform">
      {children}
    </motion.div>
  );
}

/**
 * CONTACT — rotating text badge. Spins constantly; scrolling spins it faster
 * (and backwards when you scroll up).
 */
export function RotatingBadge({ text, className = "" }: { text: string; className?: string }) {
  const { scrollY } = useScroll();
  const vel = useSpring(useVelocity(scrollY), { stiffness: 80, damping: 30 });
  const ref = useRef<SVGSVGElement>(null);
  useEffect(() => {
    let a = 0, raf = 0, last = performance.now();
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      const dt = (t - last) / 1000;
      last = t;
      a += (18 + vel.get() * 0.12) * dt;
      if (ref.current) ref.current.style.transform = `rotate(${a}deg)`;
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [vel]);
  const chars = `${text} • ${text} • `;
  return (
    <div className={className}>
    <div className="relative h-36 w-36 sm:h-44 sm:w-44" data-magnetic="0.3">
      <svg ref={ref} viewBox="0 0 200 200" className="h-full w-full" aria-hidden>
        <defs>
          <path id="badge-circle" d="M100,100 m-78,0 a78,78 0 1,1 156,0 a78,78 0 1,1 -156,0" />
        </defs>
        <text className="fill-[var(--fg)] text-[15px] font-semibold uppercase tracking-[0.32em]">
          <textPath href="#badge-circle">{chars}</textPath>
        </text>
      </svg>
      <span className="absolute inset-0 m-auto flex h-14 w-14 items-center justify-center rounded-full bg-[var(--accent)] text-2xl text-white">
        ✉
      </span>
    </div>
    </div>
  );
}

/**
 * TESTIMONIALS — giant quote glyph that rolls with scroll and leans toward
 * the cursor.
 */
export function FloatingQuote() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const rotate = useTransform(scrollYProgress, [0, 1], [-40, 40]);
  const y = useTransform(scrollYProgress, [0, 1], [120, -120]);
  const inner = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (reduced()) return;
    let tx = 0, ty = 0, cx = 0, cy = 0, raf = 0;
    const onMove = (e: PointerEvent) => {
      tx = (e.clientX / window.innerWidth - 0.5) * 60;
      ty = (e.clientY / window.innerHeight - 0.5) * 40;
    };
    const loop = () => {
      raf = requestAnimationFrame(loop);
      cx += (tx - cx) * 0.05;
      cy += (ty - cy) * 0.05;
      if (inner.current) inner.current.style.transform = `translate3d(${cx}px, ${cy}px, 0) skewX(${cx * -0.15}deg)`;
    };
    raf = requestAnimationFrame(loop);
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);
  return (
    <motion.div
      ref={ref}
      style={{ rotate, y }}
      aria-hidden
      className="pointer-events-none absolute -top-10 right-[4%] -z-10 select-none font-display text-[38vw] leading-none text-[var(--accent)] opacity-[0.09] sm:text-[24vw]"
    >
      <span ref={inner} className="inline-block">&ldquo;</span>
    </motion.div>
  );
}
