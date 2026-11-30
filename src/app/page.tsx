import { getPortfolioData } from '@/lib/dataStore'
import Navbar       from '@/components/layout/Navbar'
import Footer       from '@/components/layout/Footer'
import Hero         from '@/components/sections/Hero'
import Statement    from '@/components/sections/Statement'
import About        from '@/components/sections/About'
import Skills       from '@/components/sections/Skills'
import Experience   from '@/components/sections/Experience'
import Projects     from '@/components/sections/Projects'
import Certifications from '@/components/sections/Certifications'
import Achievements from '@/components/sections/Achievements'
import Testimonials from '@/components/sections/Testimonials'
import Resume       from '@/components/sections/Resume'
import Contact      from '@/components/sections/Contact'
import Analytics    from '@/components/ui/Analytics'
import SmoothScroll from '@/components/fx/SmoothScroll'
import Cursor       from '@/components/fx/Cursor'
import Preloader    from '@/components/fx/Preloader'
import MotionFx     from '@/components/fx/MotionFx'
import Marquee      from '@/components/fx/Marquee'
import BackgroundField from '@/components/fx/BackgroundField'
import { SpotlightText, ScrollFillText } from '@/components/fx/SectionFx'

const bandText = 'font-display text-[11vw] sm:text-[7.5vw] leading-none tracking-[-0.04em]'

export const revalidate = 60 // ISR: refresh every 60s

export default async function HomePage() {
  const data = await getPortfolioData()

  return (
    <>
      <SmoothScroll />
      <Preloader />
      <Cursor />
      <BackgroundField />
      <MotionFx />
      <Analytics />
      <Navbar />
      <main className="relative overflow-x-clip">
        <Hero about={data.about} />
        {data.about.bioH && <Statement text={data.about.bioH} />}
        <section aria-hidden className="border-y border-[var(--border)] py-6 sm:py-8">
          <Marquee
            items={['LMS Integrations', 'SCORM & xAPI', 'AI Automation', 'Full-Stack Web', 'E-Learning Platforms']}
            itemClassName={bandText}
          />
        </section>
        <About about={data.about} />
        <Skills skills={data.skills} />
        <Experience experience={data.experience} />
        <section aria-hidden>
          <SpotlightText text="Selected work — built to ship" />
        </section>
        <Projects projects={data.projects} />
        <Certifications certifications={data.certifications} />
        <Achievements achievements={data.achievements} />
        <Testimonials testimonials={data.testimonials} />
        <Resume resumeUrl={data.resumeUrl} />
        <section aria-hidden>
          <ScrollFillText text="Got an idea? Let's build something together." />
        </section>
        <Contact whatsapp={data.about.whatsapp} />
      </main>
      <Footer />
    </>
  )
}
