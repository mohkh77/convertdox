import type { Metadata } from 'next'
export const metadata: Metadata = {
  title: 'Legal — Privacy Policy & Terms of Use',
  description: 'The ConvertDox privacy policy, terms of service, cookie policy, file security and auto-delete policy, DMCA policy and acceptable use policy.',
  keywords: 'privacy policy, terms of service, cookie policy, convertdox legal',
  openGraph: {
    title: 'Legal | ConvertDox',
    description: 'Privacy policy, terms of use and cookie policy for ConvertDox.',
    url: 'https://convertdox.com/legal',
    siteName: 'ConvertDox',
    type: 'website',
  },
  twitter: { card: 'summary_large_image', title: 'Legal | ConvertDox', description: 'Privacy policy, terms of use and cookie policy.' },
  alternates: { canonical: 'https://convertdox.com/legal' },
}
export default function LegalLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
