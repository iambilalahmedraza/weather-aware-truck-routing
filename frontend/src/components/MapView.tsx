import { useEffect, useRef } from 'react'
import * as maplibregl from 'maplibre-gl'
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'
import type {
  CorridorHeatmap,
  HeatmapMetric,
  RouteCheckpoint,
  TripAnalysisResponse,
} from '../types/trip'
import { formatEta, formatMetric, RISK_LEGEND } from '../utils/format'

// Explicitly point MapLibre v6 to its ESM worker so GeoJSON layers render cleanly in Vite.
maplibregl.setWorkerUrl(maplibreWorkerUrl)

type GeoJsonFeature = {
  type: 'Feature'
  geometry:
    | { type: 'Point'; coordinates: [number, number] }
    | { type: 'LineString'; coordinates: [number, number][] }
  properties: Record<string, unknown>
}

type GeoJsonCollection = {
  type: 'FeatureCollection'
  features: GeoJsonFeature[]
}

interface MapViewProps {
  analysis: TripAnalysisResponse | null
  selectedRouteId: string | null
  focusedCheckpoint: RouteCheckpoint | null
  hourIndex: number
  showHeatmap: boolean
  heatmapMetric: HeatmapMetric
  onSelectRoute: (routeId: string) => void
}

const MAP_STYLE: maplibregl.StyleSpecification = {
  version: 8,
  sources: {
    'osm-basemap': {
      type: 'raster',
      tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
      tileSize: 256,
      attribution: '&copy; OpenStreetMap contributors',
    },
  },
  layers: [
    {
      id: 'osm-basemap-layer',
      type: 'raster',
      source: 'osm-basemap',
      minzoom: 0,
      maxzoom: 19,
    },
  ],
}

function buildHeatmapGeoJson(
  heatmap: CorridorHeatmap | undefined,
  hourIndex: number,
  metric: HeatmapMetric
): GeoJsonCollection {
  if (!heatmap || !heatmap.points.length) {
    return { type: 'FeatureCollection', features: [] }
  }

  const features: GeoJsonFeature[] = []
  for (const pt of heatmap.points) {
    const sample = pt.hourly[hourIndex]
    if (!sample) continue

    let intensity = 0
    if (metric === 'risk') {
      intensity = sample.risk_score !== null ? sample.risk_score / 4 : 0
    } else if (metric === 'wind') {
      intensity = sample.wind_mph !== null ? Math.min(sample.wind_mph / 60, 1) : 0
    } else if (metric === 'rain') {
      intensity = sample.rain_in_hr !== null ? Math.min(sample.rain_in_hr / 1.2, 1) : 0
    } else if (metric === 'snow') {
      intensity = sample.snow_in_hr !== null ? Math.min(sample.snow_in_hr / 3.5, 1) : 0
    }

    const weight = Math.max(0.12, intensity)
    features.push({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [pt.lng, pt.lat] },
      properties: { weight },
    })
  }

  return { type: 'FeatureCollection', features }
}

function buildRouteSegmentsGeoJson(
  analysis: TripAnalysisResponse | null,
  selectedRouteId: string | null
): { selected: GeoJsonCollection; others: GeoJsonCollection } {
  const selectedFeatures: GeoJsonFeature[] = []
  const otherFeatures: GeoJsonFeature[] = []

  if (!analysis) {
    return {
      selected: { type: 'FeatureCollection', features: [] },
      others: { type: 'FeatureCollection', features: [] },
    }
  }

  for (const route of analysis.routes) {
    const target = route.route_id === selectedRouteId ? selectedFeatures : otherFeatures
    for (const seg of route.segments) {
      target.push({
        type: 'Feature',
        geometry: { type: 'LineString', coordinates: seg.coordinates },
        properties: {
          route_id: route.route_id,
          color: seg.risk_color,
          risk_level: seg.risk_level,
        },
      })
    }
  }

  return {
    selected: { type: 'FeatureCollection', features: selectedFeatures },
    others: { type: 'FeatureCollection', features: otherFeatures },
  }
}

function buildCheckpointsGeoJson(
  analysis: TripAnalysisResponse | null,
  selectedRouteId: string | null
): GeoJsonCollection {
  if (!analysis) return { type: 'FeatureCollection', features: [] }

  const activeRoute =
    analysis.routes.find((r) => r.route_id === selectedRouteId) || analysis.routes[0]
  if (!activeRoute) return { type: 'FeatureCollection', features: [] }

  return {
    type: 'FeatureCollection',
    features: activeRoute.checkpoints.map((cp) => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [cp.lng, cp.lat] },
      properties: {
        index: cp.index,
        distance_miles: cp.distance_miles,
        eta_iso: cp.eta_iso,
        risk_label: cp.risk_label,
        risk_color: cp.risk_color,
        wind_mph: cp.weather.wind_mph,
        rain_in_hr: cp.weather.rain_in_hr,
        snow_in_hr: cp.weather.snow_in_hr,
        temperature_f: cp.weather.temperature_f,
        load_rule_applied: cp.load_rule_applied || '',
        weather_missing: cp.weather_missing,
      },
    })),
  }
}

