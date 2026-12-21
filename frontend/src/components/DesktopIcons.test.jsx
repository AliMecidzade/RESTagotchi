import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import DesktopIcons from './DesktopIcons'

afterEach(cleanup)

describe('DesktopIcons', () => {
  it('opens settings and toggles the sound state', () => {
    const onOpenWallpapers = vi.fn()
    const onOpenCosmetics = vi.fn()
    const onToggleMute = vi.fn()
    const { rerender, container } = render(
      <DesktopIcons
        isMuted={false}
        onOpenWallpapers={onOpenWallpapers}
        onOpenCosmetics={onOpenCosmetics}
        onToggleMute={onToggleMute}
      />
    )

    fireEvent.click(screen.getByRole('button', { name: 'Wallpapers' }))
    fireEvent.click(screen.getByRole('button', { name: 'Cosmetics' }))
    fireEvent.click(screen.getByRole('button', { name: 'Sound: On' }))
    expect(onOpenWallpapers).toHaveBeenCalledOnce()
    expect(onOpenCosmetics).toHaveBeenCalledOnce()
    expect(onToggleMute).toHaveBeenCalledOnce()
    expect(container.querySelector('.desktop-icon-btn__img-wrap'))
      .not.toHaveClass('desktop-icon-btn__img-wrap--muted')

    rerender(
      <DesktopIcons
        isMuted
        onOpenWallpapers={onOpenWallpapers}
        onOpenCosmetics={onOpenCosmetics}
        onToggleMute={onToggleMute}
      />
    )
    expect(screen.getByRole('button', { name: 'Sound: Off' })).toBeInTheDocument()
    expect(container.querySelector('.desktop-icon-btn__img-wrap'))
      .toHaveClass('desktop-icon-btn__img-wrap--muted')
  })
})
