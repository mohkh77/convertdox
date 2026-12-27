import { readFileSync } from 'node:fs'
import path from 'node:path'
import { chromium, type Browser } from '@playwright/test'
import {
  PDFDocument, PDFHexString, PDFName, PDFString, StandardFonts, cmyk, degrees, rgb,
  beginText, endText, setFontAndSize, moveText, showText,
  pushGraphicsState, popGraphicsState, concatTransformationMatrix, drawObject,
} from 'pdf-lib'

// Test PDFs for the PDF tools. Most are generated here at test time. Two can't be:
// tests/fixtures/pattern.jp2 (no JPEG 2000 encoder in Node or Chromium) and
// tests/fixtures/password.pdf (pdf-lib cannot encrypt). See tests/fixtures/README.md.

const FIXTURES = path.join(__dirname, '..', 'fixtures')

export type Fixture = { name: string; buffer: Buffer; pages: number }

/** Page colors used by striped(): page n is colored STRIPE_COLORS[(n - 1) % 3]. */
export const STRIPE_COLORS = ['red', 'green', 'blue'] as const
const STRIPE_RGB = [rgb(0.85, 0.1, 0.15), rgb(0.1, 0.65, 0.25), rgb(0.15, 0.3, 0.85)]

/**
 * Plain text in a standard (non-embedded) font. Every page also has a tall stripe whose
 * horizontal position encodes the page number, so tests can tell which page is on screen.
 */
export async function striped(pages: number, name = `text-${pages}.pdf`): Promise<Fixture> {
  const doc = await PDFDocument.create()
  const font = await doc.embedFont(StandardFonts.Helvetica)
  for (let n = 1; n <= pages; n++) {
    const page = doc.addPage([595, 842])
    page.drawText(`Plain text page ${n}. The quick brown fox jumps over the lazy dog.`, { x: 40, y: 790, size: 14, font })
    page.drawRectangle({ x: stripeX(n), y: 100, width: 30, height: 600, color: STRIPE_RGB[(n - 1) % 3] })
  }
  return { name, buffer: Buffer.from(await doc.save()), pages }
}

/** Left edge (PDF points) of page n's stripe; 10 slots of 50 pt starting at x = 40. */
export const stripeX = (n: number) => 40 + ((n - 1) % 10) * 50

/** Chinese text in a NON-embedded CID font, so pdf.js needs its CMap files to read it. */
export async function chineseNonEmbedded(): Promise<Fixture> {
  const doc = await PDFDocument.create()
  const page = doc.addPage([595, 842])
  const ctx = doc.context
  const descriptor = ctx.register(ctx.obj({
    Type: 'FontDescriptor', FontName: 'STSong-Light', Flags: 6, FontBBox: [-25, -254, 1000, 880],
    ItalicAngle: 0, Ascent: 880, Descent: -120, CapHeight: 880, StemV: 93,
  }))
  const cidFont = ctx.register(ctx.obj({
    Type: 'Font', Subtype: 'CIDFontType0', BaseFont: 'STSong-Light', FontDescriptor: descriptor, DW: 1000,
    CIDSystemInfo: { Registry: PDFString.of('Adobe'), Ordering: PDFString.of('GB1'), Supplement: 4 },
  }))
  const font = ctx.register(ctx.obj({
    Type: 'Font', Subtype: 'Type0', BaseFont: 'STSong-Light-UniGB-UCS2-H',
    Encoding: 'UniGB-UCS2-H', DescendantFonts: [cidFont],
  }))
  page.node.setFontDictionary(PDFName.of('F1'), font)
  // 中文测试 (UCS-2 big endian), drawn large so the page has plenty of ink if it renders.
  page.pushOperators(beginText(), setFontAndSize('F1', 72), moveText(60, 600),
    showText(PDFHexString.of('4E2D65876D4B8BD5')), endText())
  return { name: 'chinese-non-embedded.pdf', buffer: Buffer.from(await doc.save()), pages: 1 }
}

let printer: Promise<Browser> | undefined
async function withChromium<T>(fn: (b: Browser) => Promise<T>) {
  printer ??= chromium.launch()
  return fn(await printer)
}
export async function closePrinter() {
  if (printer) await (await printer).close()
  printer = undefined
}

/** Arabic (page 1) and Chinese (page 2) with embedded fonts, printed by Chromium. */
export async function arabicChinese(): Promise<Fixture> {
  const html = `<!doctype html><meta charset="utf-8"><style>
    @page { size: A4; margin: 20mm } body { margin: 0 } p { font-size: 40px; margin: 0 }
    .break { page-break-after: always }</style>
    <p class="break" dir="rtl" lang="ar">مرحبا بالعالم. هذا اختبار للنص العربي.</p>
    <p lang="zh">你好，世界。这是一个中文测试。</p>`
  const buffer = await withChromium(async b => {
    const page = await b.newPage()
    await page.setContent(html)
    const pdf = await page.pdf({ format: 'A4' })
    await page.close()
    return pdf
  })
  return { name: 'arabic-chinese.pdf', buffer, pages: 2 }
}

