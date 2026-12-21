import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import WallpaperModal from './WallpaperModal'

afterEach(cleanup)

describe('WallpaperModal', () => {
  it('marks and changes the selected wallpaper and closes the window', () => {
    const onSelectWallpaper = vi.fn()
    const onClose = vi.fn()
    const { container } = render(
      <WallpaperModal
        selectedId="teal"
        drag={{ isDragging: true, handlePointerDown: vi.fn(), resetPosition: vi.fn() }}
        onFocus={vi.fn()}
        onSelectWallpaper={onSelectWallpaper}
        onClose={onClose}
      />
    )

    expect(container.querySelector('.wallpaper-card--active')).toHaveTextContent('Classic Teal')
    expect(container.querySelector('.wallpaper-card--active .wallpaper-card__preview')
      .getAttribute('style')).toContain('var(--desktop-day)')
    fireEvent.click(screen.getByRole('button', { name: 'Clouds' }))
    fireEvent.click(screen.getByRole('button', { name: 'Close Wallpaper Settings' }))
    fireEvent.click(screen.getByRole('button', { name: 'Done' }))
    expect(container.querySelector('.win-titlebar')).toHaveClass('win-titlebar--dragging')
    expect(onSelectWallpaper).toHaveBeenCalledWith('clouds')
    expect(onClose).toHaveBeenCalledTimes(2)
  })

  it('supports optional drag props and a non-front window', () => {
    const { container } = render(
      <WallpaperModal
        selectedId="win98"
        isFront={false}
        onFocus={vi.fn()}
        onSelectWallpaper={vi.fn()}
        onClose={vi.fn()}
      />
    )

    expect(container.querySelector('.modal-overlay')).not.toHaveClass('modal-overlay--front')
    expect(container.querySelector('.win-window')).not.toHaveClass('win-window--front')
    expect(container.querySelector('.wallpaper-card--active')).toHaveTextContent('Windows 98')
    expect(container.querySelector('.wallpaper-card--active .wallpaper-card__preview')
      .getAttribute('style')).toContain('background-image')
  })
})
