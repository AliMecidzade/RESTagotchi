import '@testing-library/jest-dom/vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import * as engine from '../utils/pongEngine'
import PongModal from './PongModal'

beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ fillRect: vi.fn() })
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('PongModal', () => {
  it.each(['player', 'bot'])('keeps both labels and scores through a %s win and replay', (winner) => {
    let frame
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation(callback => {
      frame = callback
      return 1
    })
    const step = engine.stepPongState
    const tick = vi.spyOn(engine, 'stepPongState')
    const finish = vi.fn()
    const { container } = render(
      <PongModal petName="Clippy" isFront drag={{}} onFinishGame={finish} />
    )
    const board = container.querySelector('.pong-scoreboard')
    function check(player, bot) {
      expect(board.querySelector('.pong-scoreboard__side--player')).toHaveTextContent(`YOU ${player}`)
      expect(board.querySelector('.pong-scoreboard__side--bot')).toHaveTextContent(`${bot} Clippy`)
    }
    function goal(side) {
      // Simulate adjacent text nodes being merged between animation frames.
      board.normalize()
      const ballX = side === 'player' ? engine.BOARD_WIDTH + 1 : -engine.BALL_SIZE - 1
      tick.mockImplementationOnce(state => step({ ...state, ballX }, 0))
      act(() => frame(performance.now()))
    }

    fireEvent.click(screen.getByRole('button', { name: 'Start Match' }))
    check(0, 0)
    goal(winner)
    check(winner === 'player' ? 1 : 0, winner === 'bot' ? 1 : 0)
    goal(winner === 'player' ? 'bot' : 'player')
    check(1, 1)
    goal('player')
    check(2, 1)
    goal('bot')
    check(2, 2)
    goal(winner)
    const playerScore = winner === 'player' ? 3 : 2
    const botScore = winner === 'bot' ? 3 : 2
    check(playerScore, botScore)
    expect(screen.getByText(/Final score/)).toHaveTextContent(`Final score: ${playerScore} : ${botScore}`)
    expect(finish).toHaveBeenCalledExactlyOnceWith({ playerScore, botScore, won: winner === 'player' })

    fireEvent.click(screen.getByRole('button', { name: 'Play Again' }))
    check(0, 0)
    goal('bot')
    check(0, 1)
    expect(finish).toHaveBeenCalledTimes(1)
  })

  it('renders ready state with titlebar, scoreboard, and Start Match button', () => {
    render(
      <PongModal
        petName="Clippy"
        loading={false}
        isFront
        drag={{ style: undefined, isDragging: false, handlePointerDown: vi.fn(), resetPosition: vi.fn() }}
        onFocus={vi.fn()}
        onClose={vi.fn()}
        onFinishGame={vi.fn()}
      />
    )

    expect(screen.getByText('Clippy_Pong.exe — Beat Clippy!')).toBeInTheDocument()
    expect(screen.getByText('YOU 0')).toBeInTheDocument()
    expect(screen.getByText('0 Clippy')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Start Match' })).toBeInTheDocument()
  })

  it('starts and pauses the match', () => {
    render(
      <PongModal
        petName="Clippy"
        loading={false}
        isFront
        drag={{ style: undefined, isDragging: false, handlePointerDown: vi.fn(), resetPosition: vi.fn() }}
        onFocus={vi.fn()}
        onClose={vi.fn()}
        onFinishGame={vi.fn()}
      />
    )

    fireEvent.click(screen.getByRole('button', { name: 'Start Match' }))
    expect(screen.getByRole('button', { name: 'Pause' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Pause' }))
    expect(screen.getByRole('button', { name: 'Resume' })).toBeInTheDocument()
  })

  it('invokes onBack when clicking Games button', () => {
    const onBack = vi.fn()
    render(
      <PongModal
        petName="Clippy"
        loading={false}
        isFront
        drag={{ style: undefined, isDragging: false, handlePointerDown: vi.fn(), resetPosition: vi.fn() }}
        onFocus={vi.fn()}
        onBack={onBack}
        onClose={vi.fn()}
        onFinishGame={vi.fn()}
      />
    )

    fireEvent.click(screen.getByRole('button', { name: 'Games' }))
    expect(onBack).toHaveBeenCalledTimes(1)
  })

  it('invokes onClose from both header X and Close button', () => {
    const onClose = vi.fn()
    render(
      <PongModal
        petName="Clippy"
        loading={false}
        isFront
        drag={{ style: undefined, isDragging: false, handlePointerDown: vi.fn(), resetPosition: vi.fn() }}
        onFocus={vi.fn()}
        onClose={onClose}
        onFinishGame={vi.fn()}
      />
    )

    fireEvent.click(screen.getByRole('button', { name: 'Close Pong' }))
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(onClose).toHaveBeenCalledTimes(2)
  })

  it('updates player controls with pointer and keyboard input', () => {
    const callbacks = []
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      callbacks.push(callback)
      return callbacks.length
    })
    const step = vi.spyOn(engine, 'stepPongState')
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValueOnce(null)
    const { container } = render(
      <PongModal
        petName="Clippy"
        loading={false}
        isFront={false}
        drag={{
          style: undefined,
          isDragging: true,
          handlePointerDown: vi.fn(),
          resetPosition: vi.fn(),
        }}
        onFocus={vi.fn()}
        onClose={vi.fn()}
        onFinishGame={vi.fn()}
      />
    )
    expect(container.querySelector('.pong-window')).not.toHaveClass('win-window--front')
    expect(container.querySelector('.win-titlebar')).toHaveClass('win-titlebar--dragging')
    const canvas = container.querySelector('canvas')
    vi.spyOn(canvas, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      top: 10,
      width: 200,
      height: 100,
      right: 200,
      bottom: 110,
      x: 0,
      y: 10,
      toJSON: () => ({}),
    })

    fireEvent.click(screen.getByRole('button', { name: 'Start Match' }))
    fireEvent.pointerMove(canvas, { clientY: 60 })
    fireEvent.keyDown(window, { code: 'ArrowUp' })
    fireEvent.keyDown(window, { code: 'KeyW' })
    fireEvent.keyDown(window, { code: 'ArrowDown' })
    fireEvent.keyDown(window, { code: 'KeyS' })
    act(() => callbacks.shift()(performance.now() + 16))
    expect(step).toHaveBeenLastCalledWith(
      expect.any(Object),
      expect.any(Number),
      { up: true, down: true, pointerY: null }
    )

    fireEvent.keyUp(window, { code: 'ArrowUp' })
    fireEvent.keyUp(window, { code: 'KeyW' })
    fireEvent.keyUp(window, { code: 'ArrowDown' })
    fireEvent.keyUp(window, { code: 'KeyS' })
    fireEvent.keyDown(window, { code: 'Escape' })
    fireEvent.keyUp(window, { code: 'Escape' })
    fireEvent.pointerMove(canvas, { clientY: 60 })
    act(() => callbacks.shift()(performance.now() + 32))
    expect(step).toHaveBeenLastCalledWith(
      expect.any(Object),
      expect.any(Number),
      { up: false, down: false, pointerY: 150 }
    )

    vi.spyOn(canvas, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      top: 10,
      width: 200,
      height: 0,
      right: 200,
      bottom: 10,
      x: 0,
      y: 10,
      toJSON: () => ({}),
    })
    fireEvent.pointerDown(canvas, { clientY: 80 })
    act(() => callbacks.shift()(performance.now() + 48))
    expect(step).toHaveBeenLastCalledWith(
      expect.any(Object),
      expect.any(Number),
      { up: false, down: false, pointerY: 150 }
    )
  })
})
