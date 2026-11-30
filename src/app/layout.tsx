import type { Metadata, Viewport } from 'next'
import { ThemeProvider } from 'next-themes'
import { Toaster } from 'react-hot-toast'
import { Inter_Tight, Inter, JetBrains_Mono } from 'next/font/google'
import { site, siteUrl, pageTitle } from '@/lib/site'
import './globals.css'

// Self-hosted at build time, so they load under the site's CSP (font-src 'self')
const display = Inter_Tight({ subsets: ['latin'], weight: ['400', '500', '600', '700'], variable: '--font-display', display: 'swap' })
const body    = Inter({ subsets: ['latin'], variable: '--font-body', display: 'swap' })
const mono    = JetBrains_Mono({ subsets: ['latin'], weight: ['400', '500'], variable: '--font-mono', display: 'swap' })

// Built per request so the canonical URL follows the SITE_URL variable
export async function generateMetadata(): Promise<Metadata> {
  const url = siteUrl()
  return {
    metadataBase: new URL(url),
    title: { default: pageTitle, template: `%s | ${site.fullName}` },
    description: site.description,
    keywords: site.keywords,
    authors: [{ name: site.fullName, url }],
    creator: site.fullName,
    applicationName: `${site.fullName} Portfolio`,
    alternates: { canonical: '/' },
    robots: {
      index: true,
      follow: true,
      googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 },
    },
    openGraph: {
      type: 'profile',
      url,
      siteName: `${site.fullName} Portfolio`,
      title: pageTitle,
      description: site.description,
      locale: 'en_IN',
      images: [{ url: '/og.png', width: 1200, height: 630, alt: pageTitle }],
    },
    twitter: {
      card: 'summary_large_image',
      title: pageTitle,
      description: site.description,
      images: ['/og.png'],
    },
    // Paste the code Google Search Console gives you into GOOGLE_SITE_VERIFICATION
    verification: process.env.GOOGLE_SITE_VERIFICATION
      ? { google: process.env.GOOGLE_SITE_VERIFICATION }
      : undefined,
    category: 'technology',
  }
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: dark)', color: '#0b0b0f' },
    { media: '(prefers-color-scheme: light)', color: '#f4f2ee' },
  ],
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${display.variable} ${body.variable} ${mono.variable}`}>
      <body className="font-body">
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem>
          {children}
          <Toaster
            position="bottom-right"
            toastOptions={{
              style: {
                background: '#111114',
                color:      '#f4f2ee',
                border:     '1px solid rgba(255,255,255,0.08)',
                borderRadius: '999px',
              },
            }}
          />
        </ThemeProvider>
      </body>
    </html>
  )
}
