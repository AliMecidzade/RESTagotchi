import { useEffect, useRef, useState } from 'react'
import BoardModal from './components/BoardModal'
import './App.css'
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
} from './api/pets'
import CosmeticsModal from './components/CosmeticsModal'
import CreatePetScreen from './components/CreatePetScreen'
import DesktopIcons from './components/DesktopIcons'
import FatalErrorModal from './components/FatalErrorModal'
import FeedModal from './components/FeedModal'
import GamesModal from './components/GamesModal'
import PetStage from './components/PetStage'
import PongModal from './components/PongModal'
import StatsWindow from './components/StatsWindow'
import SyncKeyModal from './components/SyncKeyModal'
import Taskbar from './components/Taskbar'
import WallpaperModal from './components/WallpaperModal'
import { useDraggable } from './hooks/useDraggable'
import { COSMETIC_STORAGE_KEY, getCosmeticById } from './utils/cosmetics'
import {
  DEATH_MESSAGES,
  FALLBACK_QUICK_FILES,
  PET_REPLIES,
  findFoodByFilename,
  getPetLevel,
  toDisplayStats,
} from './utils/petHelpers'
import { playWindowSound } from './utils/sounds'
import { WALLPAPER_STORAGE_KEY, getWallpaperById } from './utils/wallpapers'

const MUTE_STORAGE_KEY = 'restagotchi_muted'

