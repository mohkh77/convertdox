import { expect, test } from '@playwright/test'
import { installNetworkGuard } from './helpers'

test.beforeEach(async ({ page }) => { await installNetworkGuard(page) })

for (const path of ['/speech-to-text', '/text-to-speech']) {
  test(`${path} says the browser may send data to its maker`, async ({ page }) => {
    await page.goto(path)
    const note = page.getByTestId('speech-privacy-note')
    await expect(note).toBeVisible()
    await expect(note).toContainText('Google')
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /maker/)
  })
}

for (const [path, cards] of [['/tools/text', 25], ['/tools/calculators', 27], ['/tools/fun', 11]] as const) {
  test(`${path} badge and subtitle match the ${cards} tools it lists`, async ({ page }) => {
    await page.goto(path)
    await expect(page.getByText(`${cards} TOOLS`, { exact: true })).toBeVisible()
    await expect(page.getByText(new RegExp(`^${cards} free `))).toBeVisible()
    const listed = await page.locator('main a[href^="/"], a[href^="/"]').evaluateAll(links =>
      new Set(links.filter(a => a.querySelector('ul li')).map(a => a.getAttribute('href'))).size)
    expect(listed).toBe(cards)
  })
}

test('/convert does not claim a file was uploaded', async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('convertdox-uploaded-file', JSON.stringify({ name: 'a.pdf', size: 1024, type: 'application/pdf', lastModified: 0 })))
  await page.goto('/convert?type=pdf&ext=pdf')
  await expect(page.getByRole('heading', { level: 1, name: 'Choose a format to convert to' })).toBeVisible()
  await expect(page.getByText('✓ Selected')).toBeVisible()
  await expect(page.getByText('Uploaded', { exact: false })).toHaveCount(0)
  await expect(page.getByText('Excel', { exact: true })).toHaveCount(0)
})

test('PDF to Excel offers alternatives without accepting uploads or indexing', async ({ page }) => {
  await page.goto('/pdf-to-excel')
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
  await expect(page.getByRole('heading', { level: 1 })).toContainText('not available yet')
  await expect(page.locator('input[type="file"]')).toHaveCount(0)
  const main = page.getByRole('main')
  await expect(main.getByRole('link', { name: 'PDF to Word' })).toHaveAttribute('href', '/pdf-to-word')
  await expect(main.getByRole('link', { name: 'PDF to Text' })).toHaveAttribute('href', '/pdf-to-text')
})

for (const path of ['/ai-resume-improver', '/ai-cover-letter']) {
  test(`${path} asks users to check the facts`, async ({ page }) => {
    await page.goto(path)
    await expect(page.getByText(/Check every fact before using/)).toBeVisible()
  })
}
