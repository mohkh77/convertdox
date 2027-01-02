// Merge PDF and Merge Specific Pages send every PDF to the server in one upload. The server refuses
// merges whose PDFs add up to more than 300 MB (MERGE_MAX_TOTAL_MB in the backend's src/routes/pdf.ts),
// so the browser checks the total first and says so before anything is uploaded.
// MB here means 1024 × 1024 bytes, as on the server.

export const MERGE_MAX_TOTAL_MB = 300
export const MERGE_MAX_TOTAL_BYTES = MERGE_MAX_TOTAL_MB * 1024 * 1024

export const totalBytes = (files: readonly { size: number }[]): number => files.reduce((sum, f) => sum + f.size, 0)

export const formatMb = (bytes: number): string => `${(bytes / (1024 * 1024)).toFixed(1)} MB`

/** The message to show when the PDFs add up to more than the limit, or '' when they fit. */
export function mergeTotalError(files: readonly { size: number }[]): string {
  const total = totalBytes(files)
  if (total <= MERGE_MAX_TOTAL_BYTES) return ''
  // Round up, so a total just over the limit never reads as "300.0 MB".
  const shown = `${(Math.ceil((total / (1024 * 1024)) * 10) / 10).toFixed(1)} MB`
  return `These PDFs add up to ${shown}. You can merge up to ${MERGE_MAX_TOTAL_MB} MB at a time. ` +
    'Remove a PDF or compress large PDFs first. Nothing has been uploaded.'
}
