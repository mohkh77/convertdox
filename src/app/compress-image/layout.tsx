import type { Metadata } from 'next'
export const metadata: Metadata = {
  title: 'Compress Image Online — Reduce JPG, PNG & WebP File Size',
  description: 'Make JPG, PNG and WebP images smaller by choosing a quality from 10% to 100%. Up to 20 MB, saved as JPG. Free, no sign-up, no watermark. Files deleted within 1 hour.',
  alternates: { canonical: 'https://convertdox.com/compress-image' },
  openGraph: {
    title: 'Compress Image — Reduce Image File Size Free',
    description: 'Choose a quality from 10% to 100% and download a smaller JPG. Free.',
    url: 'https://convertdox.com/compress-image',
    siteName: 'ConvertDox',
    type: 'website',
  },
}
export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
