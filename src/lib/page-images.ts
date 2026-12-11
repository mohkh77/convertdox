// PDF to JPG / PDF to PNG: the server returns a single image for a one-page PDF and a ZIP
// (one image per page) for longer PDFs. Name the download after the uploaded PDF and after
// what actually came back, so a single image is never saved with a .zip name.
export type PageImagesResult = 'image' | 'zip'

export function pageImagesDownload(
  pdfName: string,
  contentType: string | null,
  imageExt: 'jpg' | 'png',
): { fileName: string; result: PageImagesResult } {
  const base = pdfName.replace(/\.pdf$/i, '') || 'document'
  return contentType?.includes('zip')
    ? { fileName: `${base}-pages.zip`, result: 'zip' }
    : { fileName: `${base}.${imageExt}`, result: 'image' }
}
