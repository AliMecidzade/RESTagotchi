import { GOAL } from '../utils/cacheDrop'

const GAMES = [
  {
    id: 'pong',
    executable: 'Clippy_Pong.exe',
    icon: '🏓',
    getDescription: (petName) => `Classic Pong vs ${petName} • First to 3 wins`,
  },
  {
    id: 'mines',
    executable: 'Minesweeper.exe',
    icon: '\u2691',
    getDescription: () => 'Find 10 mines on a 9 x 9 grid',
  },
  {
    id: 'cache',
    executable: 'Cache_Drop.exe',
    icon: '\uD83D\uDCBE',
    getDescription: () => `Stack files and clear ${GOAL} rows`,
  },
]

function GamesModal({ petName, isFront, drag, onFocus, onClose, onSelectGame }) {
  return (
    <div
      className={`modal-overlay modal-overlay--desktop ${
        isFront ? 'modal-overlay--front' : ''
      }`}
    >
      <section
        className={`win-window games-window ${isFront ? 'win-window--front' : ''}`}
        aria-label="Games Menu"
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
          <span>Games_95.exe — Mini-Games</span>
          <button
            type="button"
            className="win-close-btn"
            onClick={onClose}
            aria-label="Close Games"
          >
            X
          </button>
        </div>

        <div className="games-window__body">
          <p className="games-window__prompt">Choose a game to play with {petName}:</p>

          <div className="games-list">
            {GAMES.map((game) => (
              <div key={game.id} className="games-item">
                <div className="games-item__info">
                  <div className="games-item__title">
                    {game.icon} {game.executable}
                  </div>
                  <div className="games-item__desc">{game.getDescription(petName)}</div>
                </div>
                <button
                  type="button"
                  className="win-btn games-item__btn"
                  onClick={() => onSelectGame(game.id)}
                >
                  Play
                </button>
              </div>
            ))}
          </div>

          <div className="games-window__tip">
            Win for +30% Happiness, lose for +12% (-10% Food, -12% Energy)
          </div>

          <div className="games-window__actions">
            <button
              type="button"
              className="win-btn win-btn--secondary games-window__close"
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

export default GamesModal
