import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  CloudRain,
  CloudSnow,
  Info,
  Wind,
} from 'lucide-react'
import type { AnalyzedRoute, RiskLevel } from '../types/trip'

interface RouteAdvisoryBarProps {
  route: AnalyzedRoute
  loadWeightLbs: number
}

interface AdvisoryCopy {
  title: string
  message: string
  containerClass: string
  badgeClass: string
  icon: typeof CheckCircle2
}

function buildAdvisory(route: AnalyzedRoute, loadWeightLbs: number): AdvisoryCopy {
  const level: RiskLevel = route.risk_summary.overall_risk
  const checkpoints = route.checkpoints

  let maxWind = 0
  let maxRain = 0
  let maxSnow = 0
  let worstMile: number | null = null
  let worstScore = -1

  for (const cp of checkpoints) {
    if (cp.weather.wind_mph !== null && cp.weather.wind_mph > maxWind) {
      maxWind = cp.weather.wind_mph
    }
    if (cp.weather.rain_in_hr !== null && cp.weather.rain_in_hr > maxRain) {
      maxRain = cp.weather.rain_in_hr
    }
    if (cp.weather.snow_in_hr !== null && cp.weather.snow_in_hr > maxSnow) {
      maxSnow = cp.weather.snow_in_hr
    }
    if (cp.risk_score !== null && cp.risk_score > worstScore) {
      worstScore = cp.risk_score
      worstMile = cp.distance_miles
    }
  }

  const hazards: string[] = []
  if (maxWind >= 25) hazards.push(`strong winds up to ${maxWind.toFixed(0)} mph`)
  else if (maxWind >= 15) hazards.push(`breezy winds up to ${maxWind.toFixed(0)} mph`)

  if (maxSnow >= 0.5) hazards.push(`heavy snow (${maxSnow.toFixed(2)} in/hr)`)
  else if (maxSnow >= 0.1) hazards.push(`snowfall (${maxSnow.toFixed(2)} in/hr)`)

  if (maxRain >= 0.3) hazards.push(`heavy rain (${maxRain.toFixed(2)} in/hr)`)
  else if (maxRain >= 0.05) hazards.push(`rain (${maxRain.toFixed(2)} in/hr)`)

  const hazardText = hazards.length > 0 ? hazards.join(' and ') : 'mild weather conditions'
  const weightNote =
    loadWeightLbs > 30000 && maxWind >= 35
      ? ` with your ${(loadWeightLbs / 1000).toFixed(0)}k lb cargo`
      : ''
  const mileNote =
    worstMile !== null && level !== 'low' && level !== 'unknown'
      ? ` (worst near mile ${worstMile.toFixed(0)})`
      : ''

  if (level === 'low') {
    return {
      title: 'Weather OK — Safe to Dispatch',
      message: `${route.name} looks clear: light winds (peak ${maxWind.toFixed(0)} mph) and minimal precipitation. Normal driving conditions expected.`,
      containerClass:
        'border-emerald-500/30 bg-emerald-50/80 text-emerald-950 dark:bg-emerald-950/35 dark:text-emerald-100',
      badgeClass:
        'bg-emerald-500/15 text-emerald-700 border-emerald-500/30 dark:text-emerald-300',
      icon: CheckCircle2,
    }
  }

  if (level === 'moderate') {
    return {
      title: 'Minor Weather — Drive with Caution',
      message: `${route.name} has ${hazardText}${mileNote}. Road is passable — stay alert for wet pavement or gusts.`,
      containerClass:
        'border-amber-500/30 bg-amber-50/80 text-amber-950 dark:bg-amber-950/35 dark:text-amber-100',
      badgeClass: 'bg-amber-500/15 text-amber-800 border-amber-500/30 dark:text-amber-300',
      icon: Info,
    }
  }

  if (level === 'high') {
    return {
      title: 'Weather Advisory — High Risk Corridor',
      message: `${route.name} encounters ${hazardText}${weightNote}${mileNote} across ${route.risk_summary.high_miles.toFixed(1)} high-risk miles. Reduce speed and watch exposed highways.`,
      containerClass:
        'border-orange-500/35 bg-orange-50/85 text-orange-950 dark:bg-orange-950/35 dark:text-orange-100',
      badgeClass: 'bg-orange-500/15 text-orange-800 border-orange-500/35 dark:text-orange-300',
      icon: AlertTriangle,
    }
  }

  if (level === 'severe') {
    return {
      title: 'Severe Weather Warning — Consider Rerouting',
      message: `${route.name} faces ${hazardText}${weightNote}${mileNote} across ${route.risk_summary.severe_miles.toFixed(1)} severe miles. Strongly consider a safer route or delaying departure.`,
      containerClass:
        'border-red-500/40 bg-red-50/90 text-red-950 dark:bg-red-950/40 dark:text-red-100',
      badgeClass: 'bg-red-500/15 text-red-800 border-red-500/40 dark:text-red-300',
      icon: AlertTriangle,
    }
  }

  if (level === 'no_travel') {
    return {
      title: 'Do Not Travel — Unsafe Conditions',
      message: `${route.name} hits dangerous ${hazardText}${weightNote}${mileNote} across ${route.risk_summary.no_travel_miles.toFixed(1)} no-travel miles. Hold dispatch or select a safe alternative.`,
      containerClass:
        'border-rose-600/50 bg-rose-50 text-rose-950 dark:bg-rose-950/55 dark:text-rose-100',
      badgeClass: 'bg-rose-600/20 text-rose-800 border-rose-500/50 dark:text-rose-200',
      icon: AlertOctagon,
    }
  }

  return {
    title: 'Weather Data Partially Unavailable',
    message: `${route.name} has missing forecast data at ${route.risk_summary.missing_weather_checkpoints} checkpoint(s). Verify local conditions before dispatch.`,
    containerClass:
      'border-slate-400/40 bg-slate-100 text-slate-900 dark:bg-slate-900 dark:text-slate-100',
    badgeClass: 'bg-slate-500/15 text-slate-700 border-slate-400/40 dark:text-slate-300',
    icon: Info,
  }
}

