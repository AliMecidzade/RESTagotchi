import { useEffect, useState } from 'react'
import startIcon from '../assets/start-icon.png'

function Taskbar({
  activePet,
  statusText,
  pets,
  onNewPetMode,
  onRefreshPet,
  onDeletePet,
  onOpenSync,
  onSelectExistingPet,
}) {
  const [isStartMenuOpen, setIsStartMenuOpen] = useState(false)

  useEffect(() => {
    if (!isStartMenuOpen) return undefined

    function closeMenu() {
      setIsStartMenuOpen(false)
    }

    window.addEventListener('click', closeMenu)
    return () => window.removeEventListener('click', closeMenu)
  }, [isStartMenuOpen])

  const orderedPets = pets.slice().reverse()

  return (
    <footer className="taskbar">
      <div className="taskbar__inner">
        <div className="taskbar__left">
          <button
            type="button"
            className="start-btn"
            onClick={(event) => {
              event.stopPropagation()
              setIsStartMenuOpen((open) => !open)
            }}
          >
            <img src={startIcon} alt="" className="start-btn__icon" />
            <span>Start</span>
          </button>

          <div className="taskbar-tab">
            {activePet ? `${activePet.name}.exe` : 'Clippy.exe'}
          </div>
        </div>

        <div className="status-badge">{statusText}</div>

        {isStartMenuOpen && (
          <div className="start-menu" onClick={(event) => event.stopPropagation()}>
            <div className="start-menu__header">RESTagotchi 95</div>
            <button
              type="button"
              className="start-menu__item"
              onClick={() => {
                setIsStartMenuOpen(false)
                onNewPetMode()
              }}
            >
              Extract new clippy.zip...
            </button>
            {activePet && (
              <button
                type="button"
                className="start-menu__item"
                onClick={() => {
                  setIsStartMenuOpen(false)
                  onRefreshPet()
                }}
              >
                Refresh stats
              </button>
            )}
            {onOpenSync && (
              <button
                type="button"
                className="start-menu__item"
                onClick={() => {
                  setIsStartMenuOpen(false)
                  onOpenSync()
                }}
              >
                Sync Key...
              </button>
            )}
            {orderedPets.length > 0 && (
              <>
                <div className="start-menu__divider" />
                <div className="start-menu__section-label">
                  Pets &amp; Graveyard ({orderedPets.length})
                </div>
                <div className="start-menu__pets">
                  {orderedPets.map((item) => (
                    <div key={item.id} className="start-menu__pet-row">
                      <button
                        type="button"
                        className="start-menu__item start-menu__pet-select"
                        onClick={() => {
                          setIsStartMenuOpen(false)
                          onSelectExistingPet(item)
                        }}
                      >
                        {item.is_alive ? '📎' : '💀'} {item.name}
                      </button>
                      <button
                        type="button"
                        className="start-menu__delete-btn"
                        title="Delete pet"
                        aria-label="Delete pet"
                        onClick={(event) => {
                          event.stopPropagation()
                          onDeletePet?.(item.id)
                        }}
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </footer>
  )
}

export default Taskbar
