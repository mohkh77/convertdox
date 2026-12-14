'use client'
import { useState, useRef } from 'react'
import NavBar from '@/components/NavBar'
import FileAutoDeletedNotice from '@/components/FileAutoDeletedNotice'
import ToolPageSEO from '@/components/ToolPageSEO'
import { FILE_HANDLING, FILE_HANDLING_CHIP } from '@/lib/file-handling'
import { pageImagesDownload, type PageImagesResult } from '@/lib/page-images'

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'https://convertdox-backend-production.up.railway.app'

export default function PdfToJpgPage() {
  const [file, setFile] = useState<File | null>(null)
  const [processing, setProcessing] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState<PageImagesResult | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFile = (f: File | null) => {
    if (!f) return
    if (f.type !== 'application/pdf') { setError('Only PDF files are accepted'); return }
    setFile(f); setError(''); setSuccess(null)
  }

  const convert = async () => {
    if (!file) return
    setProcessing(true); setError(''); setSuccess(null)
    try {
      const formData = new FormData()
      formData.append('file', file)
      const res = await fetch(`${BACKEND_URL}/api/pdf/to-jpg`, { method: 'POST', body: formData })
      if (!res.ok) {
        const data = await res.json().catch(() => ({ error: 'Unknown error' })) as { error?: string }
        throw new Error(data.error ?? `Server error: ${res.status}`)
      }
      // One page comes back as a single JPG, several as a ZIP: name the file after what arrived.
      const { fileName, result } = pageImagesDownload(file.name, res.headers.get('content-type'), 'jpg')
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url; a.download = fileName
      document.body.appendChild(a); a.click()
      URL.revokeObjectURL(url); document.body.removeChild(a)
      setSuccess(result); setFile(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to convert PDF. Please try again.')
    } finally {
      setProcessing(false)
    }
  }

  const fmt = (b: number) => b < 1_048_576 ? `${(b / 1024).toFixed(1)} KB` : `${(b / 1_048_576).toFixed(1)} MB`

  return (
    <div style={{ minHeight:'100vh', background:'#fff', fontFamily:"'Plus Jakarta Sans',system-ui,sans-serif" }}>
      <NavBar />
      <div style={{ background:'linear-gradient(135deg,#0F2A4A,#1a3a5c)', padding:'48px 24px 40px' }}>
        <div style={{ maxWidth:'1100px', margin:'0 auto', display:'flex', alignItems:'center', gap:'16px' }}>
          <div style={{ width:'56px', height:'56px', background:'rgba(232,93,4,0.2)', borderRadius:'14px', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'28px' }}>🖼️</div>
          <div>
            <h1 style={{ fontFamily:"'Space Grotesk',system-ui,sans-serif", fontSize:'clamp(24px,3vw,36px)', fontWeight:800, color:'white', margin:0 }}>PDF to JPG</h1>
            <p style={{ color:'rgba(255,255,255,0.65)', fontSize:'15px', margin:'6px 0 0' }}>Convert each PDF page to a high-quality JPG image</p>
          </div>
        </div>
      </div>

      <div style={{ maxWidth:'1100px', margin:'0 auto', padding:'16px 24px 0' }}>
        <div style={{ background:'#F0FDF4', border:'1.5px solid #BBF7D0', borderRadius:'12px', padding:'12px 16px', display:'flex', alignItems:'center', gap:'14px', flexWrap:'wrap' as const, justifyContent:'center' }}>
          {[{icon:'🔒',text:FILE_HANDLING_CHIP.server},{icon:'🛡',text:'HTTPS encrypted'},{icon:'⚡',text:'Fast processing'},{icon:'🆓',text:'100% free, no signup'}].map(item => (
            <span key={item.text} style={{ fontSize:'13px', color:'#166534', fontWeight:600, display:'flex', alignItems:'center', gap:'6px' }}><span style={{ fontSize:'16px' }}>{item.icon}</span>{item.text}</span>
          ))}
        </div>
      </div>

      <div style={{ maxWidth:'860px', margin:'32px auto 0', padding:'0 24px' }}>
        <div
          onClick={() => fileInputRef.current?.click()}
          onDragOver={e => { e.preventDefault(); (e.currentTarget as HTMLDivElement).style.borderColor='#E85D04'; (e.currentTarget as HTMLDivElement).style.background='#FFF7ED' }}
          onDragLeave={e => { (e.currentTarget as HTMLDivElement).style.borderColor='#cbd5e1'; (e.currentTarget as HTMLDivElement).style.background='#f8fafc' }}
          onDrop={e => { e.preventDefault(); (e.currentTarget as HTMLDivElement).style.borderColor='#cbd5e1'; (e.currentTarget as HTMLDivElement).style.background='#f8fafc'; handleFile(e.dataTransfer.files[0] ?? null) }}
          style={{ background:'#f8fafc', border:'2px dashed #cbd5e1', borderRadius:'16px', padding:'48px 24px', textAlign:'center' as const, cursor:'pointer', transition:'all 0.2s' }}>
          <div style={{ fontSize:'56px', marginBottom:'12px' }}>🖼️</div>
          <div style={{ fontFamily:"'Space Grotesk',system-ui,sans-serif", fontSize:'20px', fontWeight:700, color:'#0F2A4A', marginBottom:'6px' }}>Drop your PDF here</div>
          <div style={{ fontSize:'14px', color:'#64748b', marginBottom:'18px' }}>or click to browse from your computer</div>
          <button style={{ background:'#E85D04', color:'white', padding:'12px 32px', borderRadius:'10px', border:'none', fontSize:'14px', fontWeight:700, cursor:'pointer', fontFamily:'inherit' }}>Select PDF</button>
          <div style={{ fontSize:'12px', color:'#94a3b8', marginTop:'12px' }}>PDF files only · Max 100 MB</div>
          <input ref={fileInputRef} type="file" accept="application/pdf" style={{ display:'none' }} onChange={e => handleFile(e.target.files?.[0] ?? null)} />
        </div>

        {file && (
          <div style={{ marginTop:'20px', background:'white', border:'1.5px solid #e2e8f0', borderRadius:'10px', padding:'16px', display:'flex', alignItems:'center', gap:'12px' }}>
            <div style={{ width:'40px', height:'40px', background:'#FEE2E2', borderRadius:'8px', display:'flex', alignItems:'center', justifyContent:'center', color:'#DC2626', fontWeight:700, fontSize:'11px', flexShrink:0 }}>PDF</div>
            <div style={{ flex:1, minWidth:0 }}>
              <div style={{ fontSize:'14px', fontWeight:600, color:'#0F2A4A', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' as const }}>{file.name}</div>
              <div style={{ fontSize:'12px', color:'#94a3b8' }}>{fmt(file.size)}</div>
            </div>
            <button onClick={() => setFile(null)} style={{ background:'#FEE2E2', color:'#DC2626', border:'none', borderRadius:'6px', padding:'4px 10px', cursor:'pointer', fontWeight:700, fontSize:'16px' }}>×</button>
          </div>
        )}

        {error && <div style={{ marginTop:'16px', background:'#FEE2E2', border:'1.5px solid #FCA5A5', borderRadius:'10px', padding:'12px 16px', color:'#991B1B', fontSize:'14px', fontWeight:600 }}>⚠️ {error}</div>}
        {success && <div style={{ marginTop:'16px', background:'#F0FDF4', border:'1.5px solid #BBF7D0', borderRadius:'10px', padding:'12px 16px', color:'#166534', fontSize:'14px', fontWeight:600 }}>✅ Converted successfully! {success === 'zip' ? 'Your ZIP of JPG images, one per page, has downloaded.' : 'Your JPG image has downloaded.'}</div>}
        {success && <FileAutoDeletedNotice />}

        <div style={{ marginTop:'24px', textAlign:'center' as const }}>
          <button onClick={convert} disabled={!file || processing}
            style={{ background: !file || processing ? '#cbd5e1' : '#E85D04', color:'white', padding:'16px 48px', borderRadius:'12px', border:'none', fontSize:'16px', fontWeight:700, cursor: !file || processing ? 'not-allowed' : 'pointer', fontFamily:'inherit', minWidth:'220px' }}>
            {processing ? '⏳ Converting…' : '🖼️ Convert to JPG'}
          </button>
        </div>
      </div>

      <ToolPageSEO
        toolName="PDF to JPG"
        whatIs="Converting PDF to JPG means turning the pages of a PDF document into individual JPG image files — one image per page. This is useful when you need to use a PDF page as a picture: posting it on social media, embedding it in a presentation, displaying it on a website, or sharing it where images work better than documents. A PDF to JPG converter renders each page as a high-quality image you can use anywhere images are supported."
        whatIsExtended={`There are good reasons to turn a PDF into images rather than keep it as a document. Images are easier to preview, embed, and post — they display instantly without a PDF reader, and they can't be edited as easily, which is useful for sharing final versions. ConvertDox converts each page to a clear JPG. ${FILE_HANDLING.server} For multi-page PDFs, you get an image for each page, with no watermark added.`}
        howToUse={[
          'Upload the PDF you want to convert by clicking the upload area or dragging the file in',
          'Click Convert to JPG — each page is rendered as a separate JPG image at 150 DPI',
          'The download starts automatically: a one-page PDF gives a single JPG, a longer PDF gives a ZIP with one JPG per page',
          'Open the ZIP to find your images named page-1.jpg, page-2.jpg and so on',
          FILE_HANDLING.server,
        ]}
        useCases={[
          { title: 'Social Media Posts', description: 'Turn a PDF flyer, certificate, or infographic into an image you can post directly to social platforms.' },
          { title: 'Presentations', description: 'Embed PDF pages as images into PowerPoint or Google Slides without formatting headaches.' },
          { title: 'Website Display', description: 'Show document pages as images on a web page where visitors can view them without downloading a PDF.' },
          { title: 'Thumbnails and Previews', description: 'Create image previews of document pages for catalogs, listings, or galleries.' },
          { title: 'Sharing Single Pages', description: 'Send one page of a document as a quick image instead of the whole PDF file.' },
          { title: 'Image Editing', description: 'Convert a page to JPG so you can open it in an image editor to annotate or mark it up.' },
        ]}
        tips={[
          'Pages are rendered at 150 DPI, which is sharp on screen, in slides and on web pages',
          'Multi-page PDFs arrive as one ZIP, with the images numbered in page order',
          'JPG is best for pages with photos; for pages with sharp text and lines, PNG can look cleaner',
          'Need only a few pages? Use Extract PDF Pages first, then convert the smaller PDF',
          'The images carry no watermark and are yours to use freely',
        ]}
        faqs={[
          { question: 'Is PDF to JPG free?', answer: 'Yes, completely free with no signup and no watermark added to the images.' },
          { question: 'Does each page become a separate image?', answer: 'Yes. Each page of your PDF is converted into its own JPG image. A one-page PDF downloads as a single JPG; a longer PDF downloads as a ZIP with one JPG per page.' },
          { question: 'Can I control the image quality?', answer: 'No. Every page is rendered at a fixed 150 DPI, which is sharp on screen and in documents. For text-heavy pages, our PDF to PNG tool gives lossless images.' },
          { question: 'Should I use JPG or PNG?', answer: 'JPG is great for pages containing photos and is smaller in size. If your page has sharp text or line art, our PDF to PNG tool may look crisper.' },
          { question: 'Are my files private?', answer: `Yes. Your PDF is uploaded securely and converted. ${FILE_HANDLING.server} We never read your files.` },
          { question: 'Is there a page or size limit?', answer: 'PDFs up to 100 MB are supported. Very large or high-resolution files take longer to process.' },
        ]}
        relatedTools={[
          { name: 'JPG to PDF', slug: 'jpg-to-pdf', description: 'Convert JPG images into a PDF' },
          { name: 'PDF to PNG', slug: 'pdf-to-png', description: 'Convert PDF pages to PNG images' },
          { name: 'PDF to Text', slug: 'pdf-to-text', description: 'Extract plain text from a PDF' },
          { name: 'Compress Image', slug: 'compress-image', description: 'Reduce image file size' },
          { name: 'Merge PDF', slug: 'merge-pdf', description: 'Combine multiple PDFs into one file' },
        ]}
      />
    </div>
  )
}
