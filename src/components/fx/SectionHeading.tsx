"use client";
import { useEffect, useRef, useState } from "react";
import { motion, useInView, useScroll, useTransform, MotionValue } from "framer-motion";

/**
 * Section heading with one of eight distinct entrance effects, so no two
 * sections animate their title the same way:
 *   wipe     – a colour bar sweeps across and leaves the text behind it
 *   scramble – characters decode from random glyphs (re-scrambles on hover)
 *   type     – typed out character by character with a blinking caret
 *   zoom     – scroll-linked: shrinks from huge and tightens its tracking
 *   flip     – letters flip up in 3D, then a flip wave rolls through every few seconds
 *   blur     – letters condense out of a blur in random order
 *   slide    – scroll-linked: the two lines slide in from opposite edges
 *   wave     – letters spring up, then the accent line keeps rippling
 */
export type HeadingVariant = "wipe" | "scramble" | "type" | "zoom" | "flip" | "blur" | "slide" | "wave";

const EASE = [0.16, 1, 0.3, 1] as const;

interface Props {
  label: string;
  title: string;
  accent?: string;
  subtitle?: string;
  index?: string;
  variant: HeadingVariant;
  className?: string;
}

/* ── Helpers ─────────────────────────────────────────────── */

function Letters({
  text,
  render,
}: {
  text: string;
  render: (ch: string, i: number) => React.ReactNode;
}) {
  // Words stay unbroken; letters inside are individually animatable
  let n = 0;
  return (
    <>
      {text.split(" ").map((word, wi, arr) => (
        <span key={wi} className="inline-block whitespace-nowrap">
          {word.split("").map((ch) => render(ch, n++))}
          {wi < arr.length - 1 && <span className="inline-block">&nbsp;</span>}
        </span>
      ))}
    </>
  );
}

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ#%&@$*+<>/\\";

function useScramble(text: string, active: boolean, key: number) {
  const [out, setOut] = useState(text.replace(/\S/g, " "));
  useEffect(() => {
    // Blank out again when scrolled away so it decodes afresh next time
    if (!active) { setOut(text.replace(/S/g, " ")); return; }
    let raf = 0;
    // Time-based so it always settles in ~1s, even if frames are throttled
    const start = performance.now();
    const total = 700 + text.length * 45;
    const tick = (now: number) => {
      const revealed = Math.floor(((now - start) / total) * text.length * 1.1);
      setOut(
        text
          .split("")
          .map((c, i) => (c === " " ? " " : i < revealed ? c : GLYPHS[(Math.random() * GLYPHS.length) | 0]))
          .join("")
      );
      if (revealed <= text.length) raf = requestAnimationFrame(tick);
      else setOut(text);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [text, active, key]);
  return out;
}

function useTyped(text: string, active: boolean, delayMs = 0, speed = 55) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!active) { setN(0); return; }
    let i = 0;
    let id: ReturnType<typeof setTimeout>;
    const step = () => {
      i++;
      setN(i);
      if (i < text.length) id = setTimeout(step, speed + Math.random() * 40);
    };
    id = setTimeout(step, delayMs);
    return () => clearTimeout(id);
  }, [text, active, delayMs, speed]);
  return text.slice(0, n);
}

/* ── Variants ────────────────────────────────────────────── */

function Wipe({ title, accent, on }: { title: string; accent?: string; on: boolean }) {
  const line = (text: string, i: number, cls = "") => (
    <span className="relative block w-fit">
      <motion.span
        className={`block ${cls}`}
        initial={{ clipPath: "inset(0 100% 0 0)" }}
        animate={on ? { clipPath: "inset(0 0% 0 0)" } : { clipPath: "inset(0 100% 0 0)" }}
        transition={{ duration: 0.01, delay: 0.45 + i * 0.35 }}
      >
        {text}
      </motion.span>
      <motion.span
        aria-hidden
        className="absolute inset-0 bg-[var(--accent)]"
        initial={{ scaleX: 0, originX: 0 }}
        animate={on ? { scaleX: [0, 1, 1, 0], originX: [0, 0, 1, 1] } : { scaleX: 0, originX: 0 }}
        transition={{ duration: 1, times: [0, 0.45, 0.55, 1], ease: "easeInOut", delay: i * 0.35 }}
      />
    </span>
  );
  return (
    <>
      {line(title, 0)}
      {accent && line(accent, 1, "text-[var(--accent)]")}
    </>
  );
}