function App() {
  const [pets, setPets] = useState([])
  const [activePet, setActivePet] = useState(null)
  const [foods, setFoods] = useState([])
  const [showCreateScreen, setShowCreateScreen] = useState(true)
  const [isExtractDialogOpen, setIsExtractDialogOpen] = useState(true)
  const [newPetName, setNewPetName] = useState('Clippy')

  const isSleeping = Boolean(activePet?.is_sleeping)
  const wakeAt = activePet?.wakeAt
  const [sleepClock, setSleepClock] = useState(null)
  const remaining = sleepClock?.pet === activePet
    ? sleepClock.seconds
    : activePet?.sleep_remaining_seconds ?? 0
  const seconds = Math.ceil(remaining)
  const countdown = Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
  const [isFeedOpen, setIsFeedOpen] = useState(false)
  const [activeGameModal, setActiveGameModal] = useState(null)
  const ActiveGame = activeGameModal === 'pong' ? PongModal : BoardModal
  const [clientKey, setClientKeyState] = useState(() => getClientKey())
  const [isSyncOpen, setIsSyncOpen] = useState(false)
  const [isWallpaperOpen, setIsWallpaperOpen] = useState(false)
  const [isCosmeticsOpen, setIsCosmeticsOpen] = useState(false)
  const [selectedFile, setSelectedFile] = useState('report_2026.pdf')
  const [cloudText, setCloudText] = useState('I am the one who knocks')
  const [petBounceKey, setPetBounceKey] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [frontWindow, setFrontWindow] = useState('feed')

  const [isMuted, setIsMuted] = useState(() => {
    try {
      return window.localStorage.getItem(MUTE_STORAGE_KEY) === 'true'
    } catch {
      return false
    }
  })

  const [wallpaperId, setWallpaperId] = useState(() => {
    try {
      return window.localStorage.getItem(WALLPAPER_STORAGE_KEY) || 'teal'
    } catch {
      return 'teal'
    }
  })

  const [cosmeticId, setCosmeticId] = useState(() => {
    try {
      return window.localStorage.getItem(COSMETIC_STORAGE_KEY) || 'none'
    } catch {
      return 'none'
    }
  })

  const isMutedRef = useRef(isMuted)
  useEffect(() => {
    isMutedRef.current = isMuted
  }, [isMuted])

  const extractDrag = useDraggable()
  const statsDrag = useDraggable()
  const feedDrag = useDraggable()
  const gameDrag = useDraggable()
  const fatalDrag = useDraggable()
  const syncDrag = useDraggable()
  const wallpaperDrag = useDraggable()
  const cosmeticsDrag = useDraggable()

  function syncPetInList(updatedPet) {
    setActivePet(updatedPet)
    setPets((prev) => {
      const exists = prev.some((item) => item.id === updatedPet.id)
      return exists
        ? prev.map((item) => (item.id === updatedPet.id ? updatedPet : item))
        : [...prev, updatedPet]
    })
  }

  function applyDeadState(deadPet) {
    const wasDead = Boolean(activePet && !activePet.is_alive)
    syncPetInList(deadPet)
    setIsFeedOpen(false)
    setActiveGameModal(null)
    setFrontWindow('fatal')
    if (!wasDead) {
      playWindowSound('open', isMutedRef.current)
    }
  }

  useEffect(() => {
    let ignore = false

    async function bootstrap() {
      const [petsResult, foodsResult] = await Promise.allSettled([getPets(), getFoods()])
      if (ignore) return

      if (foodsResult.status === 'fulfilled' && Array.isArray(foodsResult.value)) {
        setFoods(foodsResult.value)
      }

      if (
        petsResult.status === 'fulfilled' &&
        Array.isArray(petsResult.value) &&
        petsResult.value.length > 0
      ) {
        const list = petsResult.value
        setPets(list)
        setActivePet(list[list.length - 1])
        setShowCreateScreen(false)
      }
    }

    bootstrap()
    return () => {
      ignore = true
    }
  }, [])

  const activePetId = activePet?.id
  const activePetAlive = Boolean(activePet?.is_alive)

  useEffect(() => {
    if (!activePetId || !activePetAlive || showCreateScreen) {
      return undefined
    }

    let ignore = false
    async function refresh() {
      try {
        const updated = await getPet(activePetId)
        if (!ignore && updated?.id) {
          syncPetInList(updated)
          if (!updated.is_alive) {
            setIsFeedOpen(false)
            setActiveGameModal(null)
            setFrontWindow('fatal')
            playWindowSound('open', isMutedRef.current)
          }
        }
      } catch {
        // Ignore transient poll errors
      }
    }

    const timerId = window.setInterval(refresh, 15000)
    const wakeTimer = wakeAt
      ? window.setTimeout(refresh, Math.max(0, Math.ceil(wakeAt - Date.now())))
      : null

    return () => {
      ignore = true
      window.clearInterval(timerId)
      window.clearTimeout(wakeTimer)
    }
  }, [activePetId, activePetAlive, showCreateScreen, wakeAt])

  useEffect(() => {
    if (!wakeAt || showCreateScreen) return
    const timer = window.setInterval(() => {
      const seconds = Math.max(0, (wakeAt - Date.now()) / 1000)
      setSleepClock({ pet: activePet, seconds })
      if (!seconds) window.clearInterval(timer)
    }, 1000)
    return () => window.clearInterval(timer)
  }, [activePet, showCreateScreen, wakeAt])

  async function handleCreatePet(event) {
    event.preventDefault()
    setLoading(true)
    setError('')

    try {
      const data = await createPet(newPetName)
      syncPetInList(data)
      statsDrag.resetPosition()
      fatalDrag.resetPosition()
      setShowCreateScreen(false)
      setIsExtractDialogOpen(false)
      setIsFeedOpen(false)
      setActiveGameModal(null)
      setCloudText('I am the one who knocks')
      playWindowSound('close', isMuted)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleRefreshPet() {
    if (!activePet) return
    setLoading(true)
    setError('')

    try {
      const data = await getPet(activePet.id)
      if (!data.is_alive) {
        applyDeadState(data)
      } else {
        syncPetInList(data)
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleAction(actionName, payloadOverride, gameResult) {
    if (!activePet) return
    setLoading(true)
    setError('')

    try {
      const actionPayload =
        actionName === 'play'
          ? gameResult
            ? gameResult.won
              ? 'win'
              : 'lose'
            : payloadOverride
          : (payloadOverride ?? selectedFile)
      const data = await performAction(activePet.id, actionName, actionPayload)

      if (!data.is_alive) {
        applyDeadState(data)
        return
      }

      syncPetInList(data)

      if (actionName === 'eat') {
        if (isFeedOpen) {
          playWindowSound('close', isMuted)
        }
        setIsFeedOpen(false)
        if (data.meal) {
          const restored = data.meal.saturation_restored ?? data.meal.hunger_restored ?? 0
          setCloudText(`Yum! Ate ${data.meal.file}\n(+${restored}% Food)`)
        } else {
          setCloudText('Nom nom! Tasty file.')
        }
      } else if (actionName === 'play') {
        setPetBounceKey((k) => k + 1)
        if (gameResult?.summary) {
          const outcome = gameResult.won ? 'You win! (+30% Happiness)' : 'Good try! (+12% Happiness)'
          setCloudText(`${gameResult.summary}\n${outcome}`)
        } else if (gameResult) {
          setCloudText(
            gameResult.won
              ? `GG! You beat me ${gameResult.playerScore}-${gameResult.botScore} at Pong!\n(+30% Happiness)`
              : `Haha! ${data.name} wins ${gameResult.botScore}-${gameResult.playerScore} at Pong!\n(+12% Happiness)`
          )
        } else {
          setCloudText('Woohoo! That mini-game was fun!\n(+25% Happiness)')
        }
      } else if (actionName === 'pet') {
        const reply = PET_REPLIES[petBounceKey % PET_REPLIES.length]
        setPetBounceKey((k) => k + 1)
        setCloudText(`${reply}\n(+3% Happiness)`)
      } else if (actionName === 'sleep') {
        setIsFeedOpen(false)
        setActiveGameModal(null)
      }
      if (actionName === 'sleep' || actionName === 'wake') {
        setCloudText('Good morning! Ready for more files.')
      }
    } catch (err) {
      if (err.pet) {
        applyDeadState(err.pet)
      }
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  function handlePetClippy() {
    if (!activePet?.is_alive || isSleeping) return
    handleAction('pet')
  }

  async function reloadPets() {
    setLoading(true)
    setError('')
    try {
      const list = await getPets()
      setIsFeedOpen(false)
      setActiveGameModal(null)
      statsDrag.resetPosition()
      feedDrag.resetPosition()
      gameDrag.resetPosition()
      fatalDrag.resetPosition()
      if (Array.isArray(list) && list.length > 0) {
        const nextPet = list[list.length - 1]
        setPets(list)
        setActivePet(nextPet)
        setShowCreateScreen(false)
        setIsExtractDialogOpen(false)
        setCloudText(nextPet.is_alive ? 'I am the one who knocks' : 'X_X  System halted...')
        if (!nextPet.is_alive) {
          setFrontWindow('fatal')
        }
      } else {
        extractDrag.resetPosition()
        setPets([])
        setActivePet(null)
        setShowCreateScreen(true)
        setIsExtractDialogOpen(true)
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleApplySyncKey(rawKey) {
    const next = setClientKey(rawKey)
    setClientKeyState(next)
    setIsSyncOpen(false)
    playWindowSound('close', isMuted)
    await reloadPets()
  }

  async function handleResetSyncKey() {
    const next = resetClientKey()
    setClientKeyState(next)
    setIsSyncOpen(false)
    playWindowSound('close', isMuted)
    await reloadPets()
  }

  function handleOpenSyncModal() {
    syncDrag.resetPosition()
    setFrontWindow('sync')
    if (!isSyncOpen) {
      playWindowSound('open', isMuted)
    }
    setIsSyncOpen(true)
  }

  function handleCloseSyncModal() {
    setIsSyncOpen(false)
    playWindowSound('close', isMuted)
  }

  function handleToggleMute() {
    setIsMuted((prev) => {
      const next = !prev
      try {
        window.localStorage.setItem(MUTE_STORAGE_KEY, String(next))
      } catch {
        // Ignore storage errors
      }
      return next
    })
  }

  function handleSelectWallpaper(nextId) {
    setWallpaperId(nextId)
    try {
      window.localStorage.setItem(WALLPAPER_STORAGE_KEY, nextId)
    } catch {
      // Ignore storage errors
    }
  }

  function handleOpenWallpapers() {
    wallpaperDrag.resetPosition()
    setFrontWindow('wallpaper')
    if (!isWallpaperOpen) {
      playWindowSound('open', isMuted)
    }
    setIsWallpaperOpen(true)
  }

  function handleCloseWallpapers() {
    setIsWallpaperOpen(false)
    playWindowSound('close', isMuted)
  }

  function handleSelectCosmetic(nextId) {
    setCosmeticId(nextId)
    try {
      window.localStorage.setItem(COSMETIC_STORAGE_KEY, nextId)
    } catch {
      // Ignore storage errors
    }
  }

  function handleOpenCosmetics() {
    cosmeticsDrag.resetPosition()
    setFrontWindow('cosmetics')
    if (!isCosmeticsOpen) {
      playWindowSound('open', isMuted)
    }
    setIsCosmeticsOpen(true)
  }

  function handleCloseCosmetics() {
    setIsCosmeticsOpen(false)
    playWindowSound('close', isMuted)
  }

  function handleOpenGames() {
    if (showCreateScreen || !activePet?.is_alive || isSleeping) {
      setError('Extract or wake up a living Clippy first to play games!')
      return
    }
    setError('')
    setIsFeedOpen(false)
    gameDrag.resetPosition()
    setFrontWindow('game')
    if (!activeGameModal) {
      playWindowSound('open', isMuted)
    }
    setActiveGameModal('menu')
  }

  async function handleDeletePet(petId) {
    setLoading(true)
    setError('')

    try {
      await deletePet(petId)
      const remaining = pets.filter((item) => item.id !== petId)
      setPets(remaining)

      if (activePet?.id === petId) {
        statsDrag.resetPosition()
        feedDrag.resetPosition()
        gameDrag.resetPosition()
        fatalDrag.resetPosition()
        if (remaining.length > 0) {
          const nextPet = remaining[remaining.length - 1]
          setActivePet(nextPet)
          setIsFeedOpen(false)
          setActiveGameModal(null)
          setCloudText(nextPet.is_alive ? 'I am the one who knocks' : 'X_X  System halted...')
          if (!nextPet.is_alive) {
            setFrontWindow('fatal')
          }
        } else {
          extractDrag.resetPosition()
          setActivePet(null)
          setShowCreateScreen(true)
          setIsExtractDialogOpen(true)
          setIsFeedOpen(false)
          setActiveGameModal(null)
        }
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  function handleCloseExtractDialog() {
    playWindowSound('close', isMuted)
    if (activePet) {
      setShowCreateScreen(false)
    } else {
      setIsExtractDialogOpen(false)
    }
  }

  const displayStats = toDisplayStats(activePet?.stats)
  if (isSleeping) {
    const duration = (Date.parse(activePet.sleep_ends_at) - Date.parse(activePet.sleep_started_at)) / 1000
    displayStats.energy = Math.round(100 - (100 - activePet.sleep_initial_energy) * remaining / duration)
  }
  const level = getPetLevel(activePet)
  const isDead = Boolean(activePet && !activePet.is_alive)
  const isNight = !showCreateScreen && isSleeping && !isDead

  const activeWallpaper = getWallpaperById(wallpaperId)
  const activeCosmetic = getCosmeticById(cosmeticId)
  const desktopStyle = activeWallpaper.image
    ? {
        backgroundImage: isNight
          ? `linear-gradient(rgba(10, 15, 56, 0.72), rgba(10, 15, 56, 0.72)), url("${activeWallpaper.image}")`
          : `url("${activeWallpaper.image}")`,
      }
    : undefined

  const matchedFood = findFoodByFilename(selectedFile, foods)
  const quickFoodOptions =
    foods.length > 0
      ? [
          `notes.${foods.find((f) => f.kind === 'text')?.extensions[0] || 'txt'}`,
          `photo.${foods.find((f) => f.kind === 'image')?.extensions[0] || 'png'}`,
          `report_2026.${foods.find((f) => f.kind === 'pdf')?.extensions[0] || 'pdf'}`,
          `essay.${foods.find((f) => f.kind === 'word')?.extensions[0] || 'docx'}`,
          `backup.${foods.find((f) => f.kind === 'archive')?.extensions[0] || 'zip'}`,
        ]
      : FALLBACK_QUICK_FILES

  let statusText = 'No pet yet!'
  if (!showCreateScreen && activePet) {
    if (isDead) {
      statusText = `LVL ${level} • Dead`
    } else if (isSleeping) {
      statusText = `LVL ${level} • Sleep`
    } else {
      statusText = `LVL ${level} • Alive`
    }
  }

  let displayedCloud = cloudText
  if (isDead) {
    displayedCloud = 'X_X  System halted...'
  } else if (isSleeping) {
    displayedCloud = `Zzz... Clippy is sleeping\nTime left: ${countdown}`
  }

  const deathText =
    DEATH_MESSAGES[activePet?.cause_of_death] ||
    'Your pet crashed fatally and moved to the Recycle Bin.\n\nTry again with a new pet!'

  const desktopIconsNode = (
    <DesktopIcons
      isMuted={isMuted}
      onOpenWallpapers={handleOpenWallpapers}
      onOpenCosmetics={handleOpenCosmetics}
      onToggleMute={handleToggleMute}
    />
  )

  return (
    <div className={`desktop ${isNight ? 'desktop--night' : ''}`} style={desktopStyle}>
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
          desktopIcons={desktopIconsNode}
          isExtractDialogOpen={isExtractDialogOpen}
          newPetName={newPetName}
          loading={loading}
          drag={extractDrag}
          onOpenDialog={() => {
            extractDrag.resetPosition()
            setError('')
            setIsExtractDialogOpen(true)
            playWindowSound('open', isMuted)
          }}
          onCloseDialog={handleCloseExtractDialog}
          onOpenSync={handleOpenSyncModal}
          onNameChange={setNewPetName}
          onSubmit={handleCreatePet}
        />
      ) : (
        <main className="desktop-stage">
          <div className="main-layout">
            {desktopIconsNode}

            <StatsWindow
              pet={activePet}
              displayStats={displayStats}
              level={level}
              isSleeping={isSleeping}
              isFront={frontWindow === 'stats'}
              drag={statsDrag}
              onFocus={() => setFrontWindow('stats')}
            />

            <PetStage
              pet={activePet}
              activeCosmetic={activeCosmetic}
              isSleeping={isSleeping}
              isDead={isDead}
              isFeedOpen={isFeedOpen}
              displayedCloud={displayedCloud}
              petBounceKey={petBounceKey}
              loading={loading}
              onDropFile={(fileName) => {
                setSelectedFile(fileName)
                handleAction('eat', fileName)
              }}
              onOpenFeed={() => {
                setError('')
                setActiveGameModal(null)
                feedDrag.resetPosition()
                setFrontWindow('feed')
                if (!isFeedOpen) {
                  playWindowSound('open', isMuted)
                }
                setIsFeedOpen(true)
              }}
              onSleep={() => handleAction('sleep')}
              onWakeUp={() => handleAction('wake')}
              onPlay={handleOpenGames}
              onPet={handlePetClippy}
            />
          </div>

          {isFeedOpen && !isDead && (
            <FeedModal
              selectedFile={selectedFile}
              matchedFood={matchedFood}
              quickFoodOptions={quickFoodOptions}
              loading={loading}
              isFront={frontWindow === 'feed'}
              drag={feedDrag}
              onFocus={() => setFrontWindow('feed')}
              onClose={() => {
                setIsFeedOpen(false)
                playWindowSound('close', isMuted)
              }}
              onSelectFile={(fileName) => {
                setSelectedFile(fileName)
                setError('')
              }}
              onFeedNow={() => handleAction('eat')}
            />
          )}

          {activeGameModal === 'menu' && !isDead && (
            <GamesModal
              petName={activePet.name}
              isFront={frontWindow === 'game'}
              drag={gameDrag}
              onFocus={() => setFrontWindow('game')}
              onClose={() => {
                setActiveGameModal(null)
                playWindowSound('close', isMuted)
              }}
              onSelectGame={(gameId) => {
                gameDrag.resetPosition()
                setActiveGameModal(gameId)
              }}
            />
          )}

          {activeGameModal && activeGameModal !== 'menu' && !isDead && (
            <ActiveGame
              gameId={activeGameModal}
              petName={activePet.name}
              loading={loading}
              isFront={frontWindow === 'game'}
              drag={gameDrag}
              onFocus={() => setFrontWindow('game')}
              onBack={() => {
                gameDrag.resetPosition()
                setActiveGameModal('menu')
              }}
              onClose={() => {
                setActiveGameModal(null)
                playWindowSound('close', isMuted)
              }}
              onFinishGame={(result) => handleAction('play', undefined, result)}
            />
          )}

          {isDead && (
            <FatalErrorModal
              deathText={deathText}
              isFront={frontWindow === 'fatal'}
              drag={fatalDrag}
              onFocus={() => setFrontWindow('fatal')}
              onRestart={() => {
                playWindowSound('close', isMuted)
                extractDrag.resetPosition()
                statsDrag.resetPosition()
                gameDrag.resetPosition()
                fatalDrag.resetPosition()
                setShowCreateScreen(true)
                setIsExtractDialogOpen(true)
                setIsFeedOpen(false)
                setActiveGameModal(null)
                setError('')
              }}
            />
          )}
        </main>
      )}

      {isWallpaperOpen && (
        <WallpaperModal
          selectedId={wallpaperId}
          isFront={frontWindow === 'wallpaper'}
          drag={wallpaperDrag}
          onFocus={() => setFrontWindow('wallpaper')}
          onSelectWallpaper={handleSelectWallpaper}
          onClose={handleCloseWallpapers}
        />
      )}

      {isCosmeticsOpen && (
        <CosmeticsModal
          selectedId={cosmeticId}
          isFront={frontWindow === 'cosmetics'}
          drag={cosmeticsDrag}
          onFocus={() => setFrontWindow('cosmetics')}
          onSelectCosmetic={handleSelectCosmetic}
          onClose={handleCloseCosmetics}
        />
      )}

      {isSyncOpen && (
        <SyncKeyModal
          clientKey={clientKey}
          syncLink={getSyncLink()}
          loading={loading}
          isFront={frontWindow === 'sync'}
          drag={syncDrag}
          onFocus={() => setFrontWindow('sync')}
          onClose={handleCloseSyncModal}
          onApplyKey={handleApplySyncKey}
          onResetKey={handleResetSyncKey}
        />
      )}

      <Taskbar
        activePet={showCreateScreen ? null : activePet}
        statusText={statusText}
        pets={pets}
        onNewPetMode={() => {
          if (isDead) {
            playWindowSound('close', isMuted)
          }
          extractDrag.resetPosition()
          gameDrag.resetPosition()
          setShowCreateScreen(true)
          setIsExtractDialogOpen(true)
          setIsFeedOpen(false)
          setActiveGameModal(null)
          setError('')
          playWindowSound('open', isMuted)
        }}
        onRefreshPet={handleRefreshPet}
        onDeletePet={handleDeletePet}
        onOpenSync={handleOpenSyncModal}
        onSelectExistingPet={(chosen) => {
          statsDrag.resetPosition()
          feedDrag.resetPosition()
          gameDrag.resetPosition()
          fatalDrag.resetPosition()
          setActivePet(chosen)
          setShowCreateScreen(false)
          setIsExtractDialogOpen(false)
          setIsFeedOpen(false)
          setActiveGameModal(null)
          setCloudText(chosen.is_alive ? 'I am the one who knocks' : 'X_X  System halted...')
          if (!chosen.is_alive) {
            setFrontWindow('fatal')
            playWindowSound('open', isMuted)
          }
          setError('')
        }}
      />
    </div>
  )
}

export default App
