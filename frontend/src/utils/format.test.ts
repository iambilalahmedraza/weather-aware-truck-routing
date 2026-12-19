import { describe, expect, it } from 'vitest'
import { formatDuration, formatMetric } from './format'

describe('format helpers', () => {
  it('formats durations cleanly in hours and minutes', () => {
    expect(formatDuration(5400)).toBe('1h 30m')
    expect(formatDuration(1800)).toBe('30m')
    expect(formatDuration(0)).toBe('0m')
  })

  it('formats null metrics as N/A', () => {
    expect(formatMetric(null, 'mph')).toBe('N/A')
    expect(formatMetric(42.5, 'mph', 1)).toBe('42.5 mph')
  })
})
