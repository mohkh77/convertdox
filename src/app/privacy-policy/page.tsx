import LegalPage from '@/components/LegalPage'

export const metadata = {
  title: 'Privacy Policy — Files, Analytics and Your Rights',
  description: 'What ConvertDox does with your data: uploaded files are deleted within 1 hour, AI tools send text to OpenAI, analytics are cookieless, there are no ads, and how to use your privacy rights.',
}

export default function Page() {
  return (
    <LegalPage
      title="Privacy Policy"
      fileName="privacy-policy"
      description="How we handle your data"
    />
  )
}
