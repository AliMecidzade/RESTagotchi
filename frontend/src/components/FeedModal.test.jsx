import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import FeedModal from './FeedModal'

afterEach(() => {
  cleanup()
})

describe('FeedModal', () => {
  const pdfFood = {
    kind: 'pdf',
    saturation_restored: 44,
    effects: { happiness: 6, energy: -8 },
  }

  it('shows matched food effect and triggers feed and quick chip selection', () => {
    const onSelectFile = vi.fn()
    const onFeedNow = vi.fn()
    const onClose = vi.fn()

    render(
      <FeedModal
        selectedFile="report_2026.pdf"
        matchedFood={pdfFood}
        quickFoodOptions={['notes.txt', 'backup.zip']}
        loading={false}
        onClose={onClose}
        onSelectFile={onSelectFile}
        onFeedNow={onFeedNow}
        drag={{ style: undefined, isDragging: false, handlePointerDown: vi.fn() }}
      />
    )

    expect(screen.getByText(/Effect: \+44% Food, \+6% Happy, -8% Energy/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'notes.txt' }))
    expect(onSelectFile).toHaveBeenCalledWith('notes.txt')

    fireEvent.click(screen.getByRole('button', { name: 'Feed Now (+44%)' }))
    expect(onFeedNow).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByRole('button', { name: 'Close Feed Box' }))
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('handles unknown file type and empty file name', () => {
    render(
      <FeedModal
        selectedFile="   "
        matchedFood={null}
        quickFoodOptions={[]}
        loading={false}
        onClose={vi.fn()}
        onSelectFile={vi.fn()}
        onFeedNow={vi.fn()}
        drag={{ style: undefined, isDragging: false, handlePointerDown: vi.fn() }}
      />
    )

    expect(screen.getByText(/Unknown file type/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Feed Now' })).toBeDisabled()
  })

  it('handles text input change and drop event', () => {
    const onSelectFile = vi.fn()
    render(
      <FeedModal
        selectedFile="notes.txt"
        matchedFood={null}
        quickFoodOptions={[]}
        loading={false}
        onClose={vi.fn()}
        onSelectFile={onSelectFile}
        onFeedNow={vi.fn()}
        drag={{ style: undefined, isDragging: false, handlePointerDown: vi.fn() }}
      />
    )

    fireEvent.change(screen.getByLabelText('File name to feed'), {
      target: { value: 'photo.png' },
    })
    expect(onSelectFile).toHaveBeenCalledWith('photo.png')

    const dropzone = screen.getByText(/Drag a file here/).parentElement
    fireEvent.drop(dropzone, { dataTransfer: { files: [{ name: 'essay.docx' }] } })
    expect(onSelectFile).toHaveBeenCalledWith('essay.docx')
  })

  it('handles drag feedback and file picker changes, including empty selections', () => {
    const onSelectFile = vi.fn()
    const { container } = render(
      <FeedModal
        selectedFile=""
        matchedFood={null}
        quickFoodOptions={[]}
        loading={false}
        isFront
        onFocus={vi.fn()}
        onClose={vi.fn()}
        onSelectFile={onSelectFile}
        onFeedNow={vi.fn()}
        drag={{
          style: undefined,
          isDragging: true,
          handlePointerDown: vi.fn(),
          resetPosition: vi.fn(),
        }}
      />
    )
    const dropzone = container.querySelector('.feed-dropzone__inner')
    expect(container.querySelector('.modal-overlay')).toHaveClass('modal-overlay--front')
    expect(container.querySelector('.win-titlebar')).toHaveClass('win-titlebar--dragging')

    fireEvent.dragOver(dropzone)
    expect(dropzone).toHaveClass('feed-dropzone__inner--active')
    fireEvent.dragLeave(dropzone)
    expect(dropzone).not.toHaveClass('feed-dropzone__inner--active')
    fireEvent.drop(dropzone, { dataTransfer: { files: [] } })
    expect(onSelectFile).not.toHaveBeenCalled()

    const input = container.querySelector('input[type="file"]')
    fireEvent.change(input, { target: { files: [new File(['content'], 'notes.txt')] } })
    expect(onSelectFile).toHaveBeenCalledWith('notes.txt')
    expect(input.value).toBe('')
    fireEvent.change(input, { target: { files: [] } })
    expect(onSelectFile).toHaveBeenCalledTimes(1)
  })

  it('uses the legacy hunger-restored value and disables actions while loading', () => {
    const onClose = vi.fn()
    const onFocus = vi.fn()
    const onPointerDown = vi.fn()
    const onReset = vi.fn()
    const { container } = render(
      <FeedModal
        selectedFile="legacy.txt"
        matchedFood={{ kind: 'text', hunger_restored: 10 }}
        quickFoodOptions={[]}
        loading
        isFront={false}
        onFocus={onFocus}
        onClose={onClose}
        onSelectFile={vi.fn()}
        onFeedNow={vi.fn()}
        drag={{
          style: undefined,
          isDragging: false,
          handlePointerDown: onPointerDown,
          resetPosition: onReset,
        }}
      />
    )

    const modal = screen.getByRole('region', { name: 'Feed Box' })
    fireEvent.pointerDown(modal)
    fireEvent.pointerDown(container.querySelector('.win-titlebar'))
    fireEvent.doubleClick(container.querySelector('.win-titlebar'))
    expect(onFocus).toHaveBeenCalledTimes(2)
    expect(onPointerDown).toHaveBeenCalledTimes(1)
    expect(onReset).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('button', { name: 'Feed Now (+10%)' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: 'Close Feed Box' }))
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})
