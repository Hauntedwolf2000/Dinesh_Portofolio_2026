/**
 * Site identity used for SEO: page titles, descriptions, social cards,
 * structured data (JSON-LD), sitemap and robots.txt.
 */
export const site = {
  name: process.env.NEXT_PUBLIC_OWNER_NAME || "Dinesh",
  fullName: process.env.NEXT_PUBLIC_OWNER_FULL_NAME || "Dinesh Kumar S M",
  jobTitle: process.env.NEXT_PUBLIC_OWNER_TITLE || "E-Learning & Full Stack Developer",
  location: "Bangalore, India",
  description:
    "Dinesh Kumar S M is an E-Learning and Full Stack Developer in Bangalore, India, building SCORM and xAPI packages, LMS integrations, interactive learning games and AI automation tools.",
  keywords: [
    "Dinesh Kumar S M",
    "Dinesh Kumar",
    "Dinesh portfolio",
    "E-Learning developer",
    "Full stack developer Bangalore",
    "SCORM developer",
    "xAPI developer",
    "LMS integration",
    "Articulate Storyline developer",
    "Interactive learning games",
    "React developer India",
    "Next.js developer",
  ],
  github: process.env.NEXT_PUBLIC_GITHUB_URL || "https://github.com/Hauntedwolf2000",
  linkedin: process.env.NEXT_PUBLIC_LINKEDIN_URL || "",
};

/**
 * The public address of the site, e.g. https://yourname.com. Read at request
 * time (SITE_URL is a Worker variable), so changing the domain needs no rebuild.
 */
export function siteUrl(): string {
  const raw = process.env.SITE_URL || process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  return raw.replace(/\/+$/, "");
}

export const pageTitle = `${site.fullName} | ${site.jobTitle}`;
