import cosmeticsIcon from '../assets/icons/Cosmetics.png'
import volumeIcon from '../assets/icons/volume yes.png'
import wallpaperIcon from '../assets/icons/wallpaper.png'

function DesktopIcons({
  isMuted,
  onOpenWallpapers,
  onOpenCosmetics,
  onToggleMute,
}) {
  return (
    <aside className="desktop-icons" aria-label="Desktop shortcuts">
      <button
        type="button"
        className="desktop-icon-btn"
        onClick={onOpenWallpapers}
      >
        <img src={wallpaperIcon} alt="" className="desktop-icon-btn__img" />
        <span className="desktop-icon-btn__label">Wallpapers</span>
      </button>

      <button
        type="button"
        className="desktop-icon-btn"
        onClick={onOpenCosmetics}
      >
        <img src={cosmeticsIcon} alt="" className="desktop-icon-btn__img" />
        <span className="desktop-icon-btn__label">Cosmetics</span>
      </button>

      <button
        type="button"
        className="desktop-icon-btn"
        onClick={onToggleMute}
      >
        <span
          className={`desktop-icon-btn__img-wrap ${
            isMuted ? 'desktop-icon-btn__img-wrap--muted' : ''
          }`}
        >
          <img src={volumeIcon} alt="" className="desktop-icon-btn__img" />
        </span>
        <span className="desktop-icon-btn__label">
          {isMuted ? 'Sound: Off' : 'Sound: On'}
        </span>
      </button>
    </aside>
  )
}

export default DesktopIcons
