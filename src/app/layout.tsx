import type { Metadata } from 'next'
import { ThemeProvider } from 'next-themes'
import { Toaster } from 'react-hot-toast'
import { Inter_Tight, Inter, JetBrains_Mono } from 'next/font/google'
import './globals.css'

// Self-hosted at build time, so they load under the site's CSP (font-src 'self')
const display = Inter_Tight({ subsets: ['latin'], weight: ['400', '500', '600', '700'], variable: '--font-display', display: 'swap' })
const body    = Inter({ subsets: ['latin'], variable: '--font-body', display: 'swap' })
const mono    = JetBrains_Mono({ subsets: ['latin'], weight: ['400', '500'], variable: '--font-mono', display: 'swap' })

const ownerName  = process.env.NEXT_PUBLIC_OWNER_NAME  || 'Dinesh'
const ownerTitle = process.env.NEXT_PUBLIC_OWNER_TITLE || 'Full Stack Developer'
const siteUrl    = process.env.NEXT_PUBLIC_SITE_URL    || 'https://dinesh2000.netlify.app'

export const metadata: Metadata = {
  title:       `${ownerName} | ${ownerTitle}`,
  description: `Portfolio of ${ownerName} — ${ownerTitle}. Building modern web experiences.`,
  metadataBase: new URL(siteUrl),
  openGraph: {
    title:       `${ownerName} | ${ownerTitle}`,
    description: `Portfolio of ${ownerName} — ${ownerTitle}`,
    url:         siteUrl,
    siteName:    `${ownerName}'s Portfolio`,
    type:        'website',
  },
  twitter: {
    card:        'summary_large_image',
    title:       `${ownerName} | ${ownerTitle}`,
    description: `Portfolio of ${ownerName} — ${ownerTitle}`,
  },
  icons: {
    icon: '/favicon.ico',
  },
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
