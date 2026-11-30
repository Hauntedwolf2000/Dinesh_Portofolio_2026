"use client";
import { useRef } from "react";
import { motion, useInView } from "framer-motion";
import { ScrollWords, FadeUp } from "@/components/fx/Reveal";
import { FiArrowRight } from "react-icons/fi";

/** Letters fall from above in a cascade and land with a bounce. */
function DropLine({ text, on, delay = 0, className = "" }: { text: string; on: boolean; delay?: number; className?: string }) {
  let n = 0;
  return (
    <span className={`block ${className}`}>
      {text.split(" ").map((word, wi, arr) => (
        <span key={wi} className="inline-block whitespace-nowrap">
          {word.split("").map((ch) => {
            const i = n++;
            return (
              <motion.span
                key={i}
                className="inline-block"
                initial={{ y: "-140%", opacity: 0, rotate: i % 2 ? 14 : -14 }}
                animate={on ? { y: "0%", opacity: 1, rotate: 0 } : { y: "-140%", opacity: 0, rotate: i % 2 ? 14 : -14 }}
                transition={{ type: "spring", stiffness: 380, damping: 11, mass: 0.9, delay: delay + i * 0.03 }}
              >
                {ch}
              </motion.span>
            );
          })}
          {wi < arr.length - 1 && " "}
        </span>
      ))}
    </span>
  );
}

/** Big editorial statement between the hero and About: words light up as you scroll. */
export default function Statement({ text }: { text: string }) {
  const ref = useRef<HTMLHeadingElement>(null);
  const on = useInView(ref, { once: false, margin: "0px 0px -20% 0px" });
  return (
    <section className="relative px-5 py-28 sm:px-8 sm:py-40 lg:px-14">
      <div className="mx-auto max-w-[1400px]">
        <h2
          ref={ref}
          aria-label="Learning, engineered to feel effortless."
          className="font-display font-medium leading-[0.95] tracking-[-0.04em] text-[13vw] sm:text-[8vw] lg:text-[6.4vw]"
        >
          <span aria-hidden>
            <DropLine text="Learning, engineered" on={on} />
            <DropLine text="to feel effortless." on={on} delay={0.5} className="pl-[8vw] text-[var(--accent)]" />
          </span>
        </h2>

        <div className="mt-14 grid gap-10 sm:mt-20 lg:grid-cols-[1fr_1.4fr]">
          <FadeUp className="flex items-start">
            <span className="text-xs uppercase tracking-[0.3em] text-[var(--fg-muted)]">( Who I am )</span>
          </FadeUp>
          <div>
            <ScrollWords
              text={text}
              className="font-display text-2xl leading-[1.25] tracking-[-0.02em] sm:text-3xl lg:text-[2.6rem]"
            />
            <FadeUp delay={0.1} className="mt-10">
              <a href="#about" data-magnetic="0.3" className="btn-dark group">
                More about me
                <FiArrowRight className="transition-transform duration-500 group-hover:translate-x-1" />
              </a>
            </FadeUp>
          </div>
        </div>
      </div>
    </section>
  );
}
