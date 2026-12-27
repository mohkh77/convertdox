'use client'

// pdf.js is loaded lazily, and only in the browser. We use its "legacy" build, which supports
// older browsers than the default build: Chrome 125+, Safari 18+ and Firefox ESR (pdf.js 6).
// The worker and the files pdf.js fetches while reading a PDF (character maps, standard fonts,
// image decoders, colour profile) are copied to public/pdfjs/<version>/ by
// scripts/copy-pdf-worker.js, from the same pdfjs-dist package, so library and worker always match.

type PdfJs = typeof import('pdfjs-dist/legacy/build/pdf.mjs')

let pdfjs: Promise<PdfJs> | null = null

/** The browser is too old for this pdf.js build. */
export class PdfBrowserSupportError extends Error {
  constructor() {
    super('Your browser is too old to show PDFs here. Please update it (Chrome 125, Safari 18, Firefox ESR or newer) and try again.')
    this.name = 'PdfBrowserSupportError'
  }
}

const assetBase = (version: string) => `/pdfjs/${version}/`

export function getPdfJs(): Promise<PdfJs> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('PDF.js can only be used in the browser'))
  }
  pdfjs ??= (async () => {
    // pdf.js 6 relies on AbortSignal.any() without a polyfill, even in the legacy build.
    if (typeof AbortSignal === 'undefined' || typeof AbortSignal.any !== 'function') throw new PdfBrowserSupportError()
    let lib: PdfJs
    try {
      lib = await import('pdfjs-dist/legacy/build/pdf.mjs')
    } catch (err) {
      // A SyntaxError or missing built-in here means the browser can't run this build.
      if (err instanceof SyntaxError || err instanceof TypeError || err instanceof ReferenceError) throw new PdfBrowserSupportError()
      throw err
    }
    lib.GlobalWorkerOptions.workerSrc = `${assetBase(lib.version)}pdf.worker.min.mjs`
    return lib
  })()
  // Let a later call retry if loading failed (for example a network error on a chunk).
  pdfjs.catch(() => { pdfjs = null })
  return pdfjs
}

/** Starts loading a PDF from memory, with every pdf.js data file served from our own site. */
export async function openPdf(data: ArrayBuffer | Uint8Array) {
  const lib = await getPdfJs()
  const base = assetBase(lib.version)
  return lib.getDocument({
    data,
    cMapUrl: `${base}cmaps/`,
    cMapPacked: true,
    standardFontDataUrl: `${base}standard_fonts/`,
    wasmUrl: `${base}wasm/`,
    iccUrl: `${base}iccs/`,
  })
}

/** True when a render was cancelled on purpose (a newer render replaced it). */
export const isRenderCancelled = (err: unknown) =>
  (err as { name?: string } | null)?.name === 'RenderingCancelledException'

/** A message for the user explaining why a PDF could not be opened. */
export function pdfErrorMessage(err: unknown): string {
  const name = (err as { name?: string } | null)?.name
  if (err instanceof PdfBrowserSupportError) return err.message
  if (name === 'PasswordException') return 'This PDF is password-protected. Remove the password, then open it again.'
  if (name === 'InvalidPDFException') return 'Could not open this PDF. The file is damaged or is not a PDF.'
  return 'Could not open this PDF.'
}

export type { PDFDocumentProxy, PDFPageProxy, PageViewport, RenderTask } from 'pdfjs-dist/legacy/build/pdf.mjs'
