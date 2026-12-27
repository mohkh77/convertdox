'use client'
import { useState, useRef, useEffect, useSyncExternalStore } from 'react'
import NavBar from '@/components/NavBar'
import TrustStrip from '@/components/TrustStrip'
import { BgRemoverClient, decodePhoto, type Progress, type RemoveResult } from '@/lib/bg-remove/client'
import { BgRemoveError, ERROR_MESSAGES, MODEL, PHONE_MESSAGE, classifyError, formatMB, hasTooLittleMemory, isPhoneOrTablet } from '@/lib/bg-remove/core'

type Stage = 'idle' | 'checking' | 'confirm' | 'working' | 'done'

const noopSubscribe = () => () => {}
function detectPhoneOrTablet(): boolean {
  const nav = navigator as Navigator & { userAgentData?: { mobile?: boolean } }
  const touchOnly = typeof matchMedia === 'function'
    && matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches
  return isPhoneOrTablet({ userAgent: nav.userAgent, maxTouchPoints: nav.maxTouchPoints, uaDataMobile: nav.userAgentData?.mobile, touchOnly })
}

// In-site links open this page without a full load, so the COOP/COEP headers that make
// it cross-origin isolated (needed for multi-threaded CPU processing) never apply.
// Reload once, before a photo is chosen. The flag is set before reloading, so a browser
// that still isn't isolated afterwards is not reloaded again in this tab, and is cleared
// once isolation works so the next in-site visit can reload too.
const ISOLATION_RELOAD_KEY = 'convertdox:bg-remove:isolation-reload:v1'
function reloadOnceForIsolation(): void {
  if (detectPhoneOrTablet()) return // phones never use the model
  try {
    if (window.crossOriginIsolated) { sessionStorage.removeItem(ISOLATION_RELOAD_KEY); return }
    if (sessionStorage.getItem(ISOLATION_RELOAD_KEY)) return
    sessionStorage.setItem(ISOLATION_RELOAD_KEY, '1')
  } catch {
    return // no storage to guard against a reload loop: keep working with one thread
  }
  location.reload()
}

const PHASE_LABEL: Record<Progress['phase'], string> = {
  download: 'Downloading the AI model…',
  prepare: 'Preparing the AI model…',
  process: 'Removing background…',
  'retry-cpu': 'Your graphics card returned an empty result. Trying again on the processor…',
  'retry-cpu-error': 'Your graphics card ran into a problem. Trying again on the processor…',
}

