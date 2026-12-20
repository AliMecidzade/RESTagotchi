import { afterEach, describe, expect, it, vi } from 'vitest'
import { createPet, deletePet, getFoods, getPet, getPets, performAction } from './pets'

function mockFetch({ ok = true, status = 200, text = '{}' }) {
  globalThis.fetch = vi.fn().mockResolvedValue({
    ok,
    status,
    text: async () => text,
  })
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('pets API client', () => {
  it('loads pets and foods', async () => {
    mockFetch({ text: JSON.stringify([{ id: '1', name: 'Clippy' }]) })
    await expect(getPets()).resolves.toEqual([{ id: '1', name: 'Clippy' }])
    expect(globalThis.fetch).toHaveBeenCalledWith('/api/pets', undefined)

    mockFetch({ text: JSON.stringify([{ kind: 'pdf' }]) })
    await expect(getFoods()).resolves.toEqual([{ kind: 'pdf' }])
    expect(globalThis.fetch).toHaveBeenCalledWith('/api/foods', undefined)
  })

  it('creates and fetches a pet', async () => {
    mockFetch({ text: JSON.stringify({ id: 'abc', name: 'Clippy' }) })
    await expect(createPet('Clippy')).resolves.toEqual({ id: 'abc', name: 'Clippy' })
    expect(globalThis.fetch).toHaveBeenCalledWith('/api/pets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Clippy' }),
    })

    mockFetch({ text: JSON.stringify({ id: 'abc' }) })
    await expect(getPet('abc')).resolves.toEqual({ id: 'abc' })
    expect(globalThis.fetch).toHaveBeenCalledWith('/api/pets/abc', undefined)
  })

  it('deletes a pet', async () => {
    mockFetch({ status: 204, text: '' })
    await expect(deletePet('abc')).resolves.toEqual({})
    expect(globalThis.fetch).toHaveBeenCalledWith('/api/pets/abc', {
      method: 'DELETE',
    })
  })

  it('performs eat and non-eat actions', async () => {
    mockFetch({ text: JSON.stringify({ id: 'abc', meal: { file: 'notes.txt' } }) })
    await performAction('abc', 'eat', 'notes.txt')
    expect(globalThis.fetch).toHaveBeenCalledWith('/api/pets/abc/actions/eat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ file: 'notes.txt' }),
    })

    mockFetch({ text: JSON.stringify({ id: 'abc' }) })
    await performAction('abc', 'play')
    expect(globalThis.fetch).toHaveBeenCalledWith('/api/pets/abc/actions/play', {
      method: 'POST',
    })

    mockFetch({ text: JSON.stringify({ id: 'abc' }) })
    await performAction('abc', 'play', 'win')
    expect(globalThis.fetch).toHaveBeenCalledWith('/api/pets/abc/actions/play', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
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
