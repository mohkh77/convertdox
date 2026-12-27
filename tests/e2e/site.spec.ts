import { test, expect } from '@playwright/test'
import { installNetworkGuard, makePdf } from './helpers'

test.beforeEach(async ({ page }) => {
  await installNetworkGuard(page)
})

test('homepage loads and searching "pdf word" finds PDF to Word', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

  const search = page.getByRole('textbox', { name: /Search .* tools/i })
  await search.fill('pdf word')

  const result = page.getByRole('link', { name: /PDF to Word/i }).first()
  await expect(result).toBeVisible()
  await expect(result).toHaveAttribute('href', '/pdf-to-word')
})

test('Split PDF loads a generated PDF, shows its pages, and enables Download', async ({ page }) => {
  await page.goto('/split-pdf')

  const pdf = await makePdf(3)
  await page.locator('#pdf-file-input').setInputFiles({
    name: 'sample.pdf',
    mimeType: 'application/pdf',
    buffer: pdf,
  })

  await expect(page.getByText('sample.pdf · 3 pages')).toBeVisible()
  await expect(page.getByText('Page 1').first()).toBeVisible()
  await expect(page.getByText('Page 3').first()).toBeVisible()

  const download = page.getByRole('button', { name: /Download 3 PDFs \(ZIP\)/ })
  await expect(download).toBeVisible()
  await expect(download).toBeEnabled()
})

test('PDF Annotator shows a rendered page', async ({ page }) => {
  await page.goto('/pdf-annotate-studio')

  const pdf = await makePdf(2)
  await page.locator('input[type="file"][accept="application/pdf"]').setInputFiles({
    name: 'sample.pdf',
    mimeType: 'application/pdf',
    buffer: pdf,
  })

  await expect(page.getByText('Page 1 / 2')).toBeVisible()
  const canvas = page.locator('canvas').first()
  await expect(canvas).toBeVisible()
  await expect.poll(async () => canvas.evaluate((el: HTMLCanvasElement) => el.width)).toBeGreaterThan(0)
})

test('AI Grammar works at 5,000 characters and is blocked at 5,001', async ({ page }) => {
  await page.goto('/ai-grammar')

  const textarea = page.locator('#text')
  const button = page.getByRole('button', { name: /Check Grammar/ })

  await textarea.fill('a'.repeat(5000))
  await expect(page.getByText('5,000 / 5,000 characters')).toBeVisible()
  await expect(button).toBeEnabled()

  await button.click()
  await expect(page.getByText('Corrected Text')).toBeVisible()
  await expect(page.getByText('This sentence is grammatically correct.')).toBeVisible()

  await textarea.fill('a'.repeat(5001))
  await expect(page.getByText('5,001 / 5,000 characters')).toBeVisible()
  await expect(page.getByText('Remove 1 character.')).toBeVisible()
  await expect(button).toBeDisabled()
})

test('Percentage Calculator gives a known correct answer', async ({ page }) => {
  await page.goto('/percentage-calculator')

  await page.getByPlaceholder('e.g. 15').fill('15')
  await page.getByPlaceholder('e.g. 200').fill('200')

  await expect(page.getByText('15% of 200', { exact: true })).toBeVisible()
  await expect(page.getByText('30', { exact: true })).toBeVisible()
})

test('every page in sitemap.xml returns 200', async ({ request }) => {
  test.setTimeout(120_000)

  const sitemap = await request.get('/sitemap.xml')
  expect(sitemap.status()).toBe(200)

  const xml = await sitemap.text()
  const locs = Array.from(xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g), (m) => m[1])
  expect(locs.length).toBeGreaterThan(100)

  const paths = Array.from(new Set(locs.map((loc) => new URL(loc).pathname)))
  const failures: string[] = []

  let next = 0
  const worker = async () => {
    while (next < paths.length) {
      const path = paths[next++]
      const res = await request.get(path)
      if (res.status() !== 200) failures.push(`${path} -> ${res.status()}`)
    }
  }
  await Promise.all(Array.from({ length: 8 }, () => worker()))

  expect(failures, `Non-200 sitemap pages:\n${failures.join('\n')}`).toEqual([])
})
