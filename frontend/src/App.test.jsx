import '@testing-library/jest-dom/vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'

const api = vi.hoisted(() => ({
  createPet: vi.fn(),
  deletePet: vi.fn(),
  getClientKey: vi.fn(),
  getFoods: vi.fn(),
  getPet: vi.fn(),
  getPets: vi.fn(),
  getSyncLink: vi.fn(),
  performAction: vi.fn(),
  resetClientKey: vi.fn(),
  setClientKey: vi.fn(),
}))

vi.mock('./api/pets', () => api)
vi.mock('./utils/sounds', () => ({ playWindowSound: vi.fn() }))

vi.mock('./components/CreatePetScreen', () => ({
  default: ({
    desktopIcons,
    isExtractDialogOpen,
    newPetName,
    loading,
    onOpenDialog,
    onCloseDialog,
    onOpenSync,
    onNameChange,
    onSubmit,
  }) => (
    <main>
      {desktopIcons}
      <button onClick={onOpenDialog}>Open extract</button>
      {isExtractDialogOpen && (
        <form aria-label="Extract pet" onSubmit={onSubmit}>
          <input
            aria-label="Pet name"
            value={newPetName}
            onChange={(event) => onNameChange(event.target.value)}
          />
          <button type="submit" disabled={loading}>Extract pet</button>
          <button type="button" onClick={onOpenSync}>Sync from create</button>
          <button type="button" onClick={onCloseDialog}>Close extract</button>
        </form>
      )}
    </main>
  ),
}))

vi.mock('./components/StatsWindow', () => ({
  default: ({ pet, displayStats, isSleeping, onFocus }) => (
    <section aria-label="Pet stats" onClick={onFocus}>
      <span>{pet.name}</span>
      <span>Energy ({displayStats.energy}%)</span>
      <span>{isSleeping ? 'Sleeping' : 'Awake'}</span>
    </section>
  ),
}))

vi.mock('./components/PetStage', () => ({
  default: ({
    pet,
    displayedCloud,
    isSleeping,
    isDead,
    onDropFile,
    onOpenFeed,
    onSleep,
    onWakeUp,
    onPlay,
    onPet,
  }) => (
    <section aria-label="Pet stage">
      <span>{pet.name}</span>
      <span data-testid="cloud">{displayedCloud}</span>
      <button onClick={onDropFile.bind(null, 'dropped.txt')}>Drop file</button>
      <button onClick={onOpenFeed}>Feed</button>
      <button onClick={onSleep}>Sleep</button>
      <button onClick={onWakeUp}>Wake up</button>
      <button onClick={onPlay}>Games</button>
      <button onClick={onPet}>Pet</button>
      <span>{isDead ? 'Dead' : isSleeping ? 'Sleeping' : 'Alive'}</span>
    </section>
  ),
}))

vi.mock('./components/FeedModal', () => ({
  default: ({ selectedFile, onClose, onSelectFile, onFeedNow, onFocus }) => (
    <section aria-label="Feed Box" onClick={onFocus}>
      <input
        aria-label="Select feed file"
        value={selectedFile}
        onChange={(event) => onSelectFile(event.target.value)}
      />
      <button onClick={() => onSelectFile('report_2026.pdf')}>Choose PDF</button>
      <button onClick={() => onSelectFile('unknown.exe')}>Choose unknown file</button>
      <button onClick={onFeedNow}>Feed now</button>
      <button onClick={onFeedNow}>Feed without meal</button>
      <button onClick={onClose}>Close feed</button>
    </section>
  ),
}))

vi.mock('./components/GamesModal', () => ({
  default: ({ onClose, onSelectGame, onFocus }) => (
    <section aria-label="Games menu" onClick={onFocus}>
      <button onClick={() => onSelectGame('mines')}>Select Mines</button>
      <button onClick={() => onSelectGame('pong')}>Select Pong</button>
      <button onClick={onClose}>Close games</button>
    </section>
  ),
}))

vi.mock('./components/BoardModal', () => ({
  default: ({ onFinishGame, onBack, onClose }) => (
    <section aria-label="Board game">
      <button onClick={() => onFinishGame({ won: true, summary: 'Board win' })}>Finish board</button>
      <button onClick={() => onFinishGame({ won: false, summary: 'Board loss' })}>Lose board</button>
      <button onClick={onBack}>Back to games</button>
      <button onClick={onClose}>Close board</button>
    </section>
  ),
}))

