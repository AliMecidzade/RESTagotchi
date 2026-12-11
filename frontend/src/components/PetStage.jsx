import clippyAliveImg from '../assets/Clippy.png'
import listokBgImg from '../assets/listok.png'

function PetStage({
  pet,
  displayedCloud,
  petBounceKey,
  loading,
  onFeed,
  onSleep,
  onPlay,
  onPet,
}) {
  const isDead = !pet?.is_alive

  return (
    <>
      <div className="pet-arena">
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
            src={clippyAliveImg}
            alt={pet.name}
            className={`clippy-img ${petBounceKey > 0 && !isDead ? 'clippy-img--bounce' : ''}`}
          />
        </div>
      </div>

      <div className="action-bar">
        <button
          type="button"
          className="win-btn action-btn"
          disabled={loading || isDead}
          onClick={onFeed}
        >
          <span>Feed</span>
        </button>

        <button
          type="button"
          className="win-btn action-btn"
          disabled={loading || isDead}
          onClick={onSleep}
        >
          <span>Sleep</span>
        </button>

        <button
          type="button"
          className="win-btn action-btn"
          disabled={loading || isDead}
          onClick={onPlay}
        >
          <span>Games</span>
        </button>

        <button
          type="button"
          className="win-btn action-btn"
          disabled={loading || isDead}
          onClick={onPet}
        >
          <span>Pet</span>
        </button>
      </div>
    </>
  )
}

export default PetStage
