import type { Metadata } from 'next'
import { toolCount } from '@/lib/tools'

export const metadata: Metadata = {
  title: 'Text Tools — Word Counter, Case Converter, Lorem Ipsum & More',
  description: 'Free online text tools: word counter, character counter, text case converter, lorem ipsum generator, markdown editor, reverse text, remove duplicates, sort lines, find & replace, and more.',
  alternates: { canonical: 'https://convertdox.com/tools/text' },
  openGraph: {
    type: 'website',
    title: 'Text Tools | ConvertDox',
    description: `Free online text tools — ${toolCount('text')} tools for writers, developers, and creators.`,
    url: 'https://convertdox.com/tools/text',
  },
}

export default function TextToolsLayout({ children }: { children: React.ReactNode }) {
  return children
}
