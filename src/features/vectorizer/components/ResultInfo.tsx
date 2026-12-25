import { useEffect, useMemo, useState } from 'react'
import { Download } from 'lucide-react'
import type { useVectorizer } from '../useVectorizer'
import { fillColours } from '../svg-inspect'
import { STAGE_LABEL } from '../types'
import { canShareFile, downloadBlob, openBlobInNewTab, shareFile } from '@/lib/download'
import { formatBytes } from '@/lib/filename'
import { track } from '@/lib/analytics'

type V = ReturnType<typeof useVectorizer>

function Elapsed({ since }: { since: number }) {
  const [now, setNow] = useState(since)
  useEffect(() => {
    const id = setInterval(() => setNow(performance.now()), 100)
    return () => clearInterval(id)
  }, [])
  return <span className="count">{(Math.max(0, now - since) / 1000).toFixed(1)} s</span>
}

/** What was opened, what came out, and what to do with it. */
export function ResultInfo({ v, onChoose }: { v: V; onChoose: () => void }) {
  const { source, result, run, stale, stopped, problem } = v
  const shareable = useMemo(() => !!result && canShareFile(result.blob, result.filename), [result])
  const colours = useMemo(() => (result ? fillColours(result.svg) : []), [result])
  if (!source) return null
  const { info } = source
  const failed = problem?.kind === 'convert'
  const shapes = result?.pathCount ?? 0

  return (
    <div className="info">
      <div className="file">
        <p className="name">{info.name}</p>
        <p>{info.width} × {info.height} px {info.kind.toUpperCase()}, {formatBytes(info.bytes)}</p>
        {v.notice && <p className="note">{v.notice}</p>}
      </div>

      <div className={`outcome ${stale ? 'old' : ''}`}>
        {result ? (
          <>
            <p className="big">{formatBytes(result.bytes)}</p>
            <p><strong>{shapes.toLocaleString()} {shapes === 1 ? 'shape' : 'shapes'} in {result.paletteSize} {result.paletteSize === 1 ? 'colour' : 'colours'}</strong>, traced at {result.workingWidth} × {result.workingHeight} px in {(result.elapsedMs / 1000).toFixed(1)} s.</p>
            <ul className="swatches" aria-label="Colours in the SVG">{colours.map((c) => <li key={c} style={{ background: c }}><span className="sr-only">{c}</span></li>)}</ul>
            {result.bytes > info.bytes * 1.5 && <p>Detailed pictures can make an SVG bigger than the original. Fewer colours or Low detail will shrink it.</p>}
          </>
        ) : (
          <p className="big">{failed || stopped ? 'Not traced' : 'Tracing'}</p>
        )}
      </div>

      <div className="status" aria-live="polite">
        {run && (
          <p>{STAGE_LABEL[run.stage].replace('…', '')} <Elapsed since={run.startedAt} /> <button type="button" className="text" onClick={v.cancel}>Cancel</button></p>
        )}
        {failed && !run && <p role="alert" className="alert">{problem.message}</p>}
        {!run && (failed || (stopped && (!result || stale))) && (
          <button type="button" className="btn" onClick={v.convert}>{failed ? 'Try again' : 'Trace this picture'}</button>
        )}
        {stale && !run && (failed || stopped) && <p>The picture shows the last finished version.</p>}
      </div>

      <div className="actions">
        {result && (
          <button type="button" className="btn solid" onClick={() => { downloadBlob(result.blob, result.filename); track('svg_download_clicked', { preset: result.preset }) }}>
            <Download size={20} aria-hidden="true" /> {stale ? 'Download last version' : 'Download SVG'}
          </button>
        )}
        {result && <button type="button" className="btn" onClick={() => openBlobInNewTab(result.blob)}>Open SVG</button>}
        {result && shareable && <button type="button" className="btn" onClick={() => void shareFile(result.blob, result.filename).catch(() => undefined)}>Share</button>}
        <button type="button" className="btn" onClick={onChoose}>New picture</button>
        <button type="button" className="btn" onClick={v.reset}>Remove</button>
      </div>
      {result && <p className="saved-as">Saves as {result.filename}. If nothing downloads, use Open SVG and save it from there.</p>}
    </div>
  )
}
