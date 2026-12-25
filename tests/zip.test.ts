import { describe, expect, it } from 'vitest'
import { halfOpening, positionAt, sliderY, zipShape } from '@/features/zip/geometry'
import { anchorPoints, fillColours } from '@/features/vectorizer/svg-inspect'

describe('zip geometry', () => {
  it('is shut at 0 and hides nothing at 1', () => {
    for (const y of [0, 200, 599]) {
      expect(halfOpening(y, 0, 800, 600)).toBeCloseTo(0, 0)
      expect(halfOpening(y, 1, 800, 600)).toBeGreaterThan(400)
    }
    expect(zipShape(0, 800, 600).outside).toBe('M0 0H800V600H0Z')
  })
  it('opens above the slider only while part way', () => {
    const y = sliderY(0.6, 600)
    expect(halfOpening(0, 0.6, 800, 600)).toBeGreaterThan(100)
    expect(halfOpening(y + 1, 0.6, 800, 600)).toBe(0)
  })
  it('turns a pointer position back into the same slider position', () => {
    expect(positionAt(sliderY(0.37, 600), 600)).toBeCloseTo(0.37)
    expect(positionAt(-50, 600)).toBe(0)
    expect(positionAt(9999, 600)).toBe(1)
  })
})

describe('svg inspection', () => {
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="8" height="4" viewBox="0 0 80 40"><g fill="#ff0000"><path d="M1 2L3 4Q5 6 7 8Z"/></g><g fill="#00ff00"><path d="M-1.5 0L9 9Z"/></g><g fill="#ff0000"></g></svg>'
  it('reads on-curve points and skips control points', () => {
    const p = anchorPoints(svg)
    expect([p.width, p.height]).toEqual([80, 40])
    expect([...p.xy]).toEqual([1, 2, 3, 4, 7, 8, -1.5, 0, 9, 9])
  })
  it('lists each colour once', () => expect(fillColours(svg)).toEqual(['#ff0000', '#00ff00']))
})
