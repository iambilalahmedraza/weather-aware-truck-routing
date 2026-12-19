import { useEffect, useState } from 'react'
import { analyzeTrip } from '../api/tripApi'
import type {
  HeatmapMetric,
  RouteCheckpoint,
  TripAnalysisResponse,
  TripAnalyzeRequest,
} from '../types/trip'

export function useTripAnalysis() {
  const [analysis, setAnalysis] = useState<TripAnalysisResponse | null>(null)
  const [selectedRouteId, setSelectedRouteId] = useState<string | null>(null)
  const [focusedCheckpoint, setFocusedCheckpoint] = useState<RouteCheckpoint | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [hourIndex, setHourIndex] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [showHeatmap, setShowHeatmap] = useState(true)
  const [heatmapMetric, setHeatmapMetric] = useState<HeatmapMetric>('risk')

  const maxHours = Math.max(0, (analysis?.heatmap.hours.length ?? 49) - 1)

  useEffect(() => {
    if (!isPlaying || !analysis) return
    const timer = window.setInterval(() => {
      setHourIndex((prev) => (prev >= maxHours ? 0 : prev + 1))
    }, 450)
    return () => window.clearInterval(timer)
  }, [isPlaying, analysis, maxHours])

  async function runAnalysis(request: TripAnalyzeRequest) {
    setLoading(true)
    setError(null)
    setIsPlaying(false)
    setFocusedCheckpoint(null)

    try {
      const result = await analyzeTrip(request)
      setAnalysis(result)
      const initialRoute =
        result.recommendation.recommended_route_id || result.routes[0]?.route_id || null
      setSelectedRouteId(initialRoute)
      setHourIndex(0)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to analyze trip')
    } finally {
      setLoading(false)
    }
  }

  function selectRoute(routeId: string) {
    setSelectedRouteId(routeId)
    setFocusedCheckpoint(null)
  }

  function focusCheckpoint(cp: RouteCheckpoint) {
    setFocusedCheckpoint({ ...cp })
  }

  const selectedRoute =
    analysis?.routes.find((r) => r.route_id === selectedRouteId) || analysis?.routes[0] || null

  return {
    analysis,
    selectedRouteId,
    selectedRoute,
    focusedCheckpoint,
    loading,
    error,
    hourIndex,
    maxHours,
    isPlaying,
    showHeatmap,
    heatmapMetric,
    runAnalysis,
    selectRoute,
    focusCheckpoint,
    setHourIndex: (h: number) => {
      setIsPlaying(false)
      setHourIndex(h)
    },
    togglePlay: () => setIsPlaying((p) => !p),
    toggleHeatmap: () => setShowHeatmap((s) => !s),
    setHeatmapMetric,
  }
}
