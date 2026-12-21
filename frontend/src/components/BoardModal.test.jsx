import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { MINES, move, newField } from '../utils/mines'
import { HEIGHT, WIDTH, level, newStack, step } from '../utils/cacheDrop'
import * as cache from '../utils/cacheDrop'
import BoardModal from './BoardModal'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.useRealTimers()
})

it('protects the first opening, floods empty tiles and wins without opening flags', () => {
  let field = move(newField(), 40, true)
  expect(move(field, 40)).toBe(field)
  field = move(move(field, 40, true), 40)
  expect(field.cells.filter(v => v === -1)).toHaveLength(MINES)
  expect(field.cells[40]).toBe(0)
  expect(field.open.size).toBeGreaterThanOrEqual(9)
  field.cells.forEach((v, i) => {
    if (v !== -1) field = move(field, i)
  })
  expect(field.phase).toBe('won')
  expect(move(field, field.cells.indexOf(-1))).toBe(field)
})

it('deals all seven tetrominoes once per bag', () => {
  let game = newStack()
  const shapes = []
  for (let i = 0; i < 7; i++) {
    expect(game.piece.shape.flat().filter(Boolean)).toHaveLength(4)
    shapes.push(game.piece.shape.map(row => row.map(Number).map(n => Number(n > 0)).join('')).join('/'))
    game = step(game, ' ')
  }
  expect(shapes.sort()).toEqual(['1111', '110/011', '111/010', '011/110', '11/11', '100/111', '001/111'].sort())
})

it('allows one hold per piece and awards drop points only for manual input', () => {
  const first = newStack()
  const held = step(first, 'c')
  expect(held.held).toBe(first.piece.id)
  expect(step(held, 'c')).toBe(held)
  expect(step(held, 'tick').score).toBe(0)
  expect(step(held, 'ArrowDown').score).toBe(1)
  const dropped = step(held, ' ')
  expect(dropped.score).toBeGreaterThan(0)
  expect(step(dropped, 'c').piece.id).toBe(first.piece.id)
})

it('rotates, stops at the wall and scores two rows on landing', () => {
  const game = newStack()
  game.piece = { shape: [[1, 1, 1, 1]], x: 0, y: HEIGHT - 4 }
  expect(step(game, 'ArrowLeft')).toBe(game)
  for (const row of game.board.slice(-2)) row.fill(1, 1)
  const rotated = step(game, 'ArrowUp')
  expect(rotated.piece.shape).toEqual([[1], [1], [1], [1]])
  const next = step(rotated, 'ArrowDown')
  expect(next.lines).toBe(2)
  expect(next.score).toBe(300)
  expect(next.board.flat().filter(Boolean)).toHaveLength(2)
  expect(level(10)).toBeGreaterThan(level(9))
})

function mount(gameId, random = 0) {
  vi.useFakeTimers()
  vi.spyOn(Math, 'random').mockReturnValue(random)
  const finish = vi.fn()
  const props = { gameId, drag: {}, isFront: true, onFinishGame: finish }
  const view = render(<BoardModal {...props} />)
  return { ...view, props, finish }
}

it('reports a mine once and cancels the next timer on exit', () => {
  const { finish, props, rerender, unmount } = mount('mines')
  const click = n => fireEvent.click(screen.getByLabelText(new RegExp('^Cell ' + n + ' ')))
  fireEvent.contextMenu(screen.getByLabelText('Cell 81 covered'))
  click(41)
  act(() => vi.advanceTimersByTime(2000))
  expect(screen.getByRole('status').textContent).toContain('2s')
  click(1)
  rerender(<BoardModal {...props} loading />)
  expect(finish).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ won: false }))
  expect(vi.getTimerCount()).toBe(0)
  rerender(<BoardModal {...props} />)
  fireEvent.click(screen.getByText('Restart'))
  fireEvent.contextMenu(screen.getByLabelText('Cell 81 covered'))
  click(41)
  unmount()
  expect(vi.getTimerCount()).toBe(0)
})

it('stops falling at game over and releases arrow keys after restart and close', () => {
  const { finish, unmount } = mount('cache')
  const arrow = () => fireEvent.keyDown(window, { key: 'ArrowLeft', cancelable: true })
  act(() => vi.advanceTimersByTime(150000))
  expect(finish).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ won: false }))
  expect(arrow()).toBe(true)
  fireEvent.click(screen.getByText('Restart'))
  expect(arrow()).toBe(false)
  unmount()
  expect(arrow()).toBe(true)
  expect(vi.getTimerCount()).toBe(0)
})

it('awards a win only at game over after reaching the row target', () => {
  // Repeated square pieces fill two rows per pass.
  const initial = newStack()
  initial.piece = { id: 4, shape: cache.fileShape(4), x: WIDTH / 2 - 1, y: 0 }
  initial.queue = Array(15).fill(4)
  vi.spyOn(cache, 'newStack').mockReturnValue(initial)
  const { finish } = mount('cache')
  const press = key => fireEvent.keyDown(window, { key })
  act(() => {
    for (let pass = 0; pass < 3; pass++) {
      for (const offset of [-4, -2, 0, 2, 4]) {
        for (let i = 0; i < Math.abs(offset); i++) press(offset < 0 ? 'ArrowLeft' : 'ArrowRight')
        press(' ')
      }
    }
  })
  expect(screen.getByRole('status').textContent).toContain('Rows 6/5')
  expect(finish).not.toHaveBeenCalled()
  act(() => vi.advanceTimersByTime(120000))
  expect(finish).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ won: true }))
})
