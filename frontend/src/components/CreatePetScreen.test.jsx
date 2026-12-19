import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import CreatePetScreen from './CreatePetScreen'

afterEach(() => {
  cleanup()
})

describe('CreatePetScreen', () => {
  it('opens extract dialog when clicking the desktop shortcut', () => {
    const onOpenDialog = vi.fn()
    render(
      <CreatePetScreen
        isExtractDialogOpen={false}
        newPetName="Clippy"
        loading={false}
        onOpenDialog={onOpenDialog}
        onCloseDialog={vi.fn()}
        onNameChange={vi.fn()}
        onSubmit={vi.fn()}
        drag={{ style: undefined, isDragging: false, handlePointerDown: vi.fn() }}
      />
    )

    expect(screen.queryByRole('region', { name: 'Extract clippy.zip' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /clippy\.zip/i }))
    expect(onOpenDialog).toHaveBeenCalledTimes(1)
  })

  it('handles name change, submit, and close inside the extract dialog', () => {
    const onCloseDialog = vi.fn()
    const onNameChange = vi.fn()
    const onSubmit = vi.fn((e) => e.preventDefault())

    render(
      <CreatePetScreen
        isExtractDialogOpen
        newPetName="Clippy"
        loading={false}
        onOpenDialog={vi.fn()}
        onCloseDialog={onCloseDialog}
        onNameChange={onNameChange}
        onSubmit={onSubmit}
        drag={{ style: undefined, isDragging: false, handlePointerDown: vi.fn() }}
      />
    )

    const input = screen.getByLabelText('Enter the name of your pet:')
    fireEvent.change(input, { target: { value: 'Bob' } })
    expect(onNameChange).toHaveBeenCalledWith('Bob')

    fireEvent.click(screen.getByRole('button', { name: 'Extract' }))
    expect(onSubmit).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(onCloseDialog).toHaveBeenCalledTimes(2)
  })

  it('disables controls and shows Extracting... when loading', () => {
    render(
      <CreatePetScreen
        isExtractDialogOpen
        newPetName="Clippy"
        loading
        onOpenDialog={vi.fn()}
        onCloseDialog={vi.fn()}
        onNameChange={vi.fn()}
        onSubmit={vi.fn()}
        drag={{ style: undefined, isDragging: false, handlePointerDown: vi.fn() }}
      />
    )

    expect(screen.getByLabelText('Enter the name of your pet:')).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Extracting...' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled()
  })
})
