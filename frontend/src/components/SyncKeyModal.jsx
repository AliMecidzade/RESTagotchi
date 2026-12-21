import { useState } from 'react'
import winKeyActivationImg from '../assets/win key activation.png'

function SyncKeyModal({
  clientKey,
  syncLink,
  loading,
  isFront = true,
  drag,
  onFocus,
  onClose,
  onApplyKey,
  onResetKey,
}) {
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
    <div
      className={`modal-overlay modal-overlay--desktop ${
        isFront ? 'modal-overlay--front' : ''
      }`}
    >
      <section
        className={`win-window sync-window ${isFront ? 'win-window--front' : ''}`}
        aria-label="Sync Key"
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
          <span>Windows 95 Setup Wizard — Sync_Key.exe</span>
          <button
            type="button"
            className="win-close-btn"
            onClick={onClose}
            aria-label="Close Sync Key"
          >
            X
          </button>
        </div>

        <form className="sync-wizard" onSubmit={handleSubmit}>
          <div className="sync-wizard__main">
            <div className="sync-wizard__art">
              <img
                src={winKeyActivationImg}
                alt=""
                aria-hidden="true"
                className="sync-wizard__img"
              />
            </div>

            <div className="sync-wizard__content">
              <h2 className="sync-wizard__title">Product Identification</h2>
              <p className="sync-wizard__desc">
                Please type your Sync Key to load your pets on this device. Format:
                CLIP-XXXX-XXXX-XXXX (8–64 chars: A-Z, 0-9, -, _).
              </p>

              <div className="sync-window__group">
                <label htmlFor="current-sync-key" className="sync-wizard__label">
                  Current Sync Key:
                </label>
                <input
                  id="current-sync-key"
                  type="text"
                  className="win-input sync-window__input sync-window__input--readonly"
                  value={clientKey}
                  readOnly
                />
                <div className="sync-window__copy-row">
                  <button
                    type="button"
                    className="win-btn sync-window__copy-btn"
                    onClick={() => copyText(clientKey, 'key')}
                  >
                    {copied === 'key' ? 'Copied!' : 'Copy Key'}
                  </button>
                  <button
                    type="button"
                    className="win-btn sync-window__copy-btn"
                    onClick={() => copyText(syncLink, 'link')}
                  >
                    {copied === 'link' ? 'Copied!' : 'Copy Link'}
                  </button>
                </div>
              </div>

              <div className="sync-window__group">
                <label htmlFor="enter-sync-key" className="sync-wizard__label">
                  Product / Sync Key Number:
                </label>
                <input
                  id="enter-sync-key"
                  type="text"
                  className="win-input sync-window__input"
                  value={inputKey}
                  onChange={(e) => setInputKey(e.target.value)}
                  placeholder="CLIP-XXXX-XXXX-XXXX"
                  aria-label="Enter sync key"
                  maxLength={64}
                  disabled={loading}
                />
                {localError && <p className="sync-window__error">{localError}</p>}
              </div>
            </div>
          </div>

          <div className="sync-wizard__divider" />

          <div className="sync-wizard__footer">
            <button
              type="button"
              className="win-btn win-btn--secondary sync-wizard__btn"
              disabled={loading}
              onClick={onResetKey}
            >
              New Key
            </button>
            <button
              type="submit"
              className="win-btn sync-wizard__btn sync-wizard__btn--primary"
              disabled={loading || !inputKey.trim()}
            >
              Apply &gt;
            </button>
            <button
              type="button"
              className="win-btn win-btn--secondary sync-wizard__btn"
              onClick={onClose}
            >
              Cancel
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}

export default SyncKeyModal
