import '@testing-library/jest-dom/vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import SyncKeyModal from './SyncKeyModal'

const originalClipboard = Object.getOwnPropertyDescriptor(navigator, 'clipboard')

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.restoreAllMocks()
  if (originalClipboard) {
    Object.defineProperty(navigator, 'clipboard', originalClipboard)
  } else {
    delete navigator.clipboard
  }
})

function renderModal(props = {}) {
  return render(
    <SyncKeyModal
      clientKey="CLIP-AAAA-BBBB-CCCC"
      syncLink="https://example.test/#key=CLIP-AAAA-BBBB-CCCC"
      loading={false}
      drag={{ isDragging: false, handlePointerDown: vi.fn(), resetPosition: vi.fn() }}
      onFocus={vi.fn()}
      onClose={vi.fn()}
      onApplyKey={vi.fn().mockResolvedValue(undefined)}
      onResetKey={vi.fn()}
      {...props}
    />
  )
}

describe('SyncKeyModal', () => {
  it('copies the current key and sync link and clears copied feedback', async () => {
    vi.useFakeTimers()
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
    const { container } = renderModal()

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Copy Key' }))
      await Promise.resolve()
    })
    expect(screen.getByRole('button', { name: 'Copied!' })).toBeInTheDocument()
    expect(writeText).toHaveBeenLastCalledWith('CLIP-AAAA-BBBB-CCCC')

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Copy Link' }))
      await Promise.resolve()
    })
    expect(writeText).toHaveBeenLastCalledWith('https://example.test/#key=CLIP-AAAA-BBBB-CCCC')
    expect(container.querySelector('.sync-window')).toHaveClass('win-window--front')
    await act(async () => vi.advanceTimersByTimeAsync(1500))
    expect(screen.getByRole('button', { name: 'Copy Link' })).toBeInTheDocument()
  })

  it('applies the entered key, clears the input, resets the key, and closes', async () => {
    const onApplyKey = vi.fn().mockResolvedValue(undefined)
    const onResetKey = vi.fn()
    const onClose = vi.fn()
    renderModal({ onApplyKey, onResetKey, onClose })
    const input = screen.getByRole('textbox', { name: 'Enter sync key' })

    fireEvent.change(input, { target: { value: 'CLIP-NEW-KEY-1234' } })
    fireEvent.click(screen.getByRole('button', { name: 'Apply >' }))
    await act(async () => {})
    expect(onApplyKey).toHaveBeenCalledWith('CLIP-NEW-KEY-1234')
    expect(input).toHaveValue('')

    fireEvent.click(screen.getByRole('button', { name: 'New Key' }))
    fireEvent.click(screen.getByRole('button', { name: 'Close Sync Key' }))
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(onResetKey).toHaveBeenCalledTimes(1)
    expect(onClose).toHaveBeenCalledTimes(2)
  })

  it('shows apply and clipboard errors and disables key changes while loading', async () => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: vi.fn().mockRejectedValue(new Error('clipboard denied')) },
    })
    const onApplyKey = vi.fn().mockRejectedValue(new Error('Invalid sync key format'))
    renderModal({ loading: true, onApplyKey })

    expect(screen.getByRole('textbox', { name: 'Enter sync key' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'New Key' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Apply >' })).toBeDisabled()

    cleanup()
    renderModal({ loading: false, onApplyKey })
    fireEvent.click(screen.getByRole('button', { name: 'Copy Key' }))
    expect(await screen.findByText('Could not copy to clipboard')).toBeInTheDocument()
    fireEvent.change(screen.getByRole('textbox', { name: 'Enter sync key' }), {
      target: { value: 'invalid' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Apply >' }))
    expect(await screen.findByText('Invalid sync key format')).toBeInTheDocument()
  })

  it('renders behind other windows when drag state is omitted', () => {
    const { container } = renderModal({ isFront: false, drag: undefined })

    expect(container.querySelector('.modal-overlay')).not.toHaveClass('modal-overlay--front')
    expect(container.querySelector('.sync-window')).not.toHaveClass('win-window--front')
    expect(container.querySelector('.win-titlebar')).not.toHaveClass('win-titlebar--dragging')
  })
})