function Scramble({ title, accent, on }: { title: string; accent?: string; on: boolean }) {
  const a = useScramble(title, on, 0);
  const b = useScramble(accent ?? "", on, 0);
  return (
    <span className="block font-mono-feel">
      <span className="block">{a}</span>
      {accent && <span className="block text-[var(--accent)]">{b}</span>}
    </span>
  );
}

function Typed({ title, accent, on }: { title: string; accent?: string; on: boolean }) {
  const a = useTyped(title, on);
  const b = useTyped(accent ?? "", on, title.length * 75 + 250);
  const typingA = a.length < title.length;
  return (
    <>
      <span className="block">
        {a}
        {typingA && <span className="type-caret" />}
      </span>
      {accent && (
        <span className="block text-[var(--accent)]">
          {b}
          {!typingA && <span className="type-caret" />}
        </span>
      )}
    </>
  );
}

function Zoom({ title, accent, progress }: { title: string; accent?: string; progress: MotionValue<number> }) {
  const scale = useTransform(progress, [0, 0.45], [1.9, 1]);
  const spacing = useTransform(progress, [0, 0.45], ["0.25em", "-0.045em"]);
  const opacity = useTransform(progress, [0, 0.25], [0, 1]);
  const accentX = useTransform(progress, [0.2, 0.6], ["30%", "0%"]);
  return (
    <motion.span style={{ scale, letterSpacing: spacing, opacity }} className="block origin-left">
      <span className="block">{title}</span>
      {accent && (
        <motion.span style={{ x: accentX }} className="block text-[var(--accent)]">
          {accent}
        </motion.span>
      )}
    </motion.span>
  );
}

function Flip({ title, accent, on }: { title: string; accent?: string; on: boolean }) {
  const line = (text: string, offset: number, cls = "") => (
    <span className={`block [perspective:600px] ${cls}`}>
      <Letters
        text={text}
        render={(ch, i) => (
          <motion.span
            key={i}
            className="inline-block origin-bottom [backface-visibility:hidden]"
            initial={{ rotateX: -95, opacity: 0 }}
            animate={on ? { rotateX: 0, opacity: 1 } : { rotateX: -95, opacity: 0 }}
            transition={{ duration: 0.9, ease: EASE, delay: (i + offset) * 0.045 }}
          >
            {ch}
          </motion.span>
        )}
      />
    </span>
  );
  return (
    <>
      {line(title, 0)}
      {accent && line(accent, title.length, "text-[var(--accent)]")}
    </>
  );
}

function Blur({ title, accent, on }: { title: string; accent?: string; on: boolean }) {
  // Stable pseudo-random order per letter
  const order = (i: number) => ((i * 7919) % 13) / 13;
  const line = (text: string, offset: number, cls = "") => (
    <span className={`block ${cls}`}>
      <Letters
        text={text}
        render={(ch, i) => (
          <motion.span
            key={i}
            className="inline-block"
            initial={{ opacity: 0, filter: "blur(18px)", scale: 1.6, y: -10 }}
            animate={on ? { opacity: 1, filter: "blur(0px)", scale: 1, y: 0 } : { opacity: 0, filter: "blur(18px)", scale: 1.6, y: -10 }}
            transition={{ duration: 1.1, ease: EASE, delay: order(i + offset) * 0.8 }}
          >
            {ch}
          </motion.span>
        )}
      />
    </span>
  );
  return (
    <>
      {line(title, 0)}
      {accent && line(accent, title.length, "text-[var(--accent)]")}
    </>
  );
}

function Slide({ title, accent, progress }: { title: string; accent?: string; progress: MotionValue<number> }) {
  const x1 = useTransform(progress, [0, 0.5], ["-55vw", "0vw"]);
  const x2 = useTransform(progress, [0, 0.5], ["55vw", "0vw"]);
  const rot = useTransform(progress, [0, 0.5], [-6, 0]);
  return (
    <>
      <motion.span style={{ x: x1, rotate: rot }} className="block w-fit">
        {title}
      </motion.span>
      {accent && (
        <motion.span style={{ x: x2 }} className="block w-fit ml-auto text-[var(--accent)] lg:mr-[10%]">
          {accent}
        </motion.span>
      )}
    </>
  );
}

