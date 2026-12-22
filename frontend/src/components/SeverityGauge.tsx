import { LEVEL_COLORS } from '../lib'
import type { SeverityLevel } from '../types'

interface Props {
  score: number
  level: SeverityLevel
}

const MAX = 10
const R = 80
const CX = 100
const CY = 100
const BAND = 18
const DISPLAY_FONT = "'Barlow Condensed', 'Arial Narrow', sans-serif"

// Arc bands, matching the severity levels in severity/severity.py.
// No Damage (score 0) has no band; it is shown by a green needle and text.
const SEGMENTS = [
  { from: 0, to: 2.5, color: LEVEL_COLORS.Low },
  { from: 2.5, to: 5, color: LEVEL_COLORS.Moderate },
  { from: 5, to: MAX, color: LEVEL_COLORS.Severe },
]

/** Point on a circle of radius r for a score (0 = left end, 10 = right end). */
function point(score: number, r: number) {
  const angle = Math.PI * (1 - score / MAX)
  return { x: CX + r * Math.cos(angle), y: CY - r * Math.sin(angle) }
}

function arc(from: number, to: number) {
  const a = point(from, R)
  const b = point(to, R)
  return `M ${a.x} ${a.y} A ${R} ${R} 0 0 1 ${b.x} ${b.y}`
}

/** Semicircle gauge (0–10) in level-coloured bands, with a needle on top. */
export default function SeverityGauge({ score, level }: Props) {
  const value = Math.min(MAX, Math.max(0, score))
  const levelColor = LEVEL_COLORS[level] ?? '#ffffff'
  const noDamage = level === 'No Damage'
  const needleColor = noDamage ? LEVEL_COLORS['No Damage'] : '#ffffff'
  const inner = point(value, R - BAND / 2 - 6)
  const outer = point(value, R + BAND / 2 + 6)

  return (
    <div className="mx-auto w-full max-w-[260px]">
      <svg
        viewBox="0 0 200 124"
        className="w-full"
        role="meter"
        aria-valuemin={0}
        aria-valuemax={MAX}
        aria-valuenow={Number(value.toFixed(2))}
        aria-valuetext={`${level}, ${value.toFixed(1)} out of ${MAX}`}
        aria-label="Severity score"
      >
        {SEGMENTS.map((s) => (
          <path key={s.from} d={arc(s.from, s.to)} fill="none" stroke={s.color} strokeWidth={BAND} />
        ))}
        {/* Thin gaps at the level boundaries. */}
        {[2.5, 5].map((t) => {
          const a = point(t, R - BAND / 2 - 1)
          const b = point(t, R + BAND / 2 + 1)
          return <line key={t} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#242629" strokeWidth={2} />
        })}

        {/* Needle across the band, drawn last so it sits on top. */}
        <line x1={inner.x} y1={inner.y} x2={outer.x} y2={outer.y} stroke="#111214" strokeWidth={8} strokeLinecap="round" />
        <line x1={inner.x} y1={inner.y} x2={outer.x} y2={outer.y} stroke={needleColor} strokeWidth={4} strokeLinecap="round" />

        <text x={CX} y={CY - 26} textAnchor="middle" fill={levelColor} fontSize={19} fontWeight={800}
          fontFamily={DISPLAY_FONT} letterSpacing="0.06em">
          {level.toUpperCase()}
        </text>
        <text x={CX} y={CY + 4} textAnchor="middle" fill={noDamage ? levelColor : '#fff'} fontSize={34} fontWeight={800}
          fontFamily={DISPLAY_FONT}>
          {value.toFixed(1)}
          <tspan fontSize={15} fill="#c3c7ce" fontWeight={600}> / 10</tspan>
        </text>
        <text x={CX - R} y={CY + 22} textAnchor="middle" fill="#a1a6ae" fontSize={10}>0</text>
        <text x={CX + R} y={CY + 22} textAnchor="middle" fill="#a1a6ae" fontSize={10}>10</text>
      </svg>
    </div>
  )
}
