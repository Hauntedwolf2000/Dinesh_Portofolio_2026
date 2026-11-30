import { FiGithub, FiLinkedin, FiMail, FiArrowUp } from 'react-icons/fi'
import InteractiveWord from '@/components/fx/InteractiveWord'

const name     = process.env.NEXT_PUBLIC_OWNER_NAME   || 'Dinesh'
const github   = process.env.NEXT_PUBLIC_GITHUB_URL   || '#'
const linkedin = process.env.NEXT_PUBLIC_LINKEDIN_URL || '#'
const email    = process.env.NEXT_PUBLIC_OWNER_EMAIL  || ''

const socials = [
  { href: github,            icon: FiGithub,   label: 'GitHub' },
  { href: linkedin,          icon: FiLinkedin, label: 'LinkedIn' },
  { href: `mailto:${email}`, icon: FiMail,     label: 'Email' },
]

export default function Footer() {
  return (
    <footer className="relative overflow-hidden rounded-t-[32px] bg-[var(--bg-inverse)] text-[var(--fg-inverse)] px-5 pt-16 pb-6 sm:px-10">
      <div className="mx-auto max-w-[1400px]">
        <div className="flex flex-col gap-10 md:flex-row md:items-start md:justify-between">
          <div className="max-w-sm">
            <p className="text-xs uppercase tracking-[0.3em] opacity-50">( Say hello )</p>
            <p className="mt-4 font-display text-3xl leading-tight tracking-[-0.03em] sm:text-4xl">
              Building learning experiences, one line at a time.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {socials.map(({ href, icon: Icon, label }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={label}
                data-magnetic="0.45"
                className="flex h-12 w-12 items-center justify-center rounded-full border transition-colors duration-300 hover:bg-[var(--accent)] hover:text-white hover:border-[var(--accent)]"
                style={{ borderColor: 'color-mix(in srgb, currentColor 25%, transparent)' }}
              >
                <Icon size={18} />
              </a>
            ))}
            <a
              href="#"
              aria-label="Back to top"
              data-magnetic="0.45"
              className="ml-2 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--fg-inverse)] text-[var(--bg-inverse)] transition-colors duration-300 hover:bg-[var(--accent)] hover:text-white"
            >
              <FiArrowUp size={18} />
            </a>
          </div>
        </div>

        <InteractiveWord
          text={name.toUpperCase()}
          className="mt-16 select-none whitespace-nowrap text-center font-display font-semibold leading-[0.8] tracking-[-0.06em] text-[26vw]"
        />

        <div className="mt-8 flex flex-col items-center justify-between gap-3 text-xs opacity-60 sm:flex-row">
          <span>© {new Date().getFullYear()} {name}. All rights reserved.</span>
          <span>E-Learning Fullstack Developer</span>
          {/* nofollow: keeps search engines from following it; access is protected by the emailed login code */}
          <a href="/admin/login" rel="nofollow" className="underline-offset-4 hover:underline hover:opacity-100">Admin</a>
        </div>
      </div>
    </footer>
  )
}
