import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  createPet,
  deletePet,
  getClientKey,
  getFoods,
  getPet,
  getPets,
  getSyncLink,
  performAction,
  resetClientKey,
  setClientKey,
} from './pets'

const TEST_KEY = 'CLIP-TEST-1234'

function mockFetch({ ok = true, status = 200, text = '{}' }) {
  globalThis.fetch = vi.fn().mockResolvedValue({
    ok,
    status,
    text: async () => text,
  })
}

beforeEach(() => {
  window.localStorage.clear()
  window.history.replaceState({}, '', '/')
  setClientKey(TEST_KEY)
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('pets API client', () => {
  it('loads pets and foods with X-Client-Id header', async () => {
    mockFetch({ text: JSON.stringify([{ id: '1', name: 'Clippy' }]) })
    await expect(getPets()).resolves.toEqual([{ id: '1', name: 'Clippy' }])
    expect(globalThis.fetch).toHaveBeenCalledWith('/api/pets', {
      headers: { 'X-Client-Id': TEST_KEY },
    })

    mockFetch({ text: JSON.stringify([{ kind: 'pdf' }]) })
    await expect(getFoods()).resolves.toEqual([{ kind: 'pdf' }])
    expect(globalThis.fetch).toHaveBeenCalledWith('/api/foods', {
      headers: { 'X-Client-Id': TEST_KEY },
    })
  })

  it('uses and removes a valid key from the URL while preserving other hash params', () => {
    window.history.replaceState({}, '', '/?view=pets#key=clip-url-1234&tab=stats')

    expect(getClientKey()).toBe('CLIP-URL-1234')
    expect(window.localStorage.getItem('restagotchi_client_key')).toBe('CLIP-URL-1234')
    expect(window.location.href).toContain('#tab=stats')
    expect(window.location.href).not.toContain('key=')
  })

  it('generates, persists, and resets a key when stored keys are invalid', () => {
    window.localStorage.setItem('restagotchi_client_key', 'invalid')
    const randomValues = vi.spyOn(globalThis.crypto, 'getRandomValues').mockImplementation((bytes) => {
      bytes.fill(0)
      return bytes
    })

    const created = getClientKey()
    expect(created).toMatch(/^CLIP-[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/)
    expect(getClientKey()).toBe(created)

    expect(resetClientKey()).toMatch(/^CLIP-[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/)
    expect(randomValues).toHaveBeenCalledTimes(2)
  })

  it('rejects invalid keys and returns the current sync link', () => {
    expect(() => setClientKey('short')).toThrow('Invalid sync key format')
    expect(() => setClientKey(null)).toThrow('Invalid sync key format')

    setClientKey('clip-valid_12')
    expect(getSyncLink()).toBe(`${window.location.origin}/#key=CLIP-VALID_12`)
  })

  it('anchors wake times for sleeping pets in list and detail responses', async () => {
    vi.spyOn(Date, 'now').mockReturnValue(1_000)
    const sleepingPet = { id: 'sleepy', is_sleeping: true, sleep_remaining_seconds: 30 }
    mockFetch({ text: JSON.stringify([sleepingPet, { id: 'awake', is_sleeping: false }]) })
    await expect(getPets()).resolves.toEqual([
      { ...sleepingPet, wakeAt: 31_000 },
      { id: 'awake', is_sleeping: false },
    ])

    mockFetch({ text: JSON.stringify(sleepingPet) })
    await expect(getPet('sleepy')).resolves.toEqual({ ...sleepingPet, wakeAt: 31_000 })
  })

  it('creates, fetches, and deletes a pet', async () => {
    mockFetch({ text: JSON.stringify({ id: 'abc', name: 'Clippy' }) })
    await expect(createPet('Clippy')).resolves.toEqual({ id: 'abc', name: 'Clippy' })
    expect(globalThis.fetch).toHaveBeenCalledWith('/api/pets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Client-Id': TEST_KEY },
      body: JSON.stringify({ name: 'Clippy' }),
    })

    mockFetch({ text: JSON.stringify({ id: 'abc' }) })
    await expect(getPet('abc')).resolves.toEqual({ id: 'abc' })
    expect(globalThis.fetch).toHaveBeenCalledWith('/api/pets/abc', {
      headers: { 'X-Client-Id': TEST_KEY },
    })

    mockFetch({ status: 204, text: '' })
    await expect(deletePet('abc')).resolves.toEqual({})
    expect(globalThis.fetch).toHaveBeenCalledWith('/api/pets/abc', {
      method: 'DELETE',
      headers: { 'X-Client-Id': TEST_KEY },
    })
  })

  it('performs eat and non-eat actions', async () => {
    mockFetch({ text: JSON.stringify({ id: 'abc', meal: { file: 'notes.txt' } }) })
    await performAction('abc', 'eat', 'notes.txt')
    expect(globalThis.fetch).toHaveBeenCalledWith('/api/pets/abc/actions/eat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Client-Id': TEST_KEY },
      body: JSON.stringify({ file: 'notes.txt' }),
    })

    mockFetch({ text: JSON.stringify({ id: 'abc' }) })
    await performAction('abc', 'play')
    expect(globalThis.fetch).toHaveBeenCalledWith('/api/pets/abc/actions/play', {
      method: 'POST',
      headers: { 'X-Client-Id': TEST_KEY },
    })

    mockFetch({ text: JSON.stringify({ id: 'abc' }) })
    await performAction('abc', 'play', 'win')
    expect(globalThis.fetch).toHaveBeenCalledWith('/api/pets/abc/actions/play', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Client-Id': TEST_KEY },
      body: JSON.stringify({ result: 'win' }),
    })
  })

  it('handles empty body and non-JSON responses', async () => {
    mockFetch({ text: '' })
    await expect(getPets()).resolves.toEqual({})

    mockFetch({ text: '<html>bad gateway</html>' })
    await expect(getPets()).resolves.toEqual({ _nonJson: true })
  })

  it('throws API error message and attaches pet payload on 409', async () => {
    const deadPet = { id: 'abc', is_alive: false }
    mockFetch({
      ok: false,
      status: 409,
      text: JSON.stringify({ error: 'Pet is dead', pet: deadPet }),
    })
    await expect(performAction('abc', 'play')).rejects.toMatchObject({
      message: 'Pet is dead',
      pet: deadPet,
    })
  })

  it('falls back to status error message and handles network failures', async () => {
    mockFetch({ ok: false, status: 500, text: '' })
    await expect(getPets()).rejects.toThrow('Failed to load pets (HTTP 500)')

    globalThis.fetch = vi.fn().mockRejectedValue(new TypeError('network down'))
    await expect(getPets()).rejects.toThrow('Cannot reach the server. Is Flask running?')
  })
})
