import { useState, type ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'
import { COLOR_OPTIONS, PRESETS, PRESET_ORDER, withDetail, withPreset, workingSize } from '../presets'
import type { ColorCount, DetailLevel, PresetId, TraceSettings } from '../types'
import { track } from '@/lib/analytics'

interface Props {
  settings: TraceSettings
  onChange: (fn: (s: TraceSettings) => TraceSettings) => void
  sourceSize: { width: number; height: number }
}

/** Short names for the dock; the full ones stay in presets.ts. */
const TAB: Record<PresetId, string> = { logo: 'Logo', bw: 'Black and white', illustration: 'Illustration', photo: 'Photo' }

export function Seg<T extends string | number>({ name, label, value, options, onChange, hideLabel }: {
  name: string; label: string; value: T; options: Array<{ value: T; label: string }>; onChange: (v: T) => void; hideLabel?: boolean
}) {
  return (
    <fieldset className="field">
      <legend className={hideLabel ? 'sr-only' : ''}>{label}</legend>
      <div className="seg">
        {options.map((o) => (
          <label key={String(o.value)}>
            <input type="radio" name={name} checked={value === o.value} onChange={() => onChange(o.value)} />
            <span>{o.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

function Range({ id, label, shown, help, ...input }: { id: string; label: string; shown: string | number; help: ReactNode; min: number; max: number; step: number; value: number; onValue: (n: number) => void }) {
  const { onValue, ...rest } = input
  const fill = ((rest.value - rest.min) / (rest.max - rest.min)) * 100
  return (
    <div className="field range">
      <label htmlFor={id}>{label} <output>{shown}</output></label>
      <input id={id} type="range" {...rest} style={{ '--fill': `${fill}%` } as React.CSSProperties} aria-describedby={`${id}-help`} onChange={(e) => onValue(Number(e.target.value))} />
      <p id={`${id}-help`} className="help">{help}</p>
    </div>
  )
}

export function SettingsPanel({ settings, onChange, sourceSize }: Props) {
  const [more, setMore] = useState(false)
  const info = PRESETS[settings.preset]
  const adv = settings.advanced
  const setAdv = (patch: Partial<TraceSettings['advanced']>) => onChange((s) => ({ ...s, advanced: { ...s.advanced, ...patch } }))
  const resolutions = [600, 800, 1200, 1800].filter((n) => n <= info.edgeCap || n === adv.maxEdge)
  const w = workingSize(sourceSize.width, sourceSize.height, settings)

  return (
    <section className="dock" aria-label="Settings">
      <div className="dock-row">
        <fieldset className="kinds">
          <legend className="sr-only">Kind of picture</legend>
          {PRESET_ORDER.map((id) => (
            <label key={id}>
              <input type="radio" name="vm-preset" checked={settings.preset === id} aria-describedby="vm-blurb"
                onChange={() => { onChange((s) => withPreset(s, id)); track('preset_selected', { preset: id }) }} />
              <span>{TAB[id]}</span>
            </label>
          ))}
        </fieldset>
        <p id="vm-blurb" className="help" aria-live="polite">{info.notice ?? info.blurb}</p>
      </div>

      <div className="dock-row">
        <Seg<DetailLevel> name="vm-detail" label="Detail" value={settings.detail}
          options={[{ value: 'low', label: 'Low' }, { value: 'balanced', label: 'Balanced' }, { value: 'high', label: 'High' }]}
          onChange={(d) => onChange((s) => withDetail(s, d))} />

        {settings.preset === 'bw' ? (
          <>
            <Range id="vm-threshold" label="Threshold" shown={adv.threshold} min={1} max={254} step={1} value={adv.threshold} onValue={(threshold) => setAdv({ threshold })}
              help="Pixels darker than this become ink." />
            <label className="tick">
              <input type="checkbox" checked={adv.invert} onChange={(e) => setAdv({ invert: e.target.checked })} />
              <span>Invert, for light marks on dark</span>
            </label>
          </>
        ) : (
          <Seg<ColorCount> name="vm-colors" label="Colours, at most" value={Math.min(settings.colors, info.maxColors) as ColorCount}
            options={COLOR_OPTIONS.filter((c) => c <= info.maxColors).map((c) => ({ value: c, label: String(c) }))}
            onChange={(c) => onChange((s) => ({ ...s, colors: c }))} />
        )}

        <div className="pair">
          <Seg<TraceSettings['background']> name="vm-bg" label="Background" value={settings.background}
            options={[{ value: 'transparent', label: 'Transparent' }, { value: 'solid', label: 'Solid' }]}
            onChange={(b) => onChange((s) => ({ ...s, background: b }))} />
          {settings.background === 'solid' && (
            <input type="color" aria-label="Background colour" value={settings.backgroundColor} onChange={(e) => onChange((s) => ({ ...s, backgroundColor: e.target.value }))} />
          )}
        </div>

        <button type="button" className="btn more" aria-expanded={more} aria-controls="vm-more" onClick={() => setMore((m) => !m)}>
          Fine tuning <ChevronDown size={18} aria-hidden="true" />
        </button>
      </div>

      <div id="vm-more" className="dock-row tuning" hidden={!more}>
        <Range id="vm-curve" label="Curve simplification" shown={adv.curveTolerance.toFixed(1)} min={0.4} max={4} step={0.1} value={adv.curveTolerance} onValue={(curveTolerance) => setAdv({ curveTolerance })}
          help="How far a line may stray from the pixels. Higher is smoother and smaller." />
        <Range id="vm-minregion" label="Small-region filter" shown={adv.minRegion} min={0} max={60} step={1} value={adv.minRegion} onValue={(minRegion) => setAdv({ minRegion })}
          help="Drops specks with a shorter outline than this, such as scanner dust." />
        <Range id="vm-blur" label="Pre-blur" shown={adv.blur === 0 ? 'off' : `${adv.blur} px`} min={0} max={3} step={1} value={adv.blur} onValue={(blur) => setAdv({ blur })}
          help="Smooths JPG noise and grain before tracing. Softens fine detail too." />
        <div className="field">
          <label htmlFor="vm-res">Working resolution</label>
          <select id="vm-res" value={Math.min(adv.maxEdge, info.edgeCap)} onChange={(e) => setAdv({ maxEdge: Number(e.target.value) })} aria-describedby="vm-res-help">
            {resolutions.map((n) => <option key={n} value={n}>Up to {n} px</option>)}
          </select>
          <p id="vm-res-help" className="help" aria-live="polite">
            {w.resized ? `This picture is traced at ${w.width} × ${w.height} pixels to keep it fast.` : `This picture is traced at its original size, ${w.width} × ${w.height} pixels.`}
          </p>
        </div>
      </div>
    </section>
  )
}
