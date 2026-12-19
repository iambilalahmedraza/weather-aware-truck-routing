import { useState, type FormEvent } from 'react'
import { Calendar, ChevronDown, Globe, Loader2, MapPin, Navigation, Scale, SlidersHorizontal } from 'lucide-react'
import type { TripAnalyzeRequest } from '../types/trip'

const CITIES_BY_COUNTRY: Record<string, string[]> = {
  'United States': [
    'New York, NY',
    'Washington, DC',
    'Chicago, IL',
    'Omaha, NE',
    'Denver, CO',
    'Salt Lake City, UT',
    'Reno, NV',
    'Cheyenne, WY',
    'Los Angeles, CA',
    'San Francisco, CA',
    'Seattle, WA',
    'Portland, OR',
    'Boise, ID',
    'Billings, MT',
    'Phoenix, AZ',
    'Dallas, TX',
    'Houston, TX',
    'Amarillo, TX',
    'Oklahoma City, OK',
    'Kansas City, MO',
    'Minneapolis, MN',
    'Detroit, MI',
    'Indianapolis, IN',
    'Columbus, OH',
    'Pittsburgh, PA',
    'Philadelphia, PA',
    'Buffalo, NY',
    'Boston, MA',
    'Atlanta, GA',
    'Charlotte, NC',
    'Nashville, TN',
    'Memphis, TN',
    'Miami, FL',
  ],
  Canada: [
    'Toronto, ON, Canada',
    'Montreal, QC, Canada',
    'Vancouver, BC, Canada',
    'Calgary, AB, Canada',
    'Edmonton, AB, Canada',
    'Winnipeg, MB, Canada',
    'Ottawa, ON, Canada',
    'Halifax, NS, Canada',
  ],
  Australia: [
    'Perth, WA, Australia',
    'Sydney, NSW, Australia',
    'Melbourne, VIC, Australia',
    'Brisbane, QLD, Australia',
    'Adelaide, SA, Australia',
    'Canberra, ACT, Australia',
    'Darwin, NT, Australia',
    'Hobart, TAS, Australia',
  ],
  'United Kingdom': [
    'London, UK',
    'Manchester, UK',
    'Birmingham, UK',
    'Leeds, UK',
    'Glasgow, UK',
    'Edinburgh, UK',
    'Bristol, UK',
    'Liverpool, UK',
  ],
  Germany: [
    'Berlin, Germany',
    'Hamburg, Germany',
    'Munich, Germany',
    'Frankfurt, Germany',
    'Cologne, Germany',
    'Stuttgart, Germany',
  ],
  Pakistan: [
    'Karachi, Sindh, Pakistan',
    'Lahore, Punjab, Pakistan',
    'Islamabad, Pakistan',
    'Rawalpindi, Punjab, Pakistan',
    'Faisalabad, Punjab, Pakistan',
    'Multan, Punjab, Pakistan',
    'Peshawar, KPK, Pakistan',
    'Quetta, Balochistan, Pakistan',
  ],
  India: [
    'Mumbai, Maharashtra, India',
    'Delhi, India',
    'Bengaluru, Karnataka, India',
    'Hyderabad, Telangana, India',
    'Chennai, Tamil Nadu, India',
    'Ahmedabad, Gujarat, India',
    'Pune, Maharashtra, India',
  ],
  UAE: [
    'Dubai, UAE',
    'Abu Dhabi, UAE',
    'Sharjah, UAE',
    'Ajman, UAE',
    'Al Ain, UAE',
  ],
}

const COUNTRY_OPTIONS = ['All Countries', ...Object.keys(CITIES_BY_COUNTRY)]
const ALL_CITIES = Object.values(CITIES_BY_COUNTRY).flat()

interface CityComboboxProps {
  value: string
  onChange: (value: string) => void
  placeholder: string
  cities: string[]
}

