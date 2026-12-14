import LegalPage from '@/components/LegalPage'

export const metadata = {
  title: 'Privacy Policy',
  description: 'Learn how ConvertDox collects, uses, and protects your data: uploaded files, analytics and advertising cookies, and your privacy rights.',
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
