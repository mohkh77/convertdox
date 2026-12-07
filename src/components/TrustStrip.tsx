'use client'

import { usePathname } from 'next/navigation'
import { FILE_HANDLING_CHIP, getProcessing } from '@/lib/file-handling'

// The file-handling chip comes from the tool's `processing` type in the registry. Calculators,
// generators and pages that aren't a single tool (category pages) get no file claim.
export default function TrustStrip() {
  const processing = getProcessing(usePathname())
  const items = [
    ...(processing && processing !== 'none' ? [{ icon:'🔒', text:FILE_HANDLING_CHIP[processing] }] : []),
    { icon:'🛡', text:'HTTPS encrypted' },
    { icon:'🆓', text:'100% free, no signup' },
  ]
  return (
    <div style={{ maxWidth:'1100px',margin:'0 auto',padding:'16px 24px 0' }}>
      <div style={{ background:'#F0FDF4',border:'1.5px solid #BBF7D0',borderRadius:'12px',padding:'12px 16px',display:'flex',alignItems:'center',gap:'14px',flexWrap:'wrap',justifyContent:'center' }}>
        {items.map(item => (
          <span key={item.text} style={{ fontSize:'13px',color:'#166534',fontWeight:600,display:'flex',alignItems:'center',gap:'6px' }}>
            <span style={{ fontSize:'16px' }}>{item.icon}</span>{item.text}
          </span>
        ))}
      </div>
    </div>
  )
}
