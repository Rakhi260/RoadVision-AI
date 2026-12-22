import type { AnalyzeResponse, Health } from './types'

export const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:8000').replace(/\/+$/, '')

/** An error whose message is safe to show to the user. */
export class ApiError extends Error {}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response
  try {
    res = await fetch(`${API_URL}${path}`, init)
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw err
    throw new ApiError(
      `Can't reach the server at ${API_URL}. Make sure the RoadVision backend is running.`,
    )
  }

  if (!res.ok) {
    let detail: unknown
    try {
      detail = ((await res.json()) as { detail?: unknown }).detail
    } catch {
      // Body was not JSON.
    }
    if (res.status === 400 && typeof detail === 'string') throw new ApiError(detail)
    if (res.status >= 500) {
      throw new ApiError('The server ran into a problem analysing this image. Please try again.')
    }
    throw new ApiError(`The server rejected the request (HTTP ${res.status}).`)
  }

  try {
    return (await res.json()) as T
  } catch {
    throw new ApiError('The server sent an unexpected response.')
  }
}

export function analyzeImage(image: Blob, filename = 'image'): Promise<AnalyzeResponse> {
  const form = new FormData()
  form.append('image', image, filename)
  return request<AnalyzeResponse>('/api/analyze', { method: 'POST', body: form })
}

export function getHealth(signal?: AbortSignal): Promise<Health> {
  return request<Health>('/api/health', { signal })
}
