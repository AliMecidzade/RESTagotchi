import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import PongModal from './PongModal'

afterEach(() => {
  cleanup()
})

describe('PongModal', () => {
  it('renders ready state with titlebar, scoreboard, and Start Match button', () => {
    render(
      <PongModal
        petName="Clippy"
        loading={false}
        isFront
        drag={{ style: undefined, isDragging: false, handlePointerDown: vi.fn(), resetPosition: vi.fn() }}
        onFocus={vi.fn()}
        onClose={vi.fn()}
        onFinishGame={vi.fn()}
      />
    )

    expect(screen.getByText('Clippy_Pong.exe — Beat Clippy!')).toBeInTheDocument()
    expect(screen.getByText('YOU 0')).toBeInTheDocument()
    expect(screen.getByText('0 Clippy')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Start Match' })).toBeInTheDocument()
  })

  it('starts and pauses the match', () => {
    render(
      <PongModal
        petName="Clippy"
        loading={false}
        isFront
        drag={{ style: undefined, isDragging: false, handlePointerDown: vi.fn(), resetPosition: vi.fn() }}
        onFocus={vi.fn()}
        onClose={vi.fn()}
        onFinishGame={vi.fn()}
      />
    )

    fireEvent.click(screen.getByRole('button', { name: 'Start Match' }))
    expect(screen.getByRole('button', { name: 'Pause' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Pause' }))
    expect(screen.getByRole('button', { name: 'Resume' })).toBeInTheDocument()
  })

  it('invokes onBack when clicking Games button', () => {
    const onBack = vi.fn()
    render(
      <PongModal
        petName="Clippy"
        loading={false}
        isFront
        drag={{ style: undefined, isDragging: false, handlePointerDown: vi.fn(), resetPosition: vi.fn() }}
        onFocus={vi.fn()}
        onBack={onBack}
        onClose={vi.fn()}
        onFinishGame={vi.fn()}
      />
    )

    fireEvent.click(screen.getByRole('button', { name: 'Games' }))
    expect(onBack).toHaveBeenCalledTimes(1)
  })

  it('invokes onClose from both header X and Close button', () => {
    const onClose = vi.fn()
    render(
      <PongModal
        petName="Clippy"
        loading={false}
        isFront
        drag={{ style: undefined, isDragging: false, handlePointerDown: vi.fn(), resetPosition: vi.fn() }}
        onFocus={vi.fn()}
        onClose={onClose}
        onFinishGame={vi.fn()}
      />
    )

    fireEvent.click(screen.getByRole('button', { name: 'Close Pong' }))
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(onClose).toHaveBeenCalledTimes(2)
  })
})
