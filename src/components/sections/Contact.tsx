"use client";
import { useState } from "react";
import { motion } from "framer-motion";
import { useInView } from "react-intersection-observer";
import {
  FiMail,
  FiSend,
  FiGithub,
  FiLinkedin,
  FiTwitter,
  FiMessageCircle,
} from "react-icons/fi";
import { trackEvent } from "@/components/ui/Analytics";
import toast from "react-hot-toast";
import { RotatingBadge } from "@/components/fx/SectionFx";
import SectionHeading from '@/components/fx/SectionHeading'

const siteEmail = process.env.NEXT_PUBLIC_OWNER_EMAIL || "";
const github = process.env.NEXT_PUBLIC_GITHUB_URL || "#";
const linkedin = process.env.NEXT_PUBLIC_LINKEDIN_URL || "#";
const twitter = process.env.NEXT_PUBLIC_TWITTER_URL || "#";

interface Props {
  whatsapp?: string;
}

export default function Contact({ whatsapp }: Props) {
  const [ref, inView] = useInView({ triggerOnce: false, threshold: 0.15 });
  const [form, setForm] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
    website: "", // honeypot, hidden from people
  });
  const [loading, setLoading] = useState(false);

  // Normalise WhatsApp — strip everything except digits and leading +
  const waNumber = (whatsapp || "").trim();
  const waDigits = waNumber.replace(/[^0-9]/g, "");
  const waLink = waDigits ? `https://wa.me/${waDigits}` : "";
  const hasWA = Boolean(waDigits);

  const socials = [
    { href: github, Icon: FiGithub, label: "GitHub" },
    { href: linkedin, Icon: FiLinkedin, label: "LinkedIn" },
    ...(hasWA
      ? [{ href: waLink, Icon: FiMessageCircle, label: "WhatsApp" }]
      : []),
  ];

  const handleSubmit = async () => {
    if (!form.name || !form.email || !form.message) {
      toast.error("Please fill in all required fields");
      return;
    }
    setLoading(true);
    trackEvent("contact_click", { subject: form.subject });
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error();
      toast.success("Message sent! I'll get back to you soon 🚀");
      setForm({ name: "", email: "", subject: "", message: "", website: "" });
    } catch {
      toast.error(
        "Failed to send message. Please try again or reach out directly.",
      );
    } finally {
      setLoading(false);
    }
  };

  const inputCls = `w-full px-4 py-3 rounded-xl text-sm
    bg-[var(--bg)] border border-[var(--border)]
    text-[var(--fg)] placeholder:text-[var(--fg-muted)] placeholder:opacity-70
    focus:outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent-soft)]
    transition-all duration-200`;

  return (
    <section
      id="contact"
      className="section-padding relative overflow-hidden"
      ref={ref}
    >
      <div className="absolute inset-0 -z-10">
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-96 h-96 rounded-full bg-violet-600/15 blur-3xl" />
      </div>

      <div className="container-max relative">
        <RotatingBadge text="Available for work" className="absolute right-4 top-0 hidden md:block" />
        <SectionHeading variant="wave" label="Contact" title="Let's" accent="Work Together" subtitle="Have a project in mind? Drop me a message and let's create something amazing." index="08" />

        <div className="grid lg:grid-cols-5 gap-8 lg:gap-12 max-w-5xl mx-auto">
          {/* ── Info column ─────────────────────────────────── */}
          <motion.div
            initial={{ clipPath: "inset(0 0 100% 0 round 24px)", y: 40 }}
            animate={inView ? { clipPath: "inset(0 0 0% 0 round 24px)", y: 0 } : { clipPath: "inset(0 0 100% 0 round 24px)", y: 40 }}
            transition={{ duration: 1.3, ease: [0.76, 0, 0.24, 1], delay: 0.1 }}
            className="lg:col-span-2 space-y-4"
          >
            <div>
              <h3 className="font-display font-bold text-xl dark:text-white mb-2">
                Get in Touch
              </h3>
              <p className="text-gray-500 dark:text-gray-400 text-sm leading-relaxed">
                I&apos;m always open to discussing new projects, LMS solutions,
                AI tools, or any exciting opportunity.
              </p>
            </div>

            {/* Email */}
            {siteEmail && (
              <a
                href={`mailto:${siteEmail}`}
                className="flex items-center gap-3 p-4 rounded-xl glass hover:bg-violet-500/10 transition-all group"
              >
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-600 to-pink-500 flex items-center justify-center flex-shrink-0">
                  <FiMail className="text-white" size={18} />
                </div>
                <div className="min-w-0">
                  <div className="text-xs text-gray-400 mb-0.5">Email</div>
                  <div className="font-medium text-sm dark:text-white group-hover:text-violet-400 transition-colors truncate">
                    {siteEmail}
                  </div>
                </div>
              </a>
            )}

            {/* WhatsApp — shows only when number is set */}
            {hasWA && (
              <motion.a
                href={waLink}
                target="_blank"
                rel="noopener noreferrer"
                whileHover={{ scale: 1.02, x: 4 }}
                className="flex items-center gap-3 p-4 rounded-xl glass hover:bg-emerald-500/10 transition-all group border border-emerald-400/20"
              >
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-green-600 flex items-center justify-center flex-shrink-0 shadow-lg">
                  <FiMessageCircle className="text-white" size={18} />
                </div>
                <div className="min-w-0">
                  <div className="text-xs text-gray-400 mb-0.5">WhatsApp</div>
                  <div className="font-medium text-sm dark:text-white group-hover:text-emerald-400 transition-colors">
                    {waNumber}
                  </div>
                  <div className="text-[10px] text-emerald-500 font-medium">
                    Click to open chat →
                  </div>
                </div>
              </motion.a>
            )}

            {/* Social icons */}
            <div>
              <div className="text-xs text-gray-400 mb-3 font-medium">
                Find me on
              </div>
              <div className="flex flex-wrap gap-3">
                {socials.map(({ href, Icon, label }) => (
                  <a
                    key={label}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    className="p-3 rounded-xl glass hover:bg-violet-500/20 hover:shadow-glow-sm
                      text-gray-500 dark:text-gray-400 hover:text-violet-400 transition-all hover:-translate-y-1"
                  >
                    <Icon size={18} />
                  </a>
                ))}
              </div>
            </div>

            {/* Availability indicator */}
            <div className="p-4 rounded-xl glass border border-emerald-400/20">
              <div className="flex items-center gap-2 mb-1">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-sm font-semibold text-emerald-400">
                  Available for work
                </span>
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Open to freelance, consulting and full-time opportunities.
              </p>
            </div>
          </motion.div>

          {/* ── Form ────────────────────────────────────────── */}
          <motion.div
            initial={{ scaleX: 0, scaleY: 0.01, opacity: 0 }}
            animate={inView ? { scaleX: [0, 1, 1], scaleY: [0.01, 0.01, 1], opacity: 1 } : { scaleX: 0, scaleY: 0.01, opacity: 0 }}
            transition={{ duration: 1.2, times: [0, 0.45, 1], ease: [0.76, 0, 0.24, 1], delay: 0.2 }}
            className={`relative lg:col-span-3 card space-y-4 field-stagger ${inView ? "is-in" : ""}`}
          >
            {/* Honeypot: invisible to people, bots fill it in and get ignored */}
            <input
              type="text"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              value={form.website}
              onChange={(e) => setForm((f) => ({ ...f, website: e.target.value }))}
              className="absolute -left-[9999px] h-0 w-0 opacity-0"
            />
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-medium text-[var(--fg-muted)] mb-1.5 block">
                  Your Name *
                </label>
                <input
                  value={form.name}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, name: e.target.value }))
                  }
                  placeholder="John Doe"
                  className={inputCls}
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[var(--fg-muted)] mb-1.5 block">
                  Your Email *
                </label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, email: e.target.value }))
                  }
                  placeholder="john@example.com"
                  className={inputCls}
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-medium text-[var(--fg-muted)] mb-1.5 block">
                Subject
              </label>
              <input
                value={form.subject}
                onChange={(e) =>
                  setForm((f) => ({ ...f, subject: e.target.value }))
                }
                placeholder="LMS Project / AI Automation / etc."
                className={inputCls}
              />
            </div>

            <div>
              <label className="text-xs font-medium text-[var(--fg-muted)] mb-1.5 block">
                Message *
              </label>
              <textarea
                rows={5}
                value={form.message}
                onChange={(e) =>
                  setForm((f) => ({ ...f, message: e.target.value }))
                }
                placeholder="Tell me about your project…"
                className={inputCls + " resize-none"}
              />
            </div>

            <motion.button
              onClick={handleSubmit}
              disabled={loading}
              whileHover={{ scale: 1.02, y: -1 }}
              whileTap={{ scale: 0.98 }}
              className="btn-primary w-full flex items-center justify-center gap-2 text-base py-4"
            >
              {loading ? (
                <span className="animate-spin w-5 h-5 border-2 border-white/30 border-t-white rounded-full" />
              ) : (
                <>
                  <FiSend size={18} /> Send Message
                </>
              )}
            </motion.button>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
