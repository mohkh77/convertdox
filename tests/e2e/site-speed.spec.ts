import { test, expect } from '@playwright/test'

// Guards for loading-speed fixes, checked on the HTML the server sends before any JavaScript runs.

test('Split PDF sends the editor screen in the HTML, not a loading placeholder', async ({ request }) => {
  const html = await (await request.get('/split-pdf')).text()
  expect(html).toContain('Split your PDF into individual pages')
  expect(html).toContain('id="pdf-file-input"')
  expect(html).not.toContain('Loading editor')
})

test('Split PDF shows its heading and upload box with JavaScript turned off', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false })
  const page = await context.newPage()
  await page.goto('/split-pdf')
  await expect(page.getByRole('heading', { name: 'Split PDF' })).toBeVisible()
  await expect(page.getByText('Split your PDF into individual pages')).toBeVisible()
  await context.close()
})

for (const path of ['/', '/all-tools', '/split-pdf', '/bmi-calculator']) {
  test(`${path} inlines its stylesheet instead of a render-blocking request`, async ({ request }) => {
    const html = await (await request.get(path)).text()
    expect(html).toMatch(/<style[^>]*data-precedence="next"/)
    expect(html).not.toMatch(/<link[^>]+rel="stylesheet"/)
  })
}