export function RouteAdvisoryBar({ route, loadWeightLbs }: RouteAdvisoryBarProps) {
  const advisory = buildAdvisory(route, loadWeightLbs)
  const Icon = advisory.icon

  let peakWind = 0
  let peakRain = 0
  let peakSnow = 0
  for (const cp of route.checkpoints) {
    if (cp.weather.wind_mph !== null) peakWind = Math.max(peakWind, cp.weather.wind_mph)
    if (cp.weather.rain_in_hr !== null) peakRain = Math.max(peakRain, cp.weather.rain_in_hr)
    if (cp.weather.snow_in_hr !== null) peakSnow = Math.max(peakSnow, cp.weather.snow_in_hr)
  }

  return (
    <div
      className={`flex flex-col gap-2 border-t px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between ${advisory.containerClass}`}
    >
      <div className="flex items-start gap-2.5">
        <Icon className="mt-0.5 h-4 w-4 shrink-0" />
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${advisory.badgeClass}`}
            >
              {advisory.title}
            </span>
          </div>
          <p className="mt-1 text-xs leading-relaxed opacity-90">{advisory.message}</p>
        </div>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-3 text-[11px] font-medium opacity-85">
        <span className="inline-flex items-center gap-1">
          <Wind className="h-3.5 w-3.5" />
          Peak {peakWind.toFixed(0)} mph
        </span>
        <span className="inline-flex items-center gap-1">
          <CloudRain className="h-3.5 w-3.5" />
          {peakRain.toFixed(2)} in/h
        </span>
        <span className="inline-flex items-center gap-1">
          <CloudSnow className="h-3.5 w-3.5" />
          {peakSnow.toFixed(2)} in/h
        </span>
      </div>
    </div>
  )
}
