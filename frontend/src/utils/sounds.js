import windowCloseSound from '../assets/sounds/window-close.wav'
import windowOpenSound from '../assets/sounds/window-open.wav'

const SOUND_MAP = {
  open: windowOpenSound,
  close: windowCloseSound,
}

export function playWindowSound(type, isMuted) {
  if (isMuted) return
  const src = SOUND_MAP[type]
  if (!src) return

  try {
    const audio = new Audio(src)
    audio.volume = 0.65
    const result = audio.play()
    if (result && typeof result.catch === 'function') {
      result.catch(() => {})
    }
  } catch {
    // Ignore playback errors if browser blocks audio before user interaction
  }
}
