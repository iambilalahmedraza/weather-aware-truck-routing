import { AlertTriangle, CheckCircle2, Clock, Route, ShieldAlert } from 'lucide-react'
import type { TripAnalysisResponse } from '../types/trip'
import { formatDuration, RISK_BADGE_CLASSES, RISK_VERDICTS } from '../utils/format'

interface SummaryBannerProps {
  analysis: TripAnalysisResponse
}

export function SummaryBanner({ analysis }: SummaryBannerProps) {
  const { recommendation, routes, trip } = analysis
  const topRoute =
    routes.find((r) => r.route_id === recommendation.recommended_route_id) || routes[0]

  if (!topRoute) return null

  return (
    <div className="border-b border-slate-200 bg-white px-4 py-2.5 dark:border-slate-800 dark:bg-slate-900/95">
      {recommendation.all_routes_unsafe && recommendation.warning && (
        <div className="mb-2 flex items-center gap-2 rounded-lg border border-rose-500/50 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800 dark:bg-rose-950/70 dark:text-rose-200">
          <AlertTriangle className="h-4 w-4 shrink-0 text-rose-500 dark:text-rose-400" />
          <span>{recommendation.warning}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          {recommendation.all_routes_unsafe ? (
            <ShieldAlert className="h-5 w-5 text-rose-500 dark:text-rose-400" />
          ) : (
            <CheckCircle2 className="h-5 w-5 text-emerald-500 dark:text-emerald-400" />
          )}
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {recommendation.all_routes_unsafe
                  ? `Least Hazardous: ${topRoute.name}`
                  : `Recommended: ${topRoute.name}`}
              </span>
              <span
                className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                  RISK_BADGE_CLASSES[topRoute.risk_summary.overall_risk]
                }`}
              >
                {topRoute.risk_summary.overall_risk_label} •{' '}
                {RISK_VERDICTS[topRoute.risk_summary.overall_risk]}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {topRoute.recommendation_reason}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs">
          <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
            <Route className="h-3.5 w-3.5 text-sky-500" />
            <span>{topRoute.distance_miles.toFixed(1)} mi</span>
          </div>
          <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
            <Clock className="h-3.5 w-3.5 text-sky-500" />
            <span>{formatDuration(topRoute.duration_seconds)}</span>
          </div>
          <div className="text-slate-700 dark:text-slate-300">
            Severe:{' '}
            <span className="font-semibold text-red-600 dark:text-red-400">
              {topRoute.risk_summary.severe_miles.toFixed(1)} mi
            </span>
          </div>
          <div className="text-slate-700 dark:text-slate-300">
            High:{' '}
            <span className="font-semibold text-orange-600 dark:text-orange-400">
              {topRoute.risk_summary.high_miles.toFixed(1)} mi
            </span>
          </div>
          <div className="text-slate-500 dark:text-slate-400">
            Load: {(trip.load_weight_lbs / 1000).toFixed(1)}k lb
          </div>
        </div>
      </div>
    </div>
  )
}
