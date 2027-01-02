import { expect, test, type Page } from '@playwright/test'
import { installNetworkGuard, makePdf } from './helpers'

// Phone layouts for pages that once had no site header (All Tools, Split PDF) or whose line items
// were squeezed off the screen (Invoice, Purchase Order, Receipt). Runs in Chromium and WebKit.
const WIDTHS = [320, 375, 430]
const PAGES = ['/all-tools', '/split-pdf', '/invoice-generator', '/purchase-order-generator', '/receipt-generator']
const LINE_ITEM_PAGES = new Set(['/invoice-generator', '/purchase-order-generator', '/receipt-generator'])

test.beforeEach(async ({ page }) => { await installNetworkGuard(page) })

async function expectNoSidewaysScroll(page: Page) {
  const sizes = await page.evaluate(() => ({ viewport: document.documentElement.clientWidth, page: document.documentElement.scrollWidth }))
  expect(sizes.page, 'page scrolls sideways').toBeLessThanOrEqual(sizes.viewport)
}

async function expectHeaderAtTop(page: Page) {
  const nav = page.locator('nav').first()
  await expect(nav).toBeVisible()
  await expect(nav.getByRole('link', { name: /ConvertDox/ }).first()).toBeVisible()
  await expect(page.getByRole('textbox', { name: /Search .* tools/ })).toBeVisible()
  expect((await nav.boundingBox())!.y).toBeLessThanOrEqual(0.5)
}

for (const width of WIDTHS) {
  for (const path of PAGES) {
    test(`${path} at ${width}px: header visible, no sideways scrolling${LINE_ITEM_PAGES.has(path) ? ', Description at least 200px' : ''}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 })
      await page.goto(path)
      await expectHeaderAtTop(page)
      await expectNoSidewaysScroll(page)

      if (LINE_ITEM_PAGES.has(path)) {
        const description = page.getByRole('textbox', { name: 'Description' }).first()
        await expect(description).toBeVisible()
        expect((await description.boundingBox())!.width).toBeGreaterThanOrEqual(200)
        // A second item must lay out the same way, with its remove button on screen.
        await page.getByRole('button', { name: /Add Item/ }).click()
        await expect(page.getByRole('textbox', { name: 'Description' })).toHaveCount(2)
        const remove = page.getByRole('button', { name: 'Remove item 2' })
        await expect(remove).toBeVisible()
        expect((await remove.boundingBox())!.x + (await remove.boundingBox())!.width).toBeLessThanOrEqual(width)
        await expectNoSidewaysScroll(page)
      }
    })
  }
}

test('line items keep their one-row layout on a desktop screen', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('/invoice-generator')
  const description = page.getByRole('textbox', { name: 'Description' }).first()
  const qty = page.getByRole('spinbutton', { name: 'Quantity' }).first()
  const [d, q] = [(await description.boundingBox())!, (await qty.boundingBox())!]
  expect(Math.abs(d.y - q.y), 'Description and Qty share a row').toBeLessThan(2)
  expect(q.x).toBeGreaterThan(d.x + d.width)
  await expect(page.getByText('Unit Price', { exact: true }).first()).toBeVisible()
})

// The Split PDF editor has its own sticky header, which must sit directly below the sticky site
// header when the page is scrolled, not under it.
for (const width of [...WIDTHS, 1280]) {
  test(`Split PDF editor header stays below the site header at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 700 })
    await page.route('**/api/pdf/editor/upload-session', route => route.fulfill({
      status: 200, contentType: 'application/json',
      body: JSON.stringify({ sessionId: 'test-session', pageCount: 6, fileName: 'sample.pdf', fileSize: 1000 }),
    }))
    await page.goto('/split-pdf')
    await page.locator('#pdf-file-input').setInputFiles({ name: 'sample.pdf', mimeType: 'application/pdf', buffer: await makePdf(6) })
    const editorHeader = page.getByText('sample.pdf · 6 pages')
    await expect(editorHeader).toBeVisible()

    await page.mouse.wheel(0, 1500)
    await page.waitForTimeout(300)
    const layout = await page.evaluate(() => {
      const nav = document.querySelector('nav')!.getBoundingClientRect()
      const label = [...document.querySelectorAll('div')].find(d => d.textContent?.startsWith('📄 sample.pdf'))!
      let header: HTMLElement = label
      while (header && getComputedStyle(header).position !== 'sticky') header = header.parentElement!
      const box = header.getBoundingClientRect()
      return { scrolled: scrollY, navBottom: nav.bottom, headerTop: box.top, headerBottom: box.bottom, navZ: Number(getComputedStyle(document.querySelector('nav')!).zIndex), headerZ: Number(getComputedStyle(header).zIndex) }
    })
    expect(layout.scrolled, 'the page scrolled').toBeGreaterThan(100)
    expect(Math.abs(layout.headerTop - layout.navBottom), 'editor header starts where the site header ends').toBeLessThan(2)
    expect(layout.navZ).toBeGreaterThan(layout.headerZ)
    await expect(page.locator('nav').first()).toBeInViewport()
    await expect(editorHeader).toBeInViewport()
    await expectNoSidewaysScroll(page)

    // The zoom panel (also sticky) opens below both headers and, on a phone, within the screen.
    await page.route('**/api/pdf/editor/page-image/**', route => route.fulfill({ status: 404, body: '' }))
    await page.getByTitle('View full page').first().click()
    const panel = page.locator('.cdx-zoom-panel')
    await expect(panel).toBeVisible()
    await expect(page.getByText(/Loading previews/)).toHaveCount(0)
    await page.waitForTimeout(300)
    // Measured together: the editor header shrinks once the "Loading previews" text goes.
    const open = await page.evaluate(() => {
      const label = [...document.querySelectorAll('div')].find(d => d.textContent?.startsWith('📄 sample.pdf'))!
      let header: HTMLElement = label
      while (header && getComputedStyle(header).position !== 'sticky') header = header.parentElement!
      const p = document.querySelector('.cdx-zoom-panel')!.getBoundingClientRect()
      return { headerBottom: header.getBoundingClientRect().bottom, panelTop: p.top, panelRight: p.right }
    })
    expect(open.panelTop, 'zoom panel starts below the editor header').toBeGreaterThanOrEqual(open.headerBottom - 1)
    expect(open.panelRight).toBeLessThanOrEqual(width)
    await expectNoSidewaysScroll(page)
  })
}

// Header search uses the home page's word-by-word search (searchTools), with a way out when nothing matches.
for (const width of [375, 1280]) {
  test(`header search finds tools word by word at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await page.goto('/merge-pdf')
    const search = page.getByRole('textbox', { name: /Search .* tools/ })
    const cases: [string, RegExp][] = [['qr code', /QR Code Generator/], ['jpg pdf', /JPG to PDF/], ['shrink image', /Compress Image/]]
    for (const [query, expected] of cases) {
      await search.fill(query)
      await expect(page.getByRole('button', { name: expected }).first(), query).toBeVisible()
    }
    await search.fill('zzqqxx')
    await expect(page.getByRole('status').filter({ hasText: 'No tools match "zzqqxx"' })).toBeVisible()
    const allTools = page.getByRole('link', { name: /Browse all \d+ tools/ })
    await expect(allTools).toHaveAttribute('href', '/all-tools')
    await allTools.click()
    await expect(page).toHaveURL(/\/all-tools$/)

    await search.fill('jpg pdf')
    await search.press('Enter')
    await expect(page).toHaveURL(/\/(pdf-to-jpg|jpg-to-pdf)$/)
  })
}
