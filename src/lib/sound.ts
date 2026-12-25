import { useCallback, useState } from 'react'

/** The zip's clicks. Made in the browser, so there are no audio files, and only ever played while someone is pulling. */
const KEY = 'vm-sound'
let ctx: AudioContext | null = null
let noise: AudioBuffer | null = null
let muted = (() => { try { return localStorage.getItem(KEY) === 'off' } catch { return false } })()
let last = 0

export function toothClick(position: number) {
  if (muted || typeof AudioContext === 'undefined') return
  const now = performance.now()
  if (now - last < 12) return
  last = now
  try {
    ctx ??= new AudioContext()
    if (ctx.state === 'suspended') void ctx.resume()
    if (!noise) {
      noise = ctx.createBuffer(1, ctx.sampleRate * 0.03, ctx.sampleRate)
      const d = noise.getChannelData(0)
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3
    }
    const src = ctx.createBufferSource()
    const band = ctx.createBiquadFilter()
    const gain = ctx.createGain()
    src.buffer = noise
    band.type = 'bandpass'
    band.frequency.value = 1900 + position * 1500
    band.Q.value = 2.2
    gain.gain.value = 0.32
    src.connect(band).connect(gain).connect(ctx.destination)
    src.start()
  } catch { /* sound is a nicety */ }
}

export function useSound(): [boolean, () => void] {
  const [on, setOn] = useState(!muted)
  const toggle = useCallback(() => {
    muted = !muted
    try { localStorage.setItem(KEY, muted ? 'off' : 'on') } catch { /* storage unavailable */ }
    setOn(!muted)
  }, [])
  return [on, toggle]
}
