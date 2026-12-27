import { expect, test, type Page } from '@playwright/test'
import { installNetworkGuard } from './helpers'
import { tinySegmentationModel } from './tiny-onnx'

// Background Remover browser tests. The real 98 MB model is never downloaded: Hugging Face
// requests are answered by the test, and the success path runs a tiny stand-in model
// placed in Cache Storage under the real model URL.
const MODEL_URL = 'https://huggingface.co/studioludens/birefnet-lite-512/resolve/4a3c40c36c94093cc1e724d9ea428b8fa4b57dc7/onnx/model_fp16.onnx'
const MODEL_CACHE = 'convertdox-bg-remove-model-v1'
const PHONE_MESSAGE = "Background Remover needs a computer for now. We're working on a phone version."
const IPHONE_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1'

/** Records every request to Hugging Face and to our ONNX Runtime files (including from the worker). */
function watchRequests(page: Page) {
  const seen = { model: [] as string[], runtime: [] as string[] }
  page.context().on('request', r => {
    const url = r.url()
    if (url.includes('huggingface.co')) seen.model.push(url)
    if (url.includes('/ort/')) seen.runtime.push(new URL(url).pathname)
  })
  return seen
}

/** Draws a test photo in the browser: a white rectangle on black. */
async function photo(page: Page, width: number, height: number, name = 'photo.png') {
  const b64 = await page.evaluate(([w, h]) => {
    const c = document.createElement('canvas')
    c.width = w; c.height = h
    const ctx = c.getContext('2d')!
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#fff'; ctx.fillRect(w / 4, h / 4, w / 2, h / 2)
    return c.toDataURL('image/png').split(',')[1]
  }, [width, height])
  return { name, mimeType: 'image/png', buffer: Buffer.from(b64, 'base64') }
}

async function seedTinyModel(page: Page) {
  await page.evaluate(async ([url, cacheName, bytes]) => {
    const cache = await caches.open(cacheName as string)
    await cache.put(url as string, new Response(new Uint8Array(bytes as number[])))
  }, [MODEL_URL, MODEL_CACHE, [...tinySegmentationModel()]])
}

async function openTool(page: Page) {
  await installNetworkGuard(page)
  await page.goto('/bg-remove')
  await expect(page.getByRole('heading', { name: 'Background Remover', level: 1 })).toBeVisible()
}

