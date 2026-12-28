import { readFileSync } from 'node:fs'
import { expect, test, type Locator, type Page } from '@playwright/test'
import { PDFDocument } from 'pdf-lib'
import { installNetworkGuard } from './helpers'
import {
  FORM_VALUES, ROTATIONS, STRIPE_COLORS, arabicChinese, asUpload, chineseNonEmbedded, closePrinter, cmykColours, symbolFonts,
  filledForm, garbage, jpeg2000, passwordProtected, rotated, scanned, striped, stripeX, truncated, type Fixture,
} from './pdf-fixtures'

// Browser tests for the two tools that render PDFs with pdf.js: Split PDF (page thumbnails)
// and PDF Annotator (page view, drawing, saving). Runs in Chromium and WebKit.

type Problems = { errors: string[]; warnings: string[]; pdfjsFiles: Set<string> }

/** Collects uncaught errors, console errors and pdf.js warnings. */
function watch(page: Page): Problems {
  const p: Problems = { errors: [], warnings: [], pdfjsFiles: new Set() }
  page.on('pageerror', e => p.errors.push(`pageerror: ${e.message}`))
  page.on('console', m => {
    const text = m.text()
    // Vercel Web Analytics is not served by `next start`.
    if (m.location().url.includes('/_vercel/')) return
    if (text.includes('willReadFrequently')) return // from this file's own getImageData reads
    if (m.type() === 'error') p.errors.push(`console.error: ${text}`)
    else if (/^Warning:|pdf\.js|pdfjs/i.test(text) || m.type() === 'warning') p.warnings.push(text)
  })
  // pdf.js data files, including those the worker fetches. All must come from our own /pdfjs/.
  page.context().on('request', r => {
    const { pathname } = new URL(r.url())
    if (pathname.startsWith('/pdfjs/')) p.pdfjsFiles.add(pathname.split('/').slice(3).join('/'))
  })
  page.on('requestfailed', r => { if (!r.url().includes('/_vercel/')) p.errors.push(`requestfailed: ${new URL(r.url()).pathname}`) })
  page.on('response', r => { if (r.status() >= 400 && !r.url().includes('/_vercel/')) p.errors.push(`HTTP ${r.status()}: ${new URL(r.url()).pathname}`) })
  return p
}

let p: Problems = { errors: [], warnings: [], pdfjsFiles: new Set() }
test.beforeEach(async ({ page }) => {
  await installNetworkGuard(page)
  p = watch(page)
})
test.afterEach(() => report(p))
test.afterAll(closePrinter)

function report(p: Problems) {
  test.info().annotations.push(
    ...p.errors.map(description => ({ type: 'error', description })),
    ...[...new Set(p.warnings)].map(description => ({ type: 'warning', description })),
    { type: 'pdfjs files', description: [...p.pdfjsFiles].sort().join(', ') || 'none' },
  )
}

/** Pixel statistics of a canvas or <img>, optionally of a box given as fractions (0..1) of its size. */
async function pixels(el: Locator, box?: { x: number; y: number; w: number; h: number }) {
  return el.evaluate(async (node, box) => {
    let canvas = node as HTMLCanvasElement
    if (node instanceof HTMLImageElement) {
      await node.decode().catch(() => {})
      canvas = document.createElement('canvas')
      canvas.width = node.naturalWidth; canvas.height = node.naturalHeight
      canvas.getContext('2d')!.drawImage(node, 0, 0)
    }
    const W = canvas.width, H = canvas.height
    if (!W || !H) return { w: W, h: H, ink: 0, red: 0, green: 0, blue: 0 }
    const b = box ?? { x: 0, y: 0, w: 1, h: 1 }
    const x0 = Math.floor(b.x * W), y0 = Math.floor(b.y * H)
    const bw = Math.max(1, Math.round(b.w * W)), bh = Math.max(1, Math.round(b.h * H))
    const d = canvas.getContext('2d')!.getImageData(x0, y0, bw, bh).data
    let ink = 0, red = 0, green = 0, blue = 0
    const n = d.length / 4
    for (let i = 0; i < d.length; i += 4) {
      const [r, g, bl, a] = [d[i], d[i + 1], d[i + 2], d[i + 3]]
      if (a < 128) continue
      if (Math.min(r, g, bl) < 200) ink++
      if (r > 150 && g < 110 && bl < 130) red++
      if (g > 120 && r < 110 && bl < 130) green++
      if (bl > 150 && r < 110 && g < 150) blue++
    }
    const pct = (v: number) => +(100 * v / n).toFixed(3)
    return { w: W, h: H, ink: pct(ink), red: pct(red), green: pct(green), blue: pct(blue) }
  }, box)
}

