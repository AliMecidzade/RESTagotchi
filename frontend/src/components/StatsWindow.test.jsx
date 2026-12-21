import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import StatsWindow from './StatsWindow'

afterEach(() => {
  cleanup()
})

describe('StatsWindow', () => {
  it('renders pet name, level, stats, and contextual tip', () => {
    render(
      <StatsWindow
        pet={{ name: 'Clippy', is_alive: true }}
        displayStats={{ food: 70, energy: 80, happiness: 90 }}
        level={3}
        isSleeping={false}
        drag={{ style: undefined, isDragging: false, handlePointerDown: vi.fn() }}
      />
    )

    expect(screen.getByText('Name: Clippy')).toBeInTheDocument()
    expect(screen.getByText('Age: 3 LVL (Baby)')).toBeInTheDocument()
    expect(screen.getByText('Food (70%)')).toBeInTheDocument()
    expect(screen.getByText('Energy (80%)')).toBeInTheDocument()
    expect(screen.getByText('Happiness (90%)')).toBeInTheDocument()
    expect(screen.queryByText('Recharging')).not.toBeInTheDocument()
  })

  it('shows sleep boost badge when alive and sleeping', () => {
    render(
      <StatsWindow
        pet={{ name: 'Clippy', is_alive: true }}
        displayStats={{ food: 70, energy: 40, happiness: 60 }}
        level={1}
        isSleeping
        drag={{ style: undefined, isDragging: false, handlePointerDown: vi.fn() }}
      />
    )

    expect(screen.getByText('Recharging')).toBeInTheDocument()
  })
})