test.describe('Background Remover on a computer', () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'Phones and tablets get the phone message instead (tested below).')
  })

  test('removes the background with the runtime from our site, at the original size, twice in a row', async ({ page }) => {
    const seen = watchRequests(page)
    await openTool(page)
    await seedTinyModel(page)

    for (const [w, h] of [[300, 200], [120, 260]]) {
      await page.locator('input[type=file]').setInputFiles(await photo(page, w, h))
      await page.getByRole('button', { name: /Remove Background/ }).click()
      const result = page.getByTestId('bg-result')
      await expect(result).toBeVisible({ timeout: 45_000 })
      await expect(page.getByTestId('bg-confirm')).toHaveCount(0) // cached: no download prompt
      await expect(result).toHaveAttribute('data-width', String(w))
      await expect(result).toHaveAttribute('data-height', String(h))

      // The PNG keeps the original size, the bright subject and a transparent background.
      const pixels = await result.evaluate(async (img: HTMLImageElement) => {
        const blob = await (await fetch(img.src)).blob()
        const bitmap = await createImageBitmap(blob)
        const c = new OffscreenCanvas(bitmap.width, bitmap.height)
        const ctx = c.getContext('2d')!
        ctx.drawImage(bitmap, 0, 0)
        const alpha = (x: number, y: number) => ctx.getImageData(x, y, 1, 1).data[3]
        return { type: blob.type, w: bitmap.width, h: bitmap.height, corner: alpha(2, 2), centre: alpha(bitmap.width / 2, bitmap.height / 2) }
      })
      expect(pixels).toMatchObject({ type: 'image/png', w, h })
      expect(pixels.corner).toBeLessThan(10)
      expect(pixels.centre).toBeGreaterThan(245)

      const download = page.waitForEvent('download')
      await page.getByRole('button', { name: /Download PNG/ }).click()
      expect((await download).suggestedFilename()).toBe('background-removed.png')
      await page.getByRole('button', { name: /Start Over/ }).click()
    }

    expect(seen.model).toEqual([])
    expect(seen.runtime).toEqual(expect.arrayContaining(['/ort/1.31.1/ort.webgpu.min.mjs', '/ort/1.31.1/ort-wasm-simd-threaded.asyncify.wasm']))
  })

  test('asks before the ~100 MB download, shows progress, and Cancel stops it', async ({ page }) => {
    const seen = watchRequests(page)
    await openTool(page)
    let releaseModel = () => {}
    await page.context().route(MODEL_URL, route => new Promise<void>(resolve => {
      releaseModel = () => { void route.abort().catch(() => {}); resolve() }
    }))

    await page.locator('input[type=file]').setInputFiles(await photo(page, 200, 200))
    await page.getByRole('button', { name: /Remove Background/ }).click()
    const confirm = page.getByTestId('bg-confirm')
    await expect(confirm).toContainText('about 100 MB')
    await expect(confirm).toContainText('98.5 MB')
    await expect(confirm).toContainText('Hugging Face')
    expect(seen.model).toEqual([]) // nothing downloads before the visitor agrees

    await page.getByRole('button', { name: 'Download model and remove background' }).click()
    const progress = page.getByTestId('bg-progress')
    await expect(progress).toContainText('Downloading the AI model')
    await expect(progress.getByRole('progressbar')).toBeVisible()
    await expect(progress).toContainText('of 98.5 MB')
    await expect.poll(() => seen.model.length).toBeGreaterThan(0)

    await progress.getByRole('button', { name: 'Cancel' }).click()
    await expect(page.getByTestId('bg-notice')).toHaveText('Download cancelled. Nothing was saved.')
    await expect(progress).toHaveCount(0)
    await expect(page.getByRole('button', { name: /Remove Background/ })).toBeEnabled()
    const cached = await page.evaluate(async c => (await (await caches.open(c)).keys()).map(r => r.url), MODEL_CACHE)
    expect(cached).not.toContain(MODEL_URL)
    releaseModel()
  })

  test('a damaged or incomplete model download is rejected and never cached', async ({ page }) => {
    await openTool(page)
    await page.context().route(MODEL_URL, route => route.fulfill({ status: 200, contentType: 'application/octet-stream', body: Buffer.alloc(4096, 7) }))
    await page.locator('input[type=file]').setInputFiles(await photo(page, 200, 200))
    await page.getByRole('button', { name: /Remove Background/ }).click()
    await page.getByRole('button', { name: 'Download model and remove background' }).click()
    await expect(page.getByTestId('bg-error')).toContainText('incomplete or damaged')
    const cached = await page.evaluate(async c => (await (await caches.open(c)).keys()).map(r => r.url), MODEL_CACHE)
    expect(cached).not.toContain(MODEL_URL)
  })

  test('shows a clear message when the model host cannot be reached', async ({ page }) => {
    await openTool(page)
    await page.context().route(MODEL_URL, route => route.abort('connectionfailed'))
    await page.locator('input[type=file]').setInputFiles(await photo(page, 200, 200))
    await page.getByRole('button', { name: /Remove Background/ }).click()
    await page.getByRole('button', { name: 'Download model and remove background' }).click()
    await expect(page.getByTestId('bg-error')).toContainText("The model couldn't be downloaded. Check your internet connection")
  })

  test('offline before the first download: explains instead of trying', async ({ page }) => {
    const seen = watchRequests(page)
    await openTool(page)
    await page.locator('input[type=file]').setInputFiles(await photo(page, 200, 200))
    await page.context().setOffline(true)
    await page.getByRole('button', { name: /Remove Background/ }).click()
    await expect(page.getByTestId('bg-error')).toContainText("You're offline")
    await expect(page.getByTestId('bg-confirm')).toHaveCount(0)
    expect(seen.model).toEqual([])
    await page.context().setOffline(false)
  })

  test('unsupported and very large photos get clear messages', async ({ page }) => {
    await openTool(page)
    await page.locator('input[type=file]').setInputFiles({ name: 'fake.png', mimeType: 'image/png', buffer: Buffer.from('this is not a picture') })
    await page.getByRole('button', { name: /Remove Background/ }).click()
    await expect(page.getByTestId('bg-error')).toContainText("This photo can't be opened")

    // A PNG header that claims 20,000 x 20,000 pixels is refused before decoding.
    const header = Buffer.alloc(33)
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(header, 0)
    header.writeUInt32BE(13, 8); header.write('IHDR', 12, 'ascii'); header.writeUInt32BE(20000, 16); header.writeUInt32BE(20000, 20)
    await page.locator('input[type=file]').setInputFiles({ name: 'huge.png', mimeType: 'image/png', buffer: header })
    await page.getByRole('button', { name: /Remove Background/ }).click()
    await expect(page.getByTestId('bg-error')).toContainText('This photo is too large')
  })

  test('low-memory devices are told before anything downloads', async ({ page }) => {
    const seen = watchRequests(page)
    await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'deviceMemory', { get: () => 2 }))
    await openTool(page)
    await page.locator('input[type=file]').setInputFiles(await photo(page, 200, 200))
    await page.getByRole('button', { name: /Remove Background/ }).click()
    await expect(page.getByTestId('bg-error')).toContainText("doesn't have enough free memory")
    expect(seen.model).toEqual([])
    expect(seen.runtime).toEqual([])
  })
})

