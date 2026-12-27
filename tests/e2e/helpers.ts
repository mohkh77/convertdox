import type { Page } from '@playwright/test'
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'

export const BACKEND_HOST = 'convertdox-backend-production.up.railway.app'

/**
 * Generates a small real PDF in memory, so browser tests never rely on fixture binaries.
 */
export async function makePdf(pageCount = 2): Promise<Buffer> {
  const doc = await PDFDocument.create()
  const font = await doc.embedFont(StandardFonts.Helvetica)
  for (let i = 1; i <= pageCount; i++) {
    const page = doc.addPage([595, 842])
    page.drawText(`Test page ${i}`, {
      x: 72,
      y: 760,
      size: 24,
      font,
      color: rgb(0.06, 0.16, 0.29),
    })
  }
  return Buffer.from(await doc.save())
}

export function pdfUpload(pageCount = 2, name = 'sample.pdf') {
  return async () => ({
    name,
    mimeType: 'application/pdf',
    buffer: await makePdf(pageCount),
  })
}

/**
 * Intercepts every request made by the page:
 * - local app requests are allowed through
 * - backend requests are answered with local fakes
 * - all other external hosts are aborted
 * This guarantees tests never reach the live backend, OpenAI, or analytics.
 */
export async function installNetworkGuard(page: Page) {
  await page.context().route('**/*', async (route) => {
    const request = route.request()
    const url = new URL(request.url())
    const host = url.hostname

    if (host === '127.0.0.1' || host === 'localhost') {
      return route.continue()
    }

    if (host === BACKEND_HOST) {
      if (url.pathname === '/api/pdf/editor/upload-session') {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            sessionId: 'test-session',
            pageCount: 3,
            fileName: 'sample.pdf',
            fileSize: 1234,
          }),
        })
      }
      if (url.pathname === '/api/ai/grammar') {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ corrected: 'This sentence is grammatically correct.' }),
        })
      }
      return route.fulfill({
        status: 404,
        contentType: 'application/json',
        body: JSON.stringify({ error: `Unhandled fake backend route: ${url.pathname}` }),
      })
    }

    return route.abort()
  })
}
