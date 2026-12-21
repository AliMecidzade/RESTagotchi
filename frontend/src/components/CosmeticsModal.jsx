import clippyAliveImg from '../assets/Clippy.png'
import { COSMETICS } from '../utils/cosmetics'

function CosmeticsModal({
  selectedId,
  isFront = true,
  drag,
  onFocus,
  onSelectCosmetic,
  onClose,
}) {
  return (
    <div
      className={`modal-overlay modal-overlay--desktop ${
        isFront ? 'modal-overlay--front' : ''
      }`}
    >
      <section
        className={`win-window cosmetics-window ${isFront ? 'win-window--front' : ''}`}
        aria-label="Cosmetics"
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
          <span>Cosmetics.exe — Clippy Costumes</span>
          <button
            type="button"
            className="win-close-btn"
            onClick={onClose}
            aria-label="Close Cosmetics"
          >
            X
          </button>
        </div>

        <div className="cosmetics-window__body">
          <p className="cosmetics-window__hint">
            Choose a costume for Clippy (saved automatically):
          </p>

          <div className="cosmetics-grid">
            {COSMETICS.map((item) => {
              const isSelected = item.id === selectedId
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`cosmetic-card ${isSelected ? 'cosmetic-card--active' : ''}`}
                  onClick={() => onSelectCosmetic(item.id)}
                >
                  <div className="cosmetic-card__preview">
                    {!item.previewIconOnly && (
                      <img
                        src={clippyAliveImg}
                        alt=""
                        className="cosmetic-card__layer cosmetic-card__layer--base"
                      />
                    )}
                    {item.layers.map((layer) => (
                      <img
                        key={layer.id}
                        src={layer.src}
                        alt=""
                        className={`cosmetic-card__layer ${
                          layer.behind ? 'cosmetic-card__layer--behind' : ''
                        }`}
                        style={layer.style}
                      />
                    ))}
                  </div>
                  <span className="cosmetic-card__name">{item.name}</span>
                  <span className="cosmetic-card__desc">{item.description}</span>
                </button>
              )
            })}
          </div>

          <div className="cosmetics-window__actions">
            <button type="button" className="win-btn cosmetics-window__btn" onClick={onClose}>
              Done
            </button>
          </div>
        </div>
      </section>
    </div>
  )
}

export default CosmeticsModal
