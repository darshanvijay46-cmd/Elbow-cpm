const API_BASE = import.meta.env.VITE_API_URL || '/api'

export async function loadBackendState() {
  const response = await fetch(`${API_BASE}/state`)
  if (!response.ok) throw new Error(`Backend returned ${response.status}`)
  return response.json()
}

export async function saveBackendState(state) {
  const response = await fetch(`${API_BASE}/state`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(state)
  })
  if (!response.ok) throw new Error(`Backend returned ${response.status}`)
  return response.json()
}
