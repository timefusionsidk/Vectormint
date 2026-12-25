/** Read-only helpers for showing what is inside an SVG this app made. */

export interface SvgPoints { width: number; height: number; xy: Float32Array }

/** Every on-curve point, in viewBox units. Understands the absolute M, L, Q and Z commands the serialiser writes. */
export function anchorPoints(svg: string): SvgPoints {
  const box = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(svg)
  const out: number[] = []
  for (const [, d] of svg.matchAll(/ d="([^"]*)"/g)) {
    for (const [, cmd, args] of d.matchAll(/([MLQ])([^MLQZ]*)/g)) {
      const n = args.trim().split(/[\s,]+/).map(Number)
      const at = cmd === 'Q' ? 2 : 0
      if (n.length >= at + 2) out.push(n[at], n[at + 1])
    }
  }
  return { width: Number(box?.[1] ?? 1), height: Number(box?.[2] ?? 1), xy: Float32Array.from(out) }
}

/** Fill colours in the order they are painted, without repeats. */
export function fillColours(svg: string): string[] {
  return [...new Set([...svg.matchAll(/fill="(#[0-9a-f]{6})"/gi)].map((m) => m[1].toLowerCase()))]
}