/** The stripe drawn on a striped() page, as "slot/color", e.g. page 16 is "6/red". */
async function stripeOf(canvas: Locator) {
  for (let slot = 1; slot <= 10; slot++) {
    const s = await pixels(canvas, { x: (stripeX(slot) + 10) / 595, y: 0.4, w: 10 / 595, h: 0.2 })
    const color = STRIPE_COLORS.find(c => s[c] > 50)
    if (color) return `${slot}/${color}`
  }
  return 'none'
}
const expectedStripe = (n: number) => `${(n - 1) % 10 + 1}/${STRIPE_COLORS[(n - 1) % 3]}`

// ── Split PDF ───────────────────────────────────────────────────────────────

async function openInSplit(page: Page, f: Fixture) {
  // The real backend counts pages; the fake answers with the fixture's count.
  await page.route('**/api/pdf/editor/upload-session', route => route.fulfill({
    status: 200, contentType: 'application/json',
    body: JSON.stringify({ sessionId: 'test-session', pageCount: f.pages, fileName: f.name, fileSize: f.buffer.length }),
  }))
  await page.goto('/split-pdf')
  await page.locator('#pdf-file-input').setInputFiles(asUpload(f))
}

const thumbs = (page: Page) => page.locator('img[src^="data:image/jpeg"]')

async function expectThumbnails(page: Page, f: Fixture, timeout = 30_000) {
  await expect(page.getByText(`${f.name} · ${f.pages} pages`)).toBeVisible()
  await expect(thumbs(page)).toHaveCount(f.pages, { timeout })
}

test.describe('Split PDF thumbnails', () => {

  const inked: [string, () => Promise<Fixture> | Fixture, number][] = [
    ['plain text', () => striped(3), 0.5],
    ['Arabic and Chinese (embedded fonts)', arabicChinese, 0.3],
    ['Chinese in a non-embedded font (needs CMaps)', chineseNonEmbedded, 0.5],
    ['scan (image only)', scanned, 5],
  ]
  for (const [label, make, minInk] of inked) {
    test(`${label}: every page gets a thumbnail with content`, async ({ page }) => {
        const f = await make()
      await openInSplit(page, f)
      await expectThumbnails(page, f)
      for (let i = 0; i < f.pages; i++) {
        const s = await pixels(thumbs(page).nth(i))
        expect.soft(s.ink, `page ${i + 1} ink %`).toBeGreaterThan(minInk)
      }
        expect(p.errors).toEqual([])
    })
  }

  test('JPEG 2000 image is decoded (red, green and blue bands visible)', async ({ page }) => {
    const f = await jpeg2000()
    await openInSplit(page, f)
    await expectThumbnails(page, f)
    const s = await pixels(thumbs(page).first())
    for (const c of ['red', 'green', 'blue'] as const) expect.soft(s[c], `${c} %`).toBeGreaterThan(3)
    expect(p.errors).toEqual([])
  })

  test('filled form: field values appear in the thumbnail', async ({ page }) => {
    const f = await filledForm()
    await openInSplit(page, f)
    await expectThumbnails(page, f)
    // The text field box (x 72-372, y 700-740 in PDF points) must contain the typed value.
    const field = await pixels(thumbs(page).first(), { x: 80 / 595, y: (842 - 735) / 842, w: 280 / 595, h: 30 / 842 })
    expect(field.ink, 'ink inside the filled text field').toBeGreaterThan(3)
    expect(p.errors).toEqual([])
  })

  test('rotated pages: thumbnails follow /Rotate (90 and 270 are landscape)', async ({ page }) => {
    const f = await rotated()
    await openInSplit(page, f)
    await expectThumbnails(page, f)
    for (const [i, r] of ROTATIONS.entries()) {
      const s = await pixels(thumbs(page).nth(i))
      expect.soft(s.w > s.h, `page ${i + 1} (/Rotate ${r}) landscape`).toBe(r % 180 !== 0)
    }
    expect(p.errors).toEqual([])
  })

  test('200 pages: all thumbnails render', async ({ page }) => {
    test.setTimeout(240_000)
    const f = await striped(200)
    const start = Date.now()
    await openInSplit(page, f)
    await expectThumbnails(page, f, 200_000)
    test.info().annotations.push({ type: 'timing', description: `200 thumbnails in ${((Date.now() - start) / 1000).toFixed(1)} s` })
    expect(await stripeOf(thumbs(page).nth(199))).toBe(expectedStripe(200))
    expect(p.errors).toEqual([])
  })

  const broken: [string, () => Promise<Fixture> | Fixture][] = [
    ['password-protected', passwordProtected],
    ['not a PDF', garbage],
  ]
  for (const [label, make] of broken) {
    test(`${label}: shows an error instead of failing silently`, async ({ page }) => {
        const f = await make()
      await openInSplit(page, f)
      await expect(page.getByText(/⚠️/)).toBeVisible()
        expect(p.errors.filter(e => e.startsWith('pageerror'))).toEqual([])
    })
  }

  test('truncated file: opens without crashing the page', async ({ page }) => {
    const f = await truncated()
    await openInSplit(page, f)
    // pdf.js may recover some pages, or show an error. Either is fine; a crash is not.
    await expect(thumbs(page).first().or(page.getByText(/⚠️/))).toBeVisible()
    expect(p.errors.filter(e => e.startsWith('pageerror'))).toEqual([])
  })
})

