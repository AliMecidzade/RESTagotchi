import { useState } from 'react'

export function useDraggable() {
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const [isDragging, setIsDragging] = useState(false)

  function handlePointerDown(event) {
    if (window.matchMedia('(max-width: 860px)').matches) return
    if (event.target.closest('button')) return
    if (event.pointerType === 'mouse' && event.button !== 0) return

    event.preventDefault()
    const startX = event.clientX
    const startY = event.clientY
    const originX = offset.x
    const originY = offset.y
    setIsDragging(true)

    function handlePointerMove(moveEvent) {
      setOffset({
        x: originX + (moveEvent.clientX - startX),
        y: originY + (moveEvent.clientY - startY),
      })
    }

    function stopDragging() {
      setIsDragging(false)
      window.removeEventListener('pointermove', handlePointerMove)
      window.removeEventListener('pointerup', stopDragging)
      window.removeEventListener('pointercancel', stopDragging)
    }

    window.addEventListener('pointermove', handlePointerMove)
    window.addEventListener('pointerup', stopDragging)
    window.addEventListener('pointercancel', stopDragging)
  }

  function resetPosition() {
    setOffset({ x: 0, y: 0 })
  }

  return {
    style:
      offset.x === 0 && offset.y === 0
        ? undefined
        : { transform: `translate(${offset.x}px, ${offset.y}px)` },
    isDragging,
    handlePointerDown,
    resetPosition,
  }
}
