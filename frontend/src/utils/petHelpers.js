export const PET_REPLIES = [
  '*happy paperclip noises*',
  'Thanks! That wire massage helped.',
  "It looks like you're procrastinating. Need help?",
  'Stop tickling my loop!',
  'Beep boop! Happiness vibes increased.',
]

export const DEATH_MESSAGES = {
  hunger:
    "Your pet couldn't survive starvation and moved to the Recycle Bin.\n\nTry again and don't forget to feed it files!",
  fatigue:
    'Your pet collapsed from exhaustion and moved to the Recycle Bin.\n\nTry again and let it sleep in time!',
  boredom:
    'Your pet died of extreme boredom and moved to the Recycle Bin.\n\nTry again and play more games together!',
}

export const FALLBACK_QUICK_FILES = [
  'notes.txt',
  'photo.png',
  'report_2026.pdf',
  'essay.docx',
  'backup.zip',
]

export function clampPercent(value) {
  const num = Number(value)
  if (!Number.isFinite(num)) return 0
  return Math.max(0, Math.min(100, Math.round(num * 10) / 10))
}

export function toDisplayStats(stats) {
  if (!stats) {
    return { food: 0, energy: 0, happiness: 0 }
  }

  const rawFood =
    stats.saturation !== undefined && stats.saturation !== null
      ? stats.saturation
      : stats.hunger !== undefined && stats.hunger !== null
        ? 100 - stats.hunger
        : 0

  const rawEnergy =
    stats.energy !== undefined && stats.energy !== null
      ? stats.energy
      : stats.fatigue !== undefined && stats.fatigue !== null
        ? 100 - stats.fatigue
        : 0

  return {
    food: clampPercent(rawFood),
    energy: clampPercent(rawEnergy),
    happiness: clampPercent(stats.happiness),
  }
}

export function getBarColor(percent) {
  if (percent >= 60) return 'var(--status-good)'
  if (percent >= 30) return 'var(--status-warning)'
  return 'var(--status-danger)'
}

export function getPetLevel(pet) {
  if (!pet?.created_at) return 1
  const createdMs = Date.parse(pet.created_at)
  const endMs = pet.died_at ? Date.parse(pet.died_at) : Date.now()
  if (!Number.isFinite(createdMs) || !Number.isFinite(endMs)) return 1
  const minutes = Math.max(0, (endMs - createdMs) / 60000)
  return 1 + Math.floor(minutes / 10)
}

export function getPetStageName(level) {
  if (level < 5) return 'Baby'
  if (level < 10) return 'Kid'
  if (level < 20) return 'Teen'
  if (level < 35) return 'Adult'
  return 'Elder'
}

export function extractExtension(filename) {
  const token = String(filename || '').trim().toLowerCase()
  if (!token) return ''
  if (token.startsWith('.') && token.indexOf('.', 1) === -1) {
    return token.slice(1)
  }
  if (token.includes('.')) {
    return token.split('.').pop() || ''
  }
  return token
}

export function findFoodByFilename(filename, foods) {
  const ext = extractExtension(filename)
  if (!ext) return null
  return foods.find((food) => food.extensions.includes(ext)) || null
}

export function formatFoodEffect(food) {
  if (!food) return ''
  const restored = food.saturation_restored ?? food.hunger_restored ?? 0
  const parts = [`+${restored}% Food`]
  if (food.effects?.happiness) {
    const sign = food.effects.happiness > 0 ? '+' : ''
    parts.push(`${sign}${food.effects.happiness}% Happy`)
  }
  if (food.effects?.energy) {
    const sign = food.effects.energy > 0 ? '+' : ''
    parts.push(`${sign}${food.effects.energy}% Energy`)
  }
  return parts.join(', ')
}

export function getContextualTip(pet, displayStats) {
  if (!pet) return 'Tip: Extract clippy.zip to start!'
  if (!pet.is_alive) return 'Tip: Click Restart (New Pet) to extract a fresh Clippy.'
  if (displayStats.food < 30) return 'Tip: Clippy is starving! Drop a .pdf or .zip file to feed it.'
  if (displayStats.energy < 30) return 'Tip: Energy is critical! Click Sleep to recharge.'
  if (displayStats.happiness < 30) return 'Tip: Clippy is bored! Play Games or pet it.'
  return 'Tip: Drag & drop any file onto Clippy or Feed_Box.exe to feed!'
}
