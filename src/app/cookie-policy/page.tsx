import LegalPage from '@/components/LegalPage'

export const metadata = {
  title: 'Cookie Policy',
  description: 'ConvertDox uses no advertising or tracking cookies. How our cookieless analytics and browser storage work.',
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
