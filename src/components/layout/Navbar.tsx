'use client'
import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from 'next-themes'
import { FiSun, FiMoon, FiArrowUpRight } from 'react-icons/fi'

const NAV_LINKS = [
  { href: '#about',          label: 'About' },
  { href: '#skills',         label: 'Skills' },
  { href: '#experience',     label: 'Experience' },
  { href: '#projects',       label: 'Projects' },
  { href: '#certifications', label: 'Certifications' },
  { href: '#achievements',   label: 'Achievements' },
  { href: '#testimonials',   label: 'Testimonials' },
  { href: '#contact',        label: 'Contact' },
]

const EASE = [0.76, 0, 0.24, 1] as const

export default function Navbar() {
  const [hidden, setHidden] = useState(false)
  const [open, setOpen] = useState(false)
  const [mounted, setMounted] = useState(false)
  const { resolvedTheme, setTheme } = useTheme()

  useEffect(() => {
    setMounted(true)
    let last = window.scrollY
    const onScroll = () => {
      const y = window.scrollY
      setHidden(y > 200 && y > last)
      last = y
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Freeze page scroll while the menu is open
  useEffect(() => {
    if (open) window.__lenis?.stop()
    else window.__lenis?.start()
    document.documentElement.classList.toggle('menu-open', open)
  }, [open])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const dark = resolvedTheme === 'dark'

  return (
    <>
      <motion.header
        animate={{ y: hidden && !open ? -110 : 0 }}
        transition={{ duration: 0.6, ease: EASE }}
        className="site-header fixed inset-x-0 top-0 z-[60] px-4 pt-4 sm:px-8 sm:pt-6"
      >
        <div className="flex items-center justify-between">
          <a href="#" className="font-display text-xl font-semibold tracking-[-0.03em] sm:text-2xl" data-magnetic="0.2">
            DINESH<span className="text-[var(--accent)]">.</span>
          </a>

          <div className="flex items-center gap-2">
            {mounted && (
              <button
                onClick={() => setTheme(dark ? 'light' : 'dark')}
                className="nav-pill h-10 w-10 justify-center p-0"
                aria-label="Toggle theme"
                data-magnetic="0.4"
              >
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span
                    key={String(dark)}
                    initial={{ rotate: -90, opacity: 0 }}
                    animate={{ rotate: 0, opacity: 1 }}
                    exit={{ rotate: 90, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    {dark ? <FiSun size={16} /> : <FiMoon size={16} />}
                  </motion.span>
                </AnimatePresence>
              </button>
            )}
            <a href="#contact" className="nav-pill nav-pill--solid hidden sm:inline-flex" data-magnetic="0.25" onClick={() => setOpen(false)}>
              Let&apos;s talk <span className="h-1.5 w-1.5 rounded-full bg-current" />
            </a>
            <button
              onClick={() => setOpen((v) => !v)}
              className="nav-pill"
              aria-expanded={open}
              aria-label={open ? 'Close menu' : 'Open menu'}
              data-magnetic="0.25"
            >
              <span className="relative block h-4 overflow-hidden">
                <motion.span className="block" animate={{ y: open ? '-50%' : '0%' }} transition={{ duration: 0.5, ease: EASE }}>
                  <span className="block leading-4">Menu</span>
                  <span className="block leading-4">Close</span>
                </motion.span>
              </span>
              <span className="flex gap-[3px]">
                <motion.span className="h-1 w-1 rounded-full bg-current" animate={{ x: open ? 3.5 : 0 }} />
                <motion.span className="h-1 w-1 rounded-full bg-current" animate={{ x: open ? -3.5 : 0 }} />
              </span>
            </button>
          </div>
        </div>
      </motion.header>

      {/* Full-screen menu */}
      <AnimatePresence>
        {open && (
          <motion.div
            className="fixed inset-0 z-[55] flex flex-col justify-end bg-[var(--bg-inverse)] px-5 pb-8 pt-28 text-[var(--fg-inverse)] sm:px-10 sm:pb-12"
            initial={{ clipPath: 'inset(0 0 100% 0)' }}
            animate={{ clipPath: 'inset(0 0 0% 0)' }}
            exit={{ clipPath: 'inset(0 0 100% 0)' }}
            transition={{ duration: 0.8, ease: EASE }}
          >
            <nav className="grid gap-x-10 sm:grid-cols-2">
              {NAV_LINKS.map(({ href, label }, i) => (
                <div key={href} className="overflow-hidden border-b" style={{ borderColor: 'color-mix(in srgb, currentColor 12%, transparent)' }}>
                  <motion.a
                    href={href}
                    onClick={() => setOpen(false)}
                    className="group flex items-baseline justify-between py-2 font-display text-[9vw] leading-[1.05] tracking-[-0.04em] sm:py-3 sm:text-[4.4vw]"
                    initial={{ y: '110%' }}
                    animate={{ y: '0%' }}
                    exit={{ y: '110%' }}
                    transition={{ duration: 0.8, ease: EASE, delay: 0.15 + i * 0.04 }}
                  >
                    <span className="transition-transform duration-500 group-hover:translate-x-3">{label}</span>
                    <span className="text-xs tracking-[0.2em] opacity-40">0{i + 1}</span>
                  </motion.a>
                </div>
              ))}
            </nav>
            <motion.div
              className="mt-10 flex flex-wrap items-center justify-between gap-4 text-sm opacity-60"
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.6 }}
              exit={{ opacity: 0 }}
              transition={{ delay: 0.5 }}
            >
              <span>E-Learning Fullstack Developer</span>
              <a href="#contact" onClick={() => setOpen(false)} className="inline-flex items-center gap-1 underline-offset-4 hover:underline">
                Start a project <FiArrowUpRight />
              </a>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
