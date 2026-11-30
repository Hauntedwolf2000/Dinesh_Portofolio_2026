"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { markIntroDone } from "./intro";

const MIN_MS = 1700;

/**
 * Full-screen intro: a counter runs to 100 while the page loads, then the
 * curtain lifts. Plays on every page load; nothing is stored between visits.
 */
export default function Preloader() {
  const [show, setShow] = useState(true);
  const countRef = useRef<HTMLSpanElement>(null);
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    window.__lenis?.stop();
    document.documentElement.classList.add("is-loading");

    let loaded = document.readyState === "complete";
    const onLoad = () => (loaded = true);
    window.addEventListener("load", onLoad);

    const start = performance.now();
    let shown = 0;
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / MIN_MS);
      // Climb toward 95 over MIN_MS; only reach 100 once the page has loaded
      const finishing = loaded && t >= 1;
      const target = finishing ? 100 : Math.min(95, 100 * (1 - Math.pow(1 - t, 3)));
      shown += (target - shown) * 0.14;
      if (finishing && shown > 99.4) shown = 100;
      const v = Math.floor(shown);
      if (countRef.current) countRef.current.textContent = String(v).padStart(3, "0");
      if (barRef.current) barRef.current.style.transform = `scaleX(${shown / 100})`;
      if (v >= 100) {
        setTimeout(() => setShow(false), 250);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("load", onLoad);
    };
  }, []);

  const finish = () => {
    document.documentElement.classList.remove("is-loading");
    window.__lenis?.start();
    markIntroDone();
  };

  return (
    <AnimatePresence onExitComplete={finish}>
      {show && (
        <motion.div
          key="preloader"
          className="fixed inset-0 z-[10000] flex flex-col justify-between bg-[#0b0b0f] text-[#f4f2ee] p-6 sm:p-10"
          exit={{ clipPath: "inset(0 0 100% 0)" }}
          initial={{ clipPath: "inset(0 0 0% 0)" }}
          transition={{ duration: 0.9, ease: [0.76, 0, 0.24, 1] }}
        >
          <div className="flex items-start justify-between text-xs uppercase tracking-[0.25em] text-white/50">
            <span>Dinesh — Portfolio</span>
            <span>©{new Date().getFullYear()}</span>
          </div>

          <div className="flex justify-center">
            <div className="h-[3px] w-40 sm:w-56 overflow-hidden rounded-full bg-white/10">
              <div
                ref={barRef}
                className="h-full w-full origin-left rounded-full bg-[var(--accent)]"
                style={{ transform: "scaleX(0)" }}
              />
            </div>
          </div>

          <div className="flex items-end justify-between">
            <span
              ref={countRef}
              className="font-display text-[22vw] sm:text-[14vw] leading-[0.8] tracking-tight tabular-nums"
            >
              000
            </span>
            <span className="mb-3 text-xs uppercase tracking-[0.25em] text-white/50">Loading</span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
