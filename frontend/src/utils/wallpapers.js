import cloudsImg from '../assets/wallpapers/Clouds.png'
import creaturesImg from '../assets/wallpapers/Dangerous Creatures wallpaper.jpg'
import computerImg from '../assets/wallpapers/Inside your Computer wallpaper.jpg'
import davinciImg from '../assets/wallpapers/Leonardo da Vinci wallpaper.jpg'
import mysteryImg from '../assets/wallpapers/Mystery wallpaper.jpg'
import setupImg from '../assets/wallpapers/Setup.png'
import win98Img from '../assets/wallpapers/Windows 98 wallpaper.jpg'

export const WALLPAPER_STORAGE_KEY = 'restagotchi_wallpaper'

export const WALLPAPERS = [
  { id: 'teal', name: 'Classic Teal', image: null },
  { id: 'clouds', name: 'Clouds', image: cloudsImg },
  { id: 'win98', name: 'Windows 98', image: win98Img },
  { id: 'setup', name: 'Windows Setup', image: setupImg },
  { id: 'creatures', name: 'Dangerous Creatures', image: creaturesImg },
  { id: 'computer', name: 'Inside Computer', image: computerImg },
  { id: 'davinci', name: 'Leonardo da Vinci', image: davinciImg },
  { id: 'mystery', name: 'Mystery', image: mysteryImg },
]

export function getWallpaperById(id) {
  return WALLPAPERS.find((item) => item.id === id) || WALLPAPERS[0]
}
