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
// Semicircle from the left end (score 0) over the top to the right end (score 10).
const ARC = `M ${CX - R} ${CY} A ${R} ${R} 0 0 1 ${CX + R} ${CY}`

/** Semicircle gauge (0–10) coloured by severity level. */
export default function SeverityGauge({ score, level }: Props) {
  const value = Math.min(MAX, Math.max(0, score))
  const fraction = value / MAX
  const color = LEVEL_COLORS[level] ?? '#ffffff'
  // Needle tip on the arc.
  const angle = Math.PI * (1 - fraction)
  const tipX = CX + R * Math.cos(angle)
  const tipY = CY - R * Math.sin(angle)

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
        {/* Track with tick marks every 2.5 (the level boundaries). */}
        <path d={ARC} fill="none" stroke="#42464c" strokeWidth={18} strokeLinecap="round" />
        {fraction > 0 && (
          <path
            d={ARC}
            fill="none"
            stroke={color}
            strokeWidth={18}
            strokeLinecap="round"
            pathLength={100}
            strokeDasharray={`${fraction * 100} 100`}
          />
        )}
        {[2.5, 5, 7.5].map((t) => {
          const a = Math.PI * (1 - t / MAX)
          return (
            <line
              key={t}
              x1={CX + (R - 13) * Math.cos(a)}
              y1={CY - (R - 13) * Math.sin(a)}
              x2={CX + (R + 13) * Math.cos(a)}
              y2={CY - (R + 13) * Math.sin(a)}
              stroke="#1b1c1e"
              strokeWidth={2}
            />
          )
        })}
        <circle cx={tipX} cy={tipY} r={6} fill="#fff" stroke="#111214" strokeWidth={2.5} />

        <text x={CX} y={CY - 26} textAnchor="middle" fill={color} fontSize={19} fontWeight={800}
          fontFamily="'Barlow Condensed', 'Arial Narrow', sans-serif" letterSpacing="0.06em">
          {level.toUpperCase()}
        </text>
        <text x={CX} y={CY + 4} textAnchor="middle" fill="#fff" fontSize={34} fontWeight={800}
          fontFamily="'Barlow Condensed', 'Arial Narrow', sans-serif">
          {value.toFixed(1)}
          <tspan fontSize={15} fill="#c3c7ce" fontWeight={600}> / 10</tspan>
        </text>
        <text x={CX - R} y={CY + 22} textAnchor="middle" fill="#a1a6ae" fontSize={10}>0</text>
        <text x={CX + R} y={CY + 22} textAnchor="middle" fill="#a1a6ae" fontSize={10}>10</text>
      </svg>
    </div>
  )
}
