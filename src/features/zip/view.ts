export interface View { scale: number; x: number; y: number }
export const FIT: View = { scale: 1, x: 0, y: 0 }
export const MIN_ZOOM = 1
export const MAX_ZOOM = 32

/** Keeps the picture from being dragged out of sight. */
export function clampView(v: View, width: number, height: number): View {
  if (v.scale <= 1) return { scale: v.scale, x: 0, y: 0 }
  const mx = (width * v.scale) / 2, my = (height * v.scale) / 2
  return { ...v, x: Math.max(-mx, Math.min(mx, v.x)), y: Math.max(-my, Math.min(my, v.y)) }
}
