import ToolPrivacyBadge from './ToolPrivacyBadge'

// Sits directly under a tool page's header, above the tool itself. The privacy badge comes from the
// tool's `processing` type in the registry; pages that aren't a single tool (category pages) and
// tools with no honest claim show only the general points.
export default function TrustStrip() {
  return (
    <div style={{ maxWidth:'1100px', margin:'0 auto', padding:'16px 24px 0' }}>
      <div className="cdx-trust">
        <ToolPrivacyBadge />
        <div className="cdx-trust-extras">
          <span><span aria-hidden="true">🛡</span> HTTPS encrypted</span>
          <span><span aria-hidden="true">🆓</span> 100% free, no signup</span>
        </div>
      </div>
    </div>
  )
}
