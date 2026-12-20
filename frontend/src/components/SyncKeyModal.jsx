import { useState } from 'react'

function WizardSetupArt() {
  return (
    <svg
      className="sync-wizard__svg"
      viewBox="0 0 140 240"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Desktop PC base */}
      <polygon points="34,74 90,94 126,76 72,58" fill="#dfdfdf" stroke="#000000" strokeWidth="2" />
      <polygon points="34,74 90,94 90,110 34,90" fill="#c0c0c0" stroke="#000000" strokeWidth="2" />
      <polygon points="90,94 126,76 126,92 90,110" fill="#808080" stroke="#000000" strokeWidth="2" />
      <line x1="98" y1="95" x2="118" y2="85" stroke="#000000" strokeWidth="2" />

      {/* Monitor body */}
      <polygon points="44,24 84,38 118,22 78,10" fill="#dfdfdf" stroke="#000000" strokeWidth="2" />
      <polygon points="44,24 84,38 84,82 44,68" fill="#c0c0c0" stroke="#000000" strokeWidth="2" />
      <polygon points="84,38 118,22 118,64 84,82" fill="#808080" stroke="#000000" strokeWidth="2" />

      {/* Monitor screen with Win95 sky & Clippy badge */}
      <polygon points="49,31 79,41 79,73 49,62" fill="#00a8a8" stroke="#000000" strokeWidth="2" />
      <polygon points="56,42 71,47 71,59 56,54" fill="#ffffff" stroke="#000000" strokeWidth="1.5" />
      <circle cx="61" cy="49" r="2" fill="#000080" />
      <circle cx="66" cy="51" r="2" fill="#000080" />

      {/* Software box */}
      <polygon points="16,120 50,134 74,122 40,108" fill="#ffffff" stroke="#000000" strokeWidth="2" />
      <polygon points="16,120 50,134 50,148 16,134" fill="#dfdfdf" stroke="#000000" strokeWidth="2" />
      <polygon points="50,134 74,122 74,136 50,148" fill="#c080c0" stroke="#000000" strokeWidth="2" />
      <line x1="25" y1="115" x2="58" y2="128" stroke="#800080" strokeWidth="3" />

      {/* CD-ROM disc */}
      <ellipse cx="52" cy="170" rx="18" ry="12" fill="#dfdfdf" stroke="#000000" strokeWidth="2" />
      <path d="M36,169 Q52,160 68,171" fill="none" stroke="#00ffff" strokeWidth="2" />
      <path d="M38,173 Q52,180 66,169" fill="none" stroke="#ff00ff" strokeWidth="2" />
      <ellipse cx="52" cy="170" rx="4" ry="2.5" fill="#008080" stroke="#000000" strokeWidth="1.5" />

      {/* Floppy disks */}
      <g>
        <polygon points="84,142 104,150 116,144 96,136" fill="#dfdfdf" stroke="#000000" strokeWidth="2" />
        <rect x="92" y="139" width="9" height="6" fill="#808080" stroke="#000000" strokeWidth="1" />
      </g>
      <g>
        <polygon points="80,156 100,164 112,158 92,150" fill="#dfdfdf" stroke="#000000" strokeWidth="2" />
        <rect x="88" y="153" width="9" height="6" fill="#808080" stroke="#000000" strokeWidth="1" />
      </g>
      <g>
        <polygon points="90,174 110,182 122,176 102,168" fill="#dfdfdf" stroke="#000000" strokeWidth="2" />
        <rect x="98" y="171" width="9" height="6" fill="#808080" stroke="#000000" strokeWidth="1" />
      </g>
      <g>
        <polygon points="82,196 102,204 114,198 94,190" fill="#dfdfdf" stroke="#000000" strokeWidth="2" />
        <rect x="90" y="193" width="9" height="6" fill="#808080" stroke="#000000" strokeWidth="1" />
      </g>

      {/* Registration card + pencil */}
      <polygon points="48,214 78,226 94,218 64,206" fill="#ffffff" stroke="#000000" strokeWidth="2" />
      <line x1="60" y1="212" x2="78" y2="219" stroke="#000080" strokeWidth="1.5" />
      <line x1="56" y1="216" x2="72" y2="222" stroke="#808080" strokeWidth="1.5" />
      <line x1="52" y1="202" x2="76" y2="214" stroke="#ffcc00" strokeWidth="4" strokeLinecap="round" />
      <line x1="52" y1="202" x2="76" y2="214" stroke="#000000" strokeWidth="1.5" />
    </svg>
  )
}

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
              <WizardSetupArt />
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
