import { test, expect } from '@playwright/test'
import { installNetworkGuard, pdfUpload, BACKEND_HOST } from './helpers'

// A 1x1 PNG.
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==', 'base64')

test.beforeEach(async ({ page }) => {
  await installNetworkGuard(page)
})

test('/merge-images posts to /api/image/merge', async ({ page }) => {
  const calls: string[] = []
  await page.route(`https://${BACKEND_HOST}/**`, route => {
    calls.push(new URL(route.request().url()).pathname)
    return route.fulfill({ status: 200, contentType: 'image/jpeg', body: Buffer.from([0xff, 0xd8, 0xff, 0xd9]) })
  })
  await page.goto('/merge-images')
  await page.locator('input[type="file"]').setInputFiles([
    { name: 'a.png', mimeType: 'image/png', buffer: PNG },
    { name: 'b.png', mimeType: 'image/png', buffer: PNG },
  ])
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: /Merge 2 Images/ }).click()
  expect((await download).suggestedFilename()).toBe('merged.jpg')
  await expect(page.getByText('Images merged successfully!')).toBeVisible()
  expect(calls).toEqual(['/api/image/merge'])
})

test('/merge-images refuses BMP, which the server cannot read', async ({ page }) => {
  await page.goto('/merge-images')
  await page.locator('input[type="file"]').setInputFiles([{ name: 'a.bmp', mimeType: 'image/bmp', buffer: Buffer.from('BM') }])
  await expect(page.getByText('Only JPG, PNG, WebP and GIF images are accepted')).toBeVisible()
})

test('/pdf-info shows the fields the backend returns', async ({ page }) => {
  await page.route(`https://${BACKEND_HOST}/api/pdf/info`, route => route.fulfill({
    status: 200,
    contentType: 'application/json',
    // The exact reply of /api/pdf/info.
    body: JSON.stringify({ pages: 2, title: 'Quarterly report', author: 'Unknown', creator: 'Writer', sizeKB: 1 }),
  }))
  await page.goto('/pdf-info')
  await page.locator('input[type="file"]').setInputFiles(await pdfUpload(2)())
  await page.getByRole('button', { name: /Get PDF Info/ }).click()

  const card = (label: string) => page.getByText(label, { exact: true }).locator('..')
  await expect(card('Pages')).toContainText('2')
  await expect(card('Title')).toContainText('Quarterly report')
  await expect(card('Author')).toContainText('Unknown')
  await expect(card('Creator')).toContainText('Writer')
  await expect(card('File Size')).toContainText('KB')
  // Nothing the backend doesn't send, and no made-up "Encrypted: No".
  for (const label of ['Encrypted', 'Subject', 'Producer', 'Created', 'Modified']) {
    await expect(page.getByText(label, { exact: true })).toHaveCount(0)
  }
})

test('/pdf-info explains a password-protected PDF', async ({ page }) => {
  await page.route(`https://${BACKEND_HOST}/api/pdf/info`, route => route.fulfill({
    status: 500,
    contentType: 'application/json',
    body: JSON.stringify({ error: 'Input document to `PDFDocument.load` is encrypted. You can use `PDFDocument.load(..., { ignoreEncryption: true })` if you wish to load the document anyways.' }),
  }))
  await page.goto('/pdf-info')
  await page.locator('input[type="file"]').setInputFiles(await pdfUpload(1)())
  await page.getByRole('button', { name: /Get PDF Info/ }).click()
  await expect(page.getByText(/This PDF is password-protected/)).toBeVisible()
  await expect(page.getByText(/ignoreEncryption/)).toHaveCount(0)
})
