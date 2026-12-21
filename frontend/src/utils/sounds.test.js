import { afterEach, describe, expect, it, vi } from 'vitest'
import { playWindowSound } from './sounds'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('playWindowSound', () => {
  it('plays open and close sounds at the configured volume', () => {
    const play = vi.fn().mockResolvedValue(undefined)
    const AudioMock = vi.fn(function Audio() {
      this.play = play
    })
    vi.stubGlobal('Audio', AudioMock)

    playWindowSound('open', false)
    playWindowSound('close', false)

    expect(AudioMock).toHaveBeenCalledTimes(2)
    expect(play).toHaveBeenCalledTimes(2)
    expect(AudioMock.mock.instances[0].volume).toBe(0.65)
    expect(AudioMock.mock.instances[1].volume).toBe(0.65)
  })

  it('skips muted or unknown sounds', () => {
    const AudioMock = vi.fn()
    vi.stubGlobal('Audio', AudioMock)

    playWindowSound('open', true)
    playWindowSound('unknown', false)

    expect(AudioMock).not.toHaveBeenCalled()
  })

  it('handles synchronous playback errors and rejected play promises', async () => {
    const AudioMock = vi
      .fn()
      .mockImplementationOnce(() => {
        throw new Error('Audio unavailable')
      })
      .mockImplementationOnce(function Audio() {
        this.play = () => Promise.reject(new Error('Playback blocked'))
      })
    vi.stubGlobal('Audio', AudioMock)

    expect(() => playWindowSound('open', false)).not.toThrow()
    expect(() => playWindowSound('close', false)).not.toThrow()
    await Promise.resolve()
  })
})