export default function BgRemovePage() {
  const [file, setFile] = useState<File | null>(null)
  const [resultUrl, setResultUrl] = useState<string | null>(null)
  const [result, setResult] = useState<RemoveResult | null>(null)
  const [stage, setStage] = useState<Stage>('idle')
  const [progress, setProgress] = useState<Progress | null>(null)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)
  const clientRef = useRef<BgRemoverClient | null>(null)
  const isPhone = useSyncExternalStore(noopSubscribe, detectPhoneOrTablet, () => false)
  const processing = stage === 'checking' || stage === 'working'

  useEffect(() => { reloadOnceForIsolation() }, [])
  useEffect(() => () => clientRef.current?.dispose(), [])

  const client = () => (clientRef.current ??= new BgRemoverClient())

  const showResult = (next: RemoveResult | null) => {
    setResultUrl(prev => {
      if (prev) URL.revokeObjectURL(prev)
      return next ? URL.createObjectURL(next.blob) : null
    })
    setResult(next)
  }

  const handleFile = (f: File | null) => {
    if (!f || processing) return
    if (!f.type.startsWith('image/')) { setError('Only image files are accepted'); return }
    setFile(f); setError(''); setNotice(''); showResult(null); setStage('idle')
  }

  const run = async (allowDownload: boolean) => {
    if (!file) return
    setStage('working'); setError(''); setNotice('')
    setProgress({ phase: allowDownload ? 'download' : 'prepare', loaded: 0, total: allowDownload ? MODEL.bytes : 0 })
    try {
      const output = await client().remove(file, { allowDownload, onProgress: setProgress })
      showResult(output)
      setStage('done')
    } catch (err) {
      const code = classifyError(err)
      setStage('idle')
      if (code === 'cancelled') setNotice(allowDownload ? 'Download cancelled. Nothing was saved.' : 'Cancelled.')
      else setError(err instanceof BgRemoveError ? err.message : ERROR_MESSAGES[code])
    } finally {
      setProgress(null)
    }
  }

  const removeBg = async () => {
    if (!file || processing) return
    setError(''); setNotice(''); showResult(null)
    const nav = navigator as Navigator & { deviceMemory?: number }
    if (hasTooLittleMemory(nav.deviceMemory)) { setError(ERROR_MESSAGES['low-memory']); return }
    setStage('checking')
    // Check the photo first, so an unreadable or oversized photo never triggers the download prompt.
    try {
      (await decodePhoto(file)).close()
    } catch (err) {
      setStage('idle')
      setError(err instanceof BgRemoveError ? err.message : ERROR_MESSAGES['unsupported-image'])
      return
    }
    let cached = false
    try { cached = await client().isModelCached() } catch { cached = false }
    if (cached) return run(false)
    if (!navigator.onLine) { setStage('idle'); setError(ERROR_MESSAGES.offline); return }
    setStage('confirm')
  }

  const cancel = () => clientRef.current?.cancel()

  const startOver = () => { showResult(null); setFile(null); setStage('idle'); setNotice(''); setError('') }

  const download = () => {
    if (!resultUrl) return
    const a = document.createElement('a')
    a.href = resultUrl
    a.download = 'background-removed.png'
    document.body.appendChild(a); a.click(); document.body.removeChild(a)
  }

  const fmt = (b: number) => b < 1_048_576 ? `${(b / 1024).toFixed(1)} KB` : `${(b / 1_048_576).toFixed(1)} MB`

  return (
    <div style={{ minHeight:'100vh', background:'#fff', fontFamily:"var(--font-jakarta),system-ui,sans-serif" }}>
      <NavBar />
      <div style={{ background:'linear-gradient(135deg,#0F2A4A,#1a3a5c)', padding:'48px 24px 40px' }}>
        <div style={{ maxWidth:'1100px', margin:'0 auto', display:'flex', alignItems:'center', gap:'16px' }}>
          <div style={{ width:'56px', height:'56px', background:'rgba(232,93,4,0.2)', borderRadius:'14px', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'28px' }}>✂️</div>
          <div>
            <h1 style={{ fontFamily:"var(--font-grotesk),system-ui,sans-serif", fontSize:'clamp(24px,3vw,36px)', fontWeight:800, color:'white', margin:0 }}>Background Remover</h1>
            <p style={{ color:'rgba(255,255,255,0.65)', fontSize:'15px', margin:'6px 0 0' }}>Remove image backgrounds in your browser — your photo never leaves your device. The first run downloads and prepares the AI model; after that, each photo takes a few seconds.</p>
          </div>
        </div>
      </div>

      <TrustStrip />

      <div style={{ maxWidth:'860px', margin:'24px auto 0', padding:'0 24px' }}>
        <div style={{ background:'#EFF6FF', border:'1.5px solid #BFDBFE', borderRadius:'12px', padding:'12px 16px', marginBottom:'16px' }}>
          <div style={{ fontSize:'13px', color:'#1E3A8A', lineHeight:'1.6' }}>
            ℹ️ This tool runs an AI model directly in your browser, so your photo is processed on your device and never uploaded. The first time you use it, your browser downloads the model (about 100 MB) from Hugging Face, which can see your IP address, as any website you visit can. The model is then saved in your browser for next time. Works best on photos with a clear subject. Needs a computer for now.
          </div>
        </div>

        {isPhone ? (
          <div data-testid="bg-phone-message" role="status" style={{ background:'#f8fafc', border:'2px dashed #cbd5e1', borderRadius:'16px', padding:'40px 24px', textAlign:'center' as const }}>
            <div style={{ fontSize:'48px', marginBottom:'12px' }}>💻</div>
            <div style={{ fontFamily:"var(--font-grotesk),system-ui,sans-serif", fontSize:'18px', fontWeight:700, color:'#0F2A4A', lineHeight:1.4 }}>{PHONE_MESSAGE}</div>
          </div>
        ) : (
        <div
          onClick={() => fileInputRef.current?.click()}
          onDragOver={e => { e.preventDefault(); (e.currentTarget as HTMLDivElement).style.borderColor='#E85D04'; (e.currentTarget as HTMLDivElement).style.background='#FFF7ED' }}
          onDragLeave={e => { (e.currentTarget as HTMLDivElement).style.borderColor='#cbd5e1'; (e.currentTarget as HTMLDivElement).style.background='#f8fafc' }}
          onDrop={e => { e.preventDefault(); (e.currentTarget as HTMLDivElement).style.borderColor='#cbd5e1'; (e.currentTarget as HTMLDivElement).style.background='#f8fafc'; handleFile(e.dataTransfer.files[0] ?? null) }}
          style={{ background:'#f8fafc', border:'2px dashed #cbd5e1', borderRadius:'16px', padding:'48px 24px', textAlign:'center' as const, cursor:'pointer', transition:'all 0.2s' }}>
          <div style={{ fontSize:'56px', marginBottom:'12px' }}>✂️</div>
          <div style={{ fontFamily:"var(--font-grotesk),system-ui,sans-serif", fontSize:'20px', fontWeight:700, color:'#0F2A4A', marginBottom:'6px' }}>Drop your image here</div>
          <div style={{ fontSize:'14px', color:'#64748b', marginBottom:'18px' }}>or click to browse from your computer</div>
          <button style={{ background:'#E85D04', color:'white', padding:'12px 32px', borderRadius:'10px', border:'none', fontSize:'14px', fontWeight:700, cursor:'pointer', fontFamily:'inherit' }}>Select Image</button>
          <div style={{ fontSize:'12px', color:'#94a3b8', marginTop:'12px' }}>JPG, PNG, WebP up to 50 MB · Output is a transparent PNG at the original size</div>
          <input ref={fileInputRef} type="file" accept="image/*" style={{ display:'none' }} onChange={e => { handleFile(e.target.files?.[0] ?? null); e.target.value = '' }} />
        </div>
        )}

        {file && (
          <div style={{ marginTop:'20px', background:'white', border:'1.5px solid #e2e8f0', borderRadius:'10px', padding:'16px', display:'flex', alignItems:'center', gap:'12px' }}>
            <div style={{ width:'40px', height:'40px', background:'#F0FDF4', borderRadius:'8px', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'20px', flexShrink:0 }}>🖼</div>
            <div style={{ flex:1, minWidth:0 }}>
              <div style={{ fontSize:'14px', fontWeight:600, color:'#0F2A4A', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' as const }}>{file.name}</div>
              <div style={{ fontSize:'12px', color:'#94a3b8' }}>{fmt(file.size)}</div>
            </div>
            <button onClick={startOver} disabled={processing} aria-label="Remove file" style={{ background:'#FEE2E2', color:'#DC2626', border:'none', borderRadius:'6px', padding:'4px 10px', cursor:'pointer', fontWeight:700, fontSize:'16px' }}>×</button>
          </div>
        )}

        {error && <div role="alert" data-testid="bg-error" style={{ marginTop:'16px', background:'#FEE2E2', border:'1.5px solid #FCA5A5', borderRadius:'10px', padding:'12px 16px', color:'#991B1B', fontSize:'14px', fontWeight:600 }}>⚠️ {error}</div>}
        {notice && <div role="status" data-testid="bg-notice" style={{ marginTop:'16px', background:'#F8FAFC', border:'1.5px solid #e2e8f0', borderRadius:'10px', padding:'12px 16px', color:'#334155', fontSize:'14px', fontWeight:600 }}>{notice}</div>}

        {stage === 'confirm' && (
          <div data-testid="bg-confirm" role="dialog" aria-labelledby="bg-confirm-title" style={{ marginTop:'16px', background:'#FFF7ED', border:'1.5px solid #FED7AA', borderRadius:'12px', padding:'16px 18px' }}>
            <div id="bg-confirm-title" style={{ fontSize:'15px', fontWeight:700, color:'#9A3412', marginBottom:'6px' }}>One-time download: about 100 MB</div>
            <div style={{ fontSize:'13.5px', color:'#7C2D12', lineHeight:1.6 }}>
              To remove backgrounds on your device, your browser needs to download the AI model ({formatMB(MODEL.bytes)}) from Hugging Face. It&apos;s saved in your browser, so you only download it once. Hugging Face can see your IP address, but your photo is never sent anywhere. On a metered connection, you may prefer Wi-Fi.
            </div>
            <div style={{ display:'flex', gap:'10px', marginTop:'14px', flexWrap:'wrap' as const }}>
              <button onClick={() => run(true)} style={{ background:'#E85D04', color:'white', padding:'10px 20px', borderRadius:'10px', border:'none', fontSize:'14px', fontWeight:700, cursor:'pointer', fontFamily:'inherit' }}>Download model and remove background</button>
              <button onClick={() => setStage('idle')} style={{ background:'white', color:'#0F2A4A', padding:'10px 20px', borderRadius:'10px', border:'1.5px solid #e2e8f0', fontSize:'14px', fontWeight:700, cursor:'pointer', fontFamily:'inherit' }}>Not now</button>
            </div>
          </div>
        )}

        {stage === 'working' && progress && (
          <div data-testid="bg-progress" role="status" aria-live="polite" style={{ marginTop:'16px', background:'#EFF6FF', border:'1.5px solid #BFDBFE', borderRadius:'10px', padding:'12px 16px', color:'#1E40AF', fontSize:'14px', fontWeight:600 }}>
            <div style={{ display:'flex', alignItems:'center', gap:'12px', flexWrap:'wrap' as const }}>
              <div style={{ flex:1, minWidth:'180px' }}>⏳ {PHASE_LABEL[progress.phase]}</div>
              <button onClick={cancel} style={{ background:'white', color:'#1E40AF', border:'1.5px solid #BFDBFE', borderRadius:'8px', padding:'6px 14px', fontSize:'13px', fontWeight:700, cursor:'pointer', fontFamily:'inherit' }}>Cancel</button>
            </div>
            {progress.phase === 'download' && progress.total > 0 && (
              <div style={{ marginTop:'10px' }}>
                <div role="progressbar" aria-label="Model download" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.floor((progress.loaded / progress.total) * 100)}
                  style={{ height:'8px', background:'#DBEAFE', borderRadius:'99px', overflow:'hidden' }}>
                  <div style={{ width:`${(progress.loaded / progress.total) * 100}%`, height:'100%', background:'#2563EB', transition:'width 0.2s' }} />
                </div>
                <div style={{ fontSize:'12.5px', fontWeight:500, marginTop:'6px' }}>{formatMB(progress.loaded)} of {formatMB(progress.total)} ({Math.floor((progress.loaded / progress.total) * 100)}%)</div>
              </div>
            )}
          </div>
        )}

        {!resultUrl && !isPhone && stage !== 'confirm' && (
          <div style={{ marginTop:'24px', textAlign:'center' as const }}>
            <button onClick={removeBg} disabled={!file || processing}
              style={{ background: !file || processing ? '#cbd5e1' : '#E85D04', color:'white', padding:'16px 48px', borderRadius:'12px', border:'none', fontSize:'16px', fontWeight:700, cursor: !file || processing ? 'not-allowed' : 'pointer', fontFamily:'inherit', minWidth:'260px' }}>
              {processing ? '⏳ Working…' : '✂️ Remove Background'}
            </button>
          </div>
        )}

        {resultUrl && (
          <div style={{ marginTop:'24px' }}>
            <div style={{ fontSize:'15px', fontWeight:700, color:'#0F2A4A', marginBottom:'12px', textAlign:'center' as const }}>✅ Background removed</div>
            {result?.emptyResult && <div style={{ marginBottom:'12px', background:'#FFFBEB', border:'1.5px solid #FDE68A', borderRadius:'10px', padding:'10px 14px', color:'#92400E', fontSize:'13.5px', fontWeight:600 }}>We couldn&apos;t find a clear subject in this photo, so the result may be mostly transparent.</div>}
            <div style={{
              borderRadius:'14px', border:'1.5px solid #e2e8f0', padding:'16px', textAlign:'center' as const,
              backgroundImage:'linear-gradient(45deg,#e2e8f0 25%,transparent 25%),linear-gradient(-45deg,#e2e8f0 25%,transparent 25%),linear-gradient(45deg,transparent 75%,#e2e8f0 75%),linear-gradient(-45deg,transparent 75%,#e2e8f0 75%)',
              backgroundSize:'20px 20px', backgroundPosition:'0 0,0 10px,10px -10px,-10px 0px'
            }}>
              {/* eslint-disable-next-line @next/next/no-img-element -- local blob URL */}
              <img src={resultUrl} alt="Background removed" data-testid="bg-result" data-width={result?.width} data-height={result?.height} data-provider={result?.provider} data-threads={result?.threads} data-timings={result ? JSON.stringify(result.timings) : undefined} style={{ maxWidth:'100%', maxHeight:'420px', borderRadius:'8px' }} />
            </div>
            {result && <div style={{ fontSize:'12.5px', color:'#94a3b8', textAlign:'center' as const, marginTop:'10px' }}>{result.width} × {result.height} px · processed on your device ({result.provider === 'webgpu' ? 'graphics card' : 'processor'})</div>}
            <div style={{ display:'flex', gap:'12px', justifyContent:'center', marginTop:'20px', flexWrap:'wrap' as const }}>
              <button onClick={download} style={{ background:'#E85D04', color:'white', padding:'14px 36px', borderRadius:'12px', border:'none', fontSize:'15px', fontWeight:700, cursor:'pointer', fontFamily:'inherit' }}>💾 Download PNG</button>
              <button onClick={startOver} style={{ background:'white', color:'#0F2A4A', padding:'14px 36px', borderRadius:'12px', border:'1.5px solid #e2e8f0', fontSize:'15px', fontWeight:700, cursor:'pointer', fontFamily:'inherit' }}>↻ Start Over</button>
            </div>
          </div>
        )}
      </div>

      <div style={{ maxWidth:'860px', margin:'48px auto 0', padding:'0 24px 48px' }}>
        <section style={{ marginBottom:'40px' }}>
          <h2 style={{ fontFamily:"var(--font-grotesk),system-ui,sans-serif", fontSize:'26px', fontWeight:800, color:'#0F2A4A', marginBottom:'16px' }}>How to Remove an Image Background</h2>
          <ol style={{ paddingLeft:'24px', fontSize:'15px', color:'#64748b', lineHeight:'1.8' }}>
            {['Upload an image with a clear subject (a person, product, or object).','Click "Remove Background" — the AI model runs in your browser.','Preview the result on the transparent checkerboard.','Download your transparent PNG, ready to use anywhere.'].map((s,i) => (
              <li key={i} style={{ marginBottom:'10px' }}><strong style={{ color:'#0F2A4A' }}>Step {i+1}:</strong> {s}</li>
            ))}
          </ol>
        </section>
        <section>
          <h2 style={{ fontFamily:"var(--font-grotesk),system-ui,sans-serif", fontSize:'26px', fontWeight:800, color:'#0F2A4A', marginBottom:'16px' }}>Frequently Asked Questions</h2>
          {[
            { q:'Is my image uploaded anywhere?', a:'No. The background is removed in your browser and your image never leaves your device. The only download is the AI model itself, which your browser fetches from Hugging Face the first time. Hugging Face can see your IP address, as any website you visit can, but it never receives your photo.' },
            { q:'Why does the first run take longer?', a:'The first time you use the tool, your browser downloads the AI model (about 100 MB) and prepares it. The model is then saved in your browser, so later photos start much faster. Clearing your browser data removes it.' },
            { q:'What format is the result?', a:'A PNG with a transparent background, so you can place your subject on any background, in any design tool, or on a website.' },
            { q:'Why isn\'t the cutout perfect?', a:'Browser-based removal works best with a clear subject and simple background. Fine details like loose hair or busy backgrounds can be harder. For tricky images, a clean, well-lit photo gives the best result.' },
            { q:'Is it really free?', a:'Yes, completely free with no signup and no watermark.' },
          ].map(faq => (
            <details key={faq.q} style={{ background:'#f8fafc', border:'1.5px solid #e2e8f0', borderRadius:'10px', padding:'14px 18px', marginBottom:'8px' }}>
              <summary style={{ fontSize:'15px', fontWeight:600, color:'#0F2A4A', cursor:'pointer' }}>{faq.q}</summary>
              <p style={{ fontSize:'14px', color:'#64748b', lineHeight:'1.7', marginTop:'10px', marginBottom:0 }}>{faq.a}</p>
            </details>
          ))}
        </section>
      </div>
    </div>
  )
}
