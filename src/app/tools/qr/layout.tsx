import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'QR Code Tools — Free QR Code Generator',
  description: 'Free online QR code generator: create QR codes for URLs, WiFi, email, phone numbers and more. No account needed. Download as PNG.',
  alternates: { canonical: 'https://convertdox.com/tools/qr' },
  openGraph: {
    type: 'website',
    title: 'QR Code Tools | ConvertDox',
    description: 'Free online QR code generator — create QR codes.',
    url: 'https://convertdox.com/tools/qr',
  },
}

export default function QRToolsLayout({ children }: { children: React.ReactNode }) {
  return children
}
