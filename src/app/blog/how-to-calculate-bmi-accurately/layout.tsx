import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'How to Calculate BMI: Formula, Worked Example & Categories',
  description: 'BMI = kg ÷ m², or lbs ÷ in² × 703. A step-by-step worked example in both units, the adult category table (18.5–24.9 is the healthy range), and where BMI falls short.',
  alternates: { canonical: 'https://convertdox.com/blog/how-to-calculate-bmi-accurately' },
  openGraph: {
    title: 'How to Calculate BMI Accurately',
    description: 'Formula, categories, limitations, and alternatives.',
    url: 'https://convertdox.com/blog/how-to-calculate-bmi-accurately',
    siteName: 'ConvertDox',
    type: 'article',
  },
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
