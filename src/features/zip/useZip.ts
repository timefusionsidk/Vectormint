import { useCallback, useEffect, useRef, useState } from 'react'

const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** The zip's position, with an animated way to get somewhere and a direct way to drag it. */
export function useZip(start = 0) {
  const [position, setPosition] = useState(start)
  const at = useRef(start)
  const frame = useRef(0)
  useEffect(() => () => cancelAnimationFrame(frame.current), [])

  const set = useCallback((p: number) => {
    cancelAnimationFrame(frame.current)
    at.current = p
    setPosition(p)
  }, [])

  const glide = useCallback((to: number, ms = 900) => {
    cancelAnimationFrame(frame.current)
    if (calm()) { at.current = to; setPosition(to); return }
    const from = at.current
    let t0 = 0
    const step = (now: number) => {
      t0 ||= now
      const t = Math.min(1, (now - t0) / ms)
      const e = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2
      at.current = from + (to - from) * e
      setPosition(at.current)
      if (t < 1) frame.current = requestAnimationFrame(step)
    }
    frame.current = requestAnimationFrame(step)
  }, [])

  return { position, set, glide }
}
