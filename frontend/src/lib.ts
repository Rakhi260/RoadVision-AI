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

export const BOX_COLORS = {
  confirmed: '#dc2626', // red-600
  possible: '#f97316', // orange-500
} as const

export const LEVEL_STYLES: Record<SeverityLevel, { card: string; badge: string; bar: string }> = {
  'No Damage': {
    card: 'border-emerald-200 bg-emerald-50',
    badge: 'bg-emerald-600 text-white',
    bar: 'bg-emerald-500',
  },
  Low: {
    card: 'border-yellow-200 bg-yellow-50',
    badge: 'bg-yellow-400 text-yellow-950',
    bar: 'bg-yellow-400',
  },
  Moderate: {
    card: 'border-orange-200 bg-orange-50',
    badge: 'bg-orange-500 text-white',
    bar: 'bg-orange-500',
  },
  Severe: {
    card: 'border-red-200 bg-red-50',
    badge: 'bg-red-600 text-white',
    bar: 'bg-red-600',
  },
}

export function percent(value: number): string {
  return `${Math.round(value * 100)}%`
}
