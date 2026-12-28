import { expect, test } from '@playwright/test'
import { installNetworkGuard } from './helpers'

// The shared menu (NavBar) and the page around it must fit small phone screens without
// sideways scrolling. Runs in Chromium (desktop project) and WebKit.
const WIDTHS = [320, 375, 430]
const PAGES = [
  ['home', '/'],
  ['tool', '/pdf-to-jpg'],
  ['tool category', '/tools/text'],
  ['blog post', '/blog/how-to-count-words-online'],
  ['legal page', '/privacy-policy'],
] as const

test.beforeEach(async ({ page }) => { await installNetworkGuard(page) })

for (const width of WIDTHS) {
  for (const [kind, path] of PAGES) {
    test(`${kind} ${path} fits a ${width}px screen with the menu working`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 })
      await page.goto(path)
      const nav = page.locator('nav').first()
      await expect(nav).toBeVisible()

      const sizes = await page.evaluate(() => {
        const navEl = document.querySelector('nav')!
        const right = Math.max(...[...navEl.querySelectorAll('*')].map(e => e.getBoundingClientRect().right))
        return { viewport: document.documentElement.clientWidth, page: document.documentElement.scrollWidth, navRight: right }
      })
      expect(sizes.page, 'page scrolls sideways').toBeLessThanOrEqual(sizes.viewport)
      expect(sizes.navRight, 'menu wider than screen').toBeLessThanOrEqual(sizes.viewport)

      const search = page.getByRole('textbox', { name: /Search .* tools/ })
      await expect(search).toBeVisible()
      expect((await search.boundingBox())!.width).toBeGreaterThanOrEqual(80)

      const toggle = page.getByRole('button', { name: 'Toggle menu' })
      await expect(toggle).toBeVisible()
      await toggle.click()
      await expect(nav.locator('summary', { hasText: 'PDF Tools' })).toBeVisible()
      const opened = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
      expect(opened, 'open menu scrolls sideways').toBeLessThanOrEqual(0)
    })
  }
}
