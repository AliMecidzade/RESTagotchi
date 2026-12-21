export const BOARD_WIDTH = 480
export const BOARD_HEIGHT = 300
export const PADDLE_WIDTH = 10
export const PADDLE_HEIGHT = 64
export const PADDLE_MARGIN = 16
export const BALL_SIZE = 12
export const WIN_SCORE = 3
export const PLAYER_SPEED = 350
export const BOT_SPEED = 155
export const BASE_BALL_SPEED = 240
export const MAX_BALL_SPEED = 440

const MAX_DT = 0.05
const SPEED_MULTIPLIER = 1.06
const MAX_BOUNCE_VY = 290
const BOT_DEADZONE = 10
const BOT_REACT_X = BOARD_WIDTH * 0.42
const BOT_IDLE_SPEED_FACTOR = 0.45

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value))
}

export function resetBall(state, serveTowardPlayer = false) {
  const direction = serveTowardPlayer ? -1 : 1
  return {
    ...state,
    ballX: (BOARD_WIDTH - BALL_SIZE) / 2,
    ballY: (BOARD_HEIGHT - BALL_SIZE) / 2,
    ballVx: BASE_BALL_SPEED * direction,
    ballVy: serveTowardPlayer ? -90 : 90,
  }
}

export function createInitialPongState() {
  const centeredY = (BOARD_HEIGHT - PADDLE_HEIGHT) / 2
  return resetBall(
    {
      playerY: centeredY,
      botY: centeredY,
      ballX: 0,
      ballY: 0,
      ballVx: 0,
      ballVy: 0,
      playerScore: 0,
      botScore: 0,
      winner: null,
    },
    false
  )
}

function movePlayer(playerY, dt, input = {}) {
  const maxY = BOARD_HEIGHT - PADDLE_HEIGHT
  if (typeof input.pointerY === 'number' && Number.isFinite(input.pointerY)) {
    return clamp(input.pointerY - PADDLE_HEIGHT / 2, 0, maxY)
  }
  let direction = 0
  if (input.up) direction -= 1
  if (input.down) direction += 1
  return clamp(playerY + direction * PLAYER_SPEED * dt, 0, maxY)
}

function moveBot(botY, ballX, ballY, ballVx, dt) {
  const maxY = BOARD_HEIGHT - PADDLE_HEIGHT
  const botCenter = botY + PADDLE_HEIGHT / 2
  const shouldChase = ballVx > 0 && ballX > BOT_REACT_X
  const target = shouldChase ? ballY + BALL_SIZE / 2 : BOARD_HEIGHT / 2
  const delta = target - botCenter
  if (Math.abs(delta) <= BOT_DEADZONE) {
    return botY
  }
  const speed = shouldChase ? BOT_SPEED : BOT_SPEED * BOT_IDLE_SPEED_FACTOR
  const maxStep = speed * dt
  if (Math.abs(delta) <= maxStep) {
    return clamp(target - PADDLE_HEIGHT / 2, 0, maxY)
  }
  return clamp(botY + Math.sign(delta) * maxStep, 0, maxY)
}

export function stepPongState(state, rawDt, input = {}) {
  if (state.winner) {
    return state
  }

  const dt = clamp(Number(rawDt) || 0, 0, MAX_DT)
  const playerY = movePlayer(state.playerY, dt, input)
  const botY = moveBot(state.botY, state.ballX, state.ballY, state.ballVx, dt)

  let ballX = state.ballX + state.ballVx * dt
  let ballY = state.ballY + state.ballVy * dt
  let ballVx = state.ballVx
  let ballVy = state.ballVy

  if (ballY <= 0) {
    ballY = 0
    ballVy = Math.abs(ballVy)
  } else if (ballY + BALL_SIZE >= BOARD_HEIGHT) {
    ballY = BOARD_HEIGHT - BALL_SIZE
    ballVy = -Math.abs(ballVy)
  }

  const playerRight = PADDLE_MARGIN + PADDLE_WIDTH
  const hitsPlayer =
    ballVx < 0 &&
    ballX <= playerRight &&
    ballX + BALL_SIZE >= PADDLE_MARGIN &&
    ballY + BALL_SIZE >= playerY &&
    ballY <= playerY + PADDLE_HEIGHT

  if (hitsPlayer) {
    const offset = (ballY + BALL_SIZE / 2 - (playerY + PADDLE_HEIGHT / 2)) / (PADDLE_HEIGHT / 2)
    ballX = playerRight
    ballVx = Math.min(MAX_BALL_SPEED, Math.abs(ballVx) * SPEED_MULTIPLIER)
    ballVy = clamp(offset * MAX_BOUNCE_VY, -MAX_BOUNCE_VY, MAX_BOUNCE_VY)
  }

  const botLeft = BOARD_WIDTH - PADDLE_MARGIN - PADDLE_WIDTH
  const hitsBot =
    ballVx > 0 &&
    ballX + BALL_SIZE >= botLeft &&
    ballX <= botLeft + PADDLE_WIDTH &&
    ballY + BALL_SIZE >= botY &&
    ballY <= botY + PADDLE_HEIGHT

  if (hitsBot) {
    const offset = (ballY + BALL_SIZE / 2 - (botY + PADDLE_HEIGHT / 2)) / (PADDLE_HEIGHT / 2)
    ballX = botLeft - BALL_SIZE
    ballVx = -Math.min(MAX_BALL_SPEED, Math.abs(ballVx) * SPEED_MULTIPLIER)
    ballVy = clamp(offset * MAX_BOUNCE_VY, -MAX_BOUNCE_VY, MAX_BOUNCE_VY)
  }

  let next = {
    ...state,
    playerY,
    botY,
    ballX,
    ballY,
    ballVx,
    ballVy,
  }

  if (ballX + BALL_SIZE < 0) {
    next.botScore += 1
    if (next.botScore >= WIN_SCORE) {
      next.winner = 'bot'
      return next
    }
    return resetBall(next, false)
  }

  if (ballX > BOARD_WIDTH) {
    next.playerScore += 1
    if (next.playerScore >= WIN_SCORE) {
      next.winner = 'player'
      return next
    }
    return resetBall(next, true)
  }

  return next
}
