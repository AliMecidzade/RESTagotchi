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
  try {
    response = await fetch(url, options)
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

export function getPets() {
  return requestJson('/api/pets', undefined, 'Failed to load pets')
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
  return requestJson(`/api/pets/${petId}`, undefined, 'Failed to refresh stats')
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
  )
}
