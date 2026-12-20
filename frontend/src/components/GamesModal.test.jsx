import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import GamesModal from './GamesModal'

afterEach(() => {
  cleanup()
})

describe('GamesModal', () => {
  it('renders game list and launches selected game', () => {
    const onSelectGame = vi.fn()
    render(
      <GamesModal
        petName="Clippy"
        isFront
        drag={{ style: undefined, isDragging: false, handlePointerDown: vi.fn(), resetPosition: vi.fn() }}
        onFocus={vi.fn()}
        onClose={vi.fn()}
        onSelectGame={onSelectGame}
      />
    )

    expect(screen.getByText('Games_95.exe — Mini-Games')).toBeInTheDocument()
    expect(screen.getByText(/Clippy_Pong\.exe/)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Play' }))
    expect(onSelectGame).toHaveBeenCalledWith('pong')
  })

  it('calls onClose from header X and Close button', () => {
    const onClose = vi.fn()
    render(
      <GamesModal
        petName="Clippy"
        isFront
        drag={{ style: undefined, isDragging: false, handlePointerDown: vi.fn(), resetPosition: vi.fn() }}
        onFocus={vi.fn()}
        onClose={onClose}
        onSelectGame={vi.fn()}
      />
    )

    fireEvent.click(screen.getByRole('button', { name: 'Close Games' }))
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(onClose).toHaveBeenCalledTimes(2)
  })
})
