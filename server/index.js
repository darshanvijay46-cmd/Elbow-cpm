import { createServer } from 'node:http'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dataDir = path.join(root, 'server', 'data')
const dataFile = path.join(dataDir, 'records.json')
const emptyState = () => ({ doctors: [], patients: [], sessions: [], notifications: [], readNotifIds: [] })
let revision = 0
let writeQueue = Promise.resolve()

async function readState() {
  try {
    const saved = JSON.parse(await readFile(dataFile, 'utf8'))
    revision = Number(saved.revision) || 0
    return { ...emptyState(), ...saved }
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
    return emptyState()
  }
}

const server = createServer(async (req, res) => {
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean)
  const requestOrigin = req.headers.origin
  if (requestOrigin && allowedOrigins.includes(requestOrigin)) {
    res.setHeader('Access-Control-Allow-Origin', requestOrigin)
    res.setHeader('Vary', 'Origin')
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, PUT, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')
  if (req.method === 'OPTIONS') { res.writeHead(204).end(); return }
  if (req.url === '/api/health' && req.method === 'GET') {
    res.writeHead(200).end(JSON.stringify({ ok: true }))
    return
  }
  if (req.url === '/api/state' && req.method === 'GET') {
    try { const state = await readState(); res.writeHead(200).end(JSON.stringify({ ...state, revision })) }
    catch { res.writeHead(500).end(JSON.stringify({ error: 'Could not read backend data.' })) }
    return
  }
  if (req.url === '/api/state' && req.method === 'PUT') {
    try {
      let body = ''
      for await (const chunk of req) body += chunk
      if (body.length > 5_000_000) { res.writeHead(413).end(JSON.stringify({ error: 'Request too large.' })); return }
      const parsed = JSON.parse(body)
      const operation = writeQueue.then(async () => {
      const current = await readState()
      const state = emptyState()
      for (const key of Object.keys(state)) {
        const incoming = Array.isArray(parsed[key]) ? parsed[key] : []
        if (!['doctors', 'patients', 'sessions', 'notifications'].includes(key)) { state[key] = incoming; continue }
        const merged = new Map(current[key].map((row) => [String(row.id), row]))
        for (const row of incoming) {
          const id = String(row.id)
          const existing = merged.get(id)
          if (!existing) { merged.set(id, { ...row, _version: 1 }); continue }
          const stripVersion = ({ _version, ...item }) => item
          if (JSON.stringify(stripVersion(row)) === JSON.stringify(stripVersion(existing))) continue
          if (row._version != null && Number(row._version) < (Number(existing._version) || 0)) continue
          merged.set(id, { ...row, _version: (Number(existing._version) || 0) + 1 })
        }
        state[key] = [...merged.values()]
      }
      const changed = Object.keys(state).some((key) => JSON.stringify(state[key]) !== JSON.stringify(current[key]))
      if (changed) revision += 1
      state.revision = revision
      await mkdir(dataDir, { recursive: true })
      await writeFile(dataFile, `${JSON.stringify(state, null, 2)}\n`)
      return revision
      })
      writeQueue = operation.catch(() => {})
      const savedRevision = await operation
      res.writeHead(200).end(JSON.stringify({ ok: true, revision: savedRevision }))
    } catch {
      res.writeHead(400).end(JSON.stringify({ error: 'Invalid backend state.' }))
    }
    return
  }
  res.writeHead(404).end(JSON.stringify({ error: 'Not found.' }))
})

const port = Number(process.env.PORT || process.env.API_PORT || 3001)
server.listen(port, '0.0.0.0', () => console.log(`ELBOW CPM API listening on port ${port}`))
