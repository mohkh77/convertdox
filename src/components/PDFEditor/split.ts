import type { PageState, SplitRange, UploadSessionResponse } from '@/types/pdf-editor'

export type SplitMode = 'single' | 'group' | 'custom'
type Range = { start: number; end: number; name: string }
export type SplitPlan = { ranges: Range[]; error: string }

export function planSplit(pages: PageState[], mode: SplitMode, size: string, custom: SplitRange[]): SplitPlan {
  const invalid = (error: string) => ({ ranges: [], error })
  // Count retained pages through each original page to translate inclusive boundaries.
  const kept = [0]
  const remaining: number[] = []
  for (const page of pages) {
    if (!page.toDelete) remaining.push(page.pageNumber)
    kept.push(remaining.length)
  }
  const count = remaining.length
  if (!count) return invalid('All pages are deleted. Restore at least one page.')

  const ranges: Range[] = []
  function add(start: number, end: number) {
    if (start > end) return
    const first = remaining[start - 1]
    const last = remaining[end - 1]
    ranges.push({ start, end, name: `split_${ranges.length + 1}_pages_${first}-${last}.pdf` })
  }
  const valid = (value: string) => Number.isInteger(Number(value)) && Number(value) >= 1 && Number(value) <= pages.length
  if (mode === 'custom') {
    if (!custom.length) return invalid('Add at least one range.')
    for (const [i, { startPage, endPage }] of custom.entries()) {
      const label = `Range ${i + 1}`
      if (!startPage || !endPage) return invalid(`${label} needs both a start and an end page.`)
      if (!valid(startPage) || !valid(endPage)) return invalid(`${label} needs whole page numbers from 1 to ${pages.length}.`)
      if (+startPage > +endPage) return invalid(`${label} starts after its end page.`)
      add(kept[+startPage - 1] + 1, kept[+endPage])
    }
    if (!ranges.length) return invalid('Only deleted pages are in these ranges. Restore a page or change the ranges.')
  } else {
    if (mode === 'group' && !valid(size)) return invalid(`Enter a whole number from 1 to ${pages.length} for pages per PDF.`)
    const step = mode === 'single' ? 1 : Number(size)
    for (let start = 1; start <= count; start += step) add(start, Math.min(count, start + step - 1))
  }
  return { ranges, error: '' }
}

export async function downloadSplit(base: string, session: string, pages: PageState[], plan: SplitPlan) {
  if (plan.error) throw new Error(plan.error)
  const editor = `${base}/api/pdf/editor`
  async function post(path: string, body: FormData | object) {
    const res = await fetch(`${editor}/${path}`, {
      method: 'POST',
      ...(body instanceof FormData ? { body } : {
        headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
      }),
    })
    if (!res.ok) {
      const data = await res.json().catch(() => ({}))
      throw new Error(data.error || 'Could not split this PDF.')
    }
    return res
  }

  // split-ranges only reads the session file. Keep the original intact for undo and repeat downloads.
  let temporary: string | undefined
  try {
    if (pages.some(p => p.toDelete || p.rotation)) {
      const operations = pages.filter(p => !p.toDelete).map(p => ({ originalPage: p.pageNumber, rotation: p.rotation }))
      const edited = await post(`process/${session}`, { operations })
      const form = new FormData()
      form.append('file', await edited.blob(), 'edited.pdf')
      const upload: UploadSessionResponse = await (await post('upload-session', form)).json()
      temporary = upload.sessionId
    }
    const zip = await post(`split-ranges/${temporary ?? session}`, { ranges: plan.ranges })
    return await zip.blob()
  } finally {
    if (temporary) {
      // The backend also expires sessions if cleanup fails.
      void fetch(`${editor}/delete-session/${temporary}`, { method: 'POST' }).catch(() => {})
    }
  }
}
