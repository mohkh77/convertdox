import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Convert a File — Choose the Output Format',
  description: 'Pick what to convert your file to: PDF to Word, Excel, PowerPoint, JPG or PNG; images to JPG, PNG, WebP, PDF or Base64; Word and Excel to PDF. Free, no sign-up.',
  alternates: { canonical: 'https://convertdox.com/convert' },
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
