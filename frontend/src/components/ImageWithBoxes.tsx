import { useEffect, useRef, useState } from 'react'
import { classColor, percent } from '../lib'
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
 *
 * Colour = damage class. Confirmed: solid line, filled label.
 * Possible: dashed line, dark label with coloured text and a "?" marker,
 * so the tier never depends on colour alone.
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
  const stroke = 2.5 * scale
  const fontSize = (displayWidth < 500 ? 10 : 12) * scale
  const labelHeight = fontSize * 1.45

  // Draw possible boxes first so confirmed ones sit on top.
  const ordered = [...detections].sort((a, b) =>
    a.tier === b.tier ? 0 : a.tier === 'possible' ? -1 : 1,
  )
  const labels = placeLabels(detections, width, height, fontSize, labelHeight)

  return (
    // The wrapper shrinks to the image, so the overlay always matches it.
    // Tall (portrait) photos are capped at 75% of the viewport height.
    <div className="flex justify-center overflow-hidden rounded-xl bg-asphalt-950 ring-1 ring-asphalt-600">
      {/* Full card width, but no taller than 75% of the viewport. */}
      <div ref={containerRef} className="relative" style={{ width: `min(100%, calc(75vh * ${width / height}))` }}>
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
          const w = Math.max(0, x2 - x1)
          const h = Math.max(0, y2 - y1)
          return (
            <g key={`box-${d.tier}-${i}`}>
              {/* Dark halo keeps the line visible on bright or busy backgrounds. */}
              <rect x={x1} y={y1} width={w} height={h} fill="none" stroke="#000" strokeOpacity={0.55} strokeWidth={stroke * 2.2} />
              <rect
                x={x1}
                y={y1}
                width={w}
                height={h}
                fill="none"
                stroke={classColor(d.class)}
                strokeWidth={stroke}
                strokeDasharray={d.tier === 'possible' ? `${stroke * 3} ${stroke * 2.2}` : undefined}
              />
            </g>
          )
        })}
        {labels.map((l) => {
          const color = classColor(l.cls)
          const confirmed = l.tier === 'confirmed'
          return (
            <g key={l.key}>
              <rect
                x={l.x}
                y={l.y}
                width={l.w}
                height={l.h}
                rx={fontSize * 0.2}
                fill={confirmed ? color : '#111214'}
                fillOpacity={confirmed ? 1 : 0.88}
                stroke={confirmed ? 'none' : color}
                strokeWidth={stroke * 0.6}
                strokeDasharray={confirmed ? undefined : `${stroke * 1.6} ${stroke}`}
              />
              <text
                x={l.x + fontSize * 0.35}
                y={l.y + l.h * 0.72}
                fontSize={fontSize}
                fontWeight={700}
                fill={confirmed ? '#111214' : color}
                fontFamily="Inter, system-ui, sans-serif"
              >
                {l.text}
              </text>
            </g>
          )
        })}
        </svg>
      </div>
    </div>
  )
}

interface PlacedLabel {
  key: string
  text: string
  cls: string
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
    const text = `${d.class}${d.tier === 'possible' ? '?' : ''} ${percent(d.confidence)}`
    const w = text.length * fontSize * 0.6 + fontSize * 0.7
    const x = Math.min(Math.max(0, x1), Math.max(0, width - w))
    const clampY = (y: number) => Math.min(Math.max(0, y), Math.max(0, height - h))
    const candidates = [y1 - h, y1, y2, y2 - h].map((y) => ({
      key: `label-${d.tier}-${i}`, text, cls: d.class, tier: d.tier, x, y: clampY(y), w, h,
    }))
    placed.push(candidates.find((c) => !placed.some((p) => overlaps(c, p))) ?? candidates[0])
  }

  return placed.reverse()
}
