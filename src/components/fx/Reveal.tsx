"use client";
import { useRef } from "react";
import { motion, useInView, useScroll, useTransform, MotionValue } from "framer-motion";

const EASE = [0.16, 1, 0.3, 1] as const;

/**
 * Splits text into words that slide up from behind a mask.
 * Plays when scrolled into view, or when `play` becomes true if it's given.
 */
export function SplitReveal({
  text,
  className = "",
  delay = 0,
  stagger = 0.05,
  play,
  wordClassName = "",
}: {
  text: string;
  className?: string;
  delay?: number;
  stagger?: number;
  play?: boolean;
  wordClassName?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: false, margin: "0px 0px -10% 0px" });
  const active = play ?? inView;
  const words = text.split(" ");

  return (
    <span ref={ref} className={className} aria-label={text}>
      {words.map((w, i) => (
        <span key={i} aria-hidden className="inline-block overflow-hidden align-bottom pb-[0.08em] -mb-[0.08em]">
          <motion.span
            className={`inline-block will-change-transform ${wordClassName}`}
            initial={{ y: "110%" }}
            animate={active ? { y: "0%" } : { y: "110%" }}
            transition={{ duration: 1, ease: EASE, delay: delay + i * stagger }}
          >
            {w}
            {i < words.length - 1 ? " " : ""}
          </motion.span>
        </span>
      ))}
    </span>
  );
}

function Word({ word, range, progress }: { word: string; range: [number, number]; progress: MotionValue<number> }) {
  const opacity = useTransform(progress, range, [0.14, 1]);
  return (
    <motion.span style={{ opacity }} className="inline">
      {word}{" "}
    </motion.span>
  );
}

/** Paragraph whose words light up one by one as it scrolls through the viewport. */
export function ScrollWords({ text, className = "" }: { text: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const scrollYProgress = useScroll({ target: ref, offset: ["start 0.85", "end 0.45"] }).scrollYProgress;
  const words = text.split(/\s+/).filter(Boolean);
  return (
    <p ref={ref} className={className}>
      {words.map((w, i) => (
        <Word key={i} word={w} progress={scrollYProgress} range={[i / words.length, (i + 1) / words.length]} />
      ))}
    </p>
  );
}

/** Fades and lifts children into view once. */
export function FadeUp({
  children,
  delay = 0,
  className = "",
  play,
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
  play?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: false, margin: "0px 0px -10% 0px" });
  const active = play ?? inView;
  return (
    <motion.div
      ref={ref}
      className={className}
      initial={{ opacity: 0, y: 24 }}
      animate={active ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 }}
      transition={{ duration: 0.9, ease: EASE, delay }}
    >
      {children}
    </motion.div>
  );
}
