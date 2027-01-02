import LegalPage from '@/components/LegalPage'

export const metadata = {
  title: 'Cookie Policy — No Tracking or Advertising Cookies',
  description: 'ConvertDox sets no advertising or tracking cookies. What our cookieless analytics measure and what a few tools keep in your browser storage.',
}

export default function Page() {
  return (
    <LegalPage
      title="Cookie Policy"
      fileName="cookie-policy"
      description="No ads, no tracking cookies"
    />
  )
}
