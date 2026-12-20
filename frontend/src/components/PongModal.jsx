import { useCallback, useEffect, useRef, useState } from 'react'
import {
  BALL_SIZE,
  BOARD_HEIGHT,
  BOARD_WIDTH,
  PADDLE_HEIGHT,
  PADDLE_MARGIN,
  PADDLE_WIDTH,
  WIN_SCORE,
  createInitialPongState,
  stepPongState,
} from '../utils/pongEngine'

function drawWin95Paddle(ctx, x, y, fill, light, dark) {
  ctx.fillStyle = '#000000'
  ctx.fillRect(x, y, PADDLE_WIDTH, PADDLE_HEIGHT)

  ctx.fillStyle = fill
  ctx.fillRect(x + 2, y + 2, PADDLE_WIDTH - 4, PADDLE_HEIGHT - 4)

  ctx.fillStyle = light
  ctx.fillRect(x + 2, y + 2, PADDLE_WIDTH - 4, 2)
  ctx.fillRect(x + 2, y + 2, 2, PADDLE_HEIGHT - 4)

  ctx.fillStyle = dark
  ctx.fillRect(x + 2, y + PADDLE_HEIGHT - 4, PADDLE_WIDTH - 4, 2)
  ctx.fillRect(x + PADDLE_WIDTH - 4, y + 2, 2, PADDLE_HEIGHT - 4)
}

function drawDocumentBall(ctx, x, y) {
  const bx = Math.round(x)
  const by = Math.round(y)

  ctx.fillStyle = '#000000'
  ctx.fillRect(bx + 2, by + 2, BALL_SIZE, BALL_SIZE)

  ctx.fillStyle = '#000000'
  ctx.fillRect(bx, by, BALL_SIZE, BALL_SIZE)

  ctx.fillStyle = '#ffffff'
  ctx.fillRect(bx + 2, by + 2, BALL_SIZE - 4, BALL_SIZE - 4)

  ctx.fillStyle = '#c0c0c0'
  ctx.fillRect(bx + BALL_SIZE - 5, by + 2, 3, 3)

  ctx.fillStyle = '#000080'
  ctx.fillRect(bx + 3, by + 6, BALL_SIZE - 6, 1)
  ctx.fillRect(bx + 3, by + 8, BALL_SIZE - 7, 1)
}

function drawBoard(ctx, state) {
  ctx.fillStyle = '#008080'
  ctx.fillRect(0, 0, BOARD_WIDTH, BOARD_HEIGHT)

  ctx.fillStyle = '#004f4f'
  ctx.fillRect(0, 0, BOARD_WIDTH, 2)
  ctx.fillRect(0, 0, 2, BOARD_HEIGHT)

  ctx.fillStyle = '#4da6a6'
  ctx.fillRect(0, BOARD_HEIGHT - 2, BOARD_WIDTH, 2)
  ctx.fillRect(BOARD_WIDTH - 2, 0, 2, BOARD_HEIGHT)

  for (let y = 10; y < BOARD_HEIGHT - 6; y += 20) {
    ctx.fillStyle = '#000000'
    ctx.fillRect(BOARD_WIDTH / 2 - 1, y + 1, 4, 10)
    ctx.fillStyle = '#c0c0c0'
    ctx.fillRect(BOARD_WIDTH / 2 - 2, y, 4, 10)
  }

  drawWin95Paddle(ctx, PADDLE_MARGIN, state.playerY, '#c0c0c0', '#ffffff', '#808080')
  drawWin95Paddle(
    ctx,
    BOARD_WIDTH - PADDLE_MARGIN - PADDLE_WIDTH,
    state.botY,
    '#fffdd0',
    '#ffffff',
    '#b8b282'
  )

  drawDocumentBall(ctx, state.ballX, state.ballY)
}

