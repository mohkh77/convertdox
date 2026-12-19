'use client'

import type { ReactNode } from 'react'
import { usePathname } from 'next/navigation'
import { getPrivacyBadge, type PrivacyBadge } from '@/lib/file-handling'

// Privacy badge for the current tool, worded by its `processing` type in the registry
// (src/lib/tools.ts → PRIVACY_BADGE in src/lib/file-handling.ts). Styles live in globals.css.
// Renders nothing on pages outside the registry or when there's no honest claim to make.

const ICONS: Record<PrivacyBadge['icon'], ReactNode> = {
  // Shield with a tick
  shield: (
    <path d="M12 3 5 6v5c0 4.4 3 8.3 7 9.5 4-1.2 7-5.1 7-9.5V6l-7-3Zm-1.2 12.6-3.3-3.3 1.4-1.4 1.9 1.9 4.5-4.5 1.4 1.4-5.9 5.9Z" />
  ),
  // Padlock
  lock: (
    <path d="M17 9h-1V7a4 4 0 0 0-8 0v2H7a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2Zm-7-2a2 2 0 1 1 4 0v2h-4V7Zm3 9.7V18h-2v-1.3a2 2 0 1 1 2 0Z" />
  ),
  // Sparkle
  ai: (
    <path d="M12 2.5 13.9 8a3 3 0 0 0 2.1 2.1l5.5 1.9-5.5 1.9a3 3 0 0 0-2.1 2.1L12 21.5 10.1 16A3 3 0 0 0 8 13.9L2.5 12 8 10.1A3 3 0 0 0 10.1 8L12 2.5Z" />
  ),
}

export default function ToolPrivacyBadge() {
  const badge = getPrivacyBadge(usePathname())
  if (!badge) return null
  return (
    <p className={`cdx-privacy-badge cdx-privacy-${badge.tone}`}>
      <span className="cdx-privacy-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">{ICONS[badge.icon]}</svg>
      </span>
      <span>
        <strong>{badge.title}</strong>
        <span className="cdx-privacy-sep">{badge.sep}</span>
        <span className="cdx-privacy-detail">{badge.detail}</span>
      </span>
    </p>
  )
}
