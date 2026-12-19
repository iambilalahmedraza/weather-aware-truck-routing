import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, CloudSun, Route, Scale, SlidersHorizontal, X } from 'lucide-react'

interface GuidedTourProps {
  open: boolean
  onClose: () => void
}

const STEPS = [
  {
    icon: Scale,
    title: '1. Enter Trip & Cargo Weight',
    body: 'Set your origin, destination, departure time, and load weight in the left panel. Heavy loads automatically escalate wind risk (>30,000 lb turns 45–54 mph winds into No Travel; >40,000 lb turns 35–44 mph winds into Severe).',
    tip: 'Tip: Click any quick lane preset like NYC -> Washington DC to try it in one click.',
  },
  {
    icon: SlidersHorizontal,
    title: '2. Pick Weather Sampling Interval',
    body: 'Choose 10, 25, or 50 miles. The backend interpolates exact coordinates along each route and checks the hourly weather forecast at the truck’s estimated arrival time (ETA) at every checkpoint.',
    tip: 'Tip: Use 10 mi for tight storm corridors or 50 mi for long cross-country hauls.',
  },
  {
    icon: Route,
    title: '3. Compare Ranked Route Options',
    body: 'Up to 3 real alternative routes appear on the right, ranked strictly by safety first: avoiding No Travel, fewest Severe miles, fewest High miles, lowest average risk, then shortest travel time.',
    tip: 'Tip: Click any route card or line on the map to inspect its checkpoint timeline.',
  },
  {
    icon: CloudSun,
    title: '4. Scrub the 0–48h Corridor Heatmap',
    body: 'Use the forecast slider at the top of the map (or press Play) to watch Risk, Wind, Rain, or Snow evolve along the corridor over the next 48 hours. Click any checkpoint dot or timeline card for full weather details.',
    tip: 'You can replay this tour anytime from the "Guide Tour" button in the top bar.',
  },
]

export function GuidedTour({ open, onClose }: GuidedTourProps) {
  const [step, setStep] = useState(0)

  useEffect(() => {
    if (open) setStep(0)
  }, [open])

  useEffect(() => {
    if (!open) return
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  if (!open) return null

  const current = STEPS[step]
  const Icon = current.icon
  const isLast = step === STEPS.length - 1

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Quick Start Guide"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-700 dark:bg-slate-900">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-sky-500/30 bg-sky-500/15 text-sky-600 dark:text-sky-400">
              <Icon className="h-5 w-5" />
            </div>
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-sky-600 dark:text-sky-400">
                Quick Tour • Step {step + 1} of {STEPS.length}
              </span>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {current.title}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Skip tour"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          {current.body}
        </p>

        <div className="mt-3 rounded-lg border border-sky-500/20 bg-sky-50 px-3 py-2 text-xs text-sky-800 dark:bg-sky-950/50 dark:text-sky-200">
          {current.tip}
        </div>

        <div className="mt-5 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 cursor-pointer"
          >
            Skip tour
          </button>

          <div className="flex items-center gap-1.5">
            {STEPS.map((_, idx) => (
              <span
                key={idx}
                className={`h-1.5 rounded-full transition-all ${
                  idx === step
                    ? 'w-5 bg-sky-500'
                    : 'w-1.5 bg-slate-300 dark:bg-slate-700'
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            {step > 0 && (
              <button
                type="button"
                onClick={() => setStep((s) => s - 1)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back
              </button>
            )}
            <button
              type="button"
              onClick={() => (isLast ? onClose() : setStep((s) => s + 1))}
              className="inline-flex items-center gap-1 rounded-lg bg-sky-500 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-sky-600 dark:text-slate-950 dark:hover:bg-sky-400 cursor-pointer"
            >
              {isLast ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  Get Started
                </>
              ) : (
                <>
                  Next
                  <ArrowRight className="h-3.5 w-3.5" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
