import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import CosmeticsModal from './CosmeticsModal'

afterEach(cleanup)

describe('CosmeticsModal', () => {
  it('marks the selected costume, selects another, and closes', () => {
    const onSelectCosmetic = vi.fn()
    const onClose = vi.fn()
    const { container } = render(
      <CosmeticsModal
        selectedId="none"
        drag={{ isDragging: true, handlePointerDown: vi.fn(), resetPosition: vi.fn() }}
        onFocus={vi.fn()}
        onSelectCosmetic={onSelectCosmetic}
        onClose={onClose}
      />
    )

    expect(container.querySelector('.cosmetic-card--active')).toHaveTextContent('Classic Clippy')
    fireEvent.click(screen.getByRole('button', { name: /Heisenberg/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Close Cosmetics' }))
    fireEvent.click(screen.getByRole('button', { name: 'Done' }))
    expect(onSelectCosmetic).toHaveBeenCalledWith('heisenberg')
    expect(onClose).toHaveBeenCalledTimes(2)
    expect(container.querySelector('.win-titlebar')).toHaveClass('win-titlebar--dragging')
  })

  it('renders without optional drag data and supports the non-front state', () => {
    const { container } = render(
      <CosmeticsModal
        selectedId="unicorn"
        isFront={false}
        onFocus={vi.fn()}
        onSelectCosmetic={vi.fn()}
        onClose={vi.fn()}
      />
    )

    expect(container.querySelector('.modal-overlay')).not.toHaveClass('modal-overlay--front')
    expect(container.querySelector('.win-window')).not.toHaveClass('win-window--front')
    expect(container.querySelector('.cosmetic-card--active')).toHaveTextContent('Twilight Mane')
    expect(container.querySelector('.cosmetic-card--active').querySelectorAll('img')).toHaveLength(1)
  })
})
