import type { RiskLevel } from '../types/trip'

export const RISK_BADGE_CLASSES: Record<RiskLevel, string> = {
  low: 'bg-emerald-500/15 text-emerald-700 border-emerald-500/40 dark:text-emerald-300',
  moderate: 'bg-yellow-500/15 text-yellow-700 border-yellow-500/40 dark:text-yellow-300',
  high: 'bg-orange-500/15 text-orange-700 border-orange-500/40 dark:text-orange-300',
  severe: 'bg-red-500/15 text-red-700 border-red-500/40 dark:text-red-300',
  no_travel: 'bg-rose-900/15 text-rose-800 border-rose-500/60 dark:bg-rose-950/80 dark:text-rose-200',
  unknown: 'bg-slate-500/15 text-slate-600 border-slate-400/40 dark:text-slate-300',
}

export const RISK_VERDICTS: Record<RiskLevel, string> = {
  low: 'Clear to Drive',
  moderate: 'Use Caution',
  high: 'High Risk — Slow Down',
  severe: 'Severe Weather Hazard',
  no_travel: 'Do Not Travel',
  unknown: 'Weather Unavailable',
}

export const RISK_LEGEND: { level: RiskLevel; label: string; color: string }[] = [
  { level: 'low', label: 'Low', color: '#22c55e' },
  { level: 'moderate', label: 'Moderate', color: '#eab308' },
  { level: 'high', label: 'High', color: '#f97316' },
  { level: 'severe', label: 'Severe', color: '#ef4444' },
  { level: 'no_travel', label: 'No Travel', color: '#7f1d1d' },
]

export function formatDuration(seconds: number): string {
  const totalMinutes = Math.max(0, Math.round(seconds / 60))
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  if (hours > 0) {
    return `${hours}h ${minutes}m`
  }
  return `${minutes}m`
}

export function formatEta(isoString: string): string {
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return isoString
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function formatMetric(value: number | null, unit: string, digits = 1): string {
  if (value === null || value === undefined) return 'N/A'
  return unit ? `${value.toFixed(digits)} ${unit}` : value.toFixed(digits)
}
