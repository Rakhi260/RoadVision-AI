import { useState, type ReactNode } from 'react'
import { CLASS_ORDER, classColor, countNoun, damageSummary, percent, plural } from '../lib'
import type { AnalyzeOk } from '../types'
import ImageWithBoxes from './ImageWithBoxes'
import LaneDivider from './LaneDivider'
import SeverityGauge from './SeverityGauge'

interface Props {
  result: AnalyzeOk
  previewUrl: string
  fileName: string
  onReset: () => void
}

const card = 'rounded-2xl border border-asphalt-600 bg-asphalt-800/90 p-4 shadow-lg shadow-black/20'
const cardTitle = 'font-display text-sm font-bold tracking-[0.14em] text-asphalt-300 uppercase'

export default function ResultView({ result, previewUrl, fileName, onReset }: Props) {
  // Possible (low-confidence) damage is hidden by default, on the image and in the table.
  const [showPossible, setShowPossible] = useState(false)
  const [showPossibleRows, setShowPossibleRows] = useState(false)
  const [showCoords, setShowCoords] = useState(false)
  const { severity, counts, detections } = result
  const confirmed = detections.filter((d) => d.tier === 'confirmed')
  const possible = detections.filter((d) => d.tier === 'possible')
  const onImage = showPossible ? [...confirmed, ...possible] : confirmed
  // Table: confirmed rows first, possible rows only when asked for.
  const rows = showPossibleRows ? [...confirmed, ...possible] : confirmed
  const goodRoad = counts.confirmed === 0
  const severe = severity.level === 'Severe'
  const summary = damageSummary(counts.per_class) ?? severity.reason
  const perClass = Object.entries(counts.per_class).sort(
    (a, b) => b[1] - a[1] || CLASS_ORDER.indexOf(a[0]) - CLASS_ORDER.indexOf(b[0]),
  )
  // Legend: the four known classes, plus any unexpected class the API returns.
  const legendClasses = [...CLASS_ORDER, ...new Set(detections.map((d) => d.class).filter((c) => !CLASS_ORDER.includes(c)))]

  return (
    <section aria-labelledby="results-heading" className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 id="results-heading" className="font-display text-3xl font-extrabold tracking-wide uppercase">
            Results
          </h2>
          <p className="truncate text-sm text-asphalt-300">{fileName}</p>
        </div>
        <button
          type="button"
          onClick={onReset}
          className="rounded-lg bg-marking px-5 py-2.5 font-display text-lg font-bold tracking-wide text-asphalt-950 uppercase shadow hover:bg-marking-dark"
        >
          Analyze another image
        </button>
      </div>

      {result.gate === 'warn' && (
        <div role="status" className="flex gap-3 rounded-xl border-2 border-marking bg-asphalt-800 p-4 text-sm">
          <span aria-hidden="true" className="text-xl leading-none text-marking">⚠</span>
          <p>
            <strong className="font-semibold text-marking">This image may not be a road.</strong>{' '}
            <span className="text-asphalt-300">
              The road check was unsure (road score {result.road_score.toFixed(2)}), so these results may be unreliable.
            </span>
          </p>
        </div>
      )}

      {goodRoad && (
        <div role="status" className="flex gap-3 rounded-xl border-2 border-green-400 bg-green-950/60 p-4">
          <span aria-hidden="true" className="text-xl leading-none text-green-400">✓</span>
          <div>
            <p className="font-semibold text-green-300">No damage detected — the road appears to be in good condition.</p>
            {counts.possible > 0 && (
              <p className="mt-1 text-sm text-green-100">
                {counts.possible} low-confidence {plural(counts.possible, 'area')}{' '}
                {plural(counts.possible, 'was', 'were')} flagged as possible damage. They are not counted in the
                severity score; turn on “Show possible damage” to see them on the image.
              </p>
            )}
          </div>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-3 lg:col-span-2">
          <ImageWithBoxes
            src={previewUrl}
            width={result.image.width}
            height={result.image.height}
            detections={onImage}
          />

          <div className={`${card} space-y-3 p-3`}>
            <ul aria-label="Damage classes" className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
              {legendClasses.map((name) => (
                <li key={name} className="inline-flex items-center gap-2">
                  <span aria-hidden="true" className="inline-block h-3 w-3 rounded-sm" style={{ background: classColor(name) }} />
                  {name}
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-asphalt-300">
              <LineSample label={`Solid = confirmed (${counts.confirmed})`} />
              <LineSample label={`Dashed, “?” = possible (${counts.possible})`} dashed />
              <Toggle className="sm:ml-auto" checked={showPossible} onChange={setShowPossible} disabled={counts.possible === 0}>
                Show possible damage
              </Toggle>
            </div>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 lg:content-start">
          <div className={`${card} overflow-hidden p-0 ${severe ? 'border-marking' : ''}`}>
            {severe && <div aria-hidden="true" className="hazard-stripes h-3" />}
            <div className="p-4">
              <p className={cardTitle}>Severity</p>
              <SeverityGauge score={severity.score} level={severity.level} />
              <p className="mt-1 text-center text-sm text-asphalt-300">{summary}</p>
            </div>
            {severe && <div aria-hidden="true" className="hazard-stripes h-3" />}
          </div>

          <div className={card}>
            <p className={cardTitle}>Road score</p>
            <p className="mt-1 font-display text-4xl font-extrabold">{result.road_score.toFixed(2)}</p>
            <p className="text-sm text-asphalt-300">
              {result.gate === 'pass' ? 'Confidently recognised as a road.' : 'Possibly not a road.'}
            </p>
          </div>

          <div className={`${card} sm:col-span-2 lg:col-span-1`}>
            <p className={cardTitle}>Confirmed damage by type</p>
            {perClass.length === 0 ? (
              <p className="mt-2 text-sm text-asphalt-300">None</p>
            ) : (
              <ul className="mt-2 divide-y divide-asphalt-600">
                {perClass.map(([name, n]) => (
                  <li key={name} className="flex items-center justify-between gap-3 py-2 text-sm">
                    <span className="inline-flex items-center gap-2">
                      <span aria-hidden="true" className="inline-block h-3 w-3 rounded-sm" style={{ background: classColor(name) }} />
                      {name}
                    </span>
                    <span className="font-display text-xl font-bold">{n}</span>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-2 text-xs text-asphalt-400">
              {counts.possible > 0
                ? `Plus ${countNoun(counts.possible, 'possible detection')} not counted in severity.`
                : 'No low-confidence detections.'}
            </p>
          </div>
        </div>
      </div>

      <LaneDivider />

      <div className={`${card} p-0`}>
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-asphalt-600 px-4 py-3">
          <h3 className="font-display text-xl font-bold tracking-wide uppercase">
            Detections ({counts.confirmed} confirmed
            {showPossibleRows && counts.possible > 0 ? `, ${counts.possible} possible` : ''})
          </h3>
          <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
            {counts.possible > 0 && (
              <Toggle checked={showPossibleRows} onChange={setShowPossibleRows}>
                Show {counts.possible} possible {plural(counts.possible, 'detection')}
              </Toggle>
            )}
            {rows.length > 0 && (
              <Toggle checked={showCoords} onChange={setShowCoords}>
                Show box coordinates
              </Toggle>
            )}
          </div>
        </div>
        {rows.length === 0 ? (
          <p className="px-4 py-4 text-sm text-asphalt-300">
            {counts.possible > 0 ? 'No confirmed detections.' : 'No detections to show.'}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-asphalt-700/60 text-xs tracking-wider text-asphalt-300 uppercase">
                <tr>
                  <th scope="col" className="px-4 py-2 font-semibold">#</th>
                  <th scope="col" className="px-4 py-2 font-semibold">Damage</th>
                  <th scope="col" className="px-4 py-2 font-semibold">Confidence</th>
                  <th scope="col" className="px-4 py-2 font-semibold">Status</th>
                  {showCoords && (
                    <th scope="col" className="px-4 py-2 font-semibold whitespace-nowrap">Box (x1, y1, x2, y2)</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-asphalt-600">
                {rows.map((d, i) => (
                  <tr key={`${d.tier}-${i}`}>
                    <td className="px-4 py-2 text-asphalt-400">{i + 1}</td>
                    <td className="px-4 py-2 font-medium whitespace-nowrap">
                      <span className="inline-flex items-center gap-2">
                        <span aria-hidden="true" className="inline-block h-3 w-3 rounded-sm" style={{ background: classColor(d.class) }} />
                        {d.class}
                      </span>
                    </td>
                    <td className="px-4 py-2 tabular-nums">{percent(d.confidence)}</td>
                    <td className="px-4 py-2">
                      {d.tier === 'confirmed' ? (
                        <span className="rounded-full bg-white px-2 py-0.5 text-xs font-bold text-asphalt-950">Confirmed</span>
                      ) : (
                        <span className="rounded-full border border-dashed border-asphalt-300 px-2 py-0.5 text-xs font-semibold text-asphalt-300">
                          Possible
                        </span>
                      )}
                    </td>
                    {showCoords && (
                      <td className="px-4 py-2 font-mono text-xs whitespace-nowrap text-asphalt-400">
                        {d.bbox.map((v) => Math.round(v)).join(', ')}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  )
}

function LineSample({ label, dashed = false }: { label: string; dashed?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2">
      <svg aria-hidden="true" width="26" height="8" viewBox="0 0 26 8">
        <line x1="1" y1="4" x2="25" y2="4" stroke="#fff" strokeWidth="3" strokeDasharray={dashed ? '5 3' : undefined} />
      </svg>
      {label}
    </span>
  )
}

function Toggle({
  checked,
  onChange,
  disabled = false,
  className = '',
  children,
}: {
  checked: boolean
  onChange: (checked: boolean) => void
  disabled?: boolean
  className?: string
  children: ReactNode
}) {
  return (
    <label
      className={`inline-flex items-center gap-2 text-white select-none ${disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'} ${className}`}
    >
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        disabled={disabled}
        className="h-4 w-4 accent-marking"
      />
      {children}
    </label>
  )
}
