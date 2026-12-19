import { X } from 'lucide-react'

interface RiskRulesModalProps {
  open: boolean
  onClose: () => void
}

export function RiskRulesModal({ open, onClose }: RiskRulesModalProps) {
  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Weather Risk and Load Rules"
    >
      <div className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-700 dark:bg-slate-900">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Weather Risk &amp; Cargo Load Rules
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close risk rules"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 dark:bg-slate-800/80 dark:text-slate-300">
              <tr>
                <th className="px-3 py-2 font-semibold">Condition</th>
                <th className="px-3 py-2 font-semibold text-emerald-600 dark:text-emerald-400">Low (0)</th>
                <th className="px-3 py-2 font-semibold text-yellow-600 dark:text-yellow-400">Moderate (1)</th>
                <th className="px-3 py-2 font-semibold text-orange-600 dark:text-orange-400">High (2)</th>
                <th className="px-3 py-2 font-semibold text-red-600 dark:text-red-400">Severe (3)</th>
                <th className="px-3 py-2 font-semibold text-rose-700 dark:text-rose-400">No Travel (4)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-slate-700 dark:divide-slate-800 dark:text-slate-300">
              <tr>
                <td className="px-3 py-2 font-medium">Wind (mph)</td>
                <td className="px-3 py-2">&lt; 25</td>
                <td className="px-3 py-2">25 – 34</td>
                <td className="px-3 py-2">35 – 44</td>
                <td className="px-3 py-2">45 – 54</td>
                <td className="px-3 py-2 font-semibold">&ge; 55</td>
              </tr>
              <tr>
                <td className="px-3 py-2 font-medium">Rain (in/hr)</td>
                <td className="px-3 py-2">&lt; 0.10</td>
                <td className="px-3 py-2">0.10 – 0.25</td>
                <td className="px-3 py-2">0.25 – 0.50</td>
                <td className="px-3 py-2">0.50 – 1.00</td>
                <td className="px-3 py-2 font-semibold">&gt; 1.00</td>
              </tr>
              <tr>
                <td className="px-3 py-2 font-medium">Snow (in/hr)</td>
                <td className="px-3 py-2">&lt; 0.5</td>
                <td className="px-3 py-2">0.5 – 1.0</td>
                <td className="px-3 py-2">1.0 – 2.0</td>
                <td className="px-3 py-2">2.0 – 3.0</td>
                <td className="px-3 py-2 font-semibold">&gt; 3.0</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 text-xs">
          <div className="rounded-lg border border-amber-500/30 bg-amber-50 p-3 dark:bg-amber-950/30">
            <p className="mb-1.5 font-semibold text-amber-900 dark:text-amber-300">
              Cargo Weight Wind Rules
            </p>
            <ul className="space-y-1 text-amber-800 dark:text-amber-200/90">
              <li>• &ge; 55 mph -&gt; <strong>No Travel</strong> (any load)</li>
              <li>• 45–54 mph + &gt; 30,000 lb -&gt; <strong>No Travel</strong></li>
              <li>• 35–44 mph + &gt; 40,000 lb -&gt; <strong>Severe</strong></li>
            </ul>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950/60">
            <p className="mb-1.5 font-semibold text-slate-900 dark:text-slate-200">
              Route Recommendation Order
            </p>
            <ol className="list-decimal pl-4 space-y-1 text-slate-600 dark:text-slate-300">
              <li>Avoid No Travel &amp; fewest Severe miles</li>
              <li>Fewest High risk miles</li>
              <li>Lowest distance-weighted avg risk</li>
              <li>Shortest travel time</li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  )
}
