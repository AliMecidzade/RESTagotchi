function FatalErrorModal({ deathText, onRestart }) {
  return (
    <div className="modal-overlay modal-overlay--desktop">
      <section
        className="win-window fatal-window"
        role="alertdialog"
        aria-label="Fatal Error"
      >
        <div className="win-titlebar win-titlebar--bold win-titlebar--danger">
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
