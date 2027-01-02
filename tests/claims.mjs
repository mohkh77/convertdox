// Run with node --test tests/claims.mjs on Node 24. Guards against claims we removed in feat/seo-and-claims.
import assert from 'node:assert/strict'
import test from 'node:test'
import fs from 'node:fs'
import path from 'node:path'
import { TOOLS, toolCount } from '../src/lib/tools.ts'

const ROOT = path.resolve(import.meta.dirname, '..')
function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name)
    if (e.isDirectory()) walk(p, out)
    else if (/\.(tsx?|mdx?|html)$/.test(e.name)) out.push(p)
  }
  return out
}
const files = [...walk(path.join(ROOT, 'src')), ...walk(path.join(ROOT, 'content'))]
const rel = f => path.relative(ROOT, f)

// Lines where the phrase is true and not about our speed (a computed result, a fact about other software).
const SPEED_ALLOWED = [
  /let crackTime = 'instantly'/, // password strength result
  /password falls in seconds/, // GPU cracking fact in a blog post
  /speed:'Instant'|\| Instant \|/, // word-count methods comparison table
]

test('no unproven speed claims ("instantly", "in seconds")', () => {
  const hits = []
  for (const f of files) {
    fs.readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
      if (/\binstant(ly)?\b|\b(in|within) seconds\b/i.test(line) && !SPEED_ALLOWED.some(r => r.test(line))) hits.push(`${rel(f)}:${i + 1}`)
    })
  }
  assert.deepEqual(hits, [])
})

test('tools that upload or use AI never claim to stay in the browser', () => {
  const remote = TOOLS.filter(t => t.processing === 'server' || t.processing === 'ai')
  const hits = []
  for (const t of remote) {
    const dir = path.join(ROOT, 'src/app', t.href)
    if (!fs.existsSync(dir)) continue
    for (const f of fs.readdirSync(dir).filter(n => /\.tsx?$/.test(n))) {
      fs.readFileSync(path.join(dir, f), 'utf8').split('\n').forEach((line, i) => {
        // Video to Text keeps the video in the browser and says which frames are sent.
        if (t.href === '/video-to-text' && /video/i.test(line)) return
        if (/never (be )?uploaded|stays? (in|on) your (browser|device)|never leaves|without uploading|100% private/i.test(line)) hits.push(`${t.href}/${f}:${i + 1}`)
      })
    }
  }
  assert.deepEqual(hits, [])
})

test('category pages list exactly the registry tools of their category, with computed counts', () => {
  const pages = { calculators: 'calc', developer: 'dev', fun: 'fun', text: 'text', security: 'security', color: 'color', qr: 'qr' }
  for (const [page, cat] of Object.entries(pages)) {
    const src = fs.readFileSync(path.join(ROOT, 'src/app/tools', page, 'page.tsx'), 'utf8')
    const start = src.search(/^const [A-Z]+_TOOLS = \[/m)
    const body = src.slice(start, src.indexOf('\n]', start))
    const listed = [...body.matchAll(/href: '([^']+)'/g)].map(m => m[1]).sort()
    const registry = TOOLS.filter(t => t.cat === cat).map(t => t.href).sort()
    assert.deepEqual(listed, registry, `/tools/${page}`)
    assert.equal(toolCount(cat), registry.length)
    assert.doesNotMatch(src, />\d+ (TOOLS|free) /, `/tools/${page} has a hard-coded count`)
  }
})

test('speech tools say the browser may send audio or text to its maker', () => {
  for (const page of ['speech-to-text', 'text-to-speech']) {
    const src = fs.readFileSync(path.join(ROOT, 'src/app', page, 'page.tsx'), 'utf8')
    assert.match(src, /data-testid="speech-privacy-note"/)
    assert.match(src, /browser&apos;s maker|to their maker/)
    assert.equal(TOOLS.find(t => t.href === `/${page}`).thirdParty, true)
  }
})

test('no unlimited-use claims: the AI tools allow 20 uses a day', () => {
  const about = fs.readFileSync(path.join(ROOT, 'src/app/about/page.tsx'), 'utf8')
  assert.doesNotMatch(about, /number="∞"/)
  assert.match(about, /<StatCard number="20" label="AI Tool Uses Per Day" \/>/)
})

test('the invoice generator does not promise a discount field it lacks', () => {
  const src = fs.readFileSync(path.join(ROOT, 'src/app/invoice-generator/page.tsx'), 'utf8')
  // If a discount field is added, this claim check can go.
  assert.doesNotMatch(src, /setDiscount|discount\s*[:=]/i)
  assert.deepEqual(src.split('\n').filter(l => /discount/i.test(l) && !/There is no discount field/.test(l)), [])
})

// Paid features may come later, so no page promises the tools stay free or rules out paid options.
// What is true today stays: the tools are free, with no sign-up and no ads.
const FREE_PROMISES = /free forever|forever free|always free|100% free forever|no premium tiers?|paywalls?|no hidden (fees|costs)|free for everyone|maintained as completely free|premium tiers?\b/i

test('no promise that the tools stay free forever', () => {
  const hits = []
  for (const f of files) {
    fs.readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
      if (FREE_PROMISES.test(line)) hits.push(`${rel(f)}:${i + 1}`)
    })
  }
  assert.deepEqual(hits, [])
})

