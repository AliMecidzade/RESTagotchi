import { useEffect, useState } from 'react'
import { createPet, getPet, getPets, performAction } from './api/pets'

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
  const [name, setName] = useState('')
  const [fileName, setFileName] = useState('notes.docx')
  const [pet, setPet] = useState(null)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let ignore = false

    async function loadExistingPet() {
      try {
        const pets = await getPets()
        if (!ignore && Array.isArray(pets) && pets.length > 0) {
          setPet(pets[pets.length - 1])
        }
      } catch {
        // Backend might not be running yet; keep creation form ready
      }
    }

    loadExistingPet()
    return () => {
      ignore = true
    }
  }, [])

  async function handleCreatePet(event) {
    event.preventDefault()
    setLoading(true)
    setError('')
    setMessage('')

    try {
      const data = await createPet(name)
      setPet(data)
      setName('')
      setMessage(`Pet "${data.name}" created!`)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleRefresh() {
    if (!pet) return
    setLoading(true)
    setError('')

    try {
      const data = await getPet(pet.id)
      setPet(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleAction(actionName) {
    if (!pet) return
    setLoading(true)
    setError('')
    setMessage('')

    try {
      const data = await performAction(pet.id, actionName, fileName)
      setPet(data)
      if (actionName === 'eat' && data.meal) {
        const restored = data.meal.saturation_restored ?? data.meal.hunger_restored ?? 0
        setMessage(`Fed ${data.meal.file} (+${restored}% Food)`)
      } else {
        setMessage(`Action "${actionName}" completed`)
      }
    } catch (err) {
      if (err.pet) {
        setPet(err.pet)
      }
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <main style={{ maxWidth: 520, margin: '40px auto', padding: '0 16px' }}>
      <h1>RESTagotchi</h1>

      <form onSubmit={handleCreatePet} style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="New pet name"
          maxLength={30}
          disabled={loading}
          style={{ flex: 1, padding: '6px 10px' }}
        />
        <button type="submit" disabled={loading}>
          Create
        </button>
      </form>

      {error && <p style={{ color: '#cc0000' }}>{error}</p>}
      {message && <p style={{ color: '#008000' }}>{message}</p>}

      {pet ? (
        <section style={{ background: '#ffffff', padding: 16, border: '1px solid #cccccc' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 style={{ margin: 0 }}>{pet.name}</h2>
            <button type="button" onClick={handleRefresh} disabled={loading}>
              Refresh
            </button>
          </div>

          <p>Status: {pet.is_alive ? 'Alive' : `Dead (${pet.cause_of_death})`}</p>

          <ul style={{ listStyle: 'none', padding: 0, display: 'grid', gap: 6 }}>
            <li>Food: {getFoodPercent(pet.stats)}%</li>
            <li>Energy: {pet.stats.energy}%</li>
            <li>Happiness: {pet.stats.happiness}%</li>
          </ul>

          <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
            <input
              type="text"
              value={fileName}
              onChange={(e) => setFileName(e.target.value)}
              disabled={loading || !pet.is_alive}
              style={{ flex: 1, padding: '6px 10px' }}
            />
            <button type="button" onClick={() => handleAction('eat')} disabled={loading || !pet.is_alive}>
              Feed
            </button>
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" onClick={() => handleAction('play')} disabled={loading || !pet.is_alive}>
              Play
            </button>
            <button type="button" onClick={() => handleAction('sleep')} disabled={loading || !pet.is_alive}>
              Sleep
            </button>
          </div>
        </section>
      ) : (
        <p>No pets yet — enter a name and click Create.</p>
      )}
    </main>
  )
}

export default App
