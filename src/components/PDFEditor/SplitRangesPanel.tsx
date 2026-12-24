'use client'
import type { SplitRange } from '@/types/pdf-editor'
import type { SplitMode } from './split'

interface Props {
  ranges: SplitRange[]
  setRanges: (ranges: SplitRange[]) => void
  totalPages: number
  mode: SplitMode
  setMode: (mode: SplitMode) => void
  size: string
  setSize: (size: string) => void
}

const choices = [
  ['single', 'Every page separately'],
  ['group', 'Every N pages'],
  ['custom', 'Custom ranges'],
] as const

export default function SplitRangesPanel({ ranges, setRanges, totalPages, mode, setMode, size, setSize }: Props) {
  function addRange() {
    setRanges([...ranges, { id: crypto.randomUUID(), startPage: '1', endPage: String(totalPages) }])
  }

  function updateRange(id: string, field: 'startPage' | 'endPage', value: string) {
    setRanges(ranges.map(r => r.id === id ? { ...r, [field]: value } : r))
  }

  const numberInput = (label: string, value: string, change: (v: string) => void) => (
    <input type="number" inputMode="numeric" min={1} max={totalPages} step={1} required
      aria-label={label} value={value} onChange={e => change(e.target.value)}
      style={{ width: 78, padding: '6px 8px', border: '1.5px solid #cbd5e1', background: 'white', borderRadius: 6, fontSize: 16 }} />
  )

  return (
    <div style={{ background: 'white', border: '1.5px solid #e2e8f0', borderRadius: 12, padding: 16, marginBottom: 20, color: '#0F2A4A', fontSize: 14 }}>
      <fieldset style={{ minWidth: 0, margin: 0, padding: 0, border: 0 }}>
        <legend style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>How do you want to split it?</legend>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          {choices.map(([key, label]) => (
            <label key={key} style={{ flex: '1 1 200px', display: 'flex', alignItems: 'center', gap: 8, padding: 12, cursor: 'pointer', fontWeight: 600, borderRadius: 8,
              border: mode === key ? '1.5px solid #E85D04' : '1.5px solid #e2e8f0', background: mode === key ? '#FFF7ED' : 'white' }}>
              <input type="radio" name="split-mode" checked={mode === key} onChange={() => setMode(key)} style={{ accentColor: '#E85D04' }} />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
      {mode === 'group' && (
        <label style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 16 }}>
          Pages per PDF {numberInput('Pages per PDF', size, setSize)}
        </label>
      )}
      {mode === 'custom' && <>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10, margin: '16px 0' }}>
          <span>Use original page numbers. Deleted pages are skipped.</span>
          <button onClick={addRange} style={{ background: '#E85D04', color: 'white', border: 'none', padding: '8px 16px', borderRadius: 8, fontWeight: 600, cursor: 'pointer' }}>+ Add Range</button>
        </div>
        {ranges.map((range, idx) => (
          <div key={range.id} style={{ display: 'flex', gap: 12, alignItems: 'center', padding: 12, background: '#f8fafc', borderRadius: 8, marginBottom: 8, flexWrap: 'wrap' }}>
            <strong>Range {idx + 1}</strong>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              {numberInput(`Range ${idx + 1} start page`, range.startPage, v => updateRange(range.id, 'startPage', v))}
              to
              {numberInput(`Range ${idx + 1} end page`, range.endPage, v => updateRange(range.id, 'endPage', v))}
            </div>
            <button onClick={() => setRanges(ranges.filter(r => r.id !== range.id))}
              style={{ background: '#FEF2F2', color: '#DC2626', border: 'none', padding: '8px 10px', borderRadius: 6, fontWeight: 600, cursor: 'pointer', marginLeft: 'auto' }}>
              Remove
            </button>
          </div>
        ))}
      </>}
    </div>
  )
}