vi.mock('./components/PongModal', () => ({
  default: ({ onFinishGame, onBack, onClose }) => (
    <section aria-label="Pong game">
      <button onClick={() => onFinishGame({ won: true, playerScore: 3, botScore: 1 })}>Win Pong</button>
      <button onClick={() => onFinishGame({ won: false, playerScore: 1, botScore: 3 })}>Lose Pong</button>
      <button onClick={onBack}>Back to games</button>
      <button onClick={onClose}>Close Pong</button>
    </section>
  ),
}))

vi.mock('./components/FatalErrorModal', () => ({
  default: ({ deathText, onRestart }) => (
    <section aria-label="Fatal error">
      <p>{deathText}</p>
      <button onClick={onRestart}>Restart pet</button>
    </section>
  ),
}))

vi.mock('./components/SyncKeyModal', () => ({
  default: ({ onApplyKey, onResetKey, onClose }) => (
    <section aria-label="Sync dialog">
      <button onClick={() => onApplyKey('CLIP-NEW-KEY-1234')}>Apply sync key</button>
      <button onClick={onResetKey}>Reset sync key</button>
      <button onClick={onClose}>Close sync</button>
    </section>
  ),
}))

vi.mock('./components/WallpaperModal', () => ({
  default: ({ selectedId, onSelectWallpaper, onClose }) => (
    <section aria-label="Wallpaper dialog">
      <span>{selectedId}</span>
      <button onClick={() => onSelectWallpaper('clouds')}>Choose clouds</button>
      <button onClick={() => onSelectWallpaper('teal')}>Choose teal</button>
      <button onClick={onClose}>Close wallpaper</button>
    </section>
  ),
}))

vi.mock('./components/CosmeticsModal', () => ({
  default: ({ selectedId, onSelectCosmetic, onClose }) => (
    <section aria-label="Cosmetics dialog">
      <span>{selectedId}</span>
      <button onClick={() => onSelectCosmetic('heisenberg')}>Choose Heisenberg</button>
      <button onClick={() => onSelectCosmetic('none')}>Choose classic</button>
      <button onClick={onClose}>Close cosmetics</button>
    </section>
  ),
}))

vi.mock('./components/Taskbar', () => ({
  default: ({
    activePet,
    statusText,
    pets,
    onNewPetMode,
    onRefreshPet,
    onDeletePet,
    onOpenSync,
    onSelectExistingPet,
  }) => (
    <nav aria-label="Taskbar">
      <span>{activePet?.name || 'No active pet'}</span>
      <span>{statusText}</span>
      <button onClick={onNewPetMode}>New pet mode</button>
      <button onClick={onRefreshPet}>Refresh pet</button>
      <button onClick={onOpenSync}>Sync from taskbar</button>
      {pets.map((pet) => (
        <span key={pet.id}>
          <button onClick={() => onSelectExistingPet(pet)}>Select {pet.name}</button>
          <button onClick={() => onDeletePet(pet.id)}>Delete {pet.name}</button>
        </span>
      ))}
    </nav>
  ),
}))

function makePet(id, name = 'Clippy', overrides = {}) {
  return {
    id,
    name,
    is_alive: true,
    is_sleeping: false,
    stats: { energy: 70, saturation: 80, happiness: 90 },
    ...overrides,
  }
}

let serverPets

beforeEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  window.localStorage.clear()
  serverPets = []

  api.getClientKey.mockReset().mockReturnValue('CLIP-TEST-KEY-1234')
  api.getSyncLink.mockReset().mockReturnValue('https://example.test/#key=CLIP-TEST-KEY-1234')
  api.getPets.mockReset().mockImplementation(async () => serverPets.map((pet) => ({ ...pet })))
  api.getFoods.mockReset().mockResolvedValue([
    { kind: 'text', extensions: ['txt'] },
    { kind: 'image', extensions: ['png'] },
    { kind: 'pdf', extensions: ['pdf'] },
    { kind: 'word', extensions: ['docx'] },
    { kind: 'archive', extensions: ['zip'] },
  ])
  api.createPet.mockReset().mockImplementation(async (name) => {
    const pet = makePet(`pet-${serverPets.length + 1}`, name)
    serverPets = [...serverPets, pet]
    return pet
  })
  api.getPet.mockReset().mockImplementation(async (id) => {
    const pet = serverPets.find((item) => item.id === id)
    if (!pet) throw new Error('Pet not found')
    return { ...pet }
  })
  api.performAction.mockReset().mockImplementation(async (id, action, payload) => {
    const pet = serverPets.find((item) => item.id === id) || makePet(id)
    let updated = { ...pet, stats: { ...pet.stats } }
    if (action === 'eat') {
      updated.meal = { file: payload, saturation_restored: 44 }
    } else if (action === 'sleep') {
      updated = {
        ...updated,
        is_sleeping: true,
        sleep_started_at: new Date().toISOString(),
        sleep_ends_at: new Date(Date.now() + 60_000).toISOString(),
        sleep_remaining_seconds: 30,
        sleep_initial_energy: pet.stats.energy,
        wakeAt: Date.now() + 30_000,
      }
    } else if (action === 'wake') {
      updated = { ...updated, is_sleeping: false, sleep_remaining_seconds: 0 }
    }
    serverPets = serverPets.map((item) => item.id === id ? updated : item)
    return updated
  })
  api.deletePet.mockReset().mockImplementation(async (id) => {
    serverPets = serverPets.filter((pet) => pet.id !== id)
  })
  api.setClientKey.mockReset().mockImplementation((key) => key.toUpperCase())
  api.resetClientKey.mockReset().mockReturnValue('CLIP-RESET-KEY-1234')
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

