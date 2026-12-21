import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import PetStage from './PetStage'

afterEach(() => {
  cleanup()
})

describe('PetStage', () => {
  it('renders alive pet actions and invokes callbacks', () => {
    const onOpenFeed = vi.fn()
    const onSleep = vi.fn()
    const onPlay = vi.fn()
    const onPet = vi.fn()
    const onDropFile = vi.fn()

    render(
      <PetStage
        pet={{ name: 'Clippy', is_alive: true }}
        isSleeping={false}
        isDead={false}
        isFeedOpen={false}
        displayedCloud="Hello!"
        petBounceKey={1}
        loading={false}
        onDropFile={onDropFile}
        onOpenFeed={onOpenFeed}
        onSleep={onSleep}
        onWakeUp={vi.fn()}
        onPlay={onPlay}
        onPet={onPet}
      />
    )

    expect(screen.getByText('Hello!')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Feed' }))
    fireEvent.click(screen.getByRole('button', { name: 'Sleep' }))
    fireEvent.click(screen.getByRole('button', { name: 'Games' }))
    fireEvent.click(screen.getByRole('button', { name: 'Pet' }))

    expect(onOpenFeed).toHaveBeenCalledTimes(1)
    expect(onSleep).toHaveBeenCalledTimes(1)
    expect(onPlay).toHaveBeenCalledTimes(1)
    expect(onPet).toHaveBeenCalledTimes(1)
  })

  it('shows Wake up button and disables other actions while sleeping', () => {
    const onWakeUp = vi.fn()
    render(
      <PetStage
        pet={{ name: 'Clippy', is_alive: true }}
        isSleeping
        isDead={false}
        isFeedOpen={false}
        displayedCloud="Zzz..."
        petBounceKey={0}
        loading={false}
        onDropFile={vi.fn()}
        onOpenFeed={vi.fn()}
        onSleep={vi.fn()}
        onWakeUp={onWakeUp}
        onPlay={vi.fn()}
        onPet={vi.fn()}
      />
    )

    expect(screen.getByRole('button', { name: 'Feed' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Games' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Pet' })).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: 'Wake up' }))
    expect(onWakeUp).toHaveBeenCalledTimes(1)
  })

  it('disables all buttons when pet is dead', () => {
    render(
      <PetStage
        pet={{ name: 'Clippy', is_alive: false }}
        isSleeping={false}
        isDead
        isFeedOpen={false}
        displayedCloud="X_X"
        petBounceKey={0}
        loading={false}
        onDropFile={vi.fn()}
        onOpenFeed={vi.fn()}
        onSleep={vi.fn()}
        onWakeUp={vi.fn()}
        onPlay={vi.fn()}
        onPet={vi.fn()}
      />
    )

    expect(screen.getByRole('button', { name: 'Feed' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Sleep' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Games' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Pet' })).toBeDisabled()
  })

  it('accepts dropped files and clears drag feedback on leave and drop', () => {
    const onDropFile = vi.fn()
    const { container } = render(
      <PetStage
        pet={{ name: 'Clippy', is_alive: true }}
        activeCosmetic={null}
        isSleeping={false}
        isDead={false}
        isFeedOpen={false}
        displayedCloud="Drop a file"
        petBounceKey={0}
        loading={false}
        onDropFile={onDropFile}
        onOpenFeed={vi.fn()}
        onSleep={vi.fn()}
        onWakeUp={vi.fn()}
        onPlay={vi.fn()}
        onPet={vi.fn()}
      />
    )
    const arena = container.querySelector('.pet-arena')

    fireEvent.dragOver(arena)
    expect(arena).toHaveClass('pet-arena--drop-active')
    fireEvent.drop(arena, { dataTransfer: { files: [{ name: 'notes.txt' }] } })
    expect(onDropFile).toHaveBeenCalledWith('notes.txt')
    expect(arena).not.toHaveClass('pet-arena--drop-active')

    fireEvent.dragOver(arena)
    fireEvent.dragLeave(arena)
    expect(arena).not.toHaveClass('pet-arena--drop-active')
    fireEvent.drop(arena, { dataTransfer: { files: [] } })
    expect(onDropFile).toHaveBeenCalledTimes(1)
  })

  it.each([
    ['sleeping', { isSleeping: true }],
    ['feed window open', { isFeedOpen: true }],
    ['loading', { loading: true }],
    ['dead', { isDead: true, pet: { name: 'Clippy', is_alive: false } }],
  ])('does not accept files while %s', (_state, overrides) => {
    const onDropFile = vi.fn()
    const { container } = render(
      <PetStage
        pet={{ name: 'Clippy', is_alive: true }}
        activeCosmetic={null}
        isSleeping={false}
        isDead={false}
        isFeedOpen={false}
        displayedCloud="Clippy"
        petBounceKey={0}
        loading={false}
        onDropFile={onDropFile}
        onOpenFeed={vi.fn()}
        onSleep={vi.fn()}
        onWakeUp={vi.fn()}
        onPlay={vi.fn()}
        onPet={vi.fn()}
        {...overrides}
      />
    )
    const arena = container.querySelector('.pet-arena')

    fireEvent.dragOver(arena)
    fireEvent.drop(arena, { dataTransfer: { files: [{ name: 'notes.txt' }] } })
    expect(arena).not.toHaveClass('pet-arena--drop-active')
    expect(onDropFile).not.toHaveBeenCalled()
  })

  it('renders cosmetic layers and alternates the bounce animation class', () => {
    const activeCosmetic = {
      layers: [
        { id: 'back', src: '/back.png', behind: true },
        { id: 'front', src: '/front.png', behind: false },
      ],
    }
    const { container, rerender } = render(
      <PetStage
        pet={{ name: 'Clippy', is_alive: true }}
        activeCosmetic={activeCosmetic}
        isSleeping={false}
        isDead={false}
        isFeedOpen={false}
        displayedCloud="Hello"
        petBounceKey={1}
        loading={false}
        onDropFile={vi.fn()}
        onOpenFeed={vi.fn()}
        onSleep={vi.fn()}
        onWakeUp={vi.fn()}
        onPlay={vi.fn()}
        onPet={vi.fn()}
      />
    )

    expect(container.querySelector('.clippy-figure')).toHaveClass('clippy-figure--bounce-a')
    expect(container.querySelector('.clippy-cosmetic--behind')).toHaveAttribute('src', '/back.png')
    expect(container.querySelectorAll('.clippy-cosmetic')).toHaveLength(2)

    rerender(
      <PetStage
        pet={{ name: 'Clippy', is_alive: true }}
        activeCosmetic={activeCosmetic}
        isSleeping={false}
        isDead={false}
        isFeedOpen={false}
        displayedCloud="Hello"
        petBounceKey={2}
        loading={false}
        onDropFile={vi.fn()}
        onOpenFeed={vi.fn()}
        onSleep={vi.fn()}
        onWakeUp={vi.fn()}
        onPlay={vi.fn()}
        onPet={vi.fn()}
      />
    )
    expect(container.querySelector('.clippy-figure')).toHaveClass('clippy-figure--bounce-b')
  })

  it('uses replacement sprites instead of overlay layers and ignores cosmetics while asleep', () => {
    const cosmetic = {
      replaceSrc: '/custom.png',
      replaceStyle: { filter: 'grayscale(1)' },
      layers: [{ id: 'hat', src: '/hat.png' }],
    }
    const { container, rerender } = render(
      <PetStage
        pet={{ name: 'Clippy', is_alive: true }}
        activeCosmetic={cosmetic}
        isSleeping={false}
        isDead={false}
        isFeedOpen={false}
        displayedCloud="Hello"
        petBounceKey={0}
        loading={false}
        onDropFile={vi.fn()}
        onOpenFeed={vi.fn()}
        onSleep={vi.fn()}
        onWakeUp={vi.fn()}
        onPlay={vi.fn()}
        onPet={vi.fn()}
      />
    )

    expect(container.querySelector('.clippy-img')).toHaveAttribute('src', '/custom.png')
    expect(container.querySelector('.clippy-img')).toHaveStyle({ filter: 'grayscale(1)' })
    expect(container.querySelectorAll('.clippy-cosmetic')).toHaveLength(0)

    rerender(
      <PetStage
        pet={{ name: 'Clippy', is_alive: true }}
        activeCosmetic={cosmetic}
        isSleeping
        isDead={false}
        isFeedOpen={false}
        displayedCloud="Zzz"
        petBounceKey={0}
        loading={false}
        onDropFile={vi.fn()}
        onOpenFeed={vi.fn()}
        onSleep={vi.fn()}
        onWakeUp={vi.fn()}
        onPlay={vi.fn()}
        onPet={vi.fn()}
      />
    )
    expect(container.querySelector('.clippy-img')).not.toHaveAttribute('src', '/custom.png')
    expect(container.querySelectorAll('.clippy-cosmetic')).toHaveLength(0)
  })
})
