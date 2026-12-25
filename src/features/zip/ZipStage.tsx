import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent as RPointerEvent } from 'react'
import { positionAt, zipShape } from './geometry'
import { FIT, MAX_ZOOM, MIN_ZOOM, clampView, type View } from './view'
import type { SvgPoints } from '@/features/vectorizer/svg-inspect'
import { toothClick } from '@/lib/sound'

export type PreviewBg = 'checker' | 'light' | 'dark'

interface Props {
  /** Pixels, on the outside. */
  outsideUrl: string
  /** Vector, on the inside. Without one the zip stays shut. */
  insideUrl: string | null
  outsideAlt: string
  insideAlt: string
  aspect: number
  /** 0 is zipped up, 1 is fully open. */
  position: number
  onPosition: (p: number) => void
  view?: View
  onView?: (fn: (v: View) => View) => void
  bg?: PreviewBg
  points?: SvgPoints | null
  /** How wide the V opens; 1 suits a wide stage. */
  spread?: number
}

const TEETH = 64
const POINT_LIMIT = 6000

/** A picture with a zip down the middle: the original on the outside, its vector on the inside. */
export function ZipStage({ outsideUrl, insideUrl, outsideAlt, insideAlt, aspect, position, onPosition, view = FIT, onView, bg, points, spread = 1 }: Props) {
  const root = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [size, setSize] = useState({ w: 0, h: 0 })
  const [swing, setSwing] = useState<number | null>(null)
  const grab = useRef(0)
  const tooth = useRef(0)
  const hint = useId()

  useLayoutEffect(() => {
    const el = root.current
    if (!el) return
    const measure = () => setSize({ w: el.clientWidth, h: el.clientHeight })
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const { w, h } = size
  const p = insideUrl ? position : 0
  const shape = useMemo(() => (w && h ? zipShape(p, w, h, spread) : null), [p, w, h, spread])

  // Both pictures share one box, so they stay lined up at every zoom level.
  const box = useMemo(() => {
    const pad = Math.min(w, h) * 0.07
    const availW = Math.max(1, w - pad * 2), availH = Math.max(1, h - pad * 2)
    const bw = Math.min(availW, availH * aspect) * view.scale
    const bh = bw / aspect
    return { left: w / 2 + view.x - bw / 2, top: h / 2 + view.y - bh / 2, width: bw, height: bh }
  }, [w, h, aspect, view])

  useEffect(() => {
    const c = canvas.current
    if (!c || !w || !h) return
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    c.width = w * dpr; c.height = h * dpr
    const g = c.getContext('2d')
    if (!g || !points) return
    g.scale(dpr, dpr)
    const sx = box.width / points.width, sy = box.height / points.height
    const seen: number[] = []
    for (let i = 0; i < points.xy.length; i += 2) {
      const x = box.left + points.xy[i] * sx, y = box.top + points.xy[i + 1] * sy
      if (x > -6 && y > -6 && x < w + 6 && y < h + 6) seen.push(x, y)
    }
    // Past a few thousand they would hide the picture, so thin them out evenly.
    const every = Math.max(1, Math.ceil(seen.length / 2 / POINT_LIMIT))
    const r = seen.length > 1600 ? 2 : 3.5
    g.fillStyle = '#fff'; g.strokeStyle = '#04352a'; g.lineWidth = r > 2 ? 2 : 1
    for (let i = 0; i < seen.length; i += 2 * every) {
      g.fillRect(seen[i] - r, seen[i + 1] - r, r * 2, r * 2)
      g.strokeRect(seen[i] - r, seen[i + 1] - r, r * 2, r * 2)
    }
  }, [points, box, w, h])

  // ---- pulling the zip ----
  const pull = (next: number) => {
    const n = Math.min(1, Math.max(0, next))
    const t = Math.round(n * TEETH)
    if (t !== tooth.current) { tooth.current = t; toothClick(n) }
    onPosition(n)
  }
  const sliderDown = (e: RPointerEvent<HTMLDivElement>) => {
    if (!shape || !insideUrl) return
    e.stopPropagation()
    e.currentTarget.setPointerCapture(e.pointerId)
    grab.current = e.clientY - shape.y
    setSwing(0)
  }
  const sliderMove = (e: RPointerEvent<HTMLDivElement>) => {
    if (swing === null || !root.current) return
    const r = root.current.getBoundingClientRect()
    setSwing(Math.max(-38, Math.min(38, (r.left + r.width / 2 - e.clientX) * 0.4)))
    pull(positionAt(e.clientY - grab.current, h))
  }
  const sliderUp = () => setSwing(null)
  const sliderKey = (e: KeyboardEvent) => {
    const step = e.shiftKey ? 0.2 : 0.05
    const next = { ArrowDown: p + step, ArrowRight: p + step, ArrowUp: p - step, ArrowLeft: p - step, PageDown: p + 0.2, PageUp: p - 0.2, Home: 0, End: 1 }[e.key]
    if (next === undefined || !insideUrl) return
    e.preventDefault(); e.stopPropagation()
    pull(next)
  }

  // ---- zoom and pan ----
  const pointers = useRef(new Map<number, { x: number; y: number }>())
  const zoomAt = useCallback((factor: number, cx: number, cy: number) => {
    onView?.((v) => {
      const scale = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, v.scale * factor))
      const k = scale / v.scale
      return clampView({ scale, x: cx - (cx - v.x) * k, y: cy - (cy - v.y) * k }, w, h)
    })
  }, [onView, w, h])

  useEffect(() => {
    const el = root.current
    if (!el || !onView) return
    // Plain scrolling keeps moving the page. Pinching a trackpad arrives as ctrl + wheel.
    const wheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return
      e.preventDefault()
      const r = el.getBoundingClientRect()
      zoomAt(Math.exp(-e.deltaY * 0.008), e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2)
    }
    el.addEventListener('wheel', wheel, { passive: false })
    return () => el.removeEventListener('wheel', wheel)
  }, [onView, zoomAt])

  const down = (e: RPointerEvent) => {
    if (!onView) return
    root.current?.setPointerCapture(e.pointerId)
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
  }
  const move = (e: RPointerEvent) => {
    const prev = pointers.current.get(e.pointerId)
    if (!prev || !onView || !root.current) return
    const others = [...pointers.current].filter(([id]) => id !== e.pointerId).map(([, q]) => q)
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (others.length === 1) {
      const o = others[0], r = root.current.getBoundingClientRect()
      const before = Math.hypot(prev.x - o.x, prev.y - o.y) || 1
      const after = Math.hypot(e.clientX - o.x, e.clientY - o.y) || 1
      zoomAt(after / before, (e.clientX + o.x) / 2 - r.left - r.width / 2, (e.clientY + o.y) / 2 - r.top - r.height / 2)
    } else if (others.length === 0) {
      onView((v) => (v.scale > 1 ? clampView({ ...v, x: v.x + e.clientX - prev.x, y: v.y + e.clientY - prev.y }, w, h) : v))
    }
  }
  const up = (e: RPointerEvent) => { pointers.current.delete(e.pointerId) }
  const key = (e: KeyboardEvent) => {
    if (!onView || e.target !== root.current) return
    const pan = { ArrowLeft: [40, 0], ArrowRight: [-40, 0], ArrowUp: [0, 40], ArrowDown: [0, -40] }[e.key]
    if (e.key === '+' || e.key === '=') zoomAt(1.25, 0, 0)
    else if (e.key === '-' || e.key === '_') zoomAt(0.8, 0, 0)
    else if (e.key === '0') onView(() => FIT)
    else if (pan && view.scale > 1) onView((v) => clampView({ ...v, x: v.x + pan[0], y: v.y + pan[1] }, w, h))
    else return
    e.preventDefault()
  }

  const percent = Math.round(p * 100)
  const surface = bg ? `on-${bg}` : ''
  return (
    <div
      ref={root}
      className={`zip ${surface} ${onView ? 'can-zoom' : ''} ${view.scale > 1 ? 'zoomed' : ''}`}
      {...(onView && { tabIndex: 0, role: 'group', 'aria-label': 'Picture. Use plus and minus to zoom, arrow keys to move around, zero to fit.' })}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={key}
      onDoubleClick={() => onView?.((v) => (v.scale > 1 ? FIT : { scale: 2, x: 0, y: 0 }))}
    >
      <div className="zip-in" aria-hidden={p === 0}>
        {insideUrl && <img src={insideUrl} alt={insideAlt} draggable={false} style={box} />}
        <canvas ref={canvas} aria-hidden="true" />
      </div>
      <div className="zip-out" style={shape ? { clipPath: `path(evenodd, "${shape.outside}")` } : undefined} aria-hidden={p === 1}>
        <img src={outsideUrl} alt={outsideAlt} draggable={false} style={box} />
      </div>
      {shape && insideUrl && (
        <>
          <svg className="zip-teeth" width={w} height={h} aria-hidden="true">
            {p > 0 && (
              <g style={{ opacity: Math.min(1, p * 16) }}>
                <path className="tape" d={shape.left} transform="translate(-8 0)" />
                <path className="tape" d={shape.right} transform="translate(8 0)" />
                <path className="tooth" d={shape.left} transform="translate(-1 0)" />
                <path className="tooth" d={shape.right} transform="translate(1 0)" strokeDashoffset="7" />
                {p < 0.88 && (
                  <>
                    <path className="tape shut" d={`M${w / 2} ${shape.y}V${h}`} />
                    <path className="tooth" d={`M${w / 2 - 3} ${shape.y}V${h}`} />
                    <path className="tooth" d={`M${w / 2 + 3} ${shape.y}V${h}`} strokeDashoffset="7" />
                  </>
                )}
              </g>
            )}
          </svg>
          <div
            className="zip-pull" role="slider" tabIndex={0} aria-orientation="vertical"
            aria-label="Zip" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}
            aria-valuetext={percent === 0 ? 'Zipped up, showing the original' : percent === 100 ? 'Open, showing the vector' : `${percent}% open`}
            aria-describedby={hint}
            style={{ transform: `translate(${w / 2}px, ${shape.y}px)` }}
            onPointerDown={sliderDown} onPointerMove={sliderMove} onPointerUp={sliderUp} onPointerCancel={sliderUp} onKeyDown={sliderKey}
            onDoubleClick={(e) => e.stopPropagation()}
          >
            <svg viewBox="-40 -24 80 124" width="80" height="124" aria-hidden="true">
              <g className={`tab ${swing === null ? 'loose' : ''}`} style={{ transform: `rotate(${swing ?? 0}deg)` }}>
                <path className="link" d="M-7 4V30H7V4" />
                <rect className="tile" x="-29" y="26" width="58" height="64" rx="17" />
                <path className="mark" transform="translate(-25.5 31.5) scale(1.05)" d="M20 10h8v10h9v7h-9v7q0 4 8 2v7q-16 4-16-9v-7h-7v-7h7z" />
              </g>
              <path className="body" d="M-20 -20H20L13 15Q12 20 7 20H-7Q-12 20 -13 15Z" />
            </svg>
            <span id={hint} className="sr-only">Use the up and down arrow keys to open and close the zip.</span>
          </div>
        </>
      )}
    </div>
  )
}
