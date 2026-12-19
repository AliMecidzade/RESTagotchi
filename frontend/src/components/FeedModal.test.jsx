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
})
