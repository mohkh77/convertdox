import type { Metadata } from 'next'
export const metadata: Metadata = {
  title: 'Speech to Text — Free Online Tool',
  description: 'Transcribe your voice to text in real time with your browser\'s speech recognition. Multiple languages. Your browser may send the audio to its maker (Google in Chrome). Free, no signup.',
  alternates: { canonical: 'https://convertdox.com/speech-to-text' },
  openGraph: {
    title: 'Speech to Text — Free Online Tool | ConvertDox',
    description: 'Voice transcription with your browser\'s speech recognition — multiple languages.',
    url: 'https://convertdox.com/speech-to-text',
    siteName: 'ConvertDox',
    type: 'website',
  },
}
export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
