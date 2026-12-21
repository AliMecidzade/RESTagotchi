export const WIDTH = 10
export const HEIGHT = 20
export const GOAL = 5

const files = [
  ['1111'], ['110', '011'], ['111', '010'], ['011', '110'],
  ['11', '11'], ['100', '111'], ['001', '111'],
]

const blank = () => Array(WIDTH).fill(0)

export function fileShape(id) {
  return files[id].map(row => [...row].map(c => c === '1' ? id + 1 : 0))
}

function spawn(state, swap) {
  const queue = [...state.queue]
  if (queue.length < 2) {
    const pool = files.map((_, id) => id)
    while (pool.length) queue.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0])
  }
  const id = swap ?? queue.shift()
  const shape = fileShape(id)
  const piece = { id, shape, x: Math.floor((WIDTH - shape[0].length) / 2), y: 0 }
  return { ...state, queue, piece, over: !fits(state.board, piece) }
}

export function newStack() {
  return spawn({ board: Array.from({ length: HEIGHT }, blank), lines: 0, score: 0,
    queue: [], held: null, usedHold: false })
}

function fits(board, { shape, x, y }) {
  return shape.every((row, dy) => row.every((cell, dx) => !cell || board[y + dy]?.[x + dx] === 0))
}

function landing(board, piece) {
  let y = piece.y
  while (fits(board, { ...piece, y: y + 1 })) y++
  return { ...piece, y }
}

export function displayBoard({ board, piece, over }, ghost = false) {
  if (over) return board
  const copy = board.map(row => [...row])
  const bottom = ghost ? landing(board, piece).y : piece.y
  if (bottom > piece.y) {
    piece.shape.forEach((row, dy) => row.forEach((cell, dx) => {
      if (cell) copy[bottom + dy][piece.x + dx] = -1
    }))
  }
  piece.shape.forEach((row, dy) => row.forEach((cell, dx) => {
    if (cell) copy[piece.y + dy][piece.x + dx] = cell
  }))
  return copy
}

export const level = lines => 1 + Math.floor(lines / 10)

export function step(state, key) {
  if (state.over) return state
  const { board, piece, lines, score } = state
  const { shape, x, y } = piece
  if (key === 'c') {
    if (state.usedHold) return state
    return spawn({ ...state, held: piece.id, usedHold: true }, state.held)
  }
  if (key === 'ArrowUp' || key === 'z') {
    const rotated = shape[0].map((_, i) => shape.map(row => row[i]))
    if (key === 'z') rotated.reverse()
    else rotated.forEach(row => row.reverse())
    for (const [dx, dy] of [[0,0], [-1,0], [1,0], [-2,0], [2,0], [-3,0], [0,-1], [0,-2], [0,-3]]) {
      const next = { ...piece, x: x + dx, y: y + dy, shape: rotated }
      if (fits(board, next)) return { ...state, piece: next }
    }
    return state
  }
  if (key === 'ArrowLeft' || key === 'ArrowRight') {
    const next = { ...piece, x: x + (key === 'ArrowLeft' ? -1 : 1) }
    return fits(board, next) ? { ...state, piece: next } : state
  }
  if (!['tick', 'ArrowDown', ' '].includes(key)) return state
  const next = { ...piece, y: y + 1 }
  if (key !== ' ' && fits(board, next)) {
    return { ...state, piece: next, score: score + Number(key === 'ArrowDown') }
  }

  const placed = landing(board, piece)
  const remaining = displayBoard({ ...state, piece: placed }).filter(row => row.includes(0))
  const cleared = HEIGHT - remaining.length
  return spawn({ ...state, usedHold: false,
    board: [...Array.from({ length: cleared }, blank), ...remaining],
    lines: lines + cleared,
    score: score + 2 * (placed.y - y) + [0, 100, 300, 500, 800][cleared] * level(lines) })
}
