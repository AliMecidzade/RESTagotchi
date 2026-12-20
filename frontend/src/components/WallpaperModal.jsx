import { WALLPAPERS } from '../utils/wallpapers'

function WallpaperModal({
  selectedId,
  isFront = true,
  drag,
  onFocus,
  onSelectWallpaper,
  onClose,
}) {
  return (
    <div
      className={`modal-overlay modal-overlay--desktop ${
        isFront ? 'modal-overlay--front' : ''
      }`}
    >
      <section
        className={`win-window wallpaper-window ${isFront ? 'win-window--front' : ''}`}
        aria-label="Wallpaper Settings"
        style={drag?.style}
        onPointerDown={onFocus}
      >
        <div
          className={`win-titlebar win-titlebar--bold win-titlebar--draggable ${
            drag?.isDragging ? 'win-titlebar--dragging' : ''
          }`}
          onPointerDown={drag?.handlePointerDown}
          onDoubleClick={drag?.resetPosition}
        >
          <span>Display Properties — Wallpapers</span>
          <button
            type="button"
            className="win-close-btn"
            onClick={onClose}
            aria-label="Close Wallpaper Settings"
          >
            X
          </button>
        </div>

        <div className="wallpaper-window__body">
          <p className="wallpaper-window__hint">
            Pick a desktop background (saved automatically):
          </p>

          <div className="wallpaper-grid">
            {WALLPAPERS.map((item) => {
              const isSelected = item.id === selectedId
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`wallpaper-card ${isSelected ? 'wallpaper-card--active' : ''}`}
                  onClick={() => onSelectWallpaper(item.id)}
                >
                  <div
                    className="wallpaper-card__preview"
                    style={
                      item.image
                        ? { backgroundImage: `url("${item.image}")` }
                        : { backgroundColor: 'var(--desktop-day)' }
                    }
                  />
                  <span className="wallpaper-card__name">{item.name}</span>
                </button>
              )
            })}
          </div>

          <div className="wallpaper-window__actions">
            <button type="button" className="win-btn wallpaper-window__btn" onClick={onClose}>
              Done
            </button>
          </div>
        </div>
      </section>
    </div>
  )
}

export default WallpaperModal
