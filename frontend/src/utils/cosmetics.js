import beardHatImg from '../assets/Clippy brbd hat.png'
import hairClippyImg from '../assets/Clippy hair 2.png'
import hairImg from '../assets/Clippy hair.png'
import mustacheImg from '../assets/Clippy mustache.png'

export const COSMETIC_STORAGE_KEY = 'restagotchi_cosmetic'

export const COSMETICS = [
  {
    id: 'none',
    name: 'Classic Clippy',
    description: 'Original office assistant',
    layers: [],
  },
  {
    id: 'heisenberg',
    name: 'Heisenberg',
    description: 'Hat & Mustache',
    layers: [
      { id: 'beard-hat', src: beardHatImg, alt: 'Heisenberg hat' },
      { id: 'mustache', src: mustacheImg, alt: 'Handlebar mustache' },
    ],
  },
  {
    id: 'unicorn',
    name: 'Twilight Mane',
    description: 'Unicorn Hair & Horn',
    replaceSrc: hairClippyImg,
    replaceStyle: { transform: 'translate(0%, -15%) scale(1.18)' },
    previewIconOnly: true,
    layers: [{ id: 'hair', src: hairImg, alt: 'Unicorn mane and horn' }],
  },
]

export function getCosmeticById(id) {
  return COSMETICS.find((item) => item.id === id) || COSMETICS[0]
}