export function MapView({
  analysis,
  selectedRouteId,
  focusedCheckpoint,
  hourIndex,
  showHeatmap,
  heatmapMetric,
  onSelectRoute,
}: MapViewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<maplibregl.Map | null>(null)
  const markersRef = useRef<maplibregl.Marker[]>([])
  const readyRef = useRef(false)
  const onSelectRouteRef = useRef(onSelectRoute)
  onSelectRouteRef.current = onSelectRoute

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: MAP_STYLE,
      center: [-96.5, 39.8],
      zoom: 4,
    })

    map.addControl(new maplibregl.NavigationControl(), 'top-right')

    map.on('load', () => {
      map.addSource('weather-heatmap', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      })

      map.addLayer({
        id: 'weather-heatmap-layer',
        type: 'heatmap',
        source: 'weather-heatmap',
        paint: {
          'heatmap-weight': ['get', 'weight'],
          'heatmap-intensity': ['interpolate', ['linear'], ['zoom'], 3, 1.0, 9, 1.6],
          'heatmap-radius': ['interpolate', ['linear'], ['zoom'], 3, 30, 7, 50, 10, 68],
          'heatmap-opacity': 0.58,
          'heatmap-color': [
            'interpolate',
            ['linear'],
            ['heatmap-density'],
            0,
            'rgba(34, 197, 94, 0)',
            0.2,
            'rgba(34, 197, 94, 0.55)',
            0.45,
            'rgba(234, 179, 8, 0.72)',
            0.7,
            'rgba(249, 115, 22, 0.85)',
            0.88,
            'rgba(239, 68, 68, 0.92)',
            1,
            'rgba(127, 29, 29, 0.96)',
          ],
        },
      })

      map.addSource('routes-other', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      })

      map.addLayer({
        id: 'routes-other-line',
        type: 'line',
        source: 'routes-other',
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': ['get', 'color'],
          'line-width': 4.5,
          'line-opacity': 0.45,
        },
      })

      map.addSource('routes-selected', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      })

      map.addLayer({
        id: 'routes-selected-casing',
        type: 'line',
        source: 'routes-selected',
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': '#0f172a',
          'line-width': 9,
          'line-opacity': 0.85,
        },
      })

      map.addLayer({
        id: 'routes-selected-line',
        type: 'line',
        source: 'routes-selected',
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': ['get', 'color'],
          'line-width': 5.5,
          'line-opacity': 1,
        },
      })

      map.addSource('checkpoints', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      })

      map.addLayer({
        id: 'checkpoints-circles',
        type: 'circle',
        source: 'checkpoints',
        paint: {
          'circle-radius': 6.5,
          'circle-color': ['get', 'risk_color'],
          'circle-stroke-color': '#ffffff',
          'circle-stroke-width': 2.2,
        },
      })

      map.on('click', 'routes-other-line', (e: maplibregl.MapLayerMouseEvent) => {
        const routeId = e.features?.[0]?.properties?.route_id
        if (routeId) onSelectRouteRef.current(String(routeId))
      })

      map.on('mouseenter', 'routes-other-line', () => {
        map.getCanvas().style.cursor = 'pointer'
      })
      map.on('mouseleave', 'routes-other-line', () => {
        map.getCanvas().style.cursor = ''
      })

      map.on('mouseenter', 'checkpoints-circles', () => {
        map.getCanvas().style.cursor = 'pointer'
      })
      map.on('mouseleave', 'checkpoints-circles', () => {
        map.getCanvas().style.cursor = ''
      })

      map.on('click', 'checkpoints-circles', (e: maplibregl.MapLayerMouseEvent) => {
        const feature = e.features?.[0]
        if (!feature || feature.geometry.type !== 'Point') return
        const p = feature.properties || {}
        const coords = feature.geometry.coordinates as [number, number]

        const weatherHtml = p.weather_missing
          ? `<div style="opacity:0.7;font-style:italic">Forecast unavailable</div>`
          : `
            <div>Wind: <b>${formatMetric(p.wind_mph as number | null, 'mph', 1)}</b></div>
            <div>Rain: <b>${formatMetric(p.rain_in_hr as number | null, 'in/hr', 2)}</b></div>
            <div>Snow: <b>${formatMetric(p.snow_in_hr as number | null, 'in/hr', 2)}</b></div>
            <div>Temp: <b>${formatMetric(p.temperature_f as number | null, '°F', 0)}</b></div>
          `

        const loadHtml = p.load_rule_applied
          ? `<div style="margin-top:4px;color:#d97706;font-size:11px;font-weight:500">${p.load_rule_applied}</div>`
          : ''

        new maplibregl.Popup({ offset: 12 })
          .setLngLat(coords)
          .setHTML(
            `<div style="font-size:12px;line-height:1.45;min-width:175px">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
                <strong>Mile ${Number(p.distance_miles).toFixed(1)}</strong>
                <span style="background:${p.risk_color};color:#fff;padding:1px 7px;border-radius:999px;font-size:10px;font-weight:600">${p.risk_label}</span>
              </div>
              <div style="opacity:0.75;font-size:11px;margin-bottom:4px">ETA: ${formatEta(String(p.eta_iso))}</div>
              ${weatherHtml}
              ${loadHtml}
            </div>`
          )
          .addTo(map)
      })

      readyRef.current = true
    })

    mapRef.current = map
    const resizeObserver = new ResizeObserver(() => {
      map.resize()
    })
    resizeObserver.observe(containerRef.current)

    return () => {
      resizeObserver.disconnect()
      map.remove()
      mapRef.current = null
      readyRef.current = false
    }
  }, [])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return

    const sync = () => {
      if (!map.getSource('routes-selected')) return
      const { selected, others } = buildRouteSegmentsGeoJson(analysis, selectedRouteId)
      ;(map.getSource('routes-selected') as maplibregl.GeoJSONSource).setData(selected)
      ;(map.getSource('routes-other') as maplibregl.GeoJSONSource).setData(others)
      ;(map.getSource('checkpoints') as maplibregl.GeoJSONSource).setData(
        buildCheckpointsGeoJson(analysis, selectedRouteId)
      )

      markersRef.current.forEach((m) => m.remove())
      markersRef.current = []

      if (analysis) {
        const { origin, destination } = analysis.trip
        const originMarker = new maplibregl.Marker({ color: '#10b981' })
          .setLngLat([origin.lng, origin.lat])
          .setPopup(new maplibregl.Popup().setText(`Origin: ${origin.display_name}`))
          .addTo(map)
        const destMarker = new maplibregl.Marker({ color: '#0ea5e9' })
          .setLngLat([destination.lng, destination.lat])
          .setPopup(new maplibregl.Popup().setText(`Destination: ${destination.display_name}`))
          .addTo(map)
        markersRef.current = [originMarker, destMarker]
      }
    }

    if (readyRef.current && map.getSource('routes-selected')) {
      sync()
    } else {
      map.once('idle', sync)
    }
  }, [analysis, selectedRouteId])

  useEffect(() => {
    const map = mapRef.current
    if (!map || !analysis || !analysis.routes.length) return

    const fit = () => {
      const bounds = new maplibregl.LngLatBounds()
      for (const route of analysis.routes) {
        for (const coord of route.coordinates) {
          bounds.extend(coord)
        }
      }
      if (!bounds.isEmpty()) {
        map.resize()
        map.fitBounds(bounds, { padding: 56, duration: 700 })
      }
    }

    if (readyRef.current) {
      fit()
    } else {
      map.once('load', fit)
    }
  }, [analysis])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return

    const syncHeatmap = () => {
      const src = map.getSource('weather-heatmap') as maplibregl.GeoJSONSource | undefined
      if (src) {
        src.setData(buildHeatmapGeoJson(analysis?.heatmap, hourIndex, heatmapMetric))
      }
      if (map.getLayer('weather-heatmap-layer')) {
        map.setLayoutProperty(
          'weather-heatmap-layer',
          'visibility',
          showHeatmap ? 'visible' : 'none'
        )
      }
    }

    if (readyRef.current && map.getSource('weather-heatmap')) {
      syncHeatmap()
    } else {
      map.once('idle', syncHeatmap)
    }
  }, [analysis, hourIndex, showHeatmap, heatmapMetric])

  useEffect(() => {
    const map = mapRef.current
    if (!map || !focusedCheckpoint || !readyRef.current) return
    map.flyTo({
      center: [focusedCheckpoint.lng, focusedCheckpoint.lat],
      zoom: Math.max(map.getZoom(), 7.5),
      duration: 600,
    })
  }, [focusedCheckpoint])

  return (
    <div className="relative h-full w-full">
      <div ref={containerRef} className="h-full w-full" />

      <div className="pointer-events-none absolute bottom-3 left-3 rounded-xl border border-slate-200/90 bg-white/90 px-3 py-2 text-[11px] shadow-lg backdrop-blur dark:border-slate-700/90 dark:bg-slate-950/90">
        <div className="mb-1 font-semibold text-slate-700 dark:text-slate-300">Risk Legend</div>
        <div className="flex flex-wrap items-center gap-2.5">
          {RISK_LEGEND.map((item) => (
            <span
              key={item.level}
              className="inline-flex items-center gap-1 text-slate-700 dark:text-slate-300"
            >
              <span
                className="inline-block h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: item.color }}
              />
              {item.label}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}
