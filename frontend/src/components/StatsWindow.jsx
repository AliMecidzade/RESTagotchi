import { getBarColor, getContextualTip, getPetStageName } from '../utils/petHelpers'

function StatsWindow({ pet, displayStats, level, isSleeping, isFront, drag, onFocus }) {
  return (
    <section
      className={`win-window stats-window ${isFront ? 'win-window--front' : ''}`}
      aria-label="Clippy stats"
      style={drag.style}
      onPointerDown={onFocus}
    >
      <div
        className={`win-titlebar win-titlebar--draggable ${
          drag.isDragging ? 'win-titlebar--dragging' : ''
        }`}
        onPointerDown={drag.handlePointerDown}
        onDoubleClick={drag.resetPosition}
      >
        <span>Clippy_Stats.exe</span>
      </div>

      <div className="stats-window__body">
        <p className="stats-window__name">Name: {pet.name}</p>
        <p className="stats-window__age">
          Age: {level} LVL ({getPetStageName(level)})
        </p>

        <div className="stat-row">
          <div className="stat-row__header">
            <span className="stat-row__label">Food ({displayStats.food}%)</span>
          </div>
          <div className="stat-track">
            <div
              className="stat-fill"
              style={{
                width: `${displayStats.food}%`,
                backgroundColor: getBarColor(displayStats.food),
              }}
            />
          </div>
        </div>

        <div className="stat-row">
          <div className="stat-row__header">
            <span className="stat-row__label">Energy ({displayStats.energy}%)</span>
            {isSleeping && pet.is_alive && (
              <span className="stat-row__boost">Recharging</span>
            )}
          </div>
          <div className="stat-track">
            <div
              className="stat-fill"
              style={{
                width: `${displayStats.energy}%`,
                backgroundColor: getBarColor(displayStats.energy),
              }}
            />
          </div>
        </div>

        <div className="stat-row">
          <div className="stat-row__header">
            <span className="stat-row__label">Happiness ({displayStats.happiness}%)</span>
          </div>
          <div className="stat-track">
            <div
              className="stat-fill"
              style={{
                width: `${displayStats.happiness}%`,
                backgroundColor: getBarColor(displayStats.happiness),
              }}
            />
          </div>
        </div>

        <div className="stats-tip-box">
          <span>{isSleeping ? 'Wake up any time to keep the energy restored so far.' : getContextualTip(pet, displayStats)}</span>
        </div>
      </div>
    </section>
  )
}

export default StatsWindow