async function renderApp(pets = []) {
  serverPets = pets.map((pet) => ({ ...pet }))
  await act(async () => {
    render(<App />)
  })
}

describe('App', () => {
  it('creates a pet and handles feeding, dropping, petting, sleep, and wake actions', async () => {
    await renderApp()
    fireEvent.change(screen.getByRole('textbox', { name: 'Pet name' }), {
      target: { value: 'Paperclip' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Extract pet' }))
    expect(await screen.findByRole('region', { name: 'Pet stats' })).toHaveTextContent('Paperclip')
    expect(api.createPet).toHaveBeenCalledWith('Paperclip')

    fireEvent.click(screen.getByRole('button', { name: 'Feed' }))
    fireEvent.click(screen.getByRole('button', { name: 'Choose PDF' }))
    fireEvent.click(screen.getByRole('button', { name: 'Feed now' }))
    expect(await screen.findByText(/Yum! Ate report_2026.pdf/)).toBeInTheDocument()
    expect(api.performAction).toHaveBeenCalledWith('pet-1', 'eat', 'report_2026.pdf')

    api.performAction.mockResolvedValueOnce(makePet('pet-1', 'Paperclip'))
    fireEvent.click(screen.getByRole('button', { name: 'Feed' }))
    fireEvent.click(screen.getByRole('button', { name: 'Feed without meal' }))
    expect(await screen.findByText('Nom nom! Tasty file.')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Pet' }))
    expect(await screen.findByText(/\+3% Happiness/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Drop file' }))
    expect(await screen.findByText(/Yum! Ate dropped.txt/)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Sleep' }))
    expect(await screen.findByText(/Time left:/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Wake up' }))
    expect(await screen.findByText('Awake')).toBeInTheDocument()
    expect(api.performAction).toHaveBeenCalledWith('pet-1', 'wake', 'dropped.txt')

    fireEvent.click(screen.getByRole('button', { name: 'New pet mode' }))
    fireEvent.click(screen.getByRole('button', { name: 'Close extract' }))
    expect(screen.getByRole('region', { name: 'Pet stage' })).toBeInTheDocument()
  })

  it('opens games, handles score summaries, and returns between games and menus', async () => {
    await renderApp([makePet('one')])
    fireEvent.click(screen.getByRole('button', { name: 'Games' }))
    fireEvent.click(screen.getByRole('button', { name: 'Select Mines' }))
    fireEvent.click(screen.getByRole('button', { name: 'Finish board' }))
    expect(await screen.findByText(/Board win/)).toBeInTheDocument()
    expect(api.performAction).toHaveBeenLastCalledWith('one', 'play', 'win')
    fireEvent.click(screen.getByRole('button', { name: 'Lose board' }))
    expect(await screen.findByText(/Good try! \(\+12% Happiness\)/)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Back to games' }))
    fireEvent.click(screen.getByRole('button', { name: 'Select Pong' }))
    fireEvent.click(screen.getByRole('button', { name: 'Win Pong' }))
    expect(await screen.findByText(/GG! You beat me 3-1 at Pong/)).toBeInTheDocument()
    expect(api.performAction).toHaveBeenLastCalledWith('one', 'play', 'win')

    fireEvent.click(screen.getByRole('button', { name: 'Back to games' }))
    fireEvent.click(screen.getByRole('button', { name: 'Select Pong' }))
    fireEvent.click(screen.getByRole('button', { name: 'Lose Pong' }))
    expect(await screen.findByText(/Clippy wins 3-1 at Pong/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Close Pong' }))
    expect(screen.queryByRole('region', { name: 'Pong game' })).not.toBeInTheDocument()
  })

  it('persists wallpaper, costume, and mute settings and resets sync state', async () => {
    await renderApp([makePet('one')])

    fireEvent.click(screen.getByRole('button', { name: 'Wallpapers' }))
    fireEvent.click(screen.getByRole('button', { name: 'Choose clouds' }))
    expect(window.localStorage.getItem('restagotchi_wallpaper')).toBe('clouds')
    fireEvent.click(screen.getByRole('button', { name: 'Close wallpaper' }))

    fireEvent.click(screen.getByRole('button', { name: 'Cosmetics' }))
    fireEvent.click(screen.getByRole('button', { name: 'Choose Heisenberg' }))
    expect(window.localStorage.getItem('restagotchi_cosmetic')).toBe('heisenberg')
    fireEvent.click(screen.getByRole('button', { name: 'Close cosmetics' }))

    fireEvent.click(screen.getByRole('button', { name: 'Sound: On' }))
    expect(window.localStorage.getItem('restagotchi_muted')).toBe('true')

    fireEvent.click(screen.getByRole('button', { name: 'Sync from taskbar' }))
    fireEvent.click(screen.getByRole('button', { name: 'Reset sync key' }))
    expect(api.resetClientKey).toHaveBeenCalledOnce()
    expect(await screen.findByRole('region', { name: 'Pet stage' })).toBeInTheDocument()
    expect(api.getPets).toHaveBeenCalledTimes(2)
  })

  it('applies a sync key and reloads pets, including the empty-workspace state', async () => {
    await renderApp([makePet('one')])
    fireEvent.click(screen.getByRole('button', { name: 'Sync from taskbar' }))
    fireEvent.click(screen.getByRole('button', { name: 'Apply sync key' }))
    expect(api.setClientKey).toHaveBeenCalledWith('CLIP-NEW-KEY-1234')
    expect(await screen.findByRole('region', { name: 'Pet stage' })).toBeInTheDocument()

    api.getPets.mockResolvedValueOnce([])
    fireEvent.click(screen.getByRole('button', { name: 'Sync from taskbar' }))
    fireEvent.click(screen.getByRole('button', { name: 'Reset sync key' }))
    expect(await screen.findByRole('form', { name: 'Extract pet' })).toBeInTheDocument()
  })

  it('refreshes a pet, switches between pets, and deletes active pets', async () => {
    const alive = makePet('alive', 'Alive')
    const dead = makePet('dead', 'Dead', { is_alive: false, cause_of_death: 'hunger' })
    await renderApp([alive, dead])
    fireEvent.click(screen.getByRole('button', { name: 'Select Alive' }))
    api.getPet.mockResolvedValueOnce(makePet('alive', 'Alive', {
      is_alive: false,
      cause_of_death: 'hunger',
    }))
    fireEvent.click(screen.getByRole('button', { name: 'Refresh pet' }))
    expect(await screen.findByRole('region', { name: 'Fatal error' })).toBeInTheDocument()
    expect(api.getPet).toHaveBeenCalledWith('alive')

    serverPets = [
      makePet('alive', 'Alive', { is_alive: false, cause_of_death: 'hunger' }),
      dead,
    ]
    fireEvent.click(screen.getByRole('button', { name: 'Refresh pet' }))
    expect(await screen.findByRole('region', { name: 'Fatal error' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Delete Alive' }))
    expect(await screen.findByRole('region', { name: 'Fatal error' })).toBeInTheDocument()
    expect(api.deletePet).toHaveBeenCalledWith('alive')
    fireEvent.click(screen.getByRole('button', { name: 'Restart pet' }))
    expect(screen.getByRole('form', { name: 'Extract pet' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Delete Dead' }))
    expect(await screen.findByRole('form', { name: 'Extract pet' })).toBeInTheDocument()
  })

  it('handles create, refresh, action, delete, and sync reload errors', async () => {
    await renderApp()
    api.createPet.mockRejectedValueOnce(new Error('Cannot create pet'))
    fireEvent.click(screen.getByRole('button', { name: 'Extract pet' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Cannot create pet')
    fireEvent.click(screen.getByRole('button', { name: 'Close error' }))
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()

    serverPets = [makePet('one')]
    fireEvent.click(screen.getByRole('button', { name: 'Open extract' }))
    fireEvent.click(screen.getByRole('button', { name: 'Extract pet' }))
    expect(await screen.findByRole('region', { name: 'Pet stage' })).toBeInTheDocument()

    api.getPet.mockRejectedValueOnce(new Error('Refresh failed'))
    fireEvent.click(screen.getByRole('button', { name: 'Refresh pet' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Refresh failed')

    api.performAction.mockRejectedValueOnce(new Error('Action failed'))
    fireEvent.click(screen.getByRole('button', { name: 'Pet' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Action failed')

    api.deletePet.mockRejectedValueOnce(new Error('Delete failed'))
    fireEvent.click(screen.getByRole('button', { name: 'Delete Clippy' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Delete failed')

    api.getPets.mockRejectedValueOnce(new Error('Sync reload failed'))
    fireEvent.click(screen.getByRole('button', { name: 'Sync from taskbar' }))
    fireEvent.click(screen.getByRole('button', { name: 'Reset sync key' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Sync reload failed')
  })

  it('moves a pet to the fatal state when an action reports death', async () => {
    await renderApp([makePet('one')])
    const deadPet = makePet('one', 'Clippy', {
      is_alive: false,
      cause_of_death: 'fatigue',
    })
    api.performAction.mockRejectedValueOnce(Object.assign(new Error('Pet died'), { pet: deadPet }))

    fireEvent.click(screen.getByRole('button', { name: 'Pet' }))
    expect(await screen.findByRole('region', { name: 'Fatal error' })).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent('Pet died')
    expect(screen.getByText(/collapsed from exhaustion/)).toBeInTheDocument()
  })

  it('moves to the fatal state when an action succeeds but returns a dead pet', async () => {
    await renderApp([makePet('one')])
    api.performAction.mockResolvedValueOnce(makePet('one', 'Clippy', {
      is_alive: false,
      cause_of_death: 'boredom',
    }))

    fireEvent.click(screen.getByRole('button', { name: 'Pet' }))
    expect(await screen.findByRole('region', { name: 'Fatal error' })).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByText(/extreme boredom/)).toBeInTheDocument()
  })

  it('blocks games for sleeping or dead pets and allows closing the initial extract dialog', async () => {
    const sleeping = makePet('sleeping', 'Sleepy', {
      is_sleeping: true,
      sleep_started_at: '2026-01-01T00:00:00Z',
      sleep_ends_at: '2026-01-01T00:01:00Z',
      sleep_initial_energy: 40,
      sleep_remaining_seconds: 30,
      wakeAt: Date.now() + 30_000,
    })
    await renderApp([sleeping])
    fireEvent.click(screen.getByRole('button', { name: 'Games' }))
    expect(screen.getByRole('alert')).toHaveTextContent('wake up a living Clippy')

    cleanup()
    await renderApp([makePet('dead', 'Dead', { is_alive: false })])
    fireEvent.click(screen.getByRole('button', { name: 'Games' }))
    expect(screen.getByRole('alert')).toHaveTextContent('wake up a living Clippy')

    cleanup()
    await renderApp()
    fireEvent.click(screen.getByRole('button', { name: 'Refresh pet' }))
    fireEvent.click(screen.getByRole('button', { name: 'Close extract' }))
    expect(screen.queryByRole('form', { name: 'Extract pet' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Open extract' }))
    expect(screen.getByRole('form', { name: 'Extract pet' })).toBeInTheDocument()
  })

  it('falls back to the create screen when bootstrap APIs fail or return invalid data', async () => {
    api.getPets.mockRejectedValueOnce(new Error('Server unavailable'))
    api.getFoods.mockResolvedValueOnce(null)
    await renderApp()

    expect(screen.getByRole('form', { name: 'Extract pet' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Refresh pet' }))
    expect(screen.getByRole('form', { name: 'Extract pet' })).toBeInTheDocument()
  })

  it('restores sleep, counts down, and wakes through the API', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-01-01T00:00:00Z'))
    const pet = makePet('one', 'Clippy', {
      is_sleeping: true,
      sleep_started_at: '2026-01-01T00:00:00Z',
      sleep_ends_at: '2026-01-01T00:01:00Z',
      sleep_remaining_seconds: 30,
      sleep_initial_energy: 40,
      wakeAt: Date.now() + 30_000,
      stats: { energy: 70, saturation: 60, happiness: 80 },
    })
    await renderApp([pet])
    expect(screen.getByTestId('cloud')).toHaveTextContent(/Time left: 0:30/)
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000)
    })
    expect(screen.getByTestId('cloud')).toHaveTextContent(/Time left: 0:29/)
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Wake up' }))
      await Promise.resolve()
    })
    expect(screen.getByText('Awake')).toBeInTheDocument()
    expect(api.performAction).toHaveBeenCalledWith('one', 'wake', 'report_2026.pdf')
  })
})