function PongModal({
  petName,
  loading,
  isFront,
  drag,
  onFocus,
  onBack,
  onClose,
  onFinishGame,
}) {
  const [phase, setPhase] = useState('ready')
  const [scores, setScores] = useState({ player: 0, bot: 0 })
  const [winner, setWinner] = useState(null)

  const canvasRef = useRef(null)
  const gameRef = useRef(createInitialPongState())
  const keysRef = useRef({ up: false, down: false })
  const pointerYRef = useRef(null)
  const finishedRef = useRef(false)
  const onFinishRef = useRef(onFinishGame)

  useEffect(() => {
    onFinishRef.current = onFinishGame
  }, [onFinishGame])

  const renderFrame = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext?.('2d')
    if (!ctx) return
    drawBoard(ctx, gameRef.current)
  }, [])

  useEffect(() => {
    renderFrame()
  }, [renderFrame])

  useEffect(() => {
    if (phase !== 'playing') return undefined

    function handleKeyDown(event) {
      if (event.code === 'ArrowUp' || event.code === 'KeyW') {
        if (event.code === 'ArrowUp') event.preventDefault()
        pointerYRef.current = null
        keysRef.current.up = true
      } else if (event.code === 'ArrowDown' || event.code === 'KeyS') {
        if (event.code === 'ArrowDown') event.preventDefault()
        pointerYRef.current = null
        keysRef.current.down = true
      }
    }

    function handleKeyUp(event) {
      if (event.code === 'ArrowUp' || event.code === 'KeyW') {
        keysRef.current.up = false
      } else if (event.code === 'ArrowDown' || event.code === 'KeyS') {
        keysRef.current.down = false
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)
    return () => {
      keysRef.current.up = false
      keysRef.current.down = false
      window.removeEventListener('keydown', handleKeyUp)
      window.removeEventListener('keyup', handleKeyUp)
    }
  }, [phase])

  useEffect(() => {
    if (phase !== 'playing') return undefined

    let frameId = 0
    let lastTime = performance.now()

    function tick(now) {
      const dt = (now - lastTime) / 1000
      lastTime = now

      const prev = gameRef.current
      const next = stepPongState(prev, dt, {
        up: keysRef.current.up,
        down: keysRef.current.down,
        pointerY: pointerYRef.current,
      })
      gameRef.current = next

      if (next.playerScore !== prev.playerScore || next.botScore !== prev.botScore) {
        setScores({ player: next.playerScore, bot: next.botScore })
      }

      renderFrame()

      if (next.winner) {
        setWinner(next.winner)
        setPhase('finished')
        if (!finishedRef.current) {
          finishedRef.current = true
          onFinishRef.current?.({
            playerScore: next.playerScore,
            botScore: next.botScore,
            won: next.winner === 'player',
          })
        }
        return
      }

      frameId = window.requestAnimationFrame(tick)
    }

    frameId = window.requestAnimationFrame(tick)
    return () => {
      window.cancelAnimationFrame(frameId)
    }
  }, [phase, renderFrame])

  function startNewMatch() {
    gameRef.current = createInitialPongState()
    pointerYRef.current = null
    keysRef.current = { up: false, down: false }
    finishedRef.current = false
    setScores({ player: 0, bot: 0 })
    setWinner(null)
    setPhase('playing')
    renderFrame()
  }

  function handlePointerUpdate(event) {
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    if (rect.height <= 0) return
    pointerYRef.current = ((event.clientY - rect.top) / rect.height) * BOARD_HEIGHT
  }

  let primaryLabel = 'Start Match'
  let primaryAction = startNewMatch
  if (phase === 'playing') {
    primaryLabel = 'Pause'
    primaryAction = () => setPhase('paused')
  } else if (phase === 'paused') {
    primaryLabel = 'Resume'
    primaryAction = () => setPhase('playing')
  } else if (phase === 'finished') {
    primaryLabel = 'Play Again'
    primaryAction = startNewMatch
  }

  return (
    <div
      className={`modal-overlay modal-overlay--desktop ${
        isFront ? 'modal-overlay--front' : ''
      }`}
    >
      <section
        className={`win-window pong-window ${isFront ? 'win-window--front' : ''}`}
        aria-label="Clippy Pong"
        style={drag.style}
        onPointerDown={onFocus}
      >
        <div
          className={`win-titlebar win-titlebar--bold win-titlebar--draggable ${
            drag.isDragging ? 'win-titlebar--dragging' : ''
          }`}
          onPointerDown={drag.handlePointerDown}
          onDoubleClick={drag.resetPosition}
        >
          <span>Clippy_Pong.exe — Beat {petName}!</span>
          <button
            type="button"
            className="win-close-btn"
            onClick={onClose}
            aria-label="Close Pong"
          >
            X
          </button>
        </div>

        <div className="pong-window__body">
          <div className="pong-scoreboard">
            <span className="pong-scoreboard__box pong-scoreboard__side--player">
              YOU {scores.player}
            </span>
            <span className="pong-scoreboard__mid">:</span>
            <span className="pong-scoreboard__box pong-scoreboard__side--bot">
              {scores.bot} {petName}
            </span>
            <span className="pong-scoreboard__goal">First to {WIN_SCORE}</span>
          </div>

          <div className="pong-arena">
            <canvas
              ref={canvasRef}
              width={BOARD_WIDTH}
              height={BOARD_HEIGHT}
              className="pong-canvas"
              onPointerDown={handlePointerUpdate}
              onPointerMove={handlePointerUpdate}
            />

            {phase === 'ready' && (
              <div className="pong-overlay">
                <div className="pong-overlay__card">
                  <p className="pong-overlay__title">Clippy Pong 95</p>
                  <p className="pong-overlay__text">
                    First to {WIN_SCORE} wins! Move with Mouse, Touch, or W/S / Arrows
                  </p>
                </div>
              </div>
            )}

            {phase === 'paused' && (
              <div className="pong-overlay">
                <div className="pong-overlay__card">
                  <p className="pong-overlay__title">Paused</p>
                  <p className="pong-overlay__text">Click Resume to continue the match.</p>
                </div>
              </div>
            )}

            {phase === 'finished' && (
              <div className="pong-overlay">
                <div className="pong-overlay__card">
                  <p className="pong-overlay__title">
                    {winner === 'player' ? 'You Win!' : `${petName} Wins!`}
                  </p>
                  <p className="pong-overlay__text">
                    Final score: {scores.player} : {scores.bot}
                    {loading
                      ? ' — Saving stats...'
                      : winner === 'player'
                        ? ' — +30% Happiness!'
                        : ' — +12% Happiness!'}
                  </p>
                </div>
              </div>
            )}
          </div>

          <div className="pong-window__actions">
            <button
              type="button"
              className="win-btn pong-window__btn"
              disabled={phase === 'finished' && loading}
              onClick={primaryAction}
            >
              {primaryLabel}
            </button>
            {onBack && (
              <button
                type="button"
                className="win-btn win-btn--secondary pong-window__btn"
                onClick={onBack}
              >
                Games
              </button>
            )}
            <button
              type="button"
              className="win-btn win-btn--secondary pong-window__btn"
              onClick={onClose}
            >
              Close
            </button>
          </div>
        </div>
      </section>
    </div>
  )
}

export default PongModal
