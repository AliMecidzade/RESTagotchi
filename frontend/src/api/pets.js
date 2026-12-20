const CLIENT_KEY_STORAGE = 'restagotchi_client_key'
const KEY_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const KEY_PATTERN = /^[A-Za-z0-9_-]{8,64}$/

function generateClientKey() {
  const bytes = new Uint8Array(12)
  globalThis.crypto.getRandomValues(bytes)
  const chars = Array.from(bytes, (b) => KEY_ALPHABET[b % KEY_ALPHABET.length])
  return `CLIP-${chars.slice(0, 4).join('')}-${chars.slice(4, 8).join('')}-${chars.slice(8, 12).join('')}`
}

function normalizeClientKey(rawKey) {
  if (typeof rawKey !== 'string') return null
  const clean = rawKey.trim().toUpperCase()
  return KEY_PATTERN.test(clean) ? clean : null
}

function readUrlKey() {
  const rawHash = window.location.hash.startsWith('#')
    ? window.location.hash.slice(1)
    : window.location.hash
  if (!rawHash) return null
  const params = new URLSearchParams(rawHash)
  const candidate = normalizeClientKey(params.get('key'))
  if (!candidate) return null
  params.delete('key')
  const nextHash = params.toString()
  const cleanUrl = `${window.location.pathname}${window.location.search}${nextHash ? `#${nextHash}` : ''}`
  window.history.replaceState({}, '', cleanUrl)
  return candidate
}

export function getClientKey() {
  const fromUrl = readUrlKey()
  if (fromUrl) {
    window.localStorage.setItem(CLIENT_KEY_STORAGE, fromUrl)
    return fromUrl
  }
  const existing = normalizeClientKey(window.localStorage.getItem(CLIENT_KEY_STORAGE))
  if (existing) {
    return existing
  }
  const created = generateClientKey()
  window.localStorage.setItem(CLIENT_KEY_STORAGE, created)
  return created
}

export function setClientKey(rawKey) {
  const normalized = normalizeClientKey(rawKey)
  if (!normalized) {
    throw new Error('Invalid sync key format')
  }
  window.localStorage.setItem(CLIENT_KEY_STORAGE, normalized)
  return normalized
}

export function resetClientKey() {
  const created = generateClientKey()
  window.localStorage.setItem(CLIENT_KEY_STORAGE, created)
  return created
}

export function getSyncLink() {
  return `${window.location.origin}/#key=${encodeURIComponent(getClientKey())}`
}

async function parseJsonSafe(response) {
  const text = await response.text()
  if (!text) return {}
  try {
    return JSON.parse(text)
  } catch {
    return { _nonJson: true }
  }
}

async function requestJson(url, options, fallbackError) {
  let response
  const requestOptions = {
    ...options,
    headers: {
      'X-Client-Id': getClientKey(),
      ...(options?.headers || {}),
    },
  }

  try {
    response = await fetch(url, requestOptions)
  } catch {
    throw new Error('Cannot reach the server. Is Flask running?')
  }

  const data = await parseJsonSafe(response)

  if (!response.ok) {
    const message =
      data && typeof data.error === 'string' && data.error
        ? data.error
        : `${fallbackError} (HTTP ${response.status})`
    const error = new Error(message)
    if (data && data.pet) {
      error.pet = data.pet
    }
    throw error
  }

  return data
}

// Anchor the server's remaining time to the local clock, including cached pets.
function withWakeTime(pet) {
  if (!pet?.is_sleeping) return pet
  return { ...pet, wakeAt: Date.now() + pet.sleep_remaining_seconds * 1000 }
}

export function getPets() {
  return requestJson('/api/pets', undefined, 'Failed to load pets').then(
    (pets) => Array.isArray(pets) ? pets.map(withWakeTime) : pets
  )
}

export function getFoods() {
  return requestJson('/api/foods', undefined, 'Failed to load foods')
}

export function createPet(name) {
  return requestJson(
    '/api/pets',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name }),
    },
    'Failed to create pet'
  )
}

export function getPet(petId) {
  return requestJson(`/api/pets/${petId}`, undefined, 'Failed to refresh stats').then(withWakeTime)
}

export function deletePet(petId) {
  return requestJson(
    `/api/pets/${petId}`,
    { method: 'DELETE' },
    'Failed to delete pet'
  )
}

export function performAction(petId, actionName, payload) {
  const options = { method: 'POST' }
  if (actionName === 'eat') {
    options.headers = { 'Content-Type': 'application/json' }
    options.body = JSON.stringify({ file: payload })
  } else if (actionName === 'play' && payload) {
    options.headers = { 'Content-Type': 'application/json' }
    options.body = JSON.stringify({ result: payload })
  }
  return requestJson(
    `/api/pets/${petId}/actions/${actionName}`,
    options,
    'Action failed'
  ).then(withWakeTime)
}
