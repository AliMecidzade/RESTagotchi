import { describe, expect, it } from 'vitest'
import { COSMETICS, getCosmeticById } from './cosmetics'

describe('getCosmeticById', () => {
  it('returns a matching cosmetic and falls back to the classic costume', () => {
    expect(getCosmeticById('heisenberg')).toBe(COSMETICS[1])
    expect(getCosmeticById('unknown')).toBe(COSMETICS[0])
  })
})
