import type { Metadata } from 'next'
export const metadata: Metadata = {
  title: 'Split PDF - Visual Page Editor',
  description: 'Split a PDF into individual pages, groups of N pages, or custom ranges. Rotate pages and download a ZIP. Free, no signup.',
  alternates: { canonical: 'https://convertdox.com/split-pdf' },
  openGraph: {
    title: 'Split PDF — Split PDF Pages Online Free',
    description: 'Split a PDF into single pages, groups of N pages, or custom ranges. Free, no signup.',
    url: 'https://convertdox.com/split-pdf',
    siteName: 'ConvertDox',
    type: 'website',
  },
}
export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
