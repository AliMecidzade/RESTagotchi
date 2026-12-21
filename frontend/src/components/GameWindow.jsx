export default function GameWindow({ title, label, closeLabel, drag, isFront, onFocus, onClose, onBack, actions, children }) {
  return (
    <div
      className={`modal-overlay modal-overlay--desktop ${
        isFront ? 'modal-overlay--front' : ''
      }`}
    >
      <section
        className={`win-window pong-window ${isFront ? 'win-window--front' : ''}`}
        aria-label={label}
        style={drag.style}
        onPointerDown={onFocus}
      >
        <div
          className={`win-titlebar win-titlebar--bold win-titlebar--draggable ${
            drag.isDragging ? 'win-titlebar--dragging' : ''
          }`}
          onPointerDown={drag.handlePointerDown}
          onDoubleClick={drag.resetPosition}
        >
          <span>{title}</span>
          <button
            type="button"
            className="win-close-btn"
            onClick={onClose}
            aria-label={closeLabel}
          >
            X
          </button>
        </div>

        <div className="pong-window__body">
          {children}
          <div className="pong-window__actions">
            {actions}
            {onBack && (
              <button
                type="button"
                className="win-btn win-btn--secondary pong-window__btn"
                onClick={onBack}
              >
                Games
              </button>
            )}
            <button
              type="button"
              className="win-btn win-btn--secondary pong-window__btn"
              onClick={onClose}
            >
              Close
            </button>
          </div>
        </div>
      </section>
    </div>
  )
}

