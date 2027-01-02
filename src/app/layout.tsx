import type { Metadata } from 'next'
import { Plus_Jakarta_Sans, Space_Grotesk } from 'next/font/google'
import Script from 'next/script'
import { Analytics } from '@vercel/analytics/next'
import './globals.css'
import SiteFooter from '@/components/SiteFooter'
import { TOOL_COUNT_LABEL } from '@/lib/tools'
import { SITE_FILE_HANDLING } from '@/lib/file-handling'

// Self-hosted by next/font: the files are downloaded at build time and served from our own domain,
// so visitors' browsers never contact Google. Use them through the CSS variables, e.g.
// fontFamily: "var(--font-grotesk),system-ui,sans-serif".
const jakarta = Plus_Jakarta_Sans({ subsets: ['latin'], variable: '--font-jakarta', display: 'swap' })
const grotesk = Space_Grotesk({ subsets: ['latin'], variable: '--font-grotesk', display: 'swap' })

const previewImage = 'https://convertdox.com/og-image-v2.png'
const previewAlt = `ConvertDox — ${TOOL_COUNT_LABEL} free file tools. PDF, images, documents, AI and calculators. No ads, no cookies, no sign-up.`

export const metadata: Metadata = {
  metadataBase: new URL('https://convertdox.com'),
  title: {
    default: `ConvertDox — ${TOOL_COUNT_LABEL} Free Online Tools, No Signup Required`,
    template: '%s | ConvertDox',
  },
  description: `${TOOL_COUNT_LABEL} free online tools for PDF conversion, image processing, AI writing, calculators, and developer utilities. No signup, no installation. ${SITE_FILE_HANDLING}`,
  keywords: ['free online tools', 'pdf converter', 'image converter', 'ai tools', 'free calculators', 'developer tools', 'online utilities', 'convertdox'],
  authors: [{ name: 'ConvertDox' }],
  creator: 'ConvertDox',
  publisher: 'ConvertDox',
  formatDetection: { email: false, address: false, telephone: false },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/favicon-32.png', type: 'image/png', sizes: '32x32' },
      { url: '/favicon-16.png', type: 'image/png', sizes: '16x16' },
    ],
    apple: '/apple-icon.png',
    shortcut: '/favicon.ico',
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: 'https://convertdox.com',
    siteName: 'ConvertDox',
    title: `ConvertDox — ${TOOL_COUNT_LABEL} Free Online Tools`,
    description: 'Every online tool you need in one place. Free, fast, and private.',
  },
  twitter: {
    card: 'summary_large_image',
    creator: '@convertdox',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  alternates: { canonical: 'https://convertdox.com' },
  verification: { google: 'mLMYPJpfYqdB5u1Dsc7GFINCVxFR8sTxS2yhzaytrTQ' },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${jakarta.variable} ${grotesk.variable}`}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        {/* Route metadata replaces nested openGraph and twitter objects. Keep the shared image on every route. */}
        <meta property="og:image" content={previewImage} />
        <meta property="og:image:type" content="image/png" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content={previewAlt} />
        <meta name="twitter:image" content={previewImage} />
        <meta name="twitter:image:alt" content={previewAlt} />
      </head>
      <body style={{ margin: 0, padding: 0, fontFamily: "var(--font-jakarta), system-ui, sans-serif" }}>
        {children}
        <SiteFooter />

        {/* Organization schema — helps Google display site name + logo in search */}
        <Script
          id="organization-schema"
          type="application/ld+json"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'Organization',
              name: 'ConvertDox',
              alternateName: 'ConvertDox - Free Online Tools',
              url: 'https://convertdox.com',
              logo: 'https://convertdox.com/logo.png',
              description: `${TOOL_COUNT_LABEL} free online tools for PDF conversion, image processing, AI writing, calculators, and more. No signup, no installation. ${SITE_FILE_HANDLING}`,
              foundingDate: '2026',
              areaServed: 'Worldwide',
              knowsAbout: ['PDF tools', 'Image conversion', 'AI writing tools', 'Document generators', 'Online calculators', 'Developer tools'],
              contactPoint: {
                '@type': 'ContactPoint',
                contactType: 'Customer Support',
                email: 'support@convertdox.com',
                availableLanguage: ['English'],
                url: 'https://convertdox.com/contact',
              },
            }),
          }}
        />

        {/* WebSite schema — enables Google Sitelinks Search Box */}
        <Script
          id="website-schema"
          type="application/ld+json"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'WebSite',
              name: 'ConvertDox',
              url: 'https://convertdox.com',
              potentialAction: {
                '@type': 'SearchAction',
                target: {
                  '@type': 'EntryPoint',
                  urlTemplate: 'https://convertdox.com/?q={search_term_string}',
                },
                'query-input': 'required name=search_term_string',
              },
            }),
          }}
        />

        {/* Vercel Web Analytics: cookieless page-view counts, no personal profile. Needs Web Analytics
            enabled for the project in the Vercel dashboard. */}
        <Analytics />
      </body>
    </html>
  )
}