function Wave({ title, accent, on }: { title: string; accent?: string; on: boolean }) {
  return (
    <>
      <span className="block">
        <Letters
          text={title}
          render={(ch, i) => (
            <motion.span
              key={i}
              className="inline-block"
              initial={{ y: "120%", rotate: 12 }}
              animate={on ? { y: "0%", rotate: 0 } : { y: "120%", rotate: 12 }}
              transition={{ type: "spring", stiffness: 260, damping: 14, delay: i * 0.035 }}
            >
              {ch}
            </motion.span>
          )}
        />
      </span>
      {accent && (
        <span className="block shimmer-text-wrap">
          <Letters
            text={accent}
            render={(ch, i) => (
              <motion.span
                key={i}
                className="inline-block shimmer-text"
                initial={{ y: "120%" }}
                animate={on ? { y: ["120%", "0%"] } : { y: "120%" }}
                transition={{ type: "spring", stiffness: 260, damping: 14, delay: 0.3 + i * 0.035 }}
              >
                <span className="wave-letter inline-block" style={{ animationDelay: `${i * 0.08}s` }}>
                  {ch}
                </span>
              </motion.span>
            )}
          />
        </span>
      )}
    </>
  );
}

/* Subtitle entrances, one per variant so they never repeat */
const SUB: Record<HeadingVariant, { from: Record<string, string | number>; to: Record<string, string | number> }> = {
  wipe:     { from: { clipPath: "inset(0 100% 0 0)" }, to: { clipPath: "inset(0 0% 0 0)" } },
  scramble: { from: { letterSpacing: "0.5em", opacity: 0 }, to: { letterSpacing: "0em", opacity: 1 } },
  type:     { from: { scaleY: 0, originY: 0 }, to: { scaleY: 1, originY: 0 } },
  zoom:     { from: { scale: 1.35, opacity: 0, originX: 0 }, to: { scale: 1, opacity: 1, originX: 0 } },
  flip:     { from: { rotateX: 90, opacity: 0 }, to: { rotateX: 0, opacity: 1 } },
  blur:     { from: { filter: "blur(12px)", opacity: 0 }, to: { filter: "blur(0px)", opacity: 1 } },
  slide:    { from: { x: 160, opacity: 0 }, to: { x: 0, opacity: 1 } },
  wave:     { from: { skewY: 8, y: 30, opacity: 0 }, to: { skewY: 0, y: 0, opacity: 1 } },
};

/* ── Main ────────────────────────────────────────────────── */

export default function SectionHeading({ label, title, accent, subtitle, index, variant, className = "" }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const on = useInView(ref, { once: false, margin: "0px 0px -15% 0px" });
  const scrollYProgress = useScroll({ target: ref, offset: ["start end", "end start"] }).scrollYProgress;

  let body: React.ReactNode;
  switch (variant) {
    case "wipe": body = <Wipe title={title} accent={accent} on={on} />; break;
    case "scramble": body = <Scramble title={title} accent={accent} on={on} />; break;
    case "type": body = <Typed title={title} accent={accent} on={on} />; break;
    case "zoom": body = <Zoom title={title} accent={accent} progress={scrollYProgress} />; break;
    case "flip": body = <Flip title={title} accent={accent} on={on} />; break;
    case "blur": body = <Blur title={title} accent={accent} on={on} />; break;
    case "slide": body = <Slide title={title} accent={accent} progress={scrollYProgress} />; break;
    case "wave": body = <Wave title={title} accent={accent} on={on} />; break;
  }

  return (
    <div ref={ref} className={`section-header ${className}`}>
      <div className="mb-6 flex items-center gap-4">
        <span className="section-label !mb-0">{label}</span>
        <span className="h-px flex-1 bg-[var(--border)]" />
        {index && <span className="font-mono text-xs text-[var(--fg-muted)]">{index}</span>}
      </div>

      <h2 className="section-title" aria-label={accent ? `${title} ${accent}` : title}>
        <span aria-hidden>{body}</span>
      </h2>

      {subtitle && (
        <motion.p
          className="section-subtitle"
          initial={SUB[variant].from}
          animate={on ? SUB[variant].to : SUB[variant].from}
          transition={{ duration: 1, ease: EASE, delay: 0.6 }}
        >
          {subtitle}
        </motion.p>
      )}
    </div>
  );
}
