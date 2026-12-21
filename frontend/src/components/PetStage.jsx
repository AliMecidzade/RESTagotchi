import { useState } from 'react'
import clippyAliveImg from '../assets/Clippy.png'
import clippyDeadImg from '../assets/Clippy dead.png'
import clippySleepImg from '../assets/Clippy sleeps.png'
import feedIcon from '../assets/icons/feed.png'
import gamesIcon from '../assets/icons/games.png'
import petHandIcon from '../assets/icons/msndc_4112-0.png'
import sleepIcon from '../assets/icons/sleep.png'
import listokBgImg from '../assets/listok.png'

function PetStage({
  pet,
  activeCosmetic,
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

  const useReplacementSprite = Boolean(!isDead && !isSleeping && activeCosmetic?.replaceSrc)
  let clippyImage = clippyAliveImg
  let clippyImageStyle
  if (isDead) {
    clippyImage = clippyDeadImg
  } else if (isSleeping) {
    clippyImage = clippySleepImg
  } else if (useReplacementSprite) {
    clippyImage = activeCosmetic.replaceSrc
    clippyImageStyle = activeCosmetic.replaceStyle
  }

  const bounceClass =
    petBounceKey > 0 && !isDead
      ? petBounceKey % 2 === 1
        ? 'clippy-figure--bounce-a'
        : 'clippy-figure--bounce-b'
      : ''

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
          <div className={`clippy-figure ${bounceClass}`}>
            <img
              src={clippyImage}
              alt={pet.name}
              className="clippy-img"
              style={clippyImageStyle}
            />
            {!isSleeping &&
              !useReplacementSprite &&
              activeCosmetic?.layers?.map((layer) => (
                <img
                  key={layer.id}
                  src={layer.src}
                  alt=""
                  aria-hidden="true"
                  className={`clippy-cosmetic ${
                    layer.behind ? 'clippy-cosmetic--behind' : ''
                  }`}
                  style={layer.style}
                />
              ))}
          </div>
        </div>
      </div>

      <div className="action-bar">
        <button
          type="button"
          className="win-btn action-btn"
          disabled={loading || isDead || isSleeping || isFeedOpen}
          onClick={onOpenFeed}
        >
          <img src={feedIcon} alt="" className="action-btn__icon" />
          <span>Feed</span>
        </button>

        {isSleeping && !isDead ? (
          <button
            type="button"
            className="win-btn action-btn"
            disabled={loading}
            onClick={onWakeUp}
          >
            <img src={sleepIcon} alt="" className="action-btn__icon" />
            <span>Wake up</span>
          </button>
        ) : (
          <button
            type="button"
            className="win-btn action-btn"
            disabled={loading || isDead}
            onClick={onSleep}
          >
            <img src={sleepIcon} alt="" className="action-btn__icon" />
            <span>Sleep</span>
          </button>
        )}

        <button
          type="button"
          className="win-btn action-btn"
          disabled={loading || isDead || isSleeping}
          onClick={onPlay}
        >
          <img src={gamesIcon} alt="" className="action-btn__icon" />
          <span>Games</span>
        </button>

        <button
          type="button"
          className="win-btn action-btn"
          disabled={loading || isDead || isSleeping}
          onClick={onPet}
        >
          <img src={petHandIcon} alt="" className="action-btn__icon" />
          <span>Pet</span>
        </button>
      </div>
    </>
  )
}

export default PetStage
