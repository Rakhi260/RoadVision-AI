/** Dashed road-marking line used between sections. Decorative. */
export default function LaneDivider({ className = '' }: { className?: string }) {
  return <div aria-hidden="true" className={`lane-line ${className}`} />
}
