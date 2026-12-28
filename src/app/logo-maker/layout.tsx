import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Free Logo Maker - Create Simple Text Logos',
  description: 'Design a simple text or initials logo. Choose colors, shape, and font. Download as PNG. Free, no signup needed.',
  alternates: { canonical: 'https://convertdox.com/logo-maker' },
  robots: { index: true, follow: true },
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
