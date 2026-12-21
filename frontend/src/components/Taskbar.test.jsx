import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import Taskbar from './Taskbar'

afterEach(() => {
  cleanup()
})

describe('Taskbar', () => {
  it('shows default tab and status when there is no active pet', () => {
    render(
      <Taskbar
        activePet={null}
        statusText="No pet yet!"
        pets={[]}
        onNewPetMode={vi.fn()}
        onRefreshPet={vi.fn()}
        onSelectExistingPet={vi.fn()}
      />
    )

    expect(screen.getByText('Clippy.exe')).toBeInTheDocument()
    expect(screen.getByText('No pet yet!')).toBeInTheDocument()
  })

  it('opens Start menu and triggers actions for active and existing pets', () => {
    const onNewPetMode = vi.fn()
    const onRefreshPet = vi.fn()
    const onSelectExistingPet = vi.fn()
    const pets = [
      { id: '1', name: 'Old', is_alive: false },
      { id: '2', name: 'Clippy', is_alive: true },
    ]

    render(
      <Taskbar
        activePet={pets[1]}
        statusText="LVL 2 • Alive"
        pets={pets}
        onNewPetMode={onNewPetMode}
        onRefreshPet={onRefreshPet}
        onSelectExistingPet={onSelectExistingPet}
      />
    )

    fireEvent.click(screen.getByRole('button', { name: 'Start' }))
    expect(screen.getByText('RESTagotchi 95')).toBeInTheDocument()
    expect(screen.getByText('Pets & Graveyard (2)')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Refresh stats' }))
    expect(onRefreshPet).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByRole('button', { name: 'Start' }))
    fireEvent.click(screen.getByRole('button', { name: 'Extract new clippy.zip...' }))
    expect(onNewPetMode).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByRole('button', { name: 'Start' }))
    fireEvent.click(screen.getByRole('button', { name: /Old/ }))
    expect(onSelectExistingPet).toHaveBeenCalledWith(pets[0])
  })

  it('calls onDeletePet with the selected pet id', () => {
    const onDeletePet = vi.fn()
    const pets = [
      { id: '1', name: 'Old', is_alive: false },
      { id: '2', name: 'Clippy', is_alive: true },
    ]

    render(
      <Taskbar
        activePet={pets[1]}
        statusText="LVL 2 • Alive"
        pets={pets}
        onNewPetMode={vi.fn()}
        onRefreshPet={vi.fn()}
        onDeletePet={onDeletePet}
        onSelectExistingPet={vi.fn()}
      />
    )

    fireEvent.click(screen.getByRole('button', { name: 'Start' }))
    const deleteButtons = screen.getAllByRole('button', { name: 'Delete pet' })
    fireEvent.click(deleteButtons[0])
    expect(onDeletePet).toHaveBeenCalledWith('2')
    fireEvent.click(deleteButtons[1])
    expect(onDeletePet).toHaveBeenCalledWith('1')
  })

  it('opens sync settings and closes the start menu on an outside click', () => {
    const onOpenSync = vi.fn()
    render(
      <Taskbar
        activePet={null}
        statusText="No pet yet!"
        pets={[]}
        onNewPetMode={vi.fn()}
        onRefreshPet={vi.fn()}
        onOpenSync={onOpenSync}
        onSelectExistingPet={vi.fn()}
      />
    )

    fireEvent.click(screen.getByRole('button', { name: 'Start' }))
    fireEvent.click(screen.getByRole('button', { name: 'Sync Key...' }))
    expect(onOpenSync).toHaveBeenCalledTimes(1)
    expect(screen.queryByText('RESTagotchi 95')).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Start' }))
    fireEvent.click(window)
    expect(screen.queryByText('RESTagotchi 95')).not.toBeInTheDocument()
  })
})
