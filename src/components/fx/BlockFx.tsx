"use client";
import { useRef } from "react";
import { motion, useInView, useScroll, useTransform } from "framer-motion";

/**
 * Block-level scroll effects: each one is used by a single section so cards,
 * images and grids animate in their own way, not just the text.
 */

const EASE = [0.76, 0, 0.24, 1] as const;

/** Projects: an accent curtain lifts off the image, which settles from a zoom and then parallaxes. */
export function CurtainImage({ children, className = "", delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const on = useInView(ref, { once: false, margin: "0px 0px -10% 0px" });
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["-8%", "8%"]);
  return (
    <div ref={ref} className={`relative overflow-hidden ${className}`}>
      <motion.div
        className="absolute inset-[-10%_0]"
        style={{ y }}
      >
        <motion.div
          className="h-full w-full"
          initial={{ scale: 1.4, filter: "saturate(0)" }}
          animate={on ? { scale: 1, filter: "saturate(1)" } : { scale: 1.4, filter: "saturate(0)" }}
          transition={{ duration: 1.6, ease: [0.16, 1, 0.3, 1], delay: delay + 0.25 }}
        >
          {children}
        </motion.div>
      </motion.div>
      <motion.div
        aria-hidden
        className="absolute inset-0 z-[2] bg-[var(--accent)]"
        initial={{ scaleY: 1 }}
        animate={on ? { scaleY: 0 } : { scaleY: 1 }}
        style={{ originY: 0 }}
        transition={{ duration: 1, ease: EASE, delay }}
      />
      <motion.div
        aria-hidden
        className="absolute inset-0 z-[1] bg-[var(--fg)]"
        initial={{ scaleY: 1 }}
        animate={on ? { scaleY: 0 } : { scaleY: 1 }}
        style={{ originY: 0 }}
        transition={{ duration: 1, ease: EASE, delay: delay + 0.12 }}
      />
    </div>
  );
}

/** About stats: every digit rolls into place like an odometer drum. */
export function Odometer({ value, className = "" }: { value: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const on = useInView(ref, { once: false });
  let d = 0;
  return (
    <span ref={ref} aria-label={value} className={`inline-flex leading-none ${className}`}>
      {value.split("").map((ch, i) => {
        if (!/d/.test(ch)) return <span key={i} aria-hidden>{ch}</span>;
        const digit = Number(ch);
        const col = d++;
        return (
          <span key={i} aria-hidden className="relative inline-block h-[1em] overflow-hidden">
            <motion.span
              className="flex flex-col"
              initial={{ y: "0%" }}
              animate={on ? { y: `-${(digit + 10) * 5}%` } : { y: "0%" }}
              transition={{ duration: 1.6 + col * 0.25, ease: [0.16, 1, 0.3, 1], delay: 0.4 }}
            >
              {Array.from({ length: 20 }, (_, n) => (
                <span key={n} className="h-[1em]">{n % 10}</span>
              ))}
            </motion.span>
          </span>
        );
      })}
    </span>
  );
}

/** About bio: words fly in from scattered positions and assemble into the paragraph. */
export function AssembleWords({ text, className = "" }: { text: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const on = useInView(ref, { once: false, margin: "0px 0px -10% 0px" });
  const words = text.split(" ");
  // Stable pseudo-random scatter per word
  const r = (i: number, k: number) => (((i + 1) * 9301 + k * 49297) % 233280) / 233280 - 0.5;
  return (
    <p ref={ref} className={className}>
      {words.map((w, i) => (
        <motion.span
          key={i}
          className="inline-block"
          initial={{ opacity: 0, x: r(i, 1) * 160, y: r(i, 2) * 120, rotate: r(i, 3) * 70 }}
          animate={on ? { opacity: 1, x: 0, y: 0, rotate: 0 } : { opacity: 0, x: r(i, 1) * 160, y: r(i, 2) * 120, rotate: r(i, 3) * 70 }}
          transition={{ type: "spring", stiffness: 70, damping: 14, delay: Math.abs(r(i, 4)) * 0.8 }}
        >
          {w}
          {i < words.length - 1 && " "}
        </motion.span>
      ))}
    </p>
  );
}

/** Testimonials: the card opens out of an expanding circle. */
export function CircleReveal({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const scrollYProgress = useScroll({ target: ref, offset: ["start end", "start 0.35"] }).scrollYProgress;
  const clip = useTransform(scrollYProgress, (v) => `circle(${Math.min(150, v * 160)}% at 50% 100%)`);
  return (
    <motion.div ref={ref} style={{ clipPath: clip }} className={className}>
      {children}
    </motion.div>
  );
}

/** Achievements: the whole carousel stage tips up from the floor like a screen being raised. */
export function RaiseStage({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const scrollYProgress = useScroll({ target: ref, offset: ["start end", "center center"] }).scrollYProgress;
  const rotateX = useTransform(scrollYProgress, [0, 1], [55, 0]);
  const y = useTransform(scrollYProgress, [0, 1], [120, 0]);
  const opacity = useTransform(scrollYProgress, [0, 0.5], [0, 1]);
  return (
    <div ref={ref} className={`[perspective:1200px] ${className}`}>
      <motion.div style={{ rotateX, y, opacity, transformOrigin: "50% 100%" }}>{children}</motion.div>
    </div>
  );
}
