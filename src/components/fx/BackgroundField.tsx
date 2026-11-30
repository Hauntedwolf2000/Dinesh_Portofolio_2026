"use client";
import { useEffect, useRef } from "react";

/**
 * Full-page background that is always alive and follows the cursor:
 *  - a field of particles drifting on a slowly turning flow field
 *  - particles near the cursor brighten, swirl around it and link up to it
 *    and to each other, forming a moving constellation
 *  - clicking sends out a shockwave ring that scatters them
 * Colours follow the light/dark theme.
 */
export default function BackgroundField() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const dpr = Math.min(window.devicePixelRatio, 1.5);
    let w = 0, h = 0;
    type P = { x: number; y: number; vx: number; vy: number; r: number; seed: number };
    let ps: P[] = [];

    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = w + "px";
      canvas.style.height = h + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round(Math.min(160, (w * h) / 9000));
      ps = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: 0,
        vy: 0,
        r: 0.8 + Math.random() * 1.6,
        seed: Math.random() * 1000,
      }));
    };
    resize();
    window.addEventListener("resize", resize);

    let mx = -9999, my = -9999, px = mx, py = my;
    let mActive = false;
    const waves: { x: number; y: number; t: number }[] = [];
    const onMove = (e: PointerEvent) => {
      mx = e.clientX;
      my = e.clientY;
      mActive = true;
    };
    const onLeave = () => (mActive = false);
    const onDown = (e: PointerEvent) => waves.push({ x: e.clientX, y: e.clientY, t: 0 });
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);

    // Read theme colours from CSS each frame batch (cheap: only when theme flips)
    let dark = document.documentElement.classList.contains("dark");
    const mo = new MutationObserver(() => (dark = document.documentElement.classList.contains("dark")));
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

    let lastScroll = window.scrollY;
    let raf = 0;
    let t = 0;
    const R = 170; // cursor influence radius

    const frame = () => {
      raf = requestAnimationFrame(frame);
      if (document.hidden) return;
      t += 1 / 60;
      // Ease the tracked pointer so links trail smoothly
      px += (mx - px) * 0.18;
      py += (my - py) * 0.18;

      // Scrolling nudges the whole field, like dust in moving air
      const sy = window.scrollY;
      const scrollDy = sy - lastScroll;
      lastScroll = sy;

      ctx.clearRect(0, 0, w, h);
      const ink = dark ? "244,242,238" : "17,17,20";
      const accent = dark ? "139,102,255" : "109,60,255";

      for (const p of ps) {
        // Flow field: angle from layered sines, slowly rotating over time
        const a = Math.sin(p.x * 0.004 + t * 0.25) + Math.cos(p.y * 0.005 - t * 0.2) + p.seed * 0.0005;
        p.vx += Math.cos(a * Math.PI) * 0.025;
        p.vy += Math.sin(a * Math.PI) * 0.025 - scrollDy * 0.015;

        if (mActive && !reduce) {
          const dx = p.x - px, dy = p.y - py;
          const d = Math.hypot(dx, dy);
          if (d < R && d > 0.1) {
            const f = 1 - d / R;
            // Swirl around the cursor (tangent) with a slight outward push
            p.vx += (-dy / d) * f * 0.55 + (dx / d) * f * 0.25;
            p.vy += (dx / d) * f * 0.55 + (dy / d) * f * 0.25;
          }
        }
        for (const wv of waves) {
          const dx = p.x - wv.x, dy = p.y - wv.y;
          const d = Math.hypot(dx, dy) || 1;
          const ring = wv.t * 900;
          const band = Math.abs(d - ring);
          if (band < 60) {
            const f = (1 - band / 60) * (1 - wv.t) * 3;
            p.vx += (dx / d) * f;
            p.vy += (dy / d) * f;
          }
        }

        p.vx *= 0.94;
        p.vy *= 0.94;
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < -20) p.x = w + 20;
        if (p.x > w + 20) p.x = -20;
        if (p.y < -20) p.y = h + 20;
        if (p.y > h + 20) p.y = -20;
      }

      // Links: particle↔particle near the cursor, and particle→cursor
      ctx.lineWidth = 1;
      for (let i = 0; i < ps.length; i++) {
        const a = ps[i];
        const da = Math.hypot(a.x - px, a.y - py);
        const nearA = mActive ? Math.max(0, 1 - da / (R * 1.4)) : 0;
        if (nearA > 0) {
          ctx.strokeStyle = `rgba(${accent},${nearA * 0.55})`;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(px, py);
          ctx.stroke();
          for (let j = i + 1; j < ps.length; j++) {
            const b = ps[j];
            const d = Math.hypot(a.x - b.x, a.y - b.y);
            if (d < 90) {
              ctx.strokeStyle = `rgba(${accent},${(1 - d / 90) * nearA * 0.45})`;
              ctx.beginPath();
              ctx.moveTo(a.x, a.y);
              ctx.lineTo(b.x, b.y);
              ctx.stroke();
            }
          }
        }
        const twinkle = 0.25 + Math.sin(t * 2 + a.seed) * 0.12;
        ctx.fillStyle = nearA > 0 ? `rgba(${accent},${0.4 + nearA * 0.6})` : `rgba(${ink},${twinkle})`;
        ctx.beginPath();
        ctx.arc(a.x, a.y, a.r * (1 + nearA * 1.6), 0, Math.PI * 2);
        ctx.fill();
      }

      // Shockwave rings
      for (let i = waves.length - 1; i >= 0; i--) {
        const wv = waves[i];
        wv.t += 1 / 70;
        if (wv.t >= 1) {
          waves.splice(i, 1);
          continue;
        }
        ctx.strokeStyle = `rgba(${accent},${(1 - wv.t) * 0.5})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(wv.x, wv.y, wv.t * 900, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Soft glow under the cursor
      if (mActive) {
        const g = ctx.createRadialGradient(px, py, 0, px, py, R * 1.6);
        g.addColorStop(0, `rgba(${accent},0.14)`);
        g.addColorStop(1, `rgba(${accent},0)`);
        ctx.fillStyle = g;
        ctx.fillRect(px - R * 1.6, py - R * 1.6, R * 3.2, R * 3.2);
      }
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      mo.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return <canvas ref={ref} className="pointer-events-none fixed inset-0 z-0" aria-hidden />;
}
