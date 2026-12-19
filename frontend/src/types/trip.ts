export type RiskLevel =
  | 'low'
  | 'moderate'
  | 'high'
  | 'severe'
  | 'no_travel'
  | 'unknown'

export type HeatmapMetric = 'risk' | 'wind' | 'rain' | 'snow'

export interface PlacePoint {
  query: string
  display_name: string
  lat: number
  lng: number
}

export interface CheckpointWeather {
  wind_mph: number | null
  rain_in_hr: number | null
  snow_in_hr: number | null
  temperature_f: number | null
  forecast_time_iso: string | null
}

export interface RouteCheckpoint {
  index: number
  distance_miles: number
  lat: number
  lng: number
  eta_iso: string
  weather: CheckpointWeather
  risk_level: RiskLevel
  risk_label: string
  risk_color: string
  risk_score: number | null
  breakdown: {
    wind_base: RiskLevel
    wind: RiskLevel
    rain: RiskLevel
    snow: RiskLevel
  }
  load_rule_applied: string | null
  dominant_factors: string[]
  weather_missing: boolean
  missing_fields: string[]
}

export interface RouteSegment {
  checkpoint_index: number
  risk_level: RiskLevel
  risk_color: string
  coordinates: [number, number][]
}

export interface RouteRiskSummary {
  overall_risk: RiskLevel
  overall_risk_label: string
  overall_risk_color: string
  no_travel_miles: number
  severe_miles: number
  high_miles: number
  moderate_miles: number
  low_miles: number
  unknown_miles: number
  total_miles: number
  average_risk_score: number | null
  has_no_travel: boolean
  missing_weather_checkpoints: number
}

export interface AnalyzedRoute {
  route_id: string
  name: string
  rank: number
  is_recommended: boolean
  travelable: boolean
  recommendation_reason: string
  distance_miles: number
  duration_seconds: number
  coordinates: [number, number][]
  segments: RouteSegment[]
  checkpoints: RouteCheckpoint[]
  risk_summary: RouteRiskSummary
}

export interface HeatmapHourSample {
  wind_mph: number | null
  rain_in_hr: number | null
  snow_in_hr: number | null
  risk_score: number | null
  risk_level: RiskLevel
}

export interface HeatmapGridPoint {
  lat: number
  lng: number
  hourly: HeatmapHourSample[]
}

export interface CorridorHeatmap {
  hours: string[]
  points: HeatmapGridPoint[]
}

export interface TripAnalysisResponse {
  trip: {
    origin: PlacePoint
    destination: PlacePoint
    departure_time: string
    load_weight_lbs: number
    interval_miles: 10 | 25 | 50
    route_count: number
  }
  recommendation: {
    recommended_route_id: string | null
    all_routes_unsafe: boolean
    warning: string | null
  }
  routes: AnalyzedRoute[]
  heatmap: CorridorHeatmap
}

export interface TripAnalyzeRequest {
  origin: string
  destination: string
  departure_time: string
  load_weight_lbs: number
  interval_miles: 10 | 25 | 50
}
