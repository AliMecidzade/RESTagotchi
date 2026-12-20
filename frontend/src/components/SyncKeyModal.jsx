import { useState } from 'react'

function SyncKeyModal({ clientKey, syncLink, loading, onClose, onApplyKey, onResetKey }) {
  const [inputKey, setInputKey] = useState('')
  const [localError, setLocalError] = useState('')
  const [copied, setCopied] = useState('')

  async function copyText(value, label) {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(label)
      window.setTimeout(() => setCopied(''), 1500)
    } catch {
      setLocalError('Could not copy to clipboard')
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setLocalError('')
    try {
      await onApplyKey(inputKey)
      setInputKey('')
    } catch (err) {
      setLocalError(err.message)
    }
  }

  return (
    <div className="modal-overlay modal-overlay--desktop modal-overlay--front">
      <section className="win-window sync-window win-window--front" aria-label="Sync Key">
        <div className="win-titlebar win-titlebar--bold">
          <span>Sync_Key.exe</span>
          <button
            type="button"
            className="win-close-btn"
            onClick={onClose}
            aria-label="Close Sync Key"
          >
            X
          </button>
        </div>

        <div className="sync-window__body">
          <div className="sync-window__group">
            <label htmlFor="current-sync-key">Current key:</label>
            <input
              id="current-sync-key"
              type="text"
              className="win-input sync-window__input"
              value={clientKey}
              readOnly
            />
            <div className="sync-window__row">
              <button
                type="button"
                className="win-btn sync-window__btn"
                onClick={() => copyText(clientKey, 'key')}
              >
                {copied === 'key' ? 'Copied!' : 'Copy Key'}
              </button>
              <button
                type="button"
                className="win-btn sync-window__btn"
                onClick={() => copyText(syncLink, 'link')}
              >
                {copied === 'link' ? 'Copied!' : 'Copy Link'}
              </button>
            </div>
          </div>

          <form className="sync-window__group" onSubmit={handleSubmit}>
            <label htmlFor="enter-sync-key">Enter sync key:</label>
            <input
              id="enter-sync-key"
              type="text"
              className="win-input sync-window__input"
              value={inputKey}
              onChange={(e) => setInputKey(e.target.value)}
              placeholder="CLIP-XXXX-XXXX-XXXX"
              aria-label="Enter sync key"
              disabled={loading}
            />
            {localError && <p className="sync-window__error">{localError}</p>}
            <button
              type="submit"
              className="win-btn sync-window__btn"
              disabled={loading || !inputKey.trim()}
            >
              Apply
            </button>
          </form>

          <div className="sync-window__row">
            <button
              type="button"
              className="win-btn win-btn--secondary sync-window__btn"
              disabled={loading}
              onClick={onResetKey}
            >
              New Key
            </button>
            <button
              type="button"
              className="win-btn win-btn--secondary sync-window__btn"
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

export default SyncKeyModal
