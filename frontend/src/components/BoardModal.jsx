import '../styles/boards.css'
import { useEffect, useRef, useState } from 'react'
import GameWindow from './GameWindow'
import { MINES, newField, move } from '../utils/mines'
import { GOAL, newStack, displayBoard, fileShape, level, step } from '../utils/cacheDrop'

function useResult(done, result, finish) {
  const sent = useRef(false)
  useEffect(() => {
    if (done && !sent.current) {
      sent.current = true
      finish(result)
    }
  }, [done, result, finish])
}

function Minesweeper({ onFinishGame }) {
  const [field, setField] = useState(newField)
  const [flagMode, setFlagMode] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const { cells, flags, open, phase } = field
  const won = phase === 'won'
  const done = won || phase === 'lost'
  useResult(done, { won, summary: `Minesweeper in ${seconds}s` }, onFinishGame)

  useEffect(() => {
    if (phase !== 'playing') return
    const start = Date.now()
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - start) / 1000)), 1000)
    return () => clearInterval(timer)
  }, [phase])

  return (
    <>
      <div className="pong-scoreboard mine-status" role="status">
        {done ? (won ? 'You Win!' : 'Game Over') : `⚑ ${MINES - flags.size} left`} · {seconds}s
        <button className="win-btn" aria-pressed={flagMode} disabled={done}
          onClick={() => setFlagMode(!flagMode)}>Flag mode</button>
      </div>
      <div className="mine-grid">
        {cells.map((value, i) => {
          const revealed = open.has(i)
          const symbol = done && value === -1 ? '✹' : flags.has(i) ? '⚑' : revealed ? value || '' : ''
          return (
            <button key={i} className={revealed ? 'revealed' : ''} data-count={revealed ? value : undefined}
              aria-label={`Cell ${i + 1} ${symbol || (revealed ? 'empty' : 'covered')}`}
              disabled={done || revealed}
              onClick={() => setField(move(field, i, flagMode))}
              onContextMenu={event => {
                event.preventDefault()
                setField(move(field, i, true))
              }}>{symbol}</button>
          )
        })}
      </div>
      <div className="games-window__tip">Open every safe tile. Right-click or use Flag mode to mark mines.</div>
    </>
  )
}

const controls = { ArrowLeft: '←', z: '↺', ArrowUp: '↻', ArrowRight: '→', ArrowDown: '↓', ' ': 'Drop', c: 'Hold' }

function Preview({ label, id }) {
  const shape = id == null ? [] : fileShape(id)
  return (
    <div className="cache-preview">
      {label}
      {shape.map((row, i) => <div key={i}>
        {row.map((cell, j) => <span key={j} data-file={cell} />)}
      </div>)}
    </div>
  )
}

function CacheDrop({ isFront, onFinishGame }) {
  const [game, setGame] = useState(newStack)
  const { lines, score, over } = game
  const speed = level(lines)
  const won = lines >= GOAL
  useResult(over, { won, summary: `Cache Drop · ${score} pts` }, onFinishGame)

  useEffect(() => {
    if (over || !isFront) return
    function onKey(event) {
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key
      if (!Object.hasOwn(controls, key) || event.altKey || event.ctrlKey || event.metaKey) return
      event.preventDefault()
      if (event.repeat && [' ', 'c'].includes(key)) return
      setGame(current => step(current, key))
    }
    window.addEventListener('keydown', onKey)
    const timer = setInterval(() => setGame(current => step(current, 'tick')),
      Math.max(120, 800 - speed * 80))
    return () => {
      clearInterval(timer)
      window.removeEventListener('keydown', onKey)
    }
  }, [over, isFront, speed])

  return (
    <>
      <div className="pong-scoreboard" role="status">
        {over && (won ? 'Game Over · Goal met! ' : 'Game Over ')}
        {score} pts · Rows {lines}/{GOAL} · Lv {speed}
      </div>
      <div className="cache-stage">
        <Preview label="Hold" id={game.held} />
        <div className="cache-grid">
          {displayBoard(game, true).flat().map((cell, i) => <span key={i} data-file={cell} />)}
        </div>
        <Preview label="Next" id={game.queue[0]} />
      </div>
      <div className="cache-controls">
        {Object.entries(controls).map(([key, icon]) =>
          <button className="win-btn" key={key} disabled={over || (key === 'c' && game.usedHold)}
            aria-label={key === ' ' ? 'Drop' : key === 'c' ? 'Hold' : key}
            onClick={() => setGame(current => step(current, key))}>{icon}</button>)}
      </div>
      <div className="games-window__tip">↑ / Z rotate · Space drops · C holds · Clear {GOAL} rows to win at Game Over.</div>
    </>
  )
}

export default function BoardModal({ gameId, petName, loading, ...props }) {
  const [round, setRound] = useState(0)
  const mines = gameId === 'mines'
  const label = mines ? 'Minesweeper' : 'Cache Drop'
  const Board = mines ? Minesweeper : CacheDrop
  return (
    <GameWindow {...props} label={label} closeLabel={`Close ${label}`}
      title={`${label}.exe — ${petName}`}
      actions={<button className="win-btn pong-window__btn" disabled={loading}
        onClick={() => setRound(round + 1)}>Restart</button>}>
      <Board key={round} {...props} />
    </GameWindow>
  )
}
