import { useEffect } from 'react'
import { ZipStage } from '@/features/zip/ZipStage'
import { useZip } from '@/features/zip/useZip'
import { anchorPoints } from '@/features/vectorizer/svg-inspect'
import { SUPPORTED_LABEL } from '@/features/vectorizer/limits'
import sampleSvg from '@/assets/sample.svg?raw'
import samplePixels from '@/assets/sample.png'

const sampleUrl = `data:image/svg+xml,${encodeURIComponent(sampleSvg)}`
const samplePoints = anchorPoints(sampleSvg)

export function Hero({ loading, error, onChoose }: { loading: boolean; error: string | null; onChoose: () => void }) {
  const { position, set, glide } = useZip(0.05)
  useEffect(() => { const id = setTimeout(() => glide(0.6, 1500), 450); return () => clearTimeout(id) }, [glide])

  return (
    <section id="convert" className="hero">
      <div className="pitch">
        <h1>Unzip your pixels.</h1>
        <p className="lead">VectorMint is a free image to SVG converter. It redraws your picture as clean shapes that stay sharp at any size.</p>
        <div className="start">
          <button type="button" className="btn solid large" disabled={loading} onClick={onChoose}>{loading ? 'Opening picture' : 'Choose a picture'}</button>
          <p>or drop or paste one anywhere</p>
        </div>
        {error && <p role="alert" className="alert">{error}</p>}
        <p className="fine">{SUPPORTED_LABEL}. Your images stay on your device. Nothing is uploaded, and there is no account.</p>
      </div>
      <div className="hero-stage">
        <ZipStage outsideUrl={samplePixels} insideUrl={sampleUrl} outsideAlt="Sample picture made of large square pixels: a blue letter t with mint leaves on a yellow fruit"
          insideAlt="The same picture as smooth vector shapes with their points showing" aspect={320 / 380} position={position} onPosition={set} points={samplePoints} spread={0.72} />
      </div>
    </section>
  )
}
