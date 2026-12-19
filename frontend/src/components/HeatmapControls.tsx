import { Eye, EyeOff, Pause, Play } from 'lucide-react'
import type { HeatmapMetric } from '../types/trip'
import { formatEta } from '../utils/format'

interface HeatmapControlsProps {
  hourIndex: number
  maxHours: number
  hourIso: string | null
  isPlaying: boolean
  showHeatmap: boolean
  metric: HeatmapMetric
  onChangeHour: (hour: number) => void
  onTogglePlay: () => void
  onToggleHeatmap: () => void
  onChangeMetric: (metric: HeatmapMetric) => void
}

const METRICS: { id: HeatmapMetric; label: string }[] = [
  { id: 'risk', label: 'Risk' },
  { id: 'wind', label: 'Wind' },
  { id: 'rain', label: 'Rain' },
  { id: 'snow', label: 'Snow' },
]

export function HeatmapControls({
  hourIndex,
  maxHours,
  hourIso,
  isPlaying,
  showHeatmap,
  metric,
  onChangeHour,
  onTogglePlay,
  onToggleHeatmap,
  onChangeMetric,
}: HeatmapControlsProps) {
  return (
    <div className="pointer-events-auto rounded-xl border border-slate-200/90 bg-white/92 px-3.5 py-2.5 shadow-xl backdrop-blur dark:border-slate-700/90 dark:bg-slate-950/90">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onTogglePlay}
            className="flex h-7 w-7 items-center justify-center rounded-lg bg-sky-600 text-white hover:bg-sky-500 transition cursor-pointer dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
            title={isPlaying ? 'Pause forecast' : 'Play 0-48h forecast'}
          >
            {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          </button>
          <div className="text-xs">
            <span className="font-semibold text-sky-600 dark:text-sky-300">+{hourIndex}h</span>
            {hourIso && (
              <span className="ml-2 text-slate-500 dark:text-slate-400">
                {formatEta(hourIso)}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <div className="flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-700 dark:bg-slate-900">
            {METRICS.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => onChangeMetric(m.id)}
                className={`rounded-md px-2 py-0.5 text-[11px] font-medium transition cursor-pointer ${
                  metric === m.id
                    ? 'bg-sky-600 text-white dark:bg-sky-500 dark:text-slate-950'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onToggleHeatmap}
            className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium transition cursor-pointer ${
              showHeatmap
                ? 'border-sky-500/60 bg-sky-500/15 text-sky-700 dark:text-sky-300'
                : 'border-slate-200 bg-slate-100 text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400'
            }`}
          >
            {showHeatmap ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
            <span className="hidden sm:inline">Heatmap</span>
          </button>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <span className="text-[10px] text-slate-500 dark:text-slate-400">0h</span>
        <input
          type="range"
          min={0}
          max={maxHours}
          step={1}
          value={hourIndex}
          onChange={(e) => onChangeHour(Number(e.target.value))}
          aria-label="Forecast hour slider"
          className="h-1.5 flex-1 cursor-pointer accent-sky-500"
        />
        <span className="text-[10px] text-slate-500 dark:text-slate-400">{maxHours}h</span>
      </div>
    </div>
  )
}
