import Link from 'next/link'
import NavBar from '@/components/NavBar'
import { TOOLS, CATS, POPULAR_TOOL_HREFS, TOOL_COUNT, TOOL_COUNT_LABEL, toolCount } from '@/lib/tools'
import { SITE_FILE_HANDLING } from '@/lib/file-handling'

export const metadata = {
  title: `All ${TOOL_COUNT} Free Online Tools: PDF, Image, AI & Calculators`,
  description: `Every ConvertDox tool on one page: ${toolCount('pdf')} PDF tools, ${toolCount('image')} image tools, ${toolCount('calc')} calculators, ${toolCount('dev')} developer tools, ${toolCount('ai')} AI writing tools and more. Free, no sign-up. Uploaded files are deleted within 1 hour.`,
  keywords: 'free online tools, online tools directory, free tools list, web tools, online utilities, free converter tools',
  alternates: { canonical: 'https://convertdox.com/all-tools' },
  robots: { index: true, follow: true }
}

// Heading, icon and one-line description for each category in the registry (CATS in src/lib/tools.ts).
const CATEGORY_INFO: Record<string, { name: string; icon: string; description: string }> = {
  pdf:       { name: 'PDF Tools',           icon: '📄', description: 'Convert, merge, split, compress, and edit PDFs' },
  image:     { name: 'Image Tools',         icon: '🖼️', description: 'Convert, compress, resize, and edit images' },
  text:      { name: 'Text Tools',          icon: '📝', description: 'Text manipulation, counting, and analysis' },
  calc:      { name: 'Calculators',         icon: '🔢', description: 'Financial, health, math, and unit calculators and converters' },
  dev:       { name: 'Developer Tools',     icon: '💻', description: 'JSON, encoding, formatting, and developer utilities' },
  color:     { name: 'Colour Tools',        icon: '🎨', description: 'Colour codes, palettes, gradients, and accessibility checks' },
  docs:      { name: 'Document Generators', icon: '🧾', description: 'Invoices, receipts, resumes, and other business documents' },
  specialty: { name: 'Specialty Tools',     icon: '✨', description: 'Passport photos, social media crops, favicons, and more' },
  ocr:       { name: 'OCR Tools',           icon: '🔍', description: 'Extract text from images, scanned PDFs, and video' },
  ai:        { name: 'AI Tools',            icon: '🤖', description: 'AI-powered writing and content tools' },
  util:      { name: 'Utilities',           icon: '🔧', description: 'Handy everyday utilities' },
  security:  { name: 'Security Tools',      icon: '🔒', description: 'Passwords, PINs, and usernames' },
  qr:        { name: 'QR Code Tools',       icon: '📱', description: 'Create QR codes for links, Wi-Fi, and email' },
  fun:       { name: 'Fun & Random',        icon: '🎲', description: 'Random pickers, games, timers, and fun converters' },
}

// Every tool in the registry, by category: the popular ones first, then A–Z.
const CATEGORIES = CATS.filter(cat => cat.id !== 'all').map(cat => {
  const info = CATEGORY_INFO[cat.id] ?? { name: cat.label, icon: '🧰', description: '' }
  const rank = (href: string) => {
    const i = POPULAR_TOOL_HREFS.indexOf(href)
    return i === -1 ? POPULAR_TOOL_HREFS.length : i
  }
  const tools = TOOLS
    .filter(tool => tool.cat === cat.id)
    .sort((a, b) => rank(a.href) - rank(b.href) || a.title.localeCompare(b.title))
  return { id: cat.id, ...info, tools }
}).filter(cat => cat.tools.length > 0)

export default function AllToolsPage() {
  return (
    <>
    <NavBar />
    <div style={{ minHeight: '100vh', background: '#f8fafc', padding: '40px 20px' }}>
      <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: '48px' }}>
          <h1 style={{ fontSize: '48px', fontWeight: 800, color: '#0F2A4A', marginBottom: '16px', lineHeight: 1.2 }}>
            All <span style={{ color: '#E85D04' }}>{TOOL_COUNT_LABEL} Free</span> Online Tools
          </h1>
          <p style={{ fontSize: '20px', color: '#64748b', lineHeight: 1.6, maxWidth: '700px', margin: '0 auto' }}>
            All {TOOL_COUNT} ConvertDox tools, grouped by category. Each one is free to use with no sign-up or installation. {SITE_FILE_HANDLING} Most tool pages show whether that tool runs in your browser or uploads to our servers.
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', justifyContent: 'center', marginBottom: '48px' }}>
          {CATEGORIES.map(cat => (
            <a
              key={cat.id}
              href={`#${cat.id}`}
              style={{
                padding: '10px 20px',
                background: 'white',
                border: '1.5px solid #e2e8f0',
                borderRadius: '999px',
                fontSize: '14px',
                fontWeight: 600,
                color: '#0F2A4A',
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px'
              }}
            >
              <span>{cat.icon}</span>
              {cat.name}
              <span style={{ color: '#E85D04', fontWeight: 700 }}>({cat.tools.length})</span>
            </a>
          ))}
        </div>

        {CATEGORIES.map(category => (
          <section
            key={category.id}
            id={category.id}
            style={{ marginBottom: '48px' }}
          >
            <div style={{ marginBottom: '24px' }}>
              <h2 style={{ fontSize: '32px', fontWeight: 800, color: '#0F2A4A', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                <span>{category.icon}</span>
                <span>{category.name}</span>
                <span style={{ fontSize: '14px', color: '#E85D04', background: '#FFF7ED', padding: '4px 12px', borderRadius: '999px', fontWeight: 700 }}>
                  {category.tools.length} tools
                </span>
              </h2>
              <p style={{ fontSize: '16px', color: '#64748b' }}>{category.description}</p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(280px,100%), 1fr))', gap: '12px' }}>
              {category.tools.map(tool => (
                <Link
                  key={tool.href}
                  href={tool.href}
                  style={{
                    display: 'block',
                    padding: '16px 20px',
                    background: 'white',
                    borderRadius: '12px',
                    textDecoration: 'none',
                    border: '1.5px solid #e2e8f0'
                  }}
                >
                  <div style={{ fontSize: '15px', fontWeight: 700, color: '#0F2A4A', marginBottom: '4px' }}>
                    {tool.title}
                  </div>
                  <div style={{ fontSize: '13px', color: '#64748b', lineHeight: 1.4 }}>
                    {tool.desc}
                  </div>
                </Link>
              ))}
            </div>
          </section>
        ))}

        <div style={{ background: '#0F2A4A', padding: '40px', borderRadius: '16px', textAlign: 'center', marginTop: '48px' }}>
          <h2 style={{ fontSize: '24px', fontWeight: 700, color: 'white', marginBottom: '12px' }}>
            Can&apos;t find what you need?
          </h2>
          <p style={{ fontSize: '16px', color: 'rgba(255,255,255,0.8)', marginBottom: '24px' }}>
            Request a new tool or share feedback.
          </p>
          <Link
            href="/contact"
            style={{
              display: 'inline-block',
              background: '#E85D04',
              color: 'white',
              padding: '14px 32px',
              borderRadius: '10px',
              textDecoration: 'none',
              fontWeight: 700
            }}
          >
            Contact Us →
          </Link>
        </div>
      </div>
    </div>
    </>
  )
}
