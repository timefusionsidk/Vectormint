import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Maximize, Minus, Plus } from 'lucide-react'
import type { useVectorizer } from '../useVectorizer'
import { anchorPoints } from '../svg-inspect'
import { ResultInfo } from './ResultInfo'
import { Seg, SettingsPanel } from './SettingsPanel'
import { ZipStage, type PreviewBg } from '@/features/zip/ZipStage'
import { FIT, MAX_ZOOM, MIN_ZOOM, clampView, type View } from '@/features/zip/view'
import { useZip } from '@/features/zip/useZip'

type V = ReturnType<typeof useVectorizer>

const HALF = 0.62

export function Workspace({ v, onChoose }: { v: V; onChoose: () => void }) {
  const { source, settings, result } = v
  const { position, set, glide } = useZip(0)
  const [view, setView] = useState<View>(FIT)
  const [bg, setBg] = useState<PreviewBg>('checker')
  const [showPoints, setShowPoints] = useState(false)
  const root = useRef<HTMLElement>(null)
  const stage = useRef<HTMLDivElement>(null)

  const sourceUrl = source?.previewUrl
  const [seen, setSeen] = useState(sourceUrl)
  if (seen !== sourceUrl) { setSeen(sourceUrl); setView(FIT) }

  useEffect(() => {
    set(0)
    root.current?.scrollIntoView({ block: 'start' })
  }, [sourceUrl, set])

  // The first result for a picture unzips it. Later ones swap in behind the zip, wherever it was left.
  const has = !!result
  useEffect(() => { if (has) glide(HALF, 1200) }, [has, sourceUrl, glide])

  const points = useMemo(() => (result && showPoints ? anchorPoints(result.svg) : null), [result, showPoints])
  const box = () => ({ w: stage.current?.clientWidth ?? 1, h: stage.current?.clientHeight ?? 1 })
  const zoom = useCallback((f: number) => setView((s) => {
    const { w, h } = box()
    const scale = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, s.scale * f))
    return clampView({ scale, x: (s.x * scale) / s.scale, y: (s.y * scale) / s.scale }, w, h)
  }), [])

  if (!source) return null
  const { width, height } = source.info
  const actualSize = () => {
    const { w, h } = box()
    const pad = Math.min(w, h) * 0.07
    const fitted = Math.min(w - pad * 2, ((h - pad * 2) * width) / height)
    setView({ scale: Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, width / fitted)), x: 0, y: 0 })
  }

  return (
    <section ref={root} id="workspace" className="work" aria-label="Conversion workspace">
      <div className="bench">
        <ResultInfo v={v} onChoose={onChoose} />
        <div className="viewer">
          <div className="stage" ref={stage}>
            <ZipStage outsideUrl={source.previewUrl} insideUrl={result?.url ?? null} outsideAlt="Original picture" insideAlt="Vector version"
              aspect={width / height} position={position} onPosition={set} view={view} onView={setView} bg={bg} points={points} />
          </div>
          <div className="bar">
            <div className="group" role="group" aria-label="Show">
              <button type="button" className="btn small" disabled={!result} aria-pressed={position < 0.02} onClick={() => glide(0)}>Original</button>
              <button type="button" className="btn small" disabled={!result} aria-pressed={position >= 0.02 && position < 0.98} onClick={() => glide(HALF)}>Both</button>
              <button type="button" className="btn small" disabled={!result} aria-pressed={position >= 0.98} onClick={() => glide(1)}>Vector</button>
              <button type="button" className="btn small" disabled={!result} aria-pressed={showPoints} onClick={() => setShowPoints((s) => !s)}>Points</button>
            </div>
            <div className="group" role="group" aria-label="Zoom">
              <button type="button" className="btn small icon" onClick={() => zoom(1 / 1.5)} aria-label="Zoom out"><Minus size={18} /></button>
              <span className="count">{Math.round(view.scale * 100)}%</span>
              <button type="button" className="btn small icon" onClick={() => zoom(1.5)} aria-label="Zoom in"><Plus size={18} /></button>
              <button type="button" className="btn small icon" onClick={() => setView(FIT)} aria-label="Fit to view"><Maximize size={18} /></button>
              <button type="button" className="btn small" onClick={actualSize} aria-label="Actual size">1:1</button>
            </div>
            <Seg<PreviewBg> name="vm-prev-bg" label="Preview background, not saved in the SVG" hideLabel value={bg} onChange={setBg}
              options={[{ value: 'checker', label: 'Checks' }, { value: 'light', label: 'White' }, { value: 'dark', label: 'Dark' }]} />
          </div>
        </div>
      </div>
      <SettingsPanel settings={settings} onChange={v.setSettings} sourceSize={source.info} />
    </section>
  )
}
