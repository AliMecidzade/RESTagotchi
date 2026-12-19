function FatalErrorModal({ deathText, isFront, drag, onFocus, onRestart }) {
  return (
    <div
      className={`modal-overlay modal-overlay--desktop ${
        isFront ? 'modal-overlay--front' : ''
      }`}
    >
      <section
        className={`win-window fatal-window ${isFront ? 'win-window--front' : ''}`}
        role="alertdialog"
        aria-label="Fatal Error"
        style={drag.style}
        onPointerDown={onFocus}
      >
        <div
          className={`win-titlebar win-titlebar--bold win-titlebar--danger win-titlebar--draggable ${
            drag.isDragging ? 'win-titlebar--dragging' : ''
          }`}
          onPointerDown={drag.handlePointerDown}
          onDoubleClick={drag.resetPosition}
        >
          <span>Clippy.exe — Fatal Error</span>
        </div>
        <div className="fatal-window__body">
          <p className="fatal-window__text">{deathText}</p>
          <button
            type="button"
            className="win-btn fatal-window__btn"
            onClick={onRestart}
          >
            Restart (New Pet)
          </button>
        </div>
      </section>
    </div>
  )
}

export default FatalErrorModal
