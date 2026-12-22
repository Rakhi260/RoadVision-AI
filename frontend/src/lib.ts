import type { SeverityLevel } from './types'

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024 // must match api/main.py

const ALLOWED_TYPES = ['image/jpeg', 'image/png']
const ALLOWED_EXT = /\.(jpe?g|png)$/i

/** Returns an error message, or null if the file can be uploaded. */
export function validateFile(file: File): string | null {
  const typeOk = file.type ? ALLOWED_TYPES.includes(file.type) : ALLOWED_EXT.test(file.name)
  if (!typeOk) return 'Only JPG and PNG images are supported.'
  if (file.size === 0) return 'This file is empty.'
  if (file.size > MAX_UPLOAD_BYTES) return 'This image is larger than 10 MB. Please choose a smaller one.'
  return null
}

/**
 * One colour per damage class. Bright hues that stand out on road photos;
 * label text on them is near-black (contrast >= 7:1), and on the dark
 * "possible" label background the coloured text is >= 7:1 too.
 */
export const CLASS_COLORS: Record<string, string> = {
  Pothole: '#ff6b3d', // red-orange
  'Alligator Crack': '#e879f9', // magenta
  'Longitudinal Crack': '#22d3ee', // cyan
  'Transverse Crack': '#a3e635', // lime
}

export const CLASS_ORDER = ['Pothole', 'Alligator Crack', 'Longitudinal Crack', 'Transverse Crack']

export function classColor(name: string): string {
  return CLASS_COLORS[name] ?? '#ffffff'
}

/** Severity level colours on the dark theme. Text on them is near-black. */
export const LEVEL_COLORS: Record<SeverityLevel, string> = {
  'No Damage': '#4ade80',
  Low: '#ffc72c',
  Moderate: '#fb923c',
  Severe: '#f87171',
}

export function percent(value: number): string {
  return `${Math.round(value * 100)}%`
}

/** "1 pothole", "8 potholes", "2 alligator cracks" */
export function countNoun(count: number, className: string): string {
  const noun = className.toLowerCase()
  return `${count} ${count === 1 ? noun : `${noun}s`}`
}

/** "a", "a and b", "a, b and c" */
export function joinList(items: string[]): string {
  if (items.length <= 1) return items.join('')
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`
}

/** "8 potholes and 1 alligator crack detected." from per-class counts. */
export function damageSummary(perClass: Record<string, number>): string | null {
  const entries = Object.entries(perClass).filter(([, n]) => n > 0)
  if (entries.length === 0) return null
  entries.sort((a, b) => b[1] - a[1] || CLASS_ORDER.indexOf(a[0]) - CLASS_ORDER.indexOf(b[0]))
  return `${joinList(entries.map(([name, n]) => countNoun(n, name)))} detected.`
}

export function plural(count: number, singular: string, pluralForm = `${singular}s`): string {
  return count === 1 ? singular : pluralForm
}
