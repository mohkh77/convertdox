'use client'

import { usePathname } from 'next/navigation'
import { FILE_HANDLING, getProcessing } from '@/lib/file-handling'

// One-line data-handling note for the current tool, worded by its `processing` type in the registry.
// Renders nothing for tools that make no claim (calculators, generators) or pages outside the registry.
export default function FileHandlingNote() {
  const processing = getProcessing(usePathname())
  if (!processing || processing === 'none') return null
  return (
    <div style={{ display:'flex', alignItems:'center', gap:'8px', background:'#F0FDF4', border:'1.5px solid #BBF7D0', borderRadius:'10px', padding:'10px 14px', marginBottom:'16px', fontSize:'13px', color:'#166534', lineHeight:1.5 }}>
      <span style={{ fontSize:'16px', flexShrink:0 }}>🔒</span>
      <span>{FILE_HANDLING[processing]}</span>
    </div>
  )
}
