import type { TripAnalysisResponse, TripAnalyzeRequest } from '../types/trip'

const API_BASE = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000').replace(
  /\/+$/,
  ''
)

export async function analyzeTrip(
  payload: TripAnalyzeRequest
): Promise<TripAnalysisResponse> {
  const response = await fetch(`${API_BASE}/api/trips/analyze/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })

  const data = await response.json().catch(() => null)

  if (!response.ok) {
    const detail =
      data?.error ||
      (data && typeof data === 'object'
        ? Object.entries(data)
            .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`)
            .join(' | ')
        : null) ||
      `Request failed (${response.status})`
    throw new Error(detail)
  }

  return data as TripAnalysisResponse
}
