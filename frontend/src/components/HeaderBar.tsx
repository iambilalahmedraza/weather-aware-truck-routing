import { BookOpen, Compass, Moon, Sun, Truck } from 'lucide-react'
import type { Theme } from '../hooks/useTheme'

interface HeaderBarProps {
  theme: Theme
  onToggleTheme: () => void
  onOpenRules: () => void
  onStartTour: () => void
}

export function HeaderBar({
  theme,
  onToggleTheme,
  onOpenRules,
  onStartTour,
}: HeaderBarProps) {
  return (
    <header className="flex h-12 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-4 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center gap-2.5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-sky-500/30 bg-sky-500/15 text-sky-600 dark:text-sky-400">
          <Truck className="h-4 w-4" />
        </div>
        <div className="leading-tight">
          <h1 className="text-sm font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Weather-Aware Truck Routing
          </h1>
          <p className="hidden text-[11px] text-slate-500 sm:block dark:text-slate-400">
            Real-time corridor risk, cargo wind rules &amp; 48h forecast
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onOpenRules}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-sky-400 hover:text-sky-600 transition cursor-pointer dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:border-sky-500 dark:hover:text-sky-300"
        >
          <BookOpen className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Risk Rules</span>
        </button>

        <button
          type="button"
          onClick={onStartTour}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-sky-400 hover:text-sky-600 transition cursor-pointer dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:border-sky-500 dark:hover:text-sky-300"
        >
          <Compass className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Guide Tour</span>
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-sky-400 hover:text-sky-600 transition cursor-pointer dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:border-sky-500 dark:hover:text-sky-300"
        >
          {theme === 'dark' ? (
            <>
              <Sun className="h-3.5 w-3.5 text-amber-400" />
              <span className="hidden sm:inline">Light</span>
            </>
          ) : (
            <>
              <Moon className="h-3.5 w-3.5 text-indigo-500" />
              <span className="hidden sm:inline">Dark</span>
            </>
          )}
        </button>
      </div>
    </header>
  )
}
