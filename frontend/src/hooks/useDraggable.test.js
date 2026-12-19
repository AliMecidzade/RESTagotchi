import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useDraggable } from './useDraggable'

function mockMatchMedia(matches) {
  window.matchMedia = vi.fn().mockReturnValue({ matches })
}

function makePointerEvent({
  clientX = 0,
  clientY = 0,
  pointerType = 'mouse',
  button = 0,
  insideButton = false,
} = {}) {
  return {
    clientX,
    clientY,
    pointerType,
    button,
    preventDefault: vi.fn(),
    target: {
      closest: (selector) => (selector === 'button' && insideButton ? {} : null),
    },
  }
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('useDraggable', () => {
  it('starts with undefined style and isDragging false', () => {
    mockMatchMedia(false)
    const { result } = renderHook(() => useDraggable())

    expect(result.current.style).toBeUndefined()
    expect(result.current.isDragging).toBe(false)
  })

  it('ignores pointerDown on mobile, inside a button, or non-left mouse button', () => {
    const { result } = renderHook(() => useDraggable())

    mockMatchMedia(true)
    act(() => {
      result.current.handlePointerDown(makePointerEvent())
    })
    expect(result.current.isDragging).toBe(false)

    mockMatchMedia(false)
    act(() => {
      result.current.handlePointerDown(makePointerEvent({ insideButton: true }))
    })
    expect(result.current.isDragging).toBe(false)

    act(() => {
      result.current.handlePointerDown(makePointerEvent({ button: 2 }))
    })
    expect(result.current.isDragging).toBe(false)
  })

  it('drags window with pointer events and resets position', () => {
    mockMatchMedia(false)
    const { result } = renderHook(() => useDraggable())
    const downEvent = makePointerEvent({ clientX: 100, clientY: 200 })

    act(() => {
      result.current.handlePointerDown(downEvent)
    })
    expect(downEvent.preventDefault).toHaveBeenCalledTimes(1)
    expect(result.current.isDragging).toBe(true)

    act(() => {
      const move = new Event('pointermove')
      move.clientX = 140
      move.clientY = 230
      window.dispatchEvent(move)
    })
    expect(result.current.style).toEqual({ transform: 'translate(40px, 30px)' })

    act(() => {
      window.dispatchEvent(new Event('pointerup'))
    })
    expect(result.current.isDragging).toBe(false)

    act(() => {
      result.current.resetPosition()
    })
    expect(result.current.style).toBeUndefined()
  })
})
