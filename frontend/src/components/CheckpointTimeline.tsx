import { CloudRain, Snowflake, Wind } from 'lucide-react'
import type { AnalyzedRoute, RouteCheckpoint } from '../types/trip'
import { formatEta, formatMetric, RISK_BADGE_CLASSES } from '../utils/format'

interface CheckpointTimelineProps {
  route: AnalyzedRoute
  onSelectCheckpoint: (checkpoint: RouteCheckpoint) => void
}

export function CheckpointTimeline({ route, onSelectCheckpoint }: CheckpointTimelineProps) {
  return (
    <section className="border-t border-slate-200 bg-white px-4 py-2.5 dark:border-slate-800 dark:bg-slate-900/95">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Checkpoint Weather Timeline — {route.name} ({route.checkpoints.length} checkpoints)
        </h3>
        <span className="text-[11px] text-slate-400 dark:text-slate-500">
          Click any checkpoint to zoom map
        </span>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {route.checkpoints.map((cp) => (
          <button
            key={cp.index}
            type="button"
            onClick={() => onSelectCheckpoint(cp)}
            className="min-w-[205px] shrink-0 rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-left hover:border-sky-500/70 transition cursor-pointer dark:border-slate-800 dark:bg-slate-950/80"
          >
            <div className="mb-1 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                Mile {cp.distance_miles.toFixed(0)}
              </span>
              <span
                className={`rounded-full border px-1.5 py-0.5 text-[10px] font-medium ${
                  RISK_BADGE_CLASSES[cp.risk_level]
                }`}
              >
                {cp.risk_label}
              </span>
            </div>

            <div className="mb-1.5 text-[11px] text-slate-500 dark:text-slate-400">
              ETA: {formatEta(cp.eta_iso)}
            </div>

            {cp.weather_missing ? (
              <div className="text-[11px] text-slate-500 italic dark:text-slate-400">
                Forecast unavailable
              </div>
            ) : (
              <div className="flex items-center justify-between gap-1 text-[10px] text-slate-700 dark:text-slate-300">
                <span className="inline-flex items-center gap-0.5" title="Wind speed">
                  <Wind className="h-3 w-3 text-sky-500" />
                  {formatMetric(cp.weather.wind_mph, 'mph', 0)}
                </span>
                <span className="inline-flex items-center gap-0.5" title="Rain rate">
                  <CloudRain className="h-3 w-3 text-blue-500" />
                  {formatMetric(cp.weather.rain_in_hr, 'in', 2)}
                </span>
                <span className="inline-flex items-center gap-0.5" title="Snow rate">
                  <Snowflake className="h-3 w-3 text-cyan-500 dark:text-cyan-200" />
                  {formatMetric(cp.weather.snow_in_hr, 'in', 1)}
                </span>
              </div>
            )}

            {cp.load_rule_applied && (
              <div
                className="mt-1 truncate text-[10px] font-medium text-amber-700 dark:text-amber-300"
                title={cp.load_rule_applied}
              >
                Load rule escalated
              </div>
            )}
          </button>
        ))}
      </div>
    </section>
  )
}
