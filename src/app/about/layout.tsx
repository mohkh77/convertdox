import type { Metadata } from 'next'
import { TOOL_COUNT_LABEL } from '@/lib/tools'
export const metadata: Metadata = {
  title: { absolute: 'About ConvertDox — Free Online Tools Platform' },
  description: `Learn about ConvertDox — the free online tools platform. ${TOOL_COUNT_LABEL} tools, no signup. Files you upload are deleted within 1 hour. PDF, calculators, text tools and more.`,
  keywords: 'about convertdox, free online tools, pdf tools, calculator tools',
  openGraph: {
    title: 'About ConvertDox | Free Online Tools',
    description: 'Learn about ConvertDox — free online tools for everyone. No signup. Uploaded files are deleted within 1 hour.',
    url: 'https://convertdox.com/about',
    siteName: 'ConvertDox',
    type: 'website',
  },
  twitter: { card: 'summary_large_image', title: 'About ConvertDox', description: 'Free online tools — PDF, Calculators, Text, QR Code and more.' },
  alternates: { canonical: 'https://convertdox.com/about' },
}
export default function AboutLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
