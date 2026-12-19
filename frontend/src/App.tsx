import { useState } from 'react'
import { AlertCircle, ChevronDown, ChevronUp, CloudSun, SlidersHorizontal } from 'lucide-react'
import { CheckpointTimeline } from './components/CheckpointTimeline'
import { GuidedTour } from './components/GuidedTour'
import { HeaderBar } from './components/HeaderBar'
import { HeatmapControls } from './components/HeatmapControls'
import { MapView } from './components/MapView'
import { RiskRulesModal } from './components/RiskRulesModal'
import { RouteAdvisoryBar } from './components/RouteAdvisoryBar'
import { RouteCards } from './components/RouteCards'
import { SummaryBanner } from './components/SummaryBanner'
import { TripForm } from './components/TripForm'
import { useTheme } from './hooks/useTheme'
import { useTripAnalysis } from './hooks/useTripAnalysis'
import type { TripAnalyzeRequest } from './types/trip'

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
  const [mobileFormOpen, setMobileFormOpen] = useState(true)

  function closeTour() {
    window.localStorage.setItem(TOUR_STORAGE_KEY, 'true')
    setTourOpen(false)
  }

  async function handleSubmit(request: TripAnalyzeRequest) {
    setMobileFormOpen(false)
    await trip.runAnalysis(request)
  }

  return (
    <div className="flex min-h-screen w-full flex-col bg-slate-100 text-slate-900 lg:h-screen lg:overflow-hidden dark:bg-slate-950 dark:text-slate-100">
      <HeaderBar
        theme={theme}
        onToggleTheme={toggleTheme}
        onOpenRules={() => setRulesOpen(true)}
        onStartTour={() => setTourOpen(true)}
      />

      {/* Mobile collapsible Trip Details toggle */}
      <button
        type="button"
        onClick={() => setMobileFormOpen((prev) => !prev)}
        className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 lg:hidden dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
      >
        <span className="inline-flex items-center gap-2">
          <SlidersHorizontal className="h-3.5 w-3.5 text-sky-500" />
          {mobileFormOpen ? 'Hide Trip Details' : 'Edit Trip Details'}
        </span>
        {mobileFormOpen ? (
          <ChevronUp className="h-4 w-4 text-slate-400" />
        ) : (
          <ChevronDown className="h-4 w-4 text-slate-400" />
        )}
      </button>

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row lg:overflow-hidden">
        <div
          className={`${
            mobileFormOpen ? 'block' : 'hidden'
          } w-full shrink-0 border-b border-slate-200 lg:block lg:w-[295px] lg:border-b-0 dark:border-slate-800`}
        >
          <TripForm loading={trip.loading} onSubmit={handleSubmit} />
        </div>

        <div className="flex min-w-0 flex-1 flex-col">
          {trip.analysis && <SummaryBanner analysis={trip.analysis} />}

          {trip.error && (
            <div className="flex items-center gap-2 border-b border-red-500/40 bg-red-50 px-4 py-2.5 text-xs text-red-800 dark:bg-red-950/60 dark:text-red-200">
              <AlertCircle className="h-4 w-4 shrink-0 text-red-500 dark:text-red-400" />
              <span>{trip.error}</span>
            </div>
          )}

          <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
            <main className="relative h-[52vh] min-h-[340px] w-full min-w-0 lg:h-auto lg:min-h-0 lg:flex-1">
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
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-4 sm:p-6">
                  <div className="max-w-sm rounded-2xl border border-slate-200/90 bg-white/92 p-4 text-center shadow-2xl backdrop-blur sm:p-5 dark:border-slate-700/80 dark:bg-slate-950/90">
                    <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-xl border border-sky-500/30 bg-sky-500/15 text-sky-600 sm:h-11 sm:w-11 dark:text-sky-400">
                      <CloudSun className="h-5 w-5 sm:h-6 sm:w-6" />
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
                <div className="pointer-events-none absolute top-2.5 left-2.5 right-12 max-w-lg sm:top-3 sm:left-3 sm:right-14">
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
              <div className="w-full shrink-0 border-t border-slate-200 lg:w-[310px] lg:border-t-0 dark:border-slate-800">
                <RouteCards
                  routes={trip.analysis.routes}
                  selectedRouteId={trip.selectedRouteId}
                  onSelectRoute={trip.selectRoute}
                />
              </div>
            )}
          </div>

          {trip.analysis && trip.selectedRoute && (
            <RouteAdvisoryBar
              route={trip.selectedRoute}
              loadWeightLbs={trip.analysis.trip.load_weight_lbs}
            />
          )}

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
