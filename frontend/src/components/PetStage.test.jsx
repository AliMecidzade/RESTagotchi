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
})