// ── PDF Annotator ───────────────────────────────────────────────────────────

const pageCanvas = (page: Page) => page.locator('canvas').first()
const overlay = (page: Page) => page.locator('canvas').nth(1)

async function openInAnnotator(page: Page, f: { name: string; buffer: Buffer }, first = true) {
  if (first) await page.goto('/pdf-annotate-studio')
  await page.locator('input[type="file"][accept="application/pdf"]').setInputFiles(asUpload({ ...f, pages: 0 }))
}

async function waitForInk(page: Page, min = 0.2) {
  await expect.poll(async () => (await pixels(pageCanvas(page))).ink, { timeout: 20_000 }).toBeGreaterThan(min)
}

async function goToPage(page: Page, n: number, total: number) {
  const indicator = page.getByText(new RegExp(`^Page \\d+ / ${total}$`))
  for (let i = 0; i < total; i++) {
    const current = Number((await indicator.textContent())!.match(/\d+/)![0])
    if (current === n) break
    await page.getByRole('button', { name: current < n ? /Next/ : /Prev/ }).click()
    await expect(indicator).not.toHaveText(`Page ${current} / ${total}`)
  }
  await expect(indicator).toHaveText(`Page ${n} / ${total}`)
}

/** Draws a short pencil stroke around (fx, fy), given as fractions of the page size. */
async function drawStroke(page: Page, fx: number, fy: number) {
  await page.evaluate(() => window.scrollTo(0, 0))
  const box = (await overlay(page).boundingBox())!
  const x = box.x + fx * box.width, y = box.y + fy * box.height
  await page.mouse.move(x - 20, y)
  await page.mouse.down()
  for (let i = -20; i <= 20; i += 4) await page.mouse.move(x + i, y)
  await page.mouse.up()
}

/**
 * Centre and size of the red (pencil/text colour) pixels in one half of a canvas
 * ('top' or 'bottom'), as fractions of the canvas size, or null if there are none.
 */
async function redCentre(canvas: Locator, half: 'top' | 'bottom' = 'top') {
  return canvas.evaluate((c: HTMLCanvasElement, half) => {
    const y0 = half === 'top' ? 0 : Math.floor(c.height / 2)
    const h = Math.ceil(c.height / 2)
    const d = c.getContext('2d')!.getImageData(0, y0, c.width, h).data
    let sx = 0, sy = 0, n = 0, minX = Infinity, maxX = -1, minY = Infinity, maxY = -1
    for (let i = 0; i < d.length; i += 4) {
      if (d[i] > 180 && d[i + 1] < 80 && d[i + 2] < 120) {
        const p = i / 4, x = p % c.width, y = y0 + Math.floor(p / c.width)
        sx += x; sy += y; n++
        minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y)
      }
    }
    if (n < 20) return null
    return { x: sx / n / c.width, y: sy / n / c.height, w: (maxX - minX) / c.width, h: (maxY - minY) / c.height }
  }, half)
}

const around = (fx: number, fy: number) => ({ x: fx - 0.02, y: fy - 0.012, w: 0.04, h: 0.024 })

async function saveAnnotated(page: Page) {
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: /Download annotated PDF/ }).click(),
  ])
  return readFileSync((await download.path())!)
}

