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

/**
 * Privacy badge under each tool's header (ToolPrivacyBadge). The green `local` tone is only for
 * tools whose data never leaves the browser; anything sent to a server gets the navy `remote` tone.
 */
export type PrivacyBadge = {
  tone: 'local' | 'remote'
  icon: 'shield' | 'lock' | 'ai'
  title: string
  sep: ' — ' | ' · '
  detail: string
}

export const PRIVACY_BADGE: Record<Processing, PrivacyBadge> = {
  'browser-file': { tone: 'local', icon: 'shield', title: 'Runs entirely in your browser', sep: ' — ', detail: 'your file is never uploaded' },
  browser: { tone: 'local', icon: 'shield', title: 'Runs entirely in your browser', sep: ' — ', detail: 'nothing you enter is uploaded' },
  none: { tone: 'local', icon: 'shield', title: 'Runs entirely in your browser', sep: ' — ', detail: 'nothing you enter is uploaded' },
  server: { tone: 'remote', icon: 'lock', title: 'Processed securely on our servers', sep: ' · ', detail: 'deleted within 1 hour · never shared or sold' },
  ai: { tone: 'remote', icon: 'ai', title: 'Your text is sent via our server to OpenAI to generate the result', sep: ' · ', detail: "we don't save it" },
}

/**
 * The badge for the tool at `href`, or undefined when there's nothing honest to show: pages
 * outside the registry, and in-browser tools that call a third-party service.
 */
export function getPrivacyBadge(href: string | null | undefined): PrivacyBadge | undefined {
  if (!href) return undefined
  const tool = TOOLS.find(t => t.href === href)
  if (!tool) return undefined
  const badge = PRIVACY_BADGE[tool.processing]
  if (badge.tone === 'local' && tool.thirdParty) return undefined
  return badge
}

/** The processing type of the tool at `href`, or undefined if it isn't a registered tool. */
export function getProcessing(href: string | null | undefined): Processing | undefined {
  if (!href) return undefined
  return TOOLS.find(t => t.href === href)?.processing
}
