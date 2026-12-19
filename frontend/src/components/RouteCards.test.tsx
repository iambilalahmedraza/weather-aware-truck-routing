import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { RouteCards } from './RouteCards'
import type { AnalyzedRoute } from '../types/trip'

const sampleRoutes: AnalyzedRoute[] = [
  {
    route_id: 'route_2',
    name: 'Route 2',
    rank: 1,
    is_recommended: true,
    travelable: true,
    recommendation_reason: 'Fewest Severe miles (0.0 mi vs 25.0 mi on Route 1).',
    distance_miles: 275,
    duration_seconds: 19800,
    coordinates: [],
    segments: [],
    checkpoints: [],
    risk_summary: {
      overall_risk: 'moderate',
      overall_risk_label: 'Moderate',
      overall_risk_color: '#eab308',
      no_travel_miles: 0,
      severe_miles: 0,
      high_miles: 15,
      moderate_miles: 60,
      low_miles: 200,
      unknown_miles: 0,
      total_miles: 275,
      average_risk_score: 0.45,
      has_no_travel: false,
      missing_weather_checkpoints: 0,
    },
  },
  {
    route_id: 'route_1',
    name: 'Route 1',
    rank: 2,
    is_recommended: false,
    travelable: true,
    recommendation_reason: 'More Severe miles (25.0 mi vs 0.0 mi).',
    distance_miles: 250,
    duration_seconds: 18000,
    coordinates: [],
    segments: [],
    checkpoints: [],
    risk_summary: {
      overall_risk: 'severe',
      overall_risk_label: 'Severe',
      overall_risk_color: '#ef4444',
      no_travel_miles: 0,
      severe_miles: 25,
      high_miles: 10,
      moderate_miles: 15,
      low_miles: 200,
      unknown_miles: 0,
      total_miles: 250,
      average_risk_score: 0.95,
      has_no_travel: false,
      missing_weather_checkpoints: 0,
    },
  },
]

describe('RouteCards', () => {
  it('renders recommended badge and allows selecting another route', () => {
    const onSelect = vi.fn()
    render(
      <RouteCards
        routes={sampleRoutes}
        selectedRouteId="route_2"
        onSelectRoute={onSelect}
      />
    )

    expect(screen.getByText('Best')).toBeTruthy()
    expect(screen.getByText('#1 Route 2')).toBeTruthy()
    expect(screen.getByText('#2 Route 1')).toBeTruthy()

    fireEvent.click(screen.getByText('#2 Route 1'))
    expect(onSelect).toHaveBeenCalledWith('route_1')
  })
})
