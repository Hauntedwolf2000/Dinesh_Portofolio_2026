'use client'
import { useRef } from 'react'
import { motion, useScroll, useSpring, useTransform } from 'framer-motion'
import { useInView } from 'react-intersection-observer'
import { FiBriefcase, FiCalendar, FiMapPin, } from 'react-icons/fi'
import type { Experience as Exp } from '@/types'
import SectionHeading from '@/components/fx/SectionHeading'

interface Props { experience: Exp[] }

export default function Experience({ experience }: Props) {
  const [ref] = useInView({ triggerOnce: false, threshold: 0.1 })
  // Timeline draws itself as you scroll through it
  const timelineRef = useRef<HTMLDivElement>(null)
  const scrollYProgress = useScroll({ target: timelineRef, offset: ['start 0.75', 'end 0.6'] }).scrollYProgress
  const draw = useSpring(scrollYProgress, { stiffness: 120, damping: 30 })
  const headTop = useTransform(draw, (v) => `${Math.min(1, Math.max(0, v)) * 100}%`)

  const fmt = (d: string) =>
    new Date(d + '-01').toLocaleDateString('en-US', { month: 'short', year: 'numeric' })

  return (
    <section id="experience" className="section-padding relative overflow-hidden" ref={ref}>
      <div className="absolute inset-0 -z-10">
        <div className="absolute bottom-1/4 left-0 w-72 h-72 rounded-full bg-violet-600/10 blur-3xl" />
      </div>

      <div className="container-max">
        <SectionHeading variant="type" label="Experience" title="Work" accent="History" subtitle="My professional journey and key contributions" index="03" />

        {experience.length === 0 && (
          <p className="text-center text-gray-400 py-12">No experience added yet.</p>
        )}

        <div ref={timelineRef} className="relative max-w-3xl mx-auto">
          {/* Timeline line: faint track + scroll-drawn fill with a glowing head */}
          {experience.length > 0 && (
            <div className="absolute left-8 top-8 bottom-8 w-0.5 hidden sm:block bg-[var(--border)]">
              <motion.div
                style={{ scaleY: draw }}
                className="absolute inset-0 origin-top bg-gradient-to-b from-[var(--accent)] to-[var(--brand-end)]"
              />
              <motion.div
                style={{ top: headTop }}
                className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 h-3 w-3 rounded-full bg-[var(--brand-end)] shadow-[0_0_18px_4px_var(--accent-glow)]"
              />
            </div>
          )}

          <div className="space-y-8">
            {experience.map((exp, i) => (
              <motion.div
                key={exp.id}
                initial={{ opacity: 0, x: -80, rotateY: -40 }}
                whileInView={{ opacity: 1, x: 0, rotateY: 0 }}
                viewport={{ once: false, margin: "0px 0px -15% 0px" }}
                transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
                style={{ transformOrigin: "0% 50%", transformPerspective: 1200 }}
                className="relative sm:pl-20"
              >
                {/* Timeline dot */}
                <motion.div
                  initial={{ scale: 0 }}
                  whileInView={{ scale: [0, 1.6, 1] }}
                  viewport={{ once: false, margin: "0px 0px -15% 0px" }}
                  transition={{ duration: 0.7, delay: 0.3 }}
                  className="hidden sm:flex absolute left-5 top-6 w-6 h-6 rounded-full border-2 border-[var(--accent)] bg-[var(--bg-card)] items-center justify-center z-10"
                >
                  <div className="w-2 h-2 rounded-full bg-gradient-to-br from-violet-500 to-pink-500" />
                </motion.div>

                <div className="card group relative overflow-hidden">
                  {/* Shimmer on hover */}
                  <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500"
                    style={{
                      background: 'linear-gradient(135deg, rgba(124,58,237,0.05) 0%, rgba(236,72,153,0.05) 100%)',
                    }}
                  />

                  {/* Current badge */}
                  {exp.current && (
                    <div className="absolute top-4 right-4">
                      <span className="flex items-center gap-1 text-xs font-semibold text-emerald-400 bg-emerald-400/10 px-3 py-1 rounded-full border border-emerald-400/30">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                        Current
                      </span>
                    </div>
                  )}

                  <div className="flex items-start gap-4 mb-4">
                    {/* Company logo / badge */}
                    <div className="w-12 h-12 rounded-xl overflow-hidden flex-shrink-0 shadow-glow-sm">
                      {exp.logo ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={exp.logo}
                          alt={exp.company}
                          className="w-full h-full object-contain bg-white p-1"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-violet-600 to-pink-500 flex items-center justify-center">
                          <FiBriefcase className="text-white" size={20} />
                        </div>
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <h3 className={`font-display font-bold text-lg dark:text-white sm:pr-20 ${exp.current ? 'mt-7 sm:mt-0' : ''}`}>
                        {exp.role}
                      </h3>
                      <div className="font-semibold text-violet-500 dark:text-violet-400">
                        {exp.company}
                      </div>
                      <div className="flex flex-wrap gap-3 mt-1 text-sm text-gray-500 dark:text-gray-400">
                        <span className="flex items-center gap-1">
                          <FiCalendar size={12} />
                          {fmt(exp.startDate)} — {exp.current ? 'Present' : exp.endDate ? fmt(exp.endDate) : ''}
                        </span>
                        {exp.location && (
                          <span className="flex items-center gap-1">
                            <FiMapPin size={12} />
                            {exp.location}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <p className="text-gray-600 dark:text-gray-300 text-sm mb-4 leading-relaxed">
                    {exp.description}
                  </p>

                  {exp.achievements.length > 0 && (
                    <div className="space-y-2">
                      {exp.achievements.map((ach, j) => (
                        <motion.div
                          key={j}
                          initial={{ clipPath: "inset(0 100% 0 0)" }}
                          whileInView={{ clipPath: "inset(0 0% 0 0)" }}
                          viewport={{ once: false }}
                          transition={{ duration: 0.9, ease: "linear", delay: 0.6 + j * 0.25 }}
                          className="flex items-start gap-2 text-sm text-gray-600 dark:text-gray-300"
                        >
                          <svg viewBox="0 0 24 24" className="mt-0.5 h-[14px] w-[14px] flex-shrink-0 text-emerald-500" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                            <motion.circle cx="12" cy="12" r="10" initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} viewport={{ once: false }} transition={{ duration: 0.5, delay: 0.5 + j * 0.25 }} />
                            <motion.path d="M7.5 12.5l3 3 6-6.5" initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} viewport={{ once: false }} transition={{ duration: 0.3, delay: 0.95 + j * 0.25 }} />
                          </svg>
                          {ach}
                        </motion.div>
                      ))}
                    </div>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
