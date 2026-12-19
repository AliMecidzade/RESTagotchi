import { describe, expect, it, vi } from 'vitest'
import {
  clampPercent,
  extractExtension,
  findFoodByFilename,
  formatFoodEffect,
  getBarColor,
  getContextualTip,
  getPetLevel,
  toDisplayStats,
} from './petHelpers'

describe('clampPercent', () => {
  it('clamps values to 0..100 rounded to one decimal', () => {
    expect(clampPercent(-12)).toBe(0)
    expect(clampPercent(150)).toBe(100)
    expect(clampPercent(42.36)).toBe(42.4)
  })

  it('returns 0 for non-finite inputs', () => {
    expect(clampPercent('abc')).toBe(0)
    expect(clampPercent(Number.NaN)).toBe(0)
    expect(clampPercent(Number.POSITIVE_INFINITY)).toBe(0)
  })
})

describe('toDisplayStats', () => {
  it('returns zeros when stats are missing', () => {
    expect(toDisplayStats(null)).toEqual({ food: 0, energy: 0, happiness: 0 })
  })

  it('uses saturation and energy directly when present', () => {
    expect(toDisplayStats({ saturation: 70, energy: 80, happiness: 90 })).toEqual({
      food: 70,
      energy: 80,
      happiness: 90,
    })
  })

  it('falls back to legacy hunger and fatigue fields', () => {
    expect(toDisplayStats({ hunger: 25, fatigue: 40, happiness: 60 })).toEqual({
      food: 75,
      energy: 60,
      happiness: 60,
    })
  })

  it('defaults missing food and energy fields to 0', () => {
    expect(toDisplayStats({ happiness: 50 })).toEqual({
      food: 0,
      energy: 0,
      happiness: 50,
    })
  })
})

describe('getBarColor', () => {
  it('returns good/warning/danger thresholds', () => {
    expect(getBarColor(60)).toBe('var(--status-good)')
    expect(getBarColor(59.9)).toBe('var(--status-warning)')
    expect(getBarColor(30)).toBe('var(--status-warning)')
    expect(getBarColor(29.9)).toBe('var(--status-danger)')
  })
})

describe('getPetLevel', () => {
  it('returns 1 when pet or created_at is missing or invalid', () => {
    expect(getPetLevel(null)).toBe(1)
    expect(getPetLevel({})).toBe(1)
    expect(getPetLevel({ created_at: 'not-a-date' })).toBe(1)
  })

  it('calculates level based on 10-minute intervals using died_at or now', () => {
    expect(
      getPetLevel({
        created_at: '2026-12-01T12:00:00Z',
        died_at: '2026-12-01T12:25:00Z',
      })
    ).toBe(3)

    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-01T12:12:00Z'))
    expect(getPetLevel({ created_at: '2026-12-01T12:00:00Z' })).toBe(2)
    vi.useRealTimers()
  })
})

describe('extractExtension and findFoodByFilename', () => {
  const foods = [
    { kind: 'text', extensions: ['txt'], saturation_restored: 10 },
    { kind: 'pdf', extensions: ['pdf'], saturation_restored: 44 },
  ]

  it('extracts extensions from various filename formats', () => {
    expect(extractExtension('')).toBe('')
    expect(extractExtension('   ')).toBe('')
    expect(extractExtension('.gitignore')).toBe('gitignore')
    expect(extractExtension('report.PDF')).toBe('pdf')
    expect(extractExtension('archive.tar.gz')).toBe('gz')
    expect(extractExtension('pdf')).toBe('pdf')
  })

  it('finds matching food or returns null', () => {
    expect(findFoodByFilename('notes.txt', foods)).toEqual(foods[0])
    expect(findFoodByFilename('report.PDF', foods)).toEqual(foods[1])
    expect(findFoodByFilename('', foods)).toBeNull()
    expect(findFoodByFilename('video.mp4', foods)).toBeNull()
  })
})

describe('formatFoodEffect', () => {
  it('returns empty string when food is missing', () => {
    expect(formatFoodEffect(null)).toBe('')
  })

  it('formats positive and negative stat effects', () => {
    expect(
      formatFoodEffect({
        saturation_restored: 44,
        effects: { happiness: 6, energy: -8 },
      })
    ).toBe('+44% Food, +6% Happy, -8% Energy')

    expect(
      formatFoodEffect({
        hunger_restored: 10,
        effects: { happiness: -2, energy: 3 },
      })
    ).toBe('+10% Food, -2% Happy, +3% Energy')

    expect(formatFoodEffect({})).toBe('+0% Food')
  })
})

describe('getContextualTip', () => {
  it('returns appropriate tip for each pet state', () => {
    expect(getContextualTip(null, { food: 0, energy: 0, happiness: 0 })).toContain('Extract clippy.zip')
    expect(getContextualTip({ is_alive: false }, { food: 50, energy: 50, happiness: 50 })).toContain('Restart')
    expect(getContextualTip({ is_alive: true }, { food: 10, energy: 50, happiness: 50 })).toContain('starving')
    expect(getContextualTip({ is_alive: true }, { food: 50, energy: 10, happiness: 50 })).toContain('Energy is critical')
    expect(getContextualTip({ is_alive: true }, { food: 50, energy: 50, happiness: 10 })).toContain('bored')
    expect(getContextualTip({ is_alive: true }, { food: 80, energy: 80, happiness: 80 })).toContain('Drag & drop')
  })
})
