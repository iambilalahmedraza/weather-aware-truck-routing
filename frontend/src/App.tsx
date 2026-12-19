import { useState } from 'react'
import { AlertCircle, CloudSun } from 'lucide-react'
import { CheckpointTimeline } from './components/CheckpointTimeline'
import { GuidedTour } from './components/GuidedTour'
import { HeaderBar } from './components/HeaderBar'
import { HeatmapControls } from './components/HeatmapControls'
import { MapView } from './components/MapView'
import { RiskRulesModal } from './components/RiskRulesModal'
import { RouteCards } from './components/RouteCards'
import { SummaryBanner } from './components/SummaryBanner'
import { TripForm } from './components/TripForm'
import { useTheme } from './hooks/useTheme'
import { useTripAnalysis } from './hooks/useTripAnalysis'

const TOUR_STORAGE_KEY = 'watr_tour_completed'

function shouldShowTourOnFirstVisit(): boolean {
  if (typeof window === 'undefined') return false
  return window.localStorage.getItem(TOUR_STORAGE_KEY) !== 'true'
}

export default function App() {
  const { theme, toggleTheme } = useTheme()
  const trip = useTripAnalysis()
  const [tourOpen, setTourOpen] = useState(shouldShowTourOnFirstVisit)
  const [rulesOpen, setRulesOpen] = useState(false)

  function closeTour() {
    window.localStorage.setItem(TOUR_STORAGE_KEY, 'true')
    setTourOpen(false)
  }

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-slate-100 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <HeaderBar
        theme={theme}
        onToggleTheme={toggleTheme}
        onOpenRules={() => setRulesOpen(true)}
        onStartTour={() => setTourOpen(true)}
      />

      <div className="flex min-h-0 flex-1 overflow-hidden">
        <div className="w-[275px] shrink-0 lg:w-[295px]">
          <TripForm loading={trip.loading} onSubmit={trip.runAnalysis} />
        </div>

        <div className="flex min-w-0 flex-1 flex-col">
          {trip.analysis && <SummaryBanner analysis={trip.analysis} />}

          {trip.error && (
            <div className="flex items-center gap-2 border-b border-red-500/40 bg-red-50 px-4 py-2.5 text-xs text-red-800 dark:bg-red-950/60 dark:text-red-200">
              <AlertCircle className="h-4 w-4 shrink-0 text-red-500 dark:text-red-400" />
              <span>{trip.error}</span>
            </div>
          )}

          <div className="flex min-h-0 flex-1">
            <main className="relative min-w-0 flex-1">
              <MapView
                analysis={trip.analysis}
                selectedRouteId={trip.selectedRouteId}
                focusedCheckpoint={trip.focusedCheckpoint}
                hourIndex={trip.hourIndex}
                showHeatmap={trip.showHeatmap}
                heatmapMetric={trip.heatmapMetric}
                onSelectRoute={trip.selectRoute}
              />

              {!trip.analysis && !trip.loading && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6">
                  <div className="max-w-sm rounded-2xl border border-slate-200/90 bg-white/92 p-5 text-center shadow-2xl backdrop-blur dark:border-slate-700/80 dark:bg-slate-950/90">
                    <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-sky-500/30 bg-sky-500/15 text-sky-600 dark:text-sky-400">
                      <CloudSun className="h-6 w-6" />
                    </div>
                    <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      Plan a Weather-Safe Truck Route
                    </h2>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      Enter origin, destination, departure time, and cargo weight to compare up to 3
                      routes with checkpoint ETAs, load-adjusted weather risk, and a 0–48h corridor
                      heatmap.
                    </p>
                  </div>
                </div>
              )}

              {trip.analysis && trip.analysis.heatmap.hours.length > 0 && (
                <div className="pointer-events-none absolute top-3 left-3 right-14 max-w-lg">
                  <HeatmapControls
                    hourIndex={trip.hourIndex}
                    maxHours={trip.maxHours}
                    hourIso={trip.analysis.heatmap.hours[trip.hourIndex] || null}
                    isPlaying={trip.isPlaying}
                    showHeatmap={trip.showHeatmap}
                    metric={trip.heatmapMetric}
                    onChangeHour={trip.setHourIndex}
                    onTogglePlay={trip.togglePlay}
                    onToggleHeatmap={trip.toggleHeatmap}
                    onChangeMetric={trip.setHeatmapMetric}
                  />
                </div>
              )}
            </main>

            {trip.analysis && (
              <div className="w-[285px] shrink-0 lg:w-[310px]">
                <RouteCards
                  routes={trip.analysis.routes}
                  selectedRouteId={trip.selectedRouteId}
                  onSelectRoute={trip.selectRoute}
                />
              </div>
            )}
          </div>

          {trip.selectedRoute && (
            <CheckpointTimeline
              route={trip.selectedRoute}
              onSelectCheckpoint={trip.focusCheckpoint}
            />
          )}
        </div>
      </div>

      <GuidedTour open={tourOpen} onClose={closeTour} />
      <RiskRulesModal open={rulesOpen} onClose={() => setRulesOpen(false)} />
    </div>
  )
}
