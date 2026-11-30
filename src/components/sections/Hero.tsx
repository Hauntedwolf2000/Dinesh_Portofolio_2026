"use client";
import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { AnimatePresence, motion, useScroll, useTransform } from "framer-motion";
import { FiArrowDownRight, FiGithub, FiLinkedin } from "react-icons/fi";
import { SplitReveal, FadeUp } from "@/components/fx/Reveal";
import { useIntroDone } from "@/components/fx/intro";

const HeroScene = dynamic(() => import("@/components/fx/HeroScene"), { ssr: false });

interface Props {
  about: { bioH: string; location: string; available: boolean };
}

const name = process.env.NEXT_PUBLIC_OWNER_NAME || "Dinesh";
const fullName = process.env.NEXT_PUBLIC_OWNER_FULL_NAME || "Dinesh Kumar S M";
const github = process.env.NEXT_PUBLIC_GITHUB_URL || "#";
const linkedin = process.env.NEXT_PUBLIC_LINKEDIN_URL || "#";

const ROLES = [
  "LMS integrations",
  "SCORM experiences",
  "AI automation tools",
  "e-learning platforms",
  "problem-solving solutions",
];

const STATS = [
  { value: "1.5+", label: "Years experience" },
  { value: "10+", label: "Projects shipped" },
  { value: "1", label: "LMS platform" },
  { value: "20+", label: "Problems solved" },
];

/** Counts up from 0 to a value like "1.5+" or "20+" once `play` turns true. */
function CountUp({ value, play }: { value: string; play: boolean }) {
  const m = value.match(/^([\d.]+)(.*)$/);
  const target = m ? parseFloat(m[1]) : 0;
  const decimals = m && m[1].includes(".") ? m[1].split(".")[1].length : 0;
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!play || !m) return;
    const start = performance.now();
    const dur = 1600;
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / dur);
      setN(target * (1 - Math.pow(1 - p, 4)));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [play, target]);
  if (!m) return <>{value}</>;
  return (
    <>
      {n.toFixed(decimals)}
      {m[2]}
    </>
  );
}

function RoleSwap({ play }: { play: boolean }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (!play) return;
    const id = setInterval(() => setI((v) => (v + 1) % ROLES.length), 2400);
    return () => clearInterval(id);
  }, [play]);
  return (
    <span className="relative inline-flex h-[1.25em] overflow-hidden align-bottom">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={ROLES[i]}
          initial={{ y: "100%" }}
          animate={{ y: "0%" }}
          exit={{ y: "-100%" }}
          transition={{ duration: 0.6, ease: [0.76, 0, 0.24, 1] }}
          className="inline-block whitespace-nowrap text-[var(--accent)]"
        >
          {ROLES[i]}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

export default function Hero({ about }: Props) {
  const play = useIntroDone();
  const { scrollY } = useScroll();
  const stageScale = useTransform(scrollY, [0, 700], [1, 0.94]);
  const stageRadius = useTransform(scrollY, [0, 700], [28, 44]);
  const textY = useTransform(scrollY, [0, 700], [0, -80]);

  return (
    <section id="hero" className="relative flex min-h-[100svh] flex-col px-3 pb-4 pt-[84px] sm:px-5 sm:pt-[96px]">
      {/* Intro line above the stage */}
      <div className="mb-4 grid grid-cols-1 gap-3 px-2 sm:mb-6 sm:grid-cols-2 sm:px-3">
        <FadeUp play={play} delay={0.15}>
          <p className="max-w-md text-[15px] leading-snug text-[var(--fg-muted)] sm:text-lg">
            Hi, I&apos;m {name}. I build <RoleSwap play={play} />
            <br className="hidden sm:block" /> for the people who learn and teach online.
          </p>
        </FadeUp>
        <FadeUp play={play} delay={0.25} className="flex items-start gap-2 sm:justify-end">
          {about.available && (
            <span className="pill">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
              </span>
              Open to work
            </span>
          )}
          {about.location && <span className="pill">Based in {about.location}</span>}
        </FadeUp>
      </div>

      {/* The stage */}
      <motion.div
        style={{ scale: stageScale, borderRadius: stageRadius }}
        className="hero-stage relative flex-1 min-h-[62svh] overflow-hidden"
      >
        <HeroScene className="absolute inset-0" play={play} />

        {/* Soft vignette so text stays readable */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-black/0 to-black/10" />

        <motion.div
          style={{ y: textY }}
          className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col gap-6 p-5 sm:p-8 lg:flex-row lg:items-end lg:justify-between lg:p-10"
        >
          <h1 className="font-display font-medium leading-[0.92] tracking-[-0.04em] text-white text-[13vw] sm:text-[10vw] lg:text-[7.6vw]">
            {/* Name for search engines and screen readers; the visual heading stays as designed */}
            <span className="sr-only">{fullName}, </span>
            <SplitReveal text="E-Learning" play={play} delay={0.1} className="block" />
            <SplitReveal text="Fullstack Developer" play={play} delay={0.22} className="block" />
          </h1>

          <FadeUp play={play} delay={0.6} className="pointer-events-auto flex flex-wrap items-center gap-2 lg:mb-3">
            <a href="#projects" data-magnetic="0.3" className="btn-light group">
              See my work
              <FiArrowDownRight className="transition-transform duration-500 group-hover:rotate-[-45deg]" />
            </a>
            <a href="#contact" data-magnetic="0.3" className="btn-ghost-light">
              Let&apos;s connect
            </a>
            <a href={github} target="_blank" rel="noopener noreferrer" aria-label="GitHub" data-magnetic="0.45" className="icon-btn-light">
              <FiGithub size={18} />
            </a>
            <a href={linkedin} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn" data-magnetic="0.45" className="icon-btn-light">
              <FiLinkedin size={18} />
            </a>
          </FadeUp>
        </motion.div>
      </motion.div>

      {/* Stats rail */}
      <FadeUp play={play} delay={0.8}>
        <div className="relative mt-4 grid grid-cols-2 gap-y-4 px-2 sm:mt-5 sm:grid-cols-4 sm:px-3">
          {STATS.map((s) => (
            <div key={s.label} className="flex items-baseline gap-3">
              <span className="font-display text-2xl tracking-tight tabular-nums sm:text-3xl">
                <CountUp value={s.value} play={play} />
              </span>
              <span className="text-xs uppercase tracking-[0.18em] text-[var(--fg-muted)]">{s.label}</span>
            </div>
          ))}
        </div>
        <div className="mt-4 flex items-center justify-between px-2 text-[10px] uppercase tracking-[0.3em] text-[var(--fg-muted)] sm:px-3">
          <span aria-hidden>+</span>
          <span className="hidden sm:inline" aria-hidden>+</span>
          <span>Scroll to explore</span>
          <span className="hidden sm:inline" aria-hidden>+</span>
          <span aria-hidden>+</span>
        </div>
      </FadeUp>
    </section>
  );
}
