import { useEffect, useState } from 'react'
import { useVectorizer } from '@/features/vectorizer/useVectorizer'
import { Workspace } from '@/features/vectorizer/components/Workspace'
import { Hero } from '@/components/Hero'
import { AdSlot } from '@/components/AdSlot'
import { Faq } from '@/components/Faq'
import { Guide } from '@/components/Guide'
import { usePageMeta } from '@/lib/meta'

const choose = () => document.getElementById('vm-file')?.click()

const STEPS: Array<[string, string]> = [
  ['Pick a picture', 'Your browser opens it on your own device. Nothing is sent anywhere.'],
  ['Say what it is', 'A logo, a black and white scan, an illustration or a photo. VectorMint traces it straight away and traces again when you change a setting.'],
  ['Pull the zip', 'Pixels on the outside, vector on the inside. Zoom in to compare the edges, then download the SVG.'],
]

export default function Home() {
  const v = useVectorizer()
  const { selectFiles } = v
  const [over, setOver] = useState(false)
  usePageMeta('Image to SVG Converter — Free & Private | VectorMint', 'Convert PNG, JPG, and WebP images into scalable SVG artwork in your browser. Free local vector tracing for logos, icons, and illustrations.')

  // Pictures can be dropped or pasted anywhere on the page.
  useEffect(() => {
    let depth = 0
    const files = (e: DragEvent) => !!e.dataTransfer?.types.includes('Files')
    const enter = (e: DragEvent) => { if (files(e)) { e.preventDefault(); depth++; setOver(true) } }
    const drag = (e: DragEvent) => { if (files(e)) e.preventDefault() }
    const leave = (e: DragEvent) => { if (files(e) && --depth <= 0) { depth = 0; setOver(false) } }
    const drop = (e: DragEvent) => {
      if (!files(e)) return
      e.preventDefault(); depth = 0; setOver(false)
      if (e.dataTransfer?.files.length) void selectFiles(e.dataTransfer.files)
    }
    const paste = (e: ClipboardEvent) => {
      if (e.clipboardData?.files.length) { e.preventDefault(); void selectFiles(e.clipboardData.files) }
    }
    window.addEventListener('dragenter', enter); window.addEventListener('dragover', drag)
    window.addEventListener('dragleave', leave); window.addEventListener('drop', drop); window.addEventListener('paste', paste)
    return () => {
      window.removeEventListener('dragenter', enter); window.removeEventListener('dragover', drag)
      window.removeEventListener('dragleave', leave); window.removeEventListener('drop', drop); window.removeEventListener('paste', paste)
    }
  }, [selectFiles])

  return (
    <>
      <input
        id="vm-file" type="file" className="sr-only" tabIndex={-1}
        accept=".png,.jpg,.jpeg,.webp,.avif,image/png,image/jpeg,image/webp,image/avif"
        aria-label="Choose an image to convert"
        onChange={(e) => { if (e.target.files && e.target.files.length > 0) void selectFiles(e.target.files); e.target.value = '' }}
      />
      {over && <div className="drop" aria-hidden="true"><p>Drop it in</p></div>}

      {v.source ? (
        <>
          <h1 className="sr-only">VectorMint image to SVG converter</h1>
          <Workspace v={v} onChoose={choose} />
          <AdSlot />
        </>
      ) : (
        <Hero loading={v.loading} error={v.problem?.kind === 'input' ? v.problem.message : null} onChoose={choose} />
      )}

      <section id="how" className="band how">
        <h2>How it works</h2>
        <ol>{STEPS.map(([t, d]) => <li key={t}><h3>{t}</h3><p>{d}</p></li>)}</ol>
      </section>

      <section className="band suits" aria-labelledby="best">
        <h2 id="best">What to feed it</h2>
        <div>
          <h3>Comes out crisp</h3>
          <ul>
            <li><strong>Logos and icons</strong> with flat colours and sharp edges.</li>
            <li><strong>Illustrations and clip art</strong> made of distinct colour areas.</li>
            <li><strong>Signatures and scanned marks</strong>, with the Black and white setting.</li>
            <li><strong>Large, clean files.</strong> A crisp 1,000 px logo beats a blurry 4,000 px screenshot.</li>
          </ul>
        </div>
        <div>
          <h3>Comes out simplified</h3>
          <ul>
            <li><strong>Photographs</strong> turn into poster-like artwork.</li>
            <li><strong>Gradients and soft shadows</strong> turn into bands of flat colour.</li>
            <li><strong>Small text</strong> turns into rough shapes, not letters you can edit.</li>
            <li><strong>Heavily compressed JPGs</strong> carry noise that gets traced as detail.</li>
          </ul>
        </div>
      </section>

      <Guide />
      <AdSlot />
      <Faq />
    </>
  )
}
