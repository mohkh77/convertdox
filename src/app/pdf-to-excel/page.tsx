import type { Metadata } from 'next'
import Link from 'next/link'
import NavBar from '@/components/NavBar'

export const metadata: Metadata = {
  title: 'PDF to Excel is not available yet',
  description: 'PDF to Excel is not available yet. You can convert a PDF to Word or extract its text.',
  robots: { index: false, follow: true },
}

export default function PdfToExcelPage() {
  return (
    <>
      <NavBar />
      <main style={{ padding: '64px 20px', textAlign: 'center', color: 'var(--navy)' }}>
        <h1 className="font-heading" style={{ fontSize: 'clamp(24px, 4vw, 36px)' }}>
          PDF to Excel is not available yet
        </h1>
        <p style={{ marginTop: '16px', lineHeight: 1.8 }}>
          Try <Link href="/pdf-to-word" style={{ textDecoration: 'underline' }}>PDF to Word</Link>
          {' '}or <Link href="/pdf-to-text" style={{ textDecoration: 'underline' }}>PDF to Text</Link>.
        </p>
      </main>
    </>
  )
}
