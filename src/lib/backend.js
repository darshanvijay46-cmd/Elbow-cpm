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

export async function sendVoiceSignal(roomId, from, signal) {
  const response = await fetch(`${API_BASE}/voice/${encodeURIComponent(roomId)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ from, signal })
  })
  if (!response.ok) throw new Error(`Voice signaling returned ${response.status}`)
  return response.json()
}

export async function pollVoiceSignals(roomId, participant, after) {
  const params = new URLSearchParams({ for: participant, after: String(after) })
  const response = await fetch(`${API_BASE}/voice/${encodeURIComponent(roomId)}?${params}`)
  if (!response.ok) throw new Error(`Voice signaling returned ${response.status}`)
  return response.json()
}
