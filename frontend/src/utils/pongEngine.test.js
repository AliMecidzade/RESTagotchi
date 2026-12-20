import { describe, expect, it } from 'vitest'
import {
  BALL_SIZE,
  BOARD_HEIGHT,
  BOARD_WIDTH,
  MAX_BALL_SPEED,
  PADDLE_HEIGHT,
  PADDLE_MARGIN,
  PADDLE_WIDTH,
  WIN_SCORE,
  createInitialPongState,
  resetBall,
  stepPongState,
} from './pongEngine'

describe('pongEngine', () => {
  it('creates centered initial state serving toward the bot', () => {
    const state = createInitialPongState()
    expect(state.playerY).toBe((BOARD_HEIGHT - PADDLE_HEIGHT) / 2)
    expect(state.botY).toBe((BOARD_HEIGHT - PADDLE_HEIGHT) / 2)
    expect(state.ballX).toBe((BOARD_WIDTH - BALL_SIZE) / 2)
    expect(state.ballY).toBe((BOARD_HEIGHT - BALL_SIZE) / 2)
    expect(state.ballVx).toBeGreaterThan(0)
    expect(state.playerScore).toBe(0)
    expect(state.botScore).toBe(0)
    expect(state.winner).toBeNull()
  })

  it('moves player paddle with keyboard and clamps within board bounds', () => {
    const initial = createInitialPongState()
    const movedUp = stepPongState(initial, 0.05, { up: true })
    expect(movedUp.playerY).toBeLessThan(initial.playerY)

    const movedDown = stepPongState(initial, 0.05, { down: true })
    expect(movedDown.playerY).toBeGreaterThan(initial.playerY)

    const clampedTop = stepPongState({ ...initial, playerY: 1 }, 0.05, { up: true })
    expect(clampedTop.playerY).toBe(0)

    const clampedBottom = stepPongState(
      { ...initial, playerY: BOARD_HEIGHT - PADDLE_HEIGHT - 1 },
      0.05,
      { down: true }
    )
    expect(clampedBottom.playerY).toBe(BOARD_HEIGHT - PADDLE_HEIGHT)
  })

  it('moves player paddle with pointerY and clamps within bounds', () => {
    const initial = createInitialPongState()
    const centered = stepPongState(initial, 0.016, { pointerY: 100 })
    expect(centered.playerY).toBe(100 - PADDLE_HEIGHT / 2)

    expect(stepPongState(initial, 0.016, { pointerY: -50 }).playerY).toBe(0)
    expect(stepPongState(initial, 0.016, { pointerY: 999 }).playerY).toBe(
      BOARD_HEIGHT - PADDLE_HEIGHT
    )
  })

  it('tracks ball with bot AI only inside reaction zone', () => {
    const chasing = {
      ...createInitialPongState(),
      botY: 10,
      ballX: BOARD_WIDTH * 0.6,
      ballY: 220,
      ballVx: 200,
    }
    const nextChase = stepPongState(chasing, 0.05)
    expect(nextChase.botY).toBeGreaterThan(chasing.botY)

    const waiting = {
      ...createInitialPongState(),
      botY: (BOARD_HEIGHT - PADDLE_HEIGHT) / 2,
      ballX: 40,
      ballY: 260,
      ballVx: 200,
    }
    expect(stepPongState(waiting, 0.05).botY).toBe(waiting.botY)
  })

  it('bounces ball off top and bottom walls', () => {
    const topState = {
      ...createInitialPongState(),
      ballY: 1,
      ballVy: -200,
    }
    expect(stepPongState(topState, 0.02).ballVy).toBeGreaterThan(0)

    const bottomState = {
      ...createInitialPongState(),
      ballY: BOARD_HEIGHT - BALL_SIZE - 1,
      ballVy: 200,
    }
    expect(stepPongState(bottomState, 0.02).ballVy).toBeLessThan(0)
  })

  it('deflects and speeds up ball on paddle collision', () => {
    const playerRight = PADDLE_MARGIN + PADDLE_WIDTH
    const state = {
      ...createInitialPongState(),
      playerY: 100,
      ballX: playerRight + 1,
      ballY: 120,
      ballVx: -240,
      ballVy: 0,
    }
    const next = stepPongState(state, 0.02)
    expect(next.ballVx).toBeGreaterThan(240)
    expect(next.ballVx).toBeLessThanOrEqual(MAX_BALL_SPEED)
    expect(next.ballX).toBe(playerRight)
  })

  it('scores, resets ball, and finishes match at WIN_SCORE', () => {
    const botScores = {
      ...createInitialPongState(),
      ballX: -BALL_SIZE - 2,
      ballVx: -200,
    }
    const afterBotPoint = stepPongState(botScores, 0.02)
    expect(afterBotPoint.botScore).toBe(1)
    expect(afterBotPoint.ballX).toBe((BOARD_WIDTH - BALL_SIZE) / 2)
    expect(afterBotPoint.winner).toBeNull()

    const playerWins = {
      ...createInitialPongState(),
      playerScore: WIN_SCORE - 1,
      ballX: BOARD_WIDTH + 2,
      ballVx: 200,
    }
    const finished = stepPongState(playerWins, 0.02)
    expect(finished.playerScore).toBe(WIN_SCORE)
    expect(finished.winner).toBe('player')
    expect(stepPongState(finished, 0.05)).toBe(finished)

    const towardPlayer = resetBall(createInitialPongState(), true)
    expect(towardPlayer.ballVx).toBeLessThan(0)
  })
})
