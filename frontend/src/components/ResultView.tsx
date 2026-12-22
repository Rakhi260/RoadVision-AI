import { useState } from 'react'
import { BOX_COLORS, LEVEL_STYLES, percent } from '../lib'
import type { AnalyzeOk } from '../types'
import ImageWithBoxes from './ImageWithBoxes'

interface Props {
  result: AnalyzeOk
  previewUrl: string
  fileName: string
  onReset: () => void
}

export default function ResultView({ result, previewUrl, fileName, onReset }: Props) {
  const [showPossible, setShowPossible] = useState(true)
  const { severity, counts, detections } = result
  const visible = showPossible ? detections : detections.filter((d) => d.tier === 'confirmed')
  const goodRoad = counts.confirmed === 0
  const level = LEVEL_STYLES[severity.level] ?? LEVEL_STYLES['No Damage']
  const perClass = Object.entries(counts.per_class).sort((a, b) => b[1] - a[1])

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold text-slate-900">Results</h2>
          <p className="truncate text-sm text-slate-500">{fileName}</p>
        </div>
        <button
          type="button"
          onClick={onReset}
          className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
        >
          Analyze another image
        </button>
      </div>

      {result.gate === 'warn' && (
        <div role="status" className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          <strong className="font-semibold">This image may not be a road.</strong> The road check was unsure
          (road score {result.road_score.toFixed(2)}), so these results may be unreliable.
        </div>
      )}

      {goodRoad && (
        <div role="status" className="rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-emerald-900">
          <p className="font-semibold">No damage detected — the road appears to be in good condition.</p>
          {counts.possible > 0 && (
            <p className="mt-1 text-sm">
              {counts.possible} low-confidence area{counts.possible === 1 ? ' was' : 's were'} flagged as possible
              damage (orange, dashed). They are not counted in the severity score but may be worth a visual check.
            </p>
          )}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-3 lg:col-span-2">
          <ImageWithBoxes
            src={previewUrl}
            width={result.image.width}
            height={result.image.height}
            detections={visible}
          />
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-600">
            <Legend color={BOX_COLORS.confirmed} label={`Confirmed (${counts.confirmed})`} />
            <Legend color={BOX_COLORS.possible} label={`Possible (${counts.possible})`} dashed />
            <label className="ml-auto inline-flex cursor-pointer items-center gap-2 select-none">
              <input
                type="checkbox"
                checked={showPossible}
                onChange={(e) => setShowPossible(e.target.checked)}
                disabled={counts.possible === 0}
                className="h-4 w-4 accent-orange-500"
              />
              Show possible damage
            </label>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 lg:content-start">
          <div className={`rounded-2xl border p-4 ${level.card}`}>
            <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">Severity</p>
            <div className="mt-2 flex items-center justify-between gap-2">
              <span className={`rounded-full px-3 py-1 text-sm font-bold ${level.badge}`}>{severity.level}</span>
              <span className="text-2xl font-bold text-slate-900">
                {severity.score.toFixed(1)}
                <span className="text-sm font-medium text-slate-500"> / 10</span>
              </span>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/80">
              <div className={`h-full ${level.bar}`} style={{ width: `${Math.min(100, severity.score * 10)}%` }} />
            </div>
            <p className="mt-2 text-sm text-slate-700">{severity.reason}</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">Road score</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">{result.road_score.toFixed(2)}</p>
            <p className="mt-1 text-sm text-slate-600">
              {result.gate === 'pass' ? 'Confidently recognised as a road.' : 'Possibly not a road.'}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:col-span-2 lg:col-span-1">
            <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">Confirmed damage by type</p>
            {perClass.length === 0 ? (
              <p className="mt-2 text-sm text-slate-600">None</p>
            ) : (
              <ul className="mt-2 divide-y divide-slate-100">
                {perClass.map(([name, n]) => (
                  <li key={name} className="flex justify-between py-1.5 text-sm">
                    <span>{name}</span>
                    <span className="font-semibold">{n}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <h3 className="border-b border-slate-200 px-4 py-3 font-semibold text-slate-900">
          Detections ({visible.length})
        </h3>
        {visible.length === 0 ? (
          <p className="px-4 py-4 text-sm text-slate-600">No detections to show.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500 uppercase">
                <tr>
                  <th className="px-4 py-2 font-semibold">#</th>
                  <th className="px-4 py-2 font-semibold">Damage</th>
                  <th className="px-4 py-2 font-semibold">Confidence</th>
                  <th className="px-4 py-2 font-semibold">Status</th>
                  <th className="hidden px-4 py-2 font-semibold sm:table-cell">Box (x1, y1, x2, y2)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visible.map((d, i) => (
                  <tr key={`${d.tier}-${i}`}>
                    <td className="px-4 py-2 text-slate-500">{i + 1}</td>
                    <td className="px-4 py-2 font-medium whitespace-nowrap">{d.class}</td>
                    <td className="px-4 py-2">{percent(d.confidence)}</td>
                    <td className="px-4 py-2">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                          d.tier === 'confirmed' ? 'bg-red-100 text-red-700' : 'bg-orange-100 text-orange-700'
                        }`}
                      >
                        {d.tier === 'confirmed' ? 'Confirmed' : 'Possible'}
                      </span>
                    </td>
                    <td className="hidden px-4 py-2 font-mono text-xs text-slate-500 sm:table-cell">
                      {d.bbox.map((v) => Math.round(v)).join(', ')}
                    </td>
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

function Legend({ color, label, dashed = false }: { color: string; label: string; dashed?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span
        aria-hidden="true"
        className="inline-block h-3 w-5 rounded-sm border-2"
        style={{ borderColor: color, borderStyle: dashed ? 'dashed' : 'solid' }}
      />
      {label}
    </span>
  )
}
