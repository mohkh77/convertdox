import type { Metadata } from 'next'
export const metadata: Metadata = {
  title: 'Background Remover — Remove Image Background Free',
  description: 'Remove the background from a photo in your browser and download a transparent PNG. The photo is not uploaded. Free, no signup required.',
  alternates: { canonical: 'https://convertdox.com/bg-remove' },
  openGraph: {
    title: 'Background Remover — Remove Image Background Free',
    description: 'Remove image backgrounds automatically online. Free.',
    url: 'https://convertdox.com/bg-remove',
    siteName: 'ConvertDox',
    type: 'website',
  },
}
export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
