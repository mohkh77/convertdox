import type { Metadata } from 'next'
export const metadata: Metadata = {
  title: 'Text to Speech — Free Online Tool',
  description: 'Convert text to spoken audio with your browser\'s voices. Voice, rate, pitch and volume controls. Online voices may send your text to the browser\'s maker. No download or signup needed.',
  alternates: { canonical: 'https://convertdox.com/text-to-speech' },
  openGraph: {
    title: 'Text to Speech — Free Online Tool | ConvertDox',
    description: 'Hear any text spoken aloud with your browser\'s voices — free.',
    url: 'https://convertdox.com/text-to-speech',
    siteName: 'ConvertDox',
    type: 'website',
  },
}
export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
