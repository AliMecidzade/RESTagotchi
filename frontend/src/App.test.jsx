import '@testing-library/jest-dom/vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import App from './App'

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

it('restores sleep, counts down, and wakes through the API', async () => {
  vi.useFakeTimers()
  const pet = {
    id: 'one', name: 'Clippy', is_alive: true, is_sleeping: true,
    sleep_started_at: '2026-01-01T00:00:00Z',
    sleep_ends_at: '2026-01-01T00:01:00Z',
    sleep_remaining_seconds: 30, sleep_initial_energy: 40,
    stats: { energy: 70, saturation: 60, happiness: 80 },
  }
  const fetchMock = vi.fn(async (url) => {
    if (url === '/api/pets') return Response.json([pet])
    if (url === '/api/foods') return Response.json([])
    return Response.json({ ...pet, is_sleeping: false, stats: { ...pet.stats, energy: 71 } })
  })
  vi.stubGlobal('fetch', fetchMock)
  await act(async () => { render(<App />) })
  expect(screen.getByText(/Time left: 0:30/)).toBeInTheDocument()
  await act(async () => { await vi.advanceTimersByTimeAsync(1000) })
  expect(screen.getByText(/Time left: 0:29/)).toBeInTheDocument()
  expect(screen.getByText('Energy (71%)')).toBeInTheDocument()
  await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Wake up' })) })
  expect(fetchMock).toHaveBeenCalledWith('/api/pets/one/actions/wake', expect.objectContaining({ method: 'POST' }))
  expect(screen.getByRole('button', { name: 'Sleep' })).toBeEnabled()
})
