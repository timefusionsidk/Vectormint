/** The shape of a zip opening, as pure functions of the slider position. */

export interface ZipShape {
  /** Slider position in pixels. */
  y: number
  /** Everything outside the opening, for clip-path (even-odd). */
  outside: string
  /** Fabric edges, drawn from the slider upwards so teeth appear to leave it. */
  left: string
  right: string
}

const clamp01 = (n: number) => Math.min(1, Math.max(0, n))
const smooth = (a: number, b: number, n: number) => { const t = clamp01((n - a) / (b - a)); return t * t * (3 - 2 * t) }

export const SLIDER_TOP = 34
/** Room kept under the slider at the bottom of its travel. */
export const SLIDER_BOTTOM = 74

export const sliderY = (p: number, height: number) => SLIDER_TOP + clamp01(p) * Math.max(0, height - SLIDER_TOP - SLIDER_BOTTOM)
export const positionAt = (y: number, height: number) => clamp01((y - SLIDER_TOP) / Math.max(1, height - SLIDER_TOP - SLIDER_BOTTOM))

/** Half the width of the opening at height y, with the slider at p (0 closed, 1 fully open). Spread widens or narrows the V. */
export function halfOpening(y: number, p: number, width: number, height: number, spread = 1): number {
  const above = Math.max(0, sliderY(p, height) - y) / height
  const v = width * (0.34 * above + 0.62 * above * above) * (0.75 + 0.5 * p) * spread * smooth(0, 0.08, p)
  // Over the last stretch the two sides let go completely, so the open view hides nothing.
  return v + width * 0.62 * smooth(0.88, 1, p)
}

export function zipShape(p: number, width: number, height: number, spread = 1): ZipShape {
  const y = sliderY(p, height)
  const cx = width / 2
  const freed = halfOpening(height, p, width, height, spread)
  const steps = 28
  const l: string[] = [], r: string[] = []
  for (let i = 0; i <= steps; i++) {
    const yy = y * (1 - i / steps)
    const w = halfOpening(yy, p, width, height, spread)
    l.push(`${(cx - w).toFixed(1)} ${yy.toFixed(1)}`)
    r.push(`${(cx + w).toFixed(1)} ${yy.toFixed(1)}`)
  }
  const hole = p <= 0 ? '' : `M${[...l].reverse().join('L')}${freed > 0 ? `L${(cx - freed).toFixed(1)} ${height}L${(cx + freed).toFixed(1)} ${height}` : ''}L${r.join('L')}Z`
  return { y, left: `M${l.join('L')}`, right: `M${r.join('L')}`, outside: `M0 0H${width}V${height}H0Z${hole}` }
}
