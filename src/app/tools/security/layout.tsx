import type { Metadata } from 'next'
import { toolCount } from '@/lib/tools'

export const metadata: Metadata = {
  title: 'Security Tools — Password Generator, PIN Generator & More',
  description: 'Free online security tools: cryptographically secure password generator, password strength checker, PIN generator, and username generator.',
  alternates: { canonical: 'https://convertdox.com/tools/security' },
  openGraph: {
    type: 'website',
    title: 'Security Tools | ConvertDox',
    description: `Free online security tools — ${toolCount('security')} tools to keep your accounts safe.`,
    url: 'https://convertdox.com/tools/security',
  },
}

export default function SecurityToolsLayout({ children }: { children: React.ReactNode }) {
  return children
}
