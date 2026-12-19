# Weather-Aware Truck Routing

A web app that helps truck drivers pick the safest route. It checks the forecast at the time the truck is expected to reach each checkpoint, applies cargo-weight rules to wind risk, and ranks up to three alternative routes by safety first, then travel time.

## Live Demo

- **Web App:** [https://weather-aware-truck-routing-jet-pi.vercel.app](https://weather-aware-truck-routing-jet-pi.vercel.app)
- **Backend Health Check:** [https://weather-truck-routing-api-eebe.onrender.com/api/health/](https://weather-truck-routing-api-eebe.onrender.com/api/health/)

> Note: The backend runs on Render's free tier, so the very first request after idle may take ~30 seconds to wake up.

- **Detailed Technical Documentation:** [Google Doc](https://docs.google.com/document/d/1Zk-YJ4oXIng4fiIlmtoVh9o9dVJbLWIjvmsNUkRjSfc/edit?tab=t.0)

## Features

- Enter origin, destination, departure time, and cargo weight.
- Up to 3 real alternative routes from OSRMRoute (never fabricated).
- Checkpoints every 10, 25, or 50 miles, each with an estimated arrival time (ETA).
- Forecast weather at each checkpoint's ETA from Open-Meteo.
- Load-adjusted risk per checkpoint (Low, Moderate, High, Severe, No Travel).
- Ranked route cards with Severe / High miles, average risk, and a plain-English reason.
- Interactive map with risk-colored route segments and checkpoint popups.
- 0 to 48 hour forecast slider with a corridor heatmap (Risk, Wind, Rain, Snow).
- Light and dark mode, a first-visit guided tour, and a risk rules reference.

## Architecture

```
backend/                     Django + Django REST Framework
├── config/                  settings, URLs, env loading, API error handler, /api/health/
├── routing/                 geocoding (Nominatim), route alternatives (OSRMRoute),
│                            checkpoint sampling and ETAs
├── weather/                 batched Open-Meteo hourly forecasts, ETA lookup,
│                            0-48h corridor grid
├── risk_engine/             wind / rain / snow thresholds, cargo-weight wind rules,
│                            route-level mile aggregation
├── recommendations/         lexicographic route ranking and reasons
└── trips/                   /api/trips/analyze/ orchestrator

frontend/                    React + TypeScript + Vite + Tailwind CSS + MapLibre GL JS
└── src/
    ├── api/                 typed backend client
    ├── hooks/               useTripAnalysis (trip state), useTheme (light/dark)
    ├── components/          TripForm, SummaryBanner, RouteCards, MapView,
    │                        HeatmapControls, CheckpointTimeline, HeaderBar,
    │                        GuidedTour, RiskRulesModal
    ├── types/               shared API response types
    └── utils/               formatting and risk styling helpers
```

Routing, weather, risk, and ranking live in separate backend modules. The frontend calls `POST /api/trips/analyze/` for a full analysis, so the map and cards always show the same data.

## Risk Rules

| Condition    | Low    | Moderate    | High        | Severe      | No Travel |
|--------------|--------|-------------|-------------|-------------|-----------|
| Wind (mph)   | < 25   | 25 - 34     | 35 - 44     | 45 - 54     | >= 55     |
| Rain (in/hr) | < 0.10 | 0.10 - 0.25 | 0.25 - 0.50 | 0.50 - 1.00 | > 1.00    |
| Snow (in/hr) | < 0.5  | 0.5 - 1.0   | 1.0 - 2.0   | 2.0 - 3.0   | > 3.0     |

Cargo weight changes wind risk:

- Wind >= 55 mph is No Travel for any load.
- Wind 45 - 54 mph with a load over 30,000 lb is No Travel.
- Wind 35 - 44 mph with a load over 40,000 lb is Severe.

### Assumptions

- **Combined risk:** each checkpoint takes the worst level across load-adjusted wind, rain, and snow.
- **Missing data:** a missing forecast field is marked as unknown and flagged. It is never treated as zero.
- **Snowfall units:** Open-Meteo returns snowfall in cm even when precipitation is set to inches. The backend converts cm to inches (divide by 2.54).
- **Forecast timing:** the forecast is hourly. Each ETA uses the nearest hour, so rain and snow rates are hourly values, not instantaneous readings.
- **Mile weighting:** each checkpoint covers the half-interval on each side of it. Summed mileage equals the total route distance, so map segments and mile totals agree.
- **No Travel routes:** routes with any No Travel checkpoint rank below travelable routes. If every route has No Travel, the app shows a warning and recommends no route.
- **Score scale:** Low = 0, Moderate = 1, High = 2, Severe = 3, No Travel = 4. The average is weighted by mile.

### Route Ranking

Routes are compared in this order:

1. Avoid No Travel, then fewest Severe miles.
2. Fewest High miles.
3. Lowest mile-weighted average risk.
4. Shortest travel time.

## External Services

| Purpose   | Service                 | Key needed                           |
|-----------|-------------------------|--------------------------------------|
| Routes    | OSRMRoute               | Yes (`OSRMROUTE_API_KEY`)            |
| Geocoding | OpenStreetMap Nominatim | No (max 1 request per second)        |
| Weather   | Open-Meteo              | No                                   |
| Map tiles | OpenStreetMap           | No                                   |

Notes:

- OSRMRoute provides standard OSRM driving routes. It has no truck-specific profile, so it does not apply truck restrictions such as height or weight limits. The weather and cargo rules are applied on top of the routes.
- Nominatim asks for at most one request per second and a descriptive User-Agent. Geocoding results are cached for one hour.
- Open-Meteo is free for non-commercial use. Weather responses are cached for 10 minutes.

## Local Setup

### Prerequisites

- Python 3.12 or newer
- Node.js 20 or newer
- An OSRMRoute API key

### 1. Backend

```powershell
cd backend
copy .env.example .env
# Set OSRMROUTE_API_KEY in backend\.env
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe manage.py migrate
.\.venv\Scripts\python.exe manage.py runserver
```

The API runs at http://localhost:8000. Check it at http://localhost:8000/api/health/.

Run the backend tests:

```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest -v
```

### 2. Frontend

```powershell
cd frontend
copy .env.example .env
npm install
npm run dev
```

The app runs at http://localhost:5173. The frontend reads `VITE_API_BASE_URL` from `frontend\.env` (defaults to http://localhost:8000).

Run the frontend tests and production build:

```powershell
cd frontend
npm test
npm run build
```

## API

| Method | Endpoint                    | Purpose                                                             |
|--------|-----------------------------|---------------------------------------------------------------------|
| GET    | `/api/health/`              | Service status and provider configuration                           |
| POST   | `/api/trips/analyze/`       | Full analysis: routes, checkpoints, weather, risk, ranking, heatmap |
| POST   | `/api/routes/generate/`     | Geocode and fetch up to 3 routes with sampled checkpoints           |
| POST   | `/api/weather/checkpoints/` | Forecast weather at given coordinates and ETAs                      |
| POST   | `/api/risk/calculate/`      | Risk for a list of checkpoint conditions                            |
| POST   | `/api/routes/recommend/`    | Rank route summaries                                                |

Errors are returned as JSON with an `error` field and a `status_code`.

## Deployment

**Backend on Render**

- `render.yaml` at the repo root defines the service with root directory `backend/`.
- Set these in the Render dashboard: `OSRMROUTE_API_KEY` and `CORS_ALLOWED_ORIGINS` (your Vercel URL). `DJANGO_SECRET_KEY` is generated by the blueprint.

**Frontend on Vercel**

- Import the repo and set the root directory to `frontend`.
- Set `VITE_API_BASE_URL` to your Render backend URL.

## Testing

- Backend: pytest covers the risk thresholds, cargo-weight rules, the required assessment cases, ranking tie-breaks, checkpoint sampling and ETAs, the OSRMRoute client (including that it never invents routes), weather parsing, and the full analysis pipeline.
- Frontend: Vitest covers formatting helpers, route cards, and the guided tour.
