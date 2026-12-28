import type { Metadata } from 'next'
export const metadata: Metadata = {
  title: 'Instagram Square Photo Maker — Crop to 1080×1080 (1:1) Free',
  description: 'Turn any photo into a 1080×1080 square for Instagram. The image is center-cropped to 1:1 and saved as a high-quality JPG. Up to 20 MB, free, no sign-up.',
  alternates: { canonical: 'https://convertdox.com/instagram-square' },
  openGraph: {
    title: 'Instagram Square Photo Maker — Resize to 1:1 Free',
    description: 'Center-crop any photo to a 1080×1080 Instagram square. Free.',
    url: 'https://convertdox.com/instagram-square',
    siteName: 'ConvertDox',
    type: 'website',
  },
}
export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
