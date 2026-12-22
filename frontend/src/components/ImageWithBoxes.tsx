import { useEffect, useRef, useState } from 'react'
import { BOX_COLORS, percent } from '../lib'
import type { Detection } from '../types'

interface Props {
  src: string
  width: number
  height: number
  detections: Detection[]
}

/**
 * The image with detection boxes drawn in an SVG overlay. The SVG viewBox
 * uses the image's own pixel size (as returned by the API), so boxes scale
 * with the image at any screen width. Label text and line widths are sized
 * from the displayed width so they stay readable on small screens.
 */
export default function ImageWithBoxes({ src, width, height, detections }: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [displayWidth, setDisplayWidth] = useState(width)

  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width > 0) setDisplayWidth(entry.contentRect.width)
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  // Image pixels per screen pixel.
  const scale = width / displayWidth
  const stroke = 2 * scale
  const fontSize = (displayWidth < 500 ? 10 : 12) * scale
  const labelHeight = fontSize * 1.4

  // Draw possible boxes first so confirmed ones sit on top.
  const ordered = [...detections].sort((a, b) =>
    a.tier === b.tier ? 0 : a.tier === 'possible' ? -1 : 1,
  )
  const labels = placeLabels(detections, width, height, fontSize, labelHeight)

  return (
    <div ref={containerRef} className="relative overflow-hidden rounded-xl bg-slate-900">
      <img src={src} alt="Analysed road image" className="block h-auto w-full" />
      <svg
        className="pointer-events-none absolute inset-0 h-full w-full"
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="none"
        role="img"
        aria-label={`${detections.length} detection box${detections.length === 1 ? '' : 'es'}`}
      >
        {/* All boxes first, then all labels, so no box is drawn over a label. */}
        {ordered.map((d, i) => {
          const [x1, y1, x2, y2] = d.bbox
          return (
            <rect
              key={`box-${d.tier}-${i}`}
              x={x1}
              y={y1}
              width={Math.max(0, x2 - x1)}
              height={Math.max(0, y2 - y1)}
              fill="none"
              stroke={BOX_COLORS[d.tier]}
              strokeWidth={stroke}
              strokeDasharray={d.tier === 'possible' ? `${stroke * 3} ${stroke * 2}` : undefined}
            />
          )
        })}
        {labels.map((l) => (
          <g key={l.key}>
            <rect x={l.x} y={l.y} width={l.w} height={l.h} fill={BOX_COLORS[l.tier]} opacity={0.9} />
            <text
              x={l.x + fontSize * 0.3}
              y={l.y + l.h * 0.72}
              fontSize={fontSize}
              fontWeight={600}
              fill="#fff"
              fontFamily="Inter, system-ui, sans-serif"
            >
              {l.text}
            </text>
          </g>
        ))}
      </svg>
    </div>
  )
}

interface PlacedLabel {
  key: string
  text: string
  tier: Detection['tier']
  x: number
  y: number
  w: number
  h: number
}

/**
 * Greedy label placement. Labels are placed in priority order (confirmed
 * before possible, higher confidence first); each tries above, inside-top,
 * below and inside-bottom of its box and takes the first spot that does not
 * overlap a label already placed. Returned lowest priority first, so the most
 * important labels are drawn on top if a collision cannot be avoided.
 */
function placeLabels(
  detections: Detection[],
  width: number,
  height: number,
  fontSize: number,
  h: number,
): PlacedLabel[] {
  const byPriority = detections
    .map((d, i) => ({ d, i }))
    .sort((a, b) =>
      a.d.tier !== b.d.tier ? (a.d.tier === 'confirmed' ? -1 : 1) : b.d.confidence - a.d.confidence,
    )

  const placed: PlacedLabel[] = []
  const overlaps = (a: PlacedLabel, b: PlacedLabel) =>
    a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h

  for (const { d, i } of byPriority) {
    const [x1, y1, , y2] = d.bbox
    const text = `${d.class} ${percent(d.confidence)}`
    const w = text.length * fontSize * 0.58 + fontSize * 0.6
    const x = Math.min(Math.max(0, x1), Math.max(0, width - w))
    const clampY = (y: number) => Math.min(Math.max(0, y), Math.max(0, height - h))
    const candidates = [y1 - h, y1, y2, y2 - h].map((y) => ({
      key: `label-${d.tier}-${i}`, text, tier: d.tier, x, y: clampY(y), w, h,
    }))
    placed.push(candidates.find((c) => !placed.some((p) => overlaps(c, p))) ?? candidates[0])
  }

  return placed.reverse()
}
