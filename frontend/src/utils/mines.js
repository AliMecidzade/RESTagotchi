export const SIZE = 9
export const MINES = 10

export function newField() {
  return { cells: Array(SIZE ** 2).fill(null), flags: new Set(), open: new Set(), phase: 'ready' }
}

function neighbors(i) {
  const result = []
  for (let y = -1; y <= 1; y++) {
    for (let x = -1; x <= 1; x++) {
      const j = i + y * SIZE + x
      if (j >= 0 && j < SIZE ** 2 && i % SIZE + x >= 0 && i % SIZE + x < SIZE && j !== i)
        result.push(j)
    }
  }
  return result
}

function generate(first) {
  const safe = new Set([first, ...neighbors(first)])
  const pool = Array.from({ length: SIZE ** 2 }, (_, i) => i).filter(i => !safe.has(i))
  const mines = new Set()
  while (mines.size < MINES) {
    mines.add(pool.splice(Math.floor(Math.random() * pool.length), 1)[0])
  }
  return Array.from({ length: SIZE ** 2 }, (_, i) =>
    mines.has(i) ? -1 : neighbors(i).filter(j => mines.has(j)).length)
}

export function move(field, index, flag) {
  const { phase, flags, open } = field
  if (phase === 'won' || phase === 'lost' || open.has(index)) return field
  if (flag) {
    const next = new Set(flags)
    if (flags.has(index)) next.delete(index)
    else if (flags.size < MINES) next.add(index)
    return { ...field, flags: next }
  }
  if (flags.has(index)) return field
  const cells = phase === 'ready' ? generate(index) : field.cells
  if (cells[index] === -1) return { ...field, phase: 'lost' }
  const revealed = new Set(open)
  const stack = [index]
  while (stack.length) {
    const i = stack.pop()
    if (revealed.has(i) || flags.has(i)) continue
    revealed.add(i)
    if (!cells[i]) stack.push(...neighbors(i))
  }
  return { cells, flags, open: revealed, phase: revealed.size === cells.length - MINES ? 'won' : 'playing' }
}
