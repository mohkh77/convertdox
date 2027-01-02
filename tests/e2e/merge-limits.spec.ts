import { test, expect } from '@playwright/test'
import fs from 'node:fs'
import path from 'node:path'

// Four 76 MB PDFs add up to 304 MB, over the 300 MB merge limit. The files are sparse (no data is written),
// so the test needs almost no disk space or memory.
const MB = 1024 * 1024
function bigPdfs(dir: string, count: number, sizeMb: number): string[] {
  fs.mkdirSync(dir, { recursive: true })
  return Array.from({ length: count }, (_, i) => {
    const file = path.join(dir, `large-${i + 1}.pdf`)
    fs.writeFileSync(file, '%PDF-1.4\n')
    fs.truncateSync(file, sizeMb * MB)
    return file
  })
}

const pages = [
  { path: '/merge-pdf', endpoint: '/api/pdf/merge', button: /Merge 4 PDFs/, remove: '×' },
  { path: '/pdf-merge-specific', endpoint: '/api/pdf/merge-specific', button: /Merge 4 PDFs/, remove: '×' },
]

for (const p of pages) {
  test(`${p.path} checks the 300 MB total before uploading`, async ({ page }, testInfo) => {
    const uploads: string[] = []
    await page.route(`**${p.endpoint}`, (route) => { uploads.push(route.request().url()); return route.abort() })
    await page.goto(p.path)
    await expect(page.getByText(/300 MB in total/).first()).toBeVisible()

    await page.locator('input[type="file"]').setInputFiles(bigPdfs(testInfo.outputPath('pdfs'), 4, 76))
    await expect(page.getByTestId('merge-total')).toHaveText('Total: 304.0 MB of 300 MB')
    const tooLarge = page.getByRole('alert').filter({ hasText: 'These PDFs add up to' })
    await expect(tooLarge).toContainText('These PDFs add up to 304.0 MB. You can merge up to 300 MB at a time.')
    const merge = page.getByRole('button', { name: p.button })
    await expect(merge).toBeDisabled()
    await merge.click({ force: true })
    expect(uploads).toEqual([])

    await page.getByRole('button', { name: p.remove, exact: true }).first().click()
    await expect(page.getByTestId('merge-total')).toHaveText('Total: 228.0 MB of 300 MB')
    await expect(tooLarge).toHaveCount(0)
    await expect(page.getByRole('button', { name: /Merge 3 PDFs/ })).toBeEnabled()
  })
}
