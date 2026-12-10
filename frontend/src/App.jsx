import { useEffect, useState } from 'react'
import './App.css'
import { createPet, getPet, getPets, performAction } from './api/pets'
import CreatePetScreen from './components/CreatePetScreen'
import Taskbar from './components/Taskbar'
import { getPetLevel, toDisplayStats } from './utils/petHelpers'

function App() {
  const [pets, setPets] = useState([])
  const [activePet, setActivePet] = useState(null)
  const [showCreateScreen, setShowCreateScreen] = useState(true)
  const [isExtractDialogOpen, setIsExtractDialogOpen] = useState(true)
  const [newPetName, setNewPetName] = useState('Clippy')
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
          setShowCreateScreen(false)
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
      const data = await createPet(newPetName)
      syncPet(data)
      setShowCreateScreen(false)
      setIsExtractDialogOpen(false)
      setMessage(`Pet "${data.name}" extracted!`)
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

  function handleCloseExtractDialog() {
    if (activePet) {
      setShowCreateScreen(false)
    } else {
      setIsExtractDialogOpen(false)
    }
  }

  const displayStats = toDisplayStats(activePet?.stats)
  const level = getPetLevel(activePet)

  let statusText = 'No pet yet!'
  if (!showCreateScreen && activePet) {
    statusText = activePet.is_alive ? `LVL ${level} • Alive` : `LVL ${level} • Dead`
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

      {showCreateScreen || !activePet ? (
        <CreatePetScreen
          isExtractDialogOpen={isExtractDialogOpen}
          newPetName={newPetName}
          loading={loading}
          onOpenDialog={() => {
            setError('')
            setIsExtractDialogOpen(true)
          }}
          onCloseDialog={handleCloseExtractDialog}
          onNameChange={setNewPetName}
          onSubmit={handleCreatePet}
        />
      ) : (
        <main className="desktop-stage" style={{ alignItems: 'center', justifyContent: 'center' }}>
          <section className="win-window" style={{ width: '100%', maxWidth: 520 }}>
            <div className="win-titlebar win-titlebar--bold">
              <span>{activePet.name}.exe</span>
            </div>

            <div style={{ padding: 20, display: 'grid', gap: 16 }}>
              {message && <p style={{ margin: 0, color: 'var(--status-good)', fontWeight: 700 }}>{message}</p>}

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2 style={{ margin: 0, fontSize: 18 }}>
                  {activePet.name} • LVL {level}
                </h2>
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
                <li>Food: {displayStats.food}%</li>
                <li>Energy: {displayStats.energy}%</li>
                <li>Happiness: {displayStats.happiness}%</li>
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
            </div>
          </section>
        </main>
      )}

      <Taskbar
        activePet={showCreateScreen ? null : activePet}
        statusText={statusText}
        pets={pets}
        onNewPetMode={() => {
          setShowCreateScreen(true)
          setIsExtractDialogOpen(true)
          setError('')
        }}
        onRefreshPet={handleRefresh}
        onSelectExistingPet={(chosen) => {
          setActivePet(chosen)
          setShowCreateScreen(false)
          setError('')
        }}
      />
    </div>
  )
}

export default App
