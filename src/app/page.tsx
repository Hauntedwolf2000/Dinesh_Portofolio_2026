import { getPublicPortfolioData } from '@/lib/dataStore'
import { site, siteUrl, pageTitle } from '@/lib/site'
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

// Rendered per request from the GitHub data store, so admin edits show up
// immediately and the build does not need GitHub credentials.
export const dynamic = "force-dynamic"

export default async function HomePage() {
  const data = await getPublicPortfolioData()
  const url = siteUrl()

  // Structured data: tells Google who this page is about, so it can show
  // the site for searches on your name and link your profiles
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Person',
        '@id': `${url}/#person`,
        name: site.fullName,
        alternateName: [site.name, 'Dinesh Kumar'],
        jobTitle: site.jobTitle,
        description: site.description,
        url,
        image: data.about.profileImage ? new URL(data.about.profileImage, url).toString() : undefined,
        address: { '@type': 'PostalAddress', addressLocality: 'Bangalore', addressCountry: 'IN' },
        sameAs: [site.github, site.linkedin].filter(Boolean),
        knowsAbout: data.skills.slice(0, 20).map((s) => s.name),
      },
      {
        '@type': 'WebSite',
        '@id': `${url}/#website`,
        url,
        name: `${site.fullName} Portfolio`,
        inLanguage: 'en',
        publisher: { '@id': `${url}/#person` },
      },
      {
        '@type': 'ProfilePage',
        '@id': `${url}/#profile`,
        url,
        name: pageTitle,
        mainEntity: { '@id': `${url}/#person` },
        hasPart: data.projects.slice(0, 20).map((p) => ({
          '@type': 'CreativeWork',
          name: p.title,
          description: p.description,
          url: p.liveUrl || p.githubUrl || undefined,
          author: { '@id': `${url}/#person` },
        })),
      },
    ],
  }

  return (
    <>
      <script
        type="application/ld+json"
        // JSON.stringify output with "<" escaped cannot break out of the script tag
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />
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
