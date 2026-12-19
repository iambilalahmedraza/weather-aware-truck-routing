import { AlertOctagon, Award, Clock, Route } from 'lucide-react'
import type { AnalyzedRoute } from '../types/trip'
import { formatDuration, RISK_BADGE_CLASSES } from '../utils/format'

interface RouteCardsProps {
  routes: AnalyzedRoute[]
  selectedRouteId: string | null
  onSelectRoute: (routeId: string) => void
}

export function RouteCards({ routes, selectedRouteId, onSelectRoute }: RouteCardsProps) {
  return (
    <aside className="flex h-full flex-col bg-white p-3 lg:border-l lg:border-slate-200 lg:overflow-y-auto dark:bg-slate-900/95 lg:dark:border-slate-800">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Route Options ({routes.length})
        </h2>
        <span className="text-[11px] text-slate-400 dark:text-slate-500">Click to inspect</span>
      </div>

      <div className="space-y-2.5">
        {routes.map((route) => {
          const isSelected = route.route_id === selectedRouteId
          const rs = route.risk_summary
          const total = Math.max(rs.total_miles, 0.01)

          return (
            <button
              key={route.route_id}
              type="button"
              onClick={() => onSelectRoute(route.route_id)}
              className={`w-full rounded-xl border p-3 text-left transition cursor-pointer ${
                isSelected
                  ? 'border-sky-500 bg-sky-50/70 shadow-md shadow-sky-500/10 dark:bg-slate-800/90 dark:shadow-sky-950/30'
                  : 'border-slate-200 bg-slate-50/70 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-950/70 dark:hover:border-slate-700'
              }`}
            >
              <div className="mb-2 flex items-start justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    #{route.rank} {route.name}
                  </span>
                  {route.is_recommended && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                      <Award className="h-3 w-3" />
                      Best
                    </span>
                  )}
                  {!route.travelable && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/60 bg-rose-100 px-2 py-0.5 text-[10px] font-semibold text-rose-800 dark:bg-rose-950 dark:text-rose-200">
                      <AlertOctagon className="h-3 w-3" />
                      No Travel
                    </span>
                  )}
                </div>
                <span
                  className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                    RISK_BADGE_CLASSES[rs.overall_risk]
                  }`}
                >
                  {rs.overall_risk_label}
                </span>
              </div>

              <div className="mb-2 flex items-center gap-3 text-xs text-slate-600 dark:text-slate-300">
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-slate-400" />
                  {formatDuration(route.duration_seconds)}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Route className="h-3.5 w-3.5 text-slate-400" />
                  {route.distance_miles.toFixed(1)} mi
                </span>
              </div>

              {/* Visual proportion bar of miles by risk level */}
              <div
                className="mb-2.5 flex h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800"
                title={`Low ${rs.low_miles} mi • Mod ${rs.moderate_miles} mi • High ${rs.high_miles} mi • Severe ${rs.severe_miles} mi • No Travel ${rs.no_travel_miles} mi`}
              >
                {rs.low_miles > 0 && (
                  <div style={{ width: `${(rs.low_miles / total) * 100}%`, backgroundColor: '#22c55e' }} />
                )}
                {rs.moderate_miles > 0 && (
                  <div style={{ width: `${(rs.moderate_miles / total) * 100}%`, backgroundColor: '#eab308' }} />
                )}
                {rs.high_miles > 0 && (
                  <div style={{ width: `${(rs.high_miles / total) * 100}%`, backgroundColor: '#f97316' }} />
                )}
                {rs.severe_miles > 0 && (
                  <div style={{ width: `${(rs.severe_miles / total) * 100}%`, backgroundColor: '#ef4444' }} />
                )}
                {rs.no_travel_miles > 0 && (
                  <div style={{ width: `${(rs.no_travel_miles / total) * 100}%`, backgroundColor: '#7f1d1d' }} />
                )}
              </div>

              <div className="grid grid-cols-3 gap-1.5 rounded-lg bg-white/90 p-2 text-center text-[11px] border border-slate-200/80 dark:border-slate-800/80 dark:bg-slate-900/90">
                <div>
                  <div className="text-slate-500 dark:text-slate-400">Severe</div>
                  <div className="font-semibold text-red-600 dark:text-red-400">
                    {rs.severe_miles.toFixed(1)} mi
                  </div>
                </div>
                <div>
                  <div className="text-slate-500 dark:text-slate-400">High</div>
                  <div className="font-semibold text-orange-600 dark:text-orange-400">
                    {rs.high_miles.toFixed(1)} mi
                  </div>
                </div>
                <div>
                  <div className="text-slate-500 dark:text-slate-400">Avg Risk</div>
                  <div className="font-semibold text-slate-900 dark:text-slate-100">
                    {rs.average_risk_score !== null ? rs.average_risk_score.toFixed(2) : 'N/A'}
                  </div>
                </div>
              </div>

              {rs.no_travel_miles > 0 && (
                <p className="mt-2 text-[11px] font-medium text-rose-700 dark:text-rose-300">
                  No Travel exposure: {rs.no_travel_miles.toFixed(1)} mi
                </p>
              )}

              <p className="mt-2 text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
                {route.recommendation_reason}
              </p>
            </button>
          )
        })}
      </div>
    </aside>
  )
}
