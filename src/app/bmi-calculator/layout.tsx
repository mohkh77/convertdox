import type { Metadata } from 'next'
export const metadata: Metadata = {
  title: 'Free BMI Calculator — Body Mass Index Metric & Imperial',
  description: 'Calculate your body mass index (BMI). Supports metric and imperial units. Free BMI calculator with health category information.',
  keywords: 'BMI calculator, body mass index, healthy weight, overweight calculator',
  openGraph: {
    title: 'Free BMI Calculator | ConvertDox',
    description: 'Calculate your BMI with metric or imperial units. See your health category.',
    url: 'https://convertdox.com/bmi-calculator',
    siteName: 'ConvertDox',
    type: 'website',
  },
  twitter: { card: 'summary_large_image', title: 'Free BMI Calculator | ConvertDox', description: 'Calculate your body mass index.' },
  alternates: { canonical: 'https://convertdox.com/bmi-calculator' },
}
export default function BmiCalculatorLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
