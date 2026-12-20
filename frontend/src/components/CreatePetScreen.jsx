import clippyZipIcon from '../assets/clippy_1_1@2x.png'

function CreatePetScreen({
  desktopIcons,
  isExtractDialogOpen,
  newPetName,
  loading,
  drag,
  onOpenDialog,
  onCloseDialog,
  onOpenSync,
  onNameChange,
  onSubmit,
}) {
  return (
    <main className="desktop-stage desktop-stage--create">
      {desktopIcons}

      <button
        type="button"
        className="desktop-shortcut desktop-shortcut--centered"
        onClick={onOpenDialog}
      >
        <img src={clippyZipIcon} alt="clippy.zip" className="desktop-shortcut__icon" />
        <span className="desktop-shortcut__label">clippy.zip</span>
      </button>

      {isExtractDialogOpen && (
        <div className="modal-overlay modal-overlay--create">
          <section
            className="win-window extract-window"
            aria-label="Extract clippy.zip"
            style={drag.style}
          >
            <div
              className={`win-titlebar win-titlebar--draggable ${
                drag.isDragging ? 'win-titlebar--dragging' : ''
              }`}
              onPointerDown={drag.handlePointerDown}
              onDoubleClick={drag.resetPosition}
            >
              <span>Extract clippy.zip</span>
              <button
                type="button"
                className="win-close-btn"
                onClick={onCloseDialog}
                aria-label="Close"
              >
                X
              </button>
            </div>

            <form className="extract-window__body" onSubmit={onSubmit}>
              <label htmlFor="pet-name-input" className="extract-window__prompt">
                Enter the name of your pet:
              </label>

              <input
                id="pet-name-input"
                type="text"
                className="win-input extract-window__input"
                value={newPetName}
                onChange={(e) => onNameChange(e.target.value)}
                maxLength={30}
                disabled={loading}
                placeholder="Clippy"
                autoFocus
              />

              <p className="extract-window__hint">Max 30 characters</p>

              <div className="extract-window__actions">
                <button
                  type="submit"
                  className="win-btn extract-window__btn"
                  disabled={loading}
                >
                  {loading ? 'Extracting...' : 'Extract'}
                </button>
                <button
                  type="button"
                  className="win-btn extract-window__btn"
                  disabled={loading}
                  onClick={onOpenSync}
                >
                  Sync Key
                </button>
                <button
                  type="button"
                  className="win-btn win-btn--secondary extract-window__btn"
                  disabled={loading}
                  onClick={onCloseDialog}
                >
                  Cancel
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  )
}

export default CreatePetScreen
