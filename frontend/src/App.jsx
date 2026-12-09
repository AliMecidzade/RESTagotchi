import { useEffect, useState } from 'react'
import './App.css'
import { createPet, getPet, getPets, performAction } from './api/pets'
import Taskbar from './components/Taskbar'

function getFoodPercent(stats) {
  if (!stats) return 0
  if (stats.saturation !== undefined && stats.saturation !== null) {
    return stats.saturation
  }
  if (stats.hunger !== undefined && stats.hunger !== null) {
    return Math.round((100 - stats.hunger) * 10) / 10
  }
  return 0
}

function App() {
  const [pets, setPets] = useState([])
  const [activePet, setActivePet] = useState(null)
  const [name, setName] = useState('')
  const [fileName, setFileName] = useState('notes.docx')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let ignore = false

    async function loadExistingPets() {
      try {
        const list = await getPets()
        if (!ignore && Array.isArray(list) && list.length > 0) {
          setPets(list)
          setActivePet(list[list.length - 1])
        }
      } catch {
        // Ignore if backend is offline
      }
    }

    loadExistingPets()
    return () => {
      ignore = true
    }
  }, [])

  function syncPet(updated) {
    setActivePet(updated)
    setPets((prev) => {
      const exists = prev.some((item) => item.id === updated.id)
      return exists ? prev.map((item) => (item.id === updated.id ? updated : item)) : [...prev, updated]
    })
  }

  async function handleCreatePet(event) {
    event.preventDefault()
    setLoading(true)
    setError('')
    setMessage('')

    try {
      const data = await createPet(name)
      syncPet(data)
      setName('')
      setMessage(`Pet "${data.name}" created!`)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleRefresh() {
    if (!activePet) return
    setLoading(true)
    setError('')

    try {
      const data = await getPet(activePet.id)
      syncPet(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleAction(actionName) {
    if (!activePet) return
    setLoading(true)
    setError('')
    setMessage('')

    try {
      const data = await performAction(activePet.id, actionName, fileName)
      syncPet(data)
      if (actionName === 'eat' && data.meal) {
        const restored = data.meal.saturation_restored ?? data.meal.hunger_restored ?? 0
        setMessage(`Fed ${data.meal.file} (+${restored}% Food)`)
      } else {
        setMessage(`Action "${actionName}" completed`)
      }
    } catch (err) {
      if (err.pet) {
        syncPet(err.pet)
      }
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  let statusText = 'No pet yet!'
  if (activePet) {
    statusText = activePet.is_alive ? 'LVL 1 • Alive' : 'LVL 1 • Dead'
  }

  return (
    <div className="desktop">
      {error && (
        <div className="inline-error-banner" role="alert">
          <span>Error: {error}</span>
          <button
            type="button"
            className="win-close-btn"
            onClick={() => setError('')}
            aria-label="Close error"
          >
            X
          </button>
        </div>
      )}

      <main className="desktop-stage" style={{ alignItems: 'center', justifyContent: 'center' }}>
        <section className="win-window" style={{ width: '100%', maxWidth: 520 }}>
          <div className="win-titlebar win-titlebar--bold">
            <span>{activePet ? `${activePet.name}.exe` : 'RESTagotchi.exe'}</span>
          </div>

          <div style={{ padding: 20, display: 'grid', gap: 16 }}>
            <form onSubmit={handleCreatePet} style={{ display: 'flex', gap: 10 }}>
              <input
                type="text"
                className="win-input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="New pet name"
                maxLength={30}
                disabled={loading}
                style={{ flex: 1 }}
              />
              <button type="submit" className="win-btn" disabled={loading} style={{ padding: '6px 14px' }}>
                Create
              </button>
            </form>

            {message && <p style={{ margin: 0, color: 'var(--status-good)', fontWeight: 700 }}>{message}</p>}

            {activePet ? (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h2 style={{ margin: 0, fontSize: 18 }}>{activePet.name}</h2>
                  <button
                    type="button"
                    className="win-btn"
                    onClick={handleRefresh}
                    disabled={loading}
                    style={{ padding: '4px 12px' }}
                  >
                    Refresh
                  </button>
                </div>

                <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'grid', gap: 6 }}>
                  <li>Food: {getFoodPercent(activePet.stats)}%</li>
                  <li>Energy: {activePet.stats.energy}%</li>
                  <li>Happiness: {activePet.stats.happiness}%</li>
                </ul>

                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    type="text"
                    className="win-input"
                    value={fileName}
                    onChange={(e) => setFileName(e.target.value)}
                    disabled={loading || !activePet.is_alive}
                    style={{ flex: 1 }}
                  />
                  <button
                    type="button"
                    className="win-btn"
                    onClick={() => handleAction('eat')}
                    disabled={loading || !activePet.is_alive}
                    style={{ padding: '6px 14px' }}
                  >
                    Feed
                  </button>
                </div>

                <div style={{ display: 'flex', gap: 10 }}>
                  <button
                    type="button"
                    className="win-btn"
                    onClick={() => handleAction('play')}
                    disabled={loading || !activePet.is_alive}
                    style={{ flex: 1, height: 38 }}
                  >
                    Play
                  </button>
                  <button
                    type="button"
                    className="win-btn"
                    onClick={() => handleAction('sleep')}
                    disabled={loading || !activePet.is_alive}
                    style={{ flex: 1, height: 38 }}
                  >
                    Sleep
                  </button>
                </div>
              </>
            ) : (
              <p style={{ margin: 0 }}>No pets yet — enter a name and click Create.</p>
            )}
          </div>
        </section>
      </main>

      <Taskbar
        activePet={activePet}
        statusText={statusText}
        pets={pets}
        onNewPetMode={() => setActivePet(null)}
        onRefreshPet={handleRefresh}
        onSelectExistingPet={(chosen) => setActivePet(chosen)}
      />
    </div>
  )
}

export default App
