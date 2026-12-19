import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import FatalErrorModal from './FatalErrorModal'

afterEach(() => {
  cleanup()
})

describe('FatalErrorModal', () => {
  it('renders death message and calls onRestart when button is clicked', () => {
    const onRestart = vi.fn()
    render(
      <FatalErrorModal
        deathText="Your pet starved."
        onRestart={onRestart}
        drag={{ style: undefined, isDragging: false, handlePointerDown: vi.fn() }}
      />
    )

    expect(screen.getByRole('alertdialog', { name: 'Fatal Error' })).toBeInTheDocument()
    expect(screen.getByText('Your pet starved.')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Restart (New Pet)' }))
    expect(onRestart).toHaveBeenCalledTimes(1)
  })
})
