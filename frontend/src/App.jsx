import { useEffect, useState } from 'react'
import './App.css'
import { createPet, getPet, getPets, performAction } from './api/pets'
import CreatePetScreen from './components/CreatePetScreen'
import PetStage from './components/PetStage'
import StatsWindow from './components/StatsWindow'
import Taskbar from './components/Taskbar'
import { PET_REPLIES, getPetLevel, toDisplayStats } from './utils/petHelpers'

function App() {
  const [pets, setPets] = useState([])
  const [activePet, setActivePet] = useState(null)
  const [showCreateScreen, setShowCreateScreen] = useState(true)
  const [isExtractDialogOpen, setIsExtractDialogOpen] = useState(true)
  const [newPetName, setNewPetName] = useState('Clippy')

  const [cloudText, setCloudText] = useState('I am the one who knocks')
  const [petBounceKey, setPetBounceKey] = useState(0)
  const [loading, setLoading] = useState(false)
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

  useEffect(() => {
    if (!activePet || !activePet.is_alive || showCreateScreen) {
      return undefined
    }

    let ignore = false
    const timerId = window.setInterval(async () => {
      try {
        const updated = await getPet(activePet.id)
        if (!ignore && updated?.id) {
          setActivePet(updated)
          setPets((prev) => prev.map((item) => (item.id === updated.id ? updated : item)))
        }
      } catch {
        // Ignore transient poll errors
      }
    }, 15000)

    return () => {
      ignore = true
      window.clearInterval(timerId)
    }
  }, [activePet, showCreateScreen])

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

    try {
      const data = await createPet(newPetName)
      syncPet(data)
      setShowCreateScreen(false)
      setIsExtractDialogOpen(false)
      setCloudText('I am the one who knocks')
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

    try {
      const data = await performAction(activePet.id, actionName, 'report_2026.pdf')
      syncPet(data)

      if (actionName === 'eat' && data.meal) {
        const restored = data.meal.saturation_restored ?? data.meal.hunger_restored ?? 0
        setCloudText(`Yum! Ate ${data.meal.file}\n(+${restored}% Food)`)
      } else if (actionName === 'play') {
        setPetBounceKey((k) => k + 1)
        setCloudText('Woohoo! That mini-game was fun!\n(+25% Happiness)')
      } else if (actionName === 'sleep') {
        setCloudText('Feeling rested!\n(+50% Energy restored)')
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

  function handlePetClippy() {
    if (!activePet?.is_alive) return
    setPetBounceKey((k) => k + 1)
    setCloudText(PET_REPLIES[petBounceKey % PET_REPLIES.length])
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
  const isDead = Boolean(activePet && !activePet.is_alive)

  let statusText = 'No pet yet!'
  if (!showCreateScreen && activePet) {
    statusText = isDead ? `LVL ${level} • Dead` : `LVL ${level} • Alive`
  }

  const displayedCloud = isDead ? 'X_X  System halted...' : cloudText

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
        <main className="desktop-stage">
          <div className="main-layout">
            <StatsWindow pet={activePet} displayStats={displayStats} level={level} />

            <PetStage
              pet={activePet}
              displayedCloud={displayedCloud}
              petBounceKey={petBounceKey}
              loading={loading}
              onFeed={() => handleAction('eat')}
              onSleep={() => handleAction('sleep')}
              onPlay={() => handleAction('play')}
              onPet={handlePetClippy}
            />
          </div>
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
          setCloudText(chosen.is_alive ? 'I am the one who knocks' : 'X_X  System halted...')
          setError('')
        }}
      />
    </div>
  )
}

export default App