test.describe('PDF Annotator', () => {

  const opens: [string, () => Promise<Fixture> | Fixture, number][] = [
    ['plain text', () => striped(3), 0.5],
    ['Arabic and Chinese (embedded fonts)', arabicChinese, 0.2],
    ['Chinese in a non-embedded font (needs CMaps)', chineseNonEmbedded, 0.5],
    ['scan (image only)', scanned, 5],
    ['JPEG 2000 image', jpeg2000, 5],
    ['200 pages', () => striped(200), 0.5],
    ['CMYK colours', cmykColours, 20],
    ['Symbol and ZapfDingbats (non-embedded standard fonts)', symbolFonts, 0.5],
  ]
  for (const [label, make, minInk] of opens) {
    test(`${label}: renders page 1`, async ({ page }) => {
        const f = await make()
      await openInAnnotator(page, f)
      await expect(page.getByText(`Page 1 / ${f.pages}`)).toBeVisible()
      await waitForInk(page, minInk)
      if (f.name.startsWith('jpeg2000')) {
        const s = await pixels(pageCanvas(page))
        for (const c of ['red', 'green', 'blue'] as const) expect.soft(s[c], `${c} %`).toBeGreaterThan(3)
        expect.soft([...p.pdfjsFiles], 'JPEG 2000 decoder served by us').toContain('wasm/openjpeg.wasm')
      }
      if (f.name.startsWith('cmyk')) {
        expect.soft((await pixels(pageCanvas(page))).red, 'CMYK magenta+yellow shows as red %').toBeGreaterThan(20)
        expect.soft([...p.pdfjsFiles], 'CMYK colour profile served by us').toContain('iccs/CGATS001Compat-v2-micro.icc')
      }
      if (f.name.startsWith('symbol-fonts')) {
        expect.soft([...p.pdfjsFiles], 'standard font served by us').toContain('standard_fonts/FoxitSymbol.pfb')
      }
      if (f.name.startsWith('chinese-non-embedded')) {
        expect.soft([...p.pdfjsFiles], 'CMap served by us').toContain('cmaps/UniGB-UCS2-H.bcmap')
      }
        expect(p.errors).toEqual([])
    })
  }

  test('filled form: values are visible and survive saving', async ({ page }) => {
    const f = await filledForm()
    await openInAnnotator(page, f)
    await waitForInk(page)
    const field = await pixels(pageCanvas(page), { x: 80 / 595, y: (842 - 735) / 842, w: 280 / 595, h: 30 / 842 })
    expect.soft(field.ink, 'ink inside the filled text field').toBeGreaterThan(3)
    await drawStroke(page, 0.6, 0.5)
    const saved = await PDFDocument.load(await saveAnnotated(page))
    const form = saved.getForm()
    expect(form.getTextField('name').getText()).toBe(FORM_VALUES.name)
    expect(form.getCheckBox('agree').isChecked()).toBe(true)
    expect(form.getDropdown('country').getSelected()).toEqual([FORM_VALUES.country])
    expect(p.errors).toEqual([])
  })

  test('drawing lands in the same place in the saved file, on every rotation', async ({ page }) => {
    test.setTimeout(180_000)
    const f = await rotated()
    await openInAnnotator(page, f)
    await waitForInk(page)
    // Off-centre, so a rotated or mirrored result cannot land on the same spot.
    const fx = 0.3, fy = 0.25
    const tx = 0.45, ty = 0.7, TEXT = 'WWWWWW'
    const onScreen: NonNullable<Awaited<ReturnType<typeof redCentre>>>[] = []
    for (let n = 1; n <= f.pages; n++) {
      await goToPage(page, n, f.pages)
      await waitForInk(page)
      await drawStroke(page, fx, fy)
      await expect.poll(async () => (await pixels(overlay(page), around(fx, fy))).red,
        { message: `stroke on screen, page ${n}` }).toBeGreaterThan(5)
      // Text, placed in the bottom half: click, type, Enter.
      await page.getByRole('button', { name: '🅣 Text' }).click()
      // locator.click scrolls the spot into view first; it is below the fold on a laptop screen.
      const size = (await overlay(page).boundingBox())!
      await overlay(page).click({ position: { x: tx * size.width, y: ty * size.height } })
      // The tool focuses its hidden text input just after the click.
      await expect(page.getByRole('textbox', { name: 'PDF text input' })).toBeFocused()
      await page.keyboard.type(TEXT)
      await page.keyboard.press('Enter')
      await expect.poll(async () => (await redCentre(overlay(page), 'bottom')) !== null, { message: `text on screen, page ${n}` }).toBe(true)
      onScreen.push((await redCentre(overlay(page), 'bottom'))!)
      await page.getByRole('button', { name: '✏️ Pencil' }).click()
    }
    const savedBytes = await saveAnnotated(page)
    const saved = await PDFDocument.load(savedBytes)
    expect(saved.getPageCount()).toBe(f.pages)
    expect(saved.getPages().map(pg => pg.getRotation().angle)).toEqual(ROTATIONS)

    await page.getByRole('button', { name: /Close/ }).click()
    await openInAnnotator(page, { name: 'annotated.pdf', buffer: savedBytes }, false)
    const found: string[] = []
    for (let n = 1; n <= f.pages; n++) {
      await goToPage(page, n, f.pages)
      await waitForInk(page)
      await expect.poll(async () => (await redCentre(pageCanvas(page))) !== null, { message: `stroke present, page ${n}` }).toBe(true)
      const c = (await redCentre(pageCanvas(page)))!
      found.push(`/Rotate ${ROTATIONS[n - 1]}: drawn at ${fx},${fy}, saved at ${c.x.toFixed(2)},${c.y.toFixed(2)}`)
      expect.soft(Math.hypot(c.x - fx, c.y - fy), `saved stroke position, page ${n} (/Rotate ${ROTATIONS[n - 1]})`).toBeLessThan(0.03)
      // Saved text: same place and same (upright, horizontal) shape as on screen.
      const t = await redCentre(pageCanvas(page), 'bottom')
      const s = onScreen[n - 1]
      expect.soft(t, `saved text present, page ${n}`).not.toBeNull()
      if (t) {
        found.push(`/Rotate ${ROTATIONS[n - 1]}: text on screen ${s.x.toFixed(2)},${s.y.toFixed(2)} (${s.w.toFixed(2)}×${s.h.toFixed(2)}), saved ${t.x.toFixed(2)},${t.y.toFixed(2)} (${t.w.toFixed(2)}×${t.h.toFixed(2)})`)
        expect.soft(Math.hypot(t.x - s.x, t.y - s.y), `saved text position, page ${n} (/Rotate ${ROTATIONS[n - 1]})`).toBeLessThan(0.03)
        expect.soft(t.w > t.h, `saved text reads horizontally, page ${n} (/Rotate ${ROTATIONS[n - 1]})`).toBe(true)
      }
    }
    test.info().annotations.push(...found.map(description => ({ type: 'position', description })))
  })

  test('changing pages quickly shows the right page with no render errors', async ({ page }) => {
    const f = await striped(30)
    await openInAnnotator(page, f)
    await waitForInk(page)
    // Fire Next 20 times, faster than a page renders, then Prev 5 times.
    await page.evaluate(async () => {
      const button = (re: RegExp) => [...document.querySelectorAll('button')].find(b => re.test(b.textContent ?? ''))!
      const wait = (ms: number) => new Promise(r => setTimeout(r, ms))
      for (let i = 0; i < 20; i++) { button(/Next/).click(); await wait(8) }
      for (let i = 0; i < 5; i++) { button(/Prev/).click(); await wait(3) }
    })
    await expect(page.getByText(`Page 16 / ${f.pages}`)).toBeVisible()
    await expect.poll(() => stripeOf(pageCanvas(page)), { message: 'page 16 stripe drawn' }).toBe(expectedStripe(16))
    // Drawing right after the burst also must not re-render the page into a busy canvas.
    await drawStroke(page, 0.5, 0.85)
    await drawStroke(page, 0.5, 0.9)
    await page.waitForTimeout(500)
    expect(await stripeOf(pageCanvas(page))).toBe(expectedStripe(16))
    expect(p.errors).toEqual([])
  })

  const broken: [string, () => Promise<Fixture> | Fixture, RegExp][] = [
    ['password-protected', passwordProtected, /password/i],
    ['not a PDF', garbage, /Could not open this PDF/],
  ]
  for (const [label, make, message] of broken) {
    test(`${label}: shows a clear error`, async ({ page }) => {
        await openInAnnotator(page, await make())
      await expect(page.getByText(message)).toBeVisible()
        expect(p.errors.filter(e => e.startsWith('pageerror'))).toEqual([])
    })
  }

  test('truncated file: opens recovered pages or shows an error, without crashing', async ({ page }) => {
    await openInAnnotator(page, await truncated())
    await expect(page.getByText(/Page 1 \/ \d+/).or(page.getByText(/Could not open this PDF/))).toBeVisible()
    expect(p.errors.filter(e => e.startsWith('pageerror'))).toEqual([])
  })
})
