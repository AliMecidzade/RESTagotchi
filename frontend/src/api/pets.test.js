import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  createPet,
  deletePet,
  getFoods,
  getPet,
  getPets,
  performAction,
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