test.describe('Background Remover on a phone', () => {
  test.use({ userAgent: IPHONE_UA, viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true })

  test('shows the phone message at 375px and never downloads the model', async ({ page }) => {
    const seen = watchRequests(page)
    await openTool(page)
    await expect(page.getByTestId('bg-phone-message')).toHaveText(new RegExp(PHONE_MESSAGE.replace(/[.']/g, '.')))
    await expect(page.getByText('Drop your image here')).toHaveCount(0)
    await expect(page.getByRole('button', { name: /Remove Background/ })).toHaveCount(0)
    await page.waitForTimeout(500)
    expect(seen.model).toEqual([])
    expect(seen.runtime).toEqual([])
  })
})

test('third-party notices are public and linked from the footer', async ({ page }) => {
  await installNetworkGuard(page)
  await page.goto('/')
  await page.getByRole('contentinfo').getByRole('link', { name: 'Third-Party Notices' }).click()
  await expect(page).toHaveURL(/\/third-party-notices$/)
  await expect(page.getByRole('heading', { name: 'Third-Party Notices', level: 1 })).toBeVisible()
  for (const text of ['BiRefNet Lite', 'Copyright (c) 2024 ZhengPeng', 'Studio Ludens', 'ONNX Runtime Web 1.31.1', 'Copyright (c) Microsoft Corporation', 'BG0', 'Apache License, Version 2.0']) {
    await expect(page.getByText(text, { exact: false }).first()).toBeVisible()
  }
  for (const file of ['onnxruntime-ThirdPartyNotices.txt', 'BG0-Apache-2.0-LICENSE.txt', 'BiRefNet-LICENSE.txt']) {
    const res = await page.request.get(`/third-party/${file}`)
    expect(res.status(), file).toBe(200)
  }
})

/** Counts full page loads of /bg-remove and client-side (RSC) fetches of it. */
function watchBgRemoveLoads(page: Page) {
  const seen = { documents: 0, clientSide: 0 }
  page.on('request', r => {
    const url = new URL(r.url())
    if (url.pathname !== '/bg-remove') return
    if (r.resourceType() === 'document') seen.documents++
    else if (url.searchParams.has('_rsc') || r.headers()['rsc']) seen.clientSide++
  })
  return seen
}
/** crossOriginIsolated of the current document; null while a reload is replacing it. */
const isolated = (page: Page) => page.evaluate(() => window.crossOriginIsolated).catch(() => null)

test.describe('Background Remover cross-origin isolation', () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'Phones are covered by their own test below.')
  })

  test('arriving from /all-tools ends cross-origin isolated after exactly one reload', async ({ page }) => {
    await installNetworkGuard(page)
    await page.goto('/all-tools')
    const loads = watchBgRemoveLoads(page)
    await page.locator('a[href="/bg-remove"]').first().click()
    await expect(page).toHaveURL(/\/bg-remove$/)
    await expect.poll(() => isolated(page), { timeout: 20_000 }).toBe(true)
    await page.waitForTimeout(2_000) // a reload loop would show up here
    expect(loads.clientSide).toBeGreaterThan(0) // the link really was an in-site navigation
    expect(loads.documents).toBe(1) // ...followed by one full reload
    expect(await isolated(page)).toBe(true)
    await expect(page.getByText('Drop your image here')).toBeVisible()
  })

  test('opening /bg-remove directly does not reload', async ({ page }) => {
    await installNetworkGuard(page)
    const loads = watchBgRemoveLoads(page)
    await page.goto('/bg-remove')
    await page.waitForTimeout(2_000)
    expect(loads.documents).toBe(1)
    expect(await isolated(page)).toBe(true)
  })

  test('if isolation is unavailable it reloads only once and still works with one thread', async ({ page }) => {
    await installNetworkGuard(page)
    // Strip the isolation headers, like a browser or proxy that doesn't honour them.
    await page.context().route('**/bg-remove', async route => {
      if (route.request().resourceType() !== 'document') return route.fallback()
      const response = await route.fetch()
      const headers = { ...response.headers() }
      delete headers['cross-origin-opener-policy']
      delete headers['cross-origin-embedder-policy']
      await route.fulfill({ response, headers })
    })
    await page.goto('/all-tools')
    const loads = watchBgRemoveLoads(page)
    await page.locator('a[href="/bg-remove"]').first().click()
    await expect(page).toHaveURL(/\/bg-remove$/)
    await expect.poll(() => loads.documents, { timeout: 20_000 }).toBe(1)
    await page.waitForTimeout(3_000)
    expect(loads.documents).toBe(1) // no reload loop
    expect(await isolated(page)).toBe(false)

    await seedTinyModel(page)
    await page.locator('input[type=file]').setInputFiles(await photo(page, 160, 120))
    await page.getByRole('button', { name: /Remove Background/ }).click()
    const result = page.getByTestId('bg-result')
    await expect(result).toBeVisible({ timeout: 45_000 })
    await expect(result).toHaveAttribute('data-threads', '1')
  })
})

test.describe('Background Remover isolation on a phone', () => {
  test.use({ userAgent: IPHONE_UA, viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true })

  test('arriving from /all-tools on a phone does not reload', async ({ page }) => {
    await installNetworkGuard(page)
    await page.goto('/all-tools')
    const loads = watchBgRemoveLoads(page)
    await page.evaluate(() => (document.querySelector('a[href="/bg-remove"]') as HTMLAnchorElement).click())
    await expect(page).toHaveURL(/\/bg-remove$/)
    await expect(page.getByTestId('bg-phone-message')).toBeVisible()
    await page.waitForTimeout(2_000)
    expect(loads.documents).toBe(0)
  })
})