function CityCombobox({ value, onChange, placeholder, cities }: CityComboboxProps) {
  const [open, setOpen] = useState(false)
  const query = value.trim().toLowerCase()
  const filtered = query
    ? cities.filter((c) => c.toLowerCase().includes(query))
    : cities

  return (
    <div className="relative">
      <input
        type="text"
        value={value}
        onChange={(e) => {
          onChange(e.target.value)
          setOpen(true)
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => window.setTimeout(() => setOpen(false), 150)}
        placeholder={placeholder}
        className="w-full rounded-lg border border-slate-300 bg-slate-50 py-2 pr-8 pl-3 text-sm text-slate-900 placeholder-slate-400 focus:border-sky-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder-slate-500 dark:focus:bg-slate-950"
      />
      <button
        type="button"
        tabIndex={-1}
        aria-label="Toggle city suggestions"
        onMouseDown={(e) => {
          e.preventDefault()
          setOpen((prev) => !prev)
        }}
        className="absolute top-1/2 right-2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer dark:hover:text-slate-200"
      >
        <ChevronDown className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && filtered.length > 0 && (
        <ul className="absolute z-30 mt-1 max-h-48 w-full overflow-y-auto rounded-lg border border-slate-200 bg-white py-1 shadow-xl dark:border-slate-700 dark:bg-slate-900">
          {filtered.map((city) => (
            <li key={city}>
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault()
                  onChange(city)
                  setOpen(false)
                }}
                className={`w-full px-3 py-1.5 text-left text-xs transition cursor-pointer ${
                  city === value
                    ? 'bg-sky-500/15 font-semibold text-sky-700 dark:text-sky-300'
                    : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
                }`}
              >
                {city}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

interface TripFormProps {
  loading: boolean
  onSubmit: (request: TripAnalyzeRequest) => void
}

function getDefaultDepartureLocal(): string {
  const now = new Date()
  now.setMinutes(0, 0, 0)
  now.setHours(now.getHours() + 1)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(
    now.getHours()
  )}:${pad(now.getMinutes())}`
}

const SAMPLE_LANES = [
  { label: 'NYC -> DC (3 routes)', origin: 'New York, NY', destination: 'Washington, DC' },
  { label: 'Chicago -> Omaha', origin: 'Chicago, IL', destination: 'Omaha, NE' },
  { label: 'Denver -> Salt Lake', origin: 'Denver, CO', destination: 'Salt Lake City, UT' },
  { label: 'Reno -> Salt Lake (high wind)', origin: 'Reno, NV', destination: 'Salt Lake City, UT' },
]

export function TripForm({ loading, onSubmit }: TripFormProps) {
  const [country, setCountry] = useState('United States')
  const [origin, setOrigin] = useState('New York, NY')
  const [destination, setDestination] = useState('Washington, DC')
  const [departureLocal, setDepartureLocal] = useState(getDefaultDepartureLocal)
  const [loadWeight, setLoadWeight] = useState('42000')
  const [intervalMiles, setIntervalMiles] = useState<10 | 25 | 50>(25)
  const [validationError, setValidationError] = useState<string | null>(null)

  const availableCities =
    country === 'All Countries' ? ALL_CITIES : (CITIES_BY_COUNTRY[country] ?? ALL_CITIES)

  function handleCountryChange(nextCountry: string) {
    setCountry(nextCountry)
    if (nextCountry !== 'All Countries') {
      const list = CITIES_BY_COUNTRY[nextCountry] ?? []
      if (list.length >= 2) {
        setOrigin(list[0])
        setDestination(list[1])
      }
    }
  }

  const parsedWeight = Number(loadWeight)

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setValidationError(null)

    if (!origin.trim() || !destination.trim()) {
      setValidationError('Enter both origin and destination.')
      return
    }
    if (Number.isNaN(parsedWeight) || parsedWeight < 0) {
      setValidationError('Enter a valid non-negative load weight in lbs.')
      return
    }
    const departureDate = new Date(departureLocal)
    if (Number.isNaN(departureDate.getTime())) {
      setValidationError('Select a valid departure date and time.')
      return
    }

    onSubmit({
      origin: origin.trim(),
      destination: destination.trim(),
      departure_time: departureDate.toISOString(),
      load_weight_lbs: parsedWeight,
      interval_miles: intervalMiles,
    })
  }

  return (
    <aside className="flex h-full flex-col border-r border-slate-200 bg-white p-4 overflow-y-auto dark:border-slate-800 dark:bg-slate-900/95">
      <div className="mb-3">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Trip Details
        </h2>
        <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
          Enter your lane, departure, and cargo weight.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div>
          <label className="mb-1 flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
            <Globe className="h-3.5 w-3.5 text-sky-500" />
            Country / Region
          </label>
          <select
            value={country}
            onChange={(e) => handleCountryChange(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:bg-slate-950"
          >
            {COUNTRY_OPTIONS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
            <MapPin className="h-3.5 w-3.5 text-emerald-500" />
            Origin
          </label>
          <CityCombobox
            value={origin}
            onChange={setOrigin}
            placeholder="Select or type city, state"
            cities={availableCities}
          />
        </div>

        <div>
          <label className="mb-1 flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
            <Navigation className="h-3.5 w-3.5 text-sky-500" />
            Destination
          </label>
          <CityCombobox
            value={destination}
            onChange={setDestination}
            placeholder="Select or type city, state"
            cities={availableCities}
          />
        </div>

        <div>
          <span className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Quick Sample Lanes
          </span>
          <div className="flex flex-wrap gap-1.5">
            {SAMPLE_LANES.map((lane) => (
              <button
                key={lane.label}
                type="button"
                onClick={() => {
                  setOrigin(lane.origin)
                  setDestination(lane.destination)
                }}
                className="rounded-md border border-slate-200 bg-slate-100 px-2 py-1 text-[11px] text-slate-700 hover:border-sky-400 hover:text-sky-600 transition cursor-pointer dark:border-slate-700/80 dark:bg-slate-800/70 dark:text-slate-300 dark:hover:border-sky-500/60 dark:hover:text-sky-300"
              >
                {lane.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-1 flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
            <Calendar className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
            Departure Date &amp; Time
          </label>
          <input
            type="datetime-local"
            value={departureLocal}
            onChange={(e) => setDepartureLocal(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:bg-slate-950 dark:placeholder-slate-500"
          />
        </div>

        <div>
          <label className="mb-1 flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
            <Scale className="h-3.5 w-3.5 text-amber-500" />
            Cargo Load Weight (lbs)
          </label>
          <input
            type="number"
            min={0}
            max={200000}
            step={500}
            value={loadWeight}
            onChange={(e) => setLoadWeight(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:bg-slate-950 dark:placeholder-slate-500"
          />
          <div className="mt-1.5 flex gap-1.5">
            {[20000, 35000, 45000].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setLoadWeight(String(preset))}
                className={`flex-1 rounded-md border px-2 py-1 text-[11px] font-medium transition cursor-pointer ${
                  parsedWeight === preset
                    ? 'border-sky-500 bg-sky-500/15 text-sky-700 dark:text-sky-300'
                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {(preset / 1000).toFixed(0)}k lb
              </button>
            ))}
          </div>
          {parsedWeight > 40000 && (
            <p className="mt-1.5 rounded-md bg-amber-500/10 px-2 py-1 text-[11px] text-amber-700 dark:text-amber-300">
              &gt;40k lb active: 35–44 mph wind -&gt; Severe; 45–54 mph -&gt; No Travel
            </p>
          )}
          {parsedWeight > 30000 && parsedWeight <= 40000 && (
            <p className="mt-1.5 rounded-md bg-amber-500/10 px-2 py-1 text-[11px] text-amber-700 dark:text-amber-300">
              &gt;30k lb active: 45–54 mph wind -&gt; No Travel
            </p>
          )}
        </div>

        <div>
          <label className="mb-1 flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
            <SlidersHorizontal className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
            Weather Sampling Interval
          </label>
          <div className="grid grid-cols-3 gap-1.5">
            {([10, 25, 50] as const).map((step) => (
              <button
                key={step}
                type="button"
                onClick={() => setIntervalMiles(step)}
                className={`rounded-lg border py-1.5 text-xs font-medium transition cursor-pointer ${
                  intervalMiles === step
                    ? 'border-sky-500 bg-sky-500/15 text-sky-700 dark:text-sky-200'
                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                Every {step} mi
              </button>
            ))}
          </div>
        </div>

        {validationError && (
          <p className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-700 dark:text-red-300">
            {validationError}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sky-500 disabled:opacity-60 transition cursor-pointer dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Analyzing Routes...
            </>
          ) : (
            'Analyze Routes'
          )}
        </button>
      </form>

      <div className="mt-auto pt-4 border-t border-slate-200 text-[11px] text-slate-500 space-y-1 dark:border-slate-800/80 dark:text-slate-400">
        <p className="font-semibold text-slate-700 dark:text-slate-300">How We Pick the Safest Route</p>
        <p>1. Avoid No Travel &amp; fewest Severe miles</p>
        <p>2. Fewest High risk miles</p>
        <p>3. Lowest average risk score</p>
        <p>4. Shortest travel time</p>
      </div>
    </aside>
  )
}
