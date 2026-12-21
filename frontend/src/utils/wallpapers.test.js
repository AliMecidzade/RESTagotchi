import { describe, expect, it } from 'vitest'
import { WALLPAPERS, getWallpaperById } from './wallpapers'

describe('getWallpaperById', () => {
  it('returns a matching wallpaper and falls back to classic teal', () => {
    expect(getWallpaperById('clouds')).toBe(WALLPAPERS[1])
    expect(getWallpaperById('unknown')).toBe(WALLPAPERS[0])
  })
})
