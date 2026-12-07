import { TOOLS, type Processing } from './tools'

// Single source of truth for what we tell users about their files and data.
// Each tool's `processing` value in src/lib/tools.ts picks its line. Keep the wording here in step
// with what the backend actually does: uploads are deleted 5 s after the response, and a sweep
// removes anything left over.

type Claim = Exclude<Processing, 'none'>

/** Full sentence for a tool, shown in notices and FAQ answers. */
export const FILE_HANDLING: Record<Claim, string> = {
  server: 'Files are automatically deleted from our servers within 1 hour.',
  ai: "Your text is sent to our server and to OpenAI to generate the result. We don't save it.",
  'browser-file': 'Files are processed in your browser and never uploaded.',
  browser: 'Everything you enter is processed in your browser and never uploaded.',
}

/** Short form for trust-strip chips. */
export const FILE_HANDLING_CHIP: Record<Claim, string> = {
  server: 'Files deleted within 1 hour',
  ai: 'Sent to OpenAI, not saved',
  'browser-file': 'Files never uploaded',
  browser: 'Never uploaded',
}

/** Site-wide statement (footer, site metadata, About, home), where tools of every kind are in scope. */
export const SITE_FILE_HANDLING =
  'Many tools run entirely in your browser. Files you upload are deleted from our servers within 1 hour.'

/** Short site-wide form for chips and tight meta descriptions. */
export const SITE_FILE_HANDLING_SHORT = 'Uploaded files deleted within 1 hour'

/** The processing type of the tool at `href`, or undefined if it isn't a registered tool. */
export function getProcessing(href: string | null | undefined): Processing | undefined {
  if (!href) return undefined
  return TOOLS.find(t => t.href === href)?.processing
}
