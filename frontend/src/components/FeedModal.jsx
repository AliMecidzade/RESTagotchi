import { useState } from 'react'
import { formatFoodEffect } from '../utils/petHelpers'

function FeedModal({
  selectedFile,
  matchedFood,
  quickFoodOptions,
  loading,
  isFront,
  drag,
  onFocus,
  onClose,
  onSelectFile,
  onFeedNow,
}) {
  const [isDropOver, setIsDropOver] = useState(false)

  function handleDragOver(event) {
    event.preventDefault()
    setIsDropOver(true)
  }

  function handleDragLeave() {
    setIsDropOver(false)
  }

  function handleDrop(event) {
    event.preventDefault()
    event.stopPropagation()
    setIsDropOver(false)
    const dropped = event.dataTransfer?.files?.[0]
    if (dropped?.name) {
      onSelectFile(dropped.name)
    }
  }

  function handleFileInputChange(event) {
    const picked = event.target.files?.[0]
    if (picked?.name) {
      onSelectFile(picked.name)
    }
    event.target.value = ''
  }

  const restoredAmount = matchedFood
    ? (matchedFood.saturation_restored ?? matchedFood.hunger_restored ?? 0)
    : null

  return (
    <div
      className={`modal-overlay modal-overlay--desktop ${
        isFront ? 'modal-overlay--front' : ''
      }`}
    >
      <section
        className={`win-window feed-window ${isFront ? 'win-window--front' : ''}`}
        aria-label="Feed Box"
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
          <span>Feed_Box.exe — Feed Clippy</span>
          <button
            type="button"
            className="win-close-btn"
            onClick={onClose}
            aria-label="Close Feed Box"
          >
            X
          </button>
        </div>

        <div className="feed-window__body">
          <div className="feed-dropzone">
            <div
              className={`feed-dropzone__inner ${
                isDropOver ? 'feed-dropzone__inner--active' : ''
              }`}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
            >
              <p className="feed-dropzone__title">Drag a file here or pick one below:</p>

              <div className="feed-file-card">
                <div className="feed-file-card__name">
                  📄 {selectedFile.trim() || 'No file selected'}
                </div>
                {matchedFood ? (
                  <div className="feed-file-card__effect">
                    Effect: {formatFoodEffect(matchedFood)} • Ready
                  </div>
                ) : (
                  <div className="feed-file-card__effect feed-file-card__effect--error">
                    Unknown file type — try .txt, .png, .pdf, .docx, .zip
                  </div>
                )}
              </div>

              <div className="feed-controls">
                <input
                  type="text"
                  className="win-input feed-filename-input"
                  value={selectedFile}
                  onChange={(e) => onSelectFile(e.target.value)}
                  placeholder="e.g. report_2026.pdf"
                  aria-label="File name to feed"
                />
                <label className="win-btn feed-browse-label">
                  Browse...
                  <input
                    type="file"
                    onChange={handleFileInputChange}
                    style={{ display: 'none' }}
                  />
                </label>
              </div>

              <div className="feed-chips">
                {quickFoodOptions.map((sampleName) => (
                  <button
                    key={sampleName}
                    type="button"
                    className="feed-chip"
                    onClick={() => onSelectFile(sampleName)}
                  >
                    {sampleName}
                  </button>
                ))}
              </div>

              <p className="feed-supported">
                Supported: .txt (+10%) | .png (+8%) | .pdf (+44%) | .docx (+40%) | .zip (+62%)
              </p>
            </div>
          </div>

          <div className="feed-window__actions">
            <button
              type="button"
              className="win-btn feed-window__btn"
              disabled={loading || !selectedFile.trim()}
              onClick={onFeedNow}
            >
              {matchedFood ? `Feed Now (+${restoredAmount}%)` : 'Feed Now'}
            </button>
            <button
              type="button"
              className="win-btn feed-window__btn"
              disabled={loading}
              onClick={onClose}
            >
              Cancel
            </button>
          </div>
        </div>
      </section>
    </div>
  )
}

export default FeedModal