test('the About page says "$0 · Free to Use" and "Free to Use: no sign-up and no credit card"', () => {
  const about = fs.readFileSync(path.join(ROOT, 'src/app/about/page.tsx'), 'utf8')
  assert.match(about, /<StatCard number="\$0" label="Free to Use" \/>/)
  assert.match(about, /<Feature icon="🆓" title="Free to Use"\s+text="No sign-up and no credit card\." \/>/)
})

// Merging is limited to 20 PDFs, 100 MB each and 300 MB in total (backend src/routes/pdf.ts).
test('Merge PDF states its real limits', () => {
  const page = fs.readFileSync(path.join(ROOT, 'src/app/merge-pdf/page.tsx'), 'utf8')
  assert.doesNotMatch(page, /as many PDFs as you need/i)
  const noPageLimit = page.split('\n').filter(l => /no page limit/i.test(l))
  assert.ok(noPageLimit.length > 0)
  for (const line of noPageLimit) {
    assert.match(line, /20 PDFs/, `"no page limit" without the file limit: ${line.trim().slice(0, 80)}`)
    assert.match(line, /100 MB/, `"no page limit" without the size limit: ${line.trim().slice(0, 80)}`)
    assert.match(line, /\$\{MERGE_MAX_TOTAL_MB\} MB|300 MB/, `"no page limit" without the total limit: ${line.trim().slice(0, 80)}`)
  }
})

test('the merge blog post gives ConvertDox\'s real limits', () => {
  const post = fs.readFileSync(path.join(ROOT, 'content/blog/how-to-merge-pdfs.mdx'), 'utf8')
  assert.doesNotMatch(post, /No file count limit/i)
  assert.doesNotMatch(post, /ConvertDox: No hard limit/i)
  assert.match(post, /ConvertDox: up to 20 PDFs at once, 100 MB each and 300 MB in total/)
})

// The backend converts with Ghostscript -dPDFA=2, and not every PDF can be made compliant.
test('PDF to PDF/A names PDF/A-2b and points to a validator', () => {
  const page = fs.readFileSync(path.join(ROOT, 'src/app/pdf-to-pdfa/page.tsx'), 'utf8')
  const layout = fs.readFileSync(path.join(ROOT, 'src/app/pdf-to-pdfa/layout.tsx'), 'utf8')
  for (const src of [page, layout]) {
    assert.doesNotMatch(src, /output PDF\/A-1b|PDF\/A-1b, which/i)
    assert.doesNotMatch(src, /Ensure long-term|render(s)? identically|meet the PDF\/A standard|archive-ready/i)
  }
  assert.match(page, /We output PDF\/A-2b/)
  assert.match(page, /Can every PDF be converted\?', a:'No\./)
  assert.match(page, /legal or official use, check it with a PDF\/A validator/)
  assert.match(layout, /PDF\/A-2b/)
  assert.match(page, /form fields become plain text and marks on the page/i)
  assert.match(page, /cannot be filled in/)
})

test('the claims checks cover every page, Background Remover included', () => {
  assert.ok(files.some(f => f.endsWith(path.join('bg-remove', 'layout.tsx'))), 'src/app/bg-remove is not scanned')
  const bg = fs.readFileSync(path.join(ROOT, 'src/app/bg-remove/layout.tsx'), 'utf8')
  assert.doesNotMatch(bg, /in seconds/i)
})