/** A "scanned" page: one full-page JPEG photo of text and no real text. */
export async function scanned(): Promise<Fixture> {
  const jpeg = await withChromium(async b => {
    const page = await b.newPage({ viewport: { width: 1240, height: 1754 } })
    await page.setContent(`<body style="margin:0;background:#f4f1e8;font:48px Georgia,serif;padding:120px;color:#222">
      <h1 style="font-size:80px">Scanned letter</h1><p>This page is a photo, not text.</p>
      <div style="width:600px;height:300px;background:#2a4d8f;margin-top:80px"></div></body>`)
    const shot = await page.screenshot({ type: 'jpeg', quality: 70 })
    await page.close()
    return shot
  })
  const doc = await PDFDocument.create()
  const image = await doc.embedJpg(jpeg)
  doc.addPage([595, 842]).drawImage(image, { x: 0, y: 0, width: 595, height: 842 })
  return { name: 'scan.pdf', buffer: Buffer.from(await doc.save()), pages: 1 }
}

/** A JPEG 2000 image (red, green and blue bands on a dark grid). */
export async function jpeg2000(): Promise<Fixture> {
  const doc = await PDFDocument.create()
  const page = doc.addPage([595, 842])
  const ctx = doc.context
  const image = ctx.register(ctx.stream(readFileSync(path.join(FIXTURES, 'pattern.jp2')), {
    Type: 'XObject', Subtype: 'Image', Width: 120, Height: 80, Filter: 'JPXDecode',
  }))
  page.node.setXObject(PDFName.of('Im1'), image)
  page.pushOperators(pushGraphicsState(), concatTransformationMatrix(450, 0, 0, 300, 72, 450),
    drawObject('Im1'), popGraphicsState())
  return { name: 'jpeg2000.pdf', buffer: Buffer.from(await doc.save()), pages: 1 }
}

/** Text in the non-embedded Symbol and ZapfDingbats fonts, which pdf.js supplies itself. */
export async function symbolFonts(): Promise<Fixture> {
  const doc = await PDFDocument.create()
  const page = doc.addPage([595, 842])
  page.drawText('αβγδπθ∑∞', { x: 72, y: 700, size: 60, font: await doc.embedFont(StandardFonts.Symbol) })
  page.drawText('✓✗✈✉★✪', { x: 72, y: 560, size: 60, font: await doc.embedFont(StandardFonts.ZapfDingbats) })
  return { name: 'symbol-fonts.pdf', buffer: Buffer.from(await doc.save()), pages: 1 }
}

/** CMYK colours (pure magenta + yellow = red), which pdf.js converts with an ICC profile. */
export async function cmykColours(): Promise<Fixture> {
  const doc = await PDFDocument.create()
  doc.addPage([595, 842]).drawRectangle({ x: 72, y: 300, width: 450, height: 450, color: cmyk(0, 1, 1, 0) })
  return { name: 'cmyk.pdf', buffer: Buffer.from(await doc.save()), pages: 1 }
}

export const FORM_VALUES = { name: 'Test User', country: 'Pakistan' }

/** A filled form: text field, ticked checkbox and a dropdown, with appearance streams. */
export async function filledForm(): Promise<Fixture> {
  const doc = await PDFDocument.create()
  const page = doc.addPage([595, 842])
  const font = await doc.embedFont(StandardFonts.Helvetica)
  page.drawText('Application form', { x: 72, y: 780, size: 20, font })
  const form = doc.getForm()
  const name = form.createTextField('name')
  name.setText(FORM_VALUES.name)
  name.addToPage(page, { x: 72, y: 700, width: 300, height: 40, textColor: rgb(0, 0, 0) })
  name.setFontSize(24)
  const agree = form.createCheckBox('agree')
  agree.addToPage(page, { x: 72, y: 640, width: 30, height: 30 })
  agree.check()
  const country = form.createDropdown('country')
  country.addOptions(['Canada', 'Pakistan'])
  country.select(FORM_VALUES.country)
  country.addToPage(page, { x: 72, y: 580, width: 300, height: 40 })
  country.setFontSize(24)
  form.updateFieldAppearances(font)
  return { name: 'form.pdf', buffer: Buffer.from(await doc.save()), pages: 1 }
}

export const ROTATIONS = [0, 90, 180, 270]

/** Four portrait pages with /Rotate 0, 90, 180 and 270. */
export async function rotated(): Promise<Fixture> {
  const doc = await PDFDocument.create()
  const font = await doc.embedFont(StandardFonts.Helvetica)
  for (const r of ROTATIONS) {
    const page = doc.addPage([595, 842])
    page.setRotation(degrees(r))
    page.drawText(`Rotate ${r}`, { x: 72, y: 760, size: 32, font })
    page.drawRectangle({ x: 72, y: 72, width: 120, height: 120, color: rgb(0.15, 0.3, 0.85) })
  }
  return { name: 'rotated.pdf', buffer: Buffer.from(await doc.save()), pages: ROTATIONS.length }
}

export function passwordProtected(): Fixture {
  return { name: 'password.pdf', buffer: readFileSync(path.join(FIXTURES, 'password.pdf')), pages: 2 }
}

/** A valid 3-page PDF cut off part-way through (lost end of file, no xref table). */
export async function truncated(): Promise<Fixture> {
  const { buffer } = await striped(3)
  return { name: 'truncated.pdf', buffer: buffer.subarray(0, Math.floor(buffer.length * 0.6)), pages: 3 }
}

/** Not a PDF at all, but named and typed as one. */
export function garbage(): Fixture {
  return { name: 'garbage.pdf', buffer: Buffer.from('This is not a PDF file. '.repeat(50)), pages: 1 }
}

export const asUpload = (f: Fixture) => ({ name: f.name, mimeType: 'application/pdf', buffer: f.buffer })
