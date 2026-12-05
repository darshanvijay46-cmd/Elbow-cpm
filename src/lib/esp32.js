/** Fetch and validate one telemetry sample from the ESP32 `/data` endpoint. */
export async function fetchESP32Data({ signal } = {}) {
  const baseUrl = (import.meta.env.VITE_ESP32_URL || '').replace(/\/$/, '')
  if (!baseUrl) throw new Error('VITE_ESP32_URL is not configured')
  // In development, Vite proxies this same-origin request to ESP32 to avoid browser CORS.
  const sensorUrl = import.meta.env.DEV ? '/data' : `${baseUrl}/data`

  const response = await fetch(sensorUrl, {
    signal,
    cache: 'no-store',
    headers: { Accept: 'application/json' }
  })
  if (!response.ok) throw new Error(`ESP32 returned HTTP ${response.status}`)

  const data = await response.json()
  const angle = data.angle ?? data.angle1
  if (typeof angle !== 'number' || !Number.isFinite(angle)) {
    throw new Error('ESP32 response is missing a valid angle')
  }

  return {
    angle,
    status: typeof data.status === 'string' ? data.status : 'UNKNOWN'
  }
}
