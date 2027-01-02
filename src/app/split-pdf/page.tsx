'use client'
import NavBar from '@/components/NavBar'
import PDFEditor from '@/components/PDFEditor/PDFEditor'

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'https://convertdox-backend-production.up.railway.app'

// The editor's first screen (title, description, upload box) is rendered on the server, so it is in the HTML
// and shows before the JavaScript loads. pdf.js itself still loads only in the browser, when a PDF is opened
// (getPdfJs in src/lib/pdf-config.ts), and every other browser API the editor uses runs in event handlers.

export default function SplitPDFPage() {
  function handleComplete(blob: Blob, filename: string) {
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()
    window.URL.revokeObjectURL(url)
  }

  return (
    <>
      <NavBar />
      <PDFEditor
        mode="split"
        features={['delete', 'rotate', 'zoom']}
        toolTitle="Split PDF"
        toolDescription="Split your PDF into individual pages, groups of N pages, or custom ranges. Download the files as a ZIP."
        onComplete={handleComplete}
        backendUrl={BACKEND_URL}
      />
    </>
  )
}
