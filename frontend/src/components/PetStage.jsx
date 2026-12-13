import { useState } from 'react'
import clippyAliveImg from '../assets/Clippy.png'
import clippyDeadImg from '../assets/Clippy dead.png'
import clippySleepImg from '../assets/Clippy sleeps.png'
import listokBgImg from '../assets/listok.png'

function PetStage({
  pet,
  isSleeping,
  isDead,
  isFeedOpen,
  displayedCloud,
  petBounceKey,
  loading,
  onDropFile,
  onOpenFeed,
  onSleep,
  onWakeUp,
  onPlay,
  onPet,
}) {
  const [isDropOver, setIsDropOver] = useState(false)
  const canDropFile = Boolean(pet?.is_alive && !isSleeping && !isFeedOpen && !loading)

  function handleDragOver(event) {
    if (!canDropFile) return
    event.preventDefault()
    setIsDropOver(true)
  }

  function handleDragLeave() {
    setIsDropOver(false)
  }

  function handleDrop(event) {
    event.preventDefault()
    setIsDropOver(false)
    if (!canDropFile) return
    const dropped = event.dataTransfer?.files?.[0]
    if (dropped?.name) {
      onDropFile(dropped.name)
    }
  }

  let clippyImage = clippyAliveImg
  if (isDead) {
    clippyImage = clippyDeadImg
  } else if (isSleeping) {
    clippyImage = clippySleepImg
  }

  return (
    <>
      <div
        className={`pet-arena ${isDropOver ? 'pet-arena--drop-active' : ''}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <div className={`cloud-card ${isDead ? 'cloud-card--dead' : ''}`}>
          {displayedCloud}
        </div>

        <div className="clippy-stage">
          <img
            src={listokBgImg}
            alt=""
            aria-hidden="true"
            className="clippy-backdrop"
          />
          <img
            key={petBounceKey}
            src={clippyImage}
            alt={pet.name}
            className={`clippy-img ${petBounceKey > 0 && !isDead ? 'clippy-img--bounce' : ''}`}
          />
        </div>
      </div>

      <div className="action-bar">
        <button
          type="button"
          className="win-btn action-btn"
          disabled={loading || isDead || isSleeping || isFeedOpen}
          onClick={onOpenFeed}
        >
          <span>Feed</span>
        </button>

        {isSleeping && !isDead ? (
          <button
            type="button"
            className="win-btn action-btn"
            disabled={loading}
            onClick={onWakeUp}
          >
            <span>Wake up</span>
          </button>
        ) : (
          <button
            type="button"
            className="win-btn action-btn"
            disabled={loading || isDead}
            onClick={onSleep}
          >
            <span>Sleep</span>
          </button>
        )}

        <button
          type="button"
          className="win-btn action-btn"
          disabled={loading || isDead || isSleeping}
          onClick={onPlay}
        >
          <span>Games</span>
        </button>

        <button
          type="button"
          className="win-btn action-btn"
          disabled={loading || isDead || isSleeping}
          onClick={onPet}
        >
          <span>Pet</span>
        </button>
      </div>
    </>
  )
}

export default PetStage
