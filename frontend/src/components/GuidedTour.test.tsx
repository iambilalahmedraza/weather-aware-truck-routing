import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { GuidedTour } from './GuidedTour'

describe('GuidedTour', () => {
  it('walks through steps and can be skipped', () => {
    const onClose = vi.fn()
    render(<GuidedTour open={true} onClose={onClose} />)

    expect(screen.getByText(/1\. Enter Trip & Cargo Weight/i)).toBeTruthy()
    fireEvent.click(screen.getByText('Next'))
    expect(screen.getByText(/2\. Pick Weather Sampling Interval/i)).toBeTruthy()

    fireEvent.click(screen.getByText('Skip tour'))
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})
