import { getBarColor, getContextualTip } from '../utils/petHelpers'

function StatsWindow({ pet, displayStats, level, isSleeping }) {
  return (
    <section className="win-window stats-window" aria-label="Clippy stats">
      <div className="win-titlebar">
        <span>Clippy_Stats.exe</span>
      </div>

      <div className="stats-window__body">
        <p className="stats-window__name">Name: {pet.name}</p>
        <p className="stats-window__age">Age: {level} LVL</p>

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
              <span className="stat-row__boost">+50% Energy ⚡</span>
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
          <span>{getContextualTip(pet, displayStats)}</span>
        </div>
      </div>
    </section>
  )
}

export default StatsWindow
