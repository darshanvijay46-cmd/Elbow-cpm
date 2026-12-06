import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { fetchESP32Data } from './esp32'
import { loadBackendState, saveBackendState } from './backend'

const Ctx = createContext(null)
export const useCPM = () => useContext(Ctx)
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))

export function useLiveFrame(cb) {
  const { live } = useCPM()
  const ref = useRef(cb)
  ref.current = cb
  useEffect(() => {
    let raf
    const loop = () => { ref.current(live.current); raf = requestAnimationFrame(loop) }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [live])
}

const defaultRx = { min: 15, max: 105, freq: 5, duration: 15 }

export function CPMProvider({ children }) {
  const [role, setRole] = useState(null)
  const [backendReady, setBackendReady] = useState(false)
  const backendRevision = useRef(null)
  
  // Doctors State
  const [doctors, setDoctors] = useState([])
  const [currentDoctorId, setCurrentDoctorId] = useState('')

  const currentDoctor = useMemo(() => {
    return doctors.find((d) => d.id === currentDoctorId) || doctors[0] || null
  }, [doctors, currentDoctorId])

  const addDoctor = useCallback((newDoc) => {
    const id = 'DOC-' + Date.now().toString(36).toUpperCase()
    const doc = {
      id,
      name: newDoc.name || 'Dr. New Specialist',
      short: newDoc.short || (newDoc.name ? 'Dr. ' + newDoc.name.replace(/^Dr\.\s*/i, '').split(' ')[0] : 'Dr. Specialist'),
      role: newDoc.role || 'Physiotherapist',
      clinic: newDoc.clinic || 'Rehabilitation Center',
      email: newDoc.email || '',
      phone: newDoc.phone || ''
    }
    setDoctors((prev) => [...prev, doc])
    setCurrentDoctorId((current) => current || id)
    return doc
  }, [])

  const registerDoctor = useCallback(async (newDoc) => {
    const state = await loadBackendState()
    const doctors = Array.isArray(state.doctors) ? state.doctors : []
    const email = newDoc.email.trim().toLowerCase()
    if (doctors.some((doctor) => doctor.email?.trim().toLowerCase() === email)) {
      throw new Error('A doctor account already uses this email.')
    }

    const doctor = {
      id: 'DOC-' + Date.now().toString(36).toUpperCase(),
      name: newDoc.name.trim(),
      short: 'Dr. ' + newDoc.name.trim().replace(/^Dr\.\s*/i, '').split(' ')[0],
      role: 'Physiotherapist',
      clinic: newDoc.clinic.trim() || 'Rehabilitation Center',
      email,
      phone: newDoc.phone?.trim() || ''
    }
    await saveBackendState({ ...state, doctors: [...doctors, doctor] })

    const savedState = await loadBackendState()
    setDoctors(Array.isArray(savedState.doctors) ? savedState.doctors : [])
    setCurrentDoctorId(doctor.id)
    setRole('therapist')
    const savedDoctors = Array.isArray(savedState.doctors) ? savedState.doctors : []
    const savedPatients = (Array.isArray(savedState.patients) ? savedState.patients : []).map((patient) => patient.assignedDoctorId || !savedDoctors[0]?.id ? patient : { ...patient, assignedDoctorId: savedDoctors[0].id })
    setPatients(savedPatients)
    setSelectedId(savedPatients[0]?.id || '')
    setLog(Array.isArray(savedState.sessions) ? savedState.sessions : [])
    setNotifications(Array.isArray(savedState.notifications) ? savedState.notifications : [])
    setReadNotifIds(Array.isArray(savedState.readNotifIds) ? savedState.readNotifIds : [])
    backendRevision.current = Number(savedState.revision) || 0
    setBackendReady(true)
    return doctor
  }, [])

  const [patients, setPatients] = useState([])
  const [selectedId, setSelectedId] = useState('')

  const [query, setQuery] = useState('')
  const selPatient = useMemo(() => patients.find((p) => p.id === selectedId) || null, [patients, selectedId])

  const [settings, setSettings] = useState(() => selPatient ? { ...selPatient.rx } : { ...defaultRx })
  const [prefs, setPrefs] = useState({ safeMax: 140, sound: true, autoReport: false, speed: 1 })
  const [connection, setConnection] = useState({ connected: false, lastSeen: 0, sensorStatus: 'DISCONNECTED', latency: 0 })
  const connectionRef = useRef(connection)

  const [snap, setSnap] = useState({
    angle: 0, measured: 0, angle1: 0, angle2: 0, difference: 0,
    sensorStatus: 'DISCONNECTED', deviceOnline: false, target: defaultRx.max,
    elapsed: 0, cycles: 0, status: 'idle', freq: 0, clock: 0, latency: 0,
    activePatientId: null
  })
  const [history, setHistory] = useState([])
  
  const [log, setLog] = useState([])

  // Notifications State with open/checked out tracking
  const [notifications, setNotifications] = useState([])
  const [readNotifIds, setReadNotifIds] = useState([])

  useEffect(() => {
    for (const key of ['elbow-cpm-doctors', 'elbow-cpm-patients', 'elbow-cpm-session-log', 'elbow-cpm-notifs', 'elbow-cpm-notifs-read']) {
      localStorage.removeItem(key)
    }
    let active = true
    const sync = async () => {
      try {
        const state = await loadBackendState()
        if (!active) return
        const revision = Number(state.revision) || 0
        if (revision === backendRevision.current) return
        const nextDoctors = Array.isArray(state.doctors) ? state.doctors : []
        const nextPatients = (Array.isArray(state.patients) ? state.patients : []).map((patient) => patient.assignedDoctorId || !nextDoctors[0]?.id ? patient : { ...patient, assignedDoctorId: nextDoctors[0].id })
        setDoctors(nextDoctors)
        setCurrentDoctorId((current) => nextDoctors.some((d) => d.id === current) ? current : (nextDoctors[0]?.id || ''))
        setPatients(nextPatients)
        setSelectedId((current) => nextPatients.some((p) => p.id === current) ? current : (nextPatients[0]?.id || ''))
        setSettings((current) => {
          const patient = nextPatients.find((p) => p.id === selectedRef.current) || nextPatients[0]
          return patient?.rx ? { ...defaultRx, ...patient.rx } : current
        })
        setLog(Array.isArray(state.sessions) ? state.sessions : [])
        setNotifications(Array.isArray(state.notifications) ? state.notifications : [])
        setReadNotifIds(Array.isArray(state.readNotifIds) ? state.readNotifIds : [])
        backendRevision.current = revision
        setBackendReady(true)
      } catch (error) {
        console.error('Unable to sync clinic records with backend:', error)
      }
    }
    sync()
    const poll = window.setInterval(sync, 2000)
    return () => { active = false; window.clearInterval(poll) }
  }, [])

  useEffect(() => {
    if (!backendReady) return
    const timer = window.setTimeout(() => {
      saveBackendState({ doctors, patients, sessions: log, notifications, readNotifIds })
        .catch((error) => console.error('Unable to save clinic records to backend:', error))
    }, 150)
    return () => window.clearTimeout(timer)
  }, [backendReady, doctors, patients, log, notifications, readNotifIds])

  const markNotifRead = useCallback((id) => {
    setReadNotifIds((prev) => {
      if (prev.includes(id)) return prev
      return [...prev, id]
    })
  }, [])

  const markAllNotifsRead = useCallback(() => {
    setReadNotifIds(notifications.map((n) => n.id))
  }, [notifications])

  const [toasts, setToasts] = useState([])

  const live = useRef({
    angle: 0, angle2: 0, difference: 0, target: defaultRx.max, hold: defaultRx.max,
    min: defaultRx.min, max: defaultRx.max, freq: defaultRx.freq, duration: defaultRx.duration,
    phase: 0, elapsed: 0, cycles: 0, status: 'idle', freqMeas: 0, speed: 1, clock: 0,
    activePatientId: null, activeScheduleId: null
  })

  const selectedRef = useRef(selectedId)
  selectedRef.current = selectedId

  const notify = useCallback((message, tone = 'ink') => {
    const id = Math.random().toString(36).slice(2)
    setToasts((t) => [...t.slice(-3), { id, message, tone }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3800)
  }, [])

  const addPatientNotification = useCallback((patient, title, body, type = 'session') => {
    if (!patient) return
    const notification = {
      id: `N-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      patientId: patient.id,
      title,
      body,
      type,
      time: new Date().toISOString(),
      tone: 'lime'
    }
    setNotifications((items) => [notification, ...items])
  }, [])

  const schedulePatientSession = useCallback((patientId, sessionAt, plan = 'CPM therapy') => {
    const patient = patients.find((item) => item.id === patientId)
    if (!patient || !sessionAt || new Date(sessionAt).getTime() <= Date.now()) {
      notify('Choose a future date and time for the session.', 'ember')
      return false
    }
    const item = {
      id: `SCH-${Date.now().toString(36).toUpperCase()}`,
      scheduledAt: new Date(sessionAt).toISOString(),
      plan: plan.trim() || 'CPM therapy',
      status: 'Scheduled',
      createdAt: new Date().toISOString()
    }
    setPatients((rows) => rows.map((row) => {
      if (row.id !== patientId) return row
      const scheduledSessions = [item, ...(row.scheduledSessions || [])]
      const next = scheduledSessions.filter((session) => session.status === 'Scheduled' && new Date(session.scheduledAt).getTime() > Date.now()).sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime())[0]
      return { ...row, status: row.status === 'In session' ? row.status : 'Scheduled', scheduledSessions, next: next ? new Date(next.scheduledAt).toLocaleString() : 'Not scheduled' }
    }))
    addPatientNotification(patient, 'A therapy session was scheduled', `${item.plan} · ${new Date(item.scheduledAt).toLocaleString()}`, 'session_scheduled')
    notify(`Session scheduled for ${patient.name}.`, 'lime')
    return true
  }, [patients, addPatientNotification, notify])

  const alertPatientSession = useCallback((patientId, sessionId) => {
    const patient = patients.find((item) => item.id === patientId)
    const session = patient?.scheduledSessions?.find((item) => item.id === sessionId)
    if (!patient || !session) return
    addPatientNotification(patient, 'Reminder: therapy session', `${session.plan} · ${new Date(session.scheduledAt).toLocaleString()}. Open your Session tab to join.`, 'session_reminder')
    notify(`Session reminder sent to ${patient.name}.`, 'lime')
  }, [patients, addPatientNotification, notify])

  const joinPatientSession = useCallback((patientId) => {
    const patient = patients.find((item) => item.id === patientId)
    if (!patient || patient.status !== 'In session') return false
    const joinedAt = new Date().toISOString()
    setPatients((rows) => rows.map((item) => item.id === patientId ? { ...item, sessionJoinedAt: joinedAt } : item))
    setNotifications((items) => [{
      id: `N-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      patientId,
      title: `${patient.name} joined the session`,
      body: 'The patient opened the session view.',
      type: 'patient_joined',
      time: joinedAt,
      tone: 'lime'
    }, ...items])
    notify('You joined your therapist’s session view.', 'lime')
    return true
  }, [patients, notify])

  const createPatientBill = useCallback((patientId, bill) => {
    const amount = Math.max(0, Number(bill.amount) || 0)
    if (!amount || !bill.title?.trim()) return false
    const invoice = {
      id: `INV-${Date.now().toString(36).toUpperCase()}`,
      title: bill.title.trim(),
      amount,
      dueDate: bill.dueDate || '',
      createdAt: new Date().toISOString(),
      status: 'Unpaid'
    }
    setPatients((rows) => rows.map((patient) => {
      if (patient.id !== patientId) return patient
      const fees = patient.fees || { total: 0, paid: 0, payments: [] }
      return { ...patient, fees: { ...fees, total: (Number(fees.total) || 0) + amount, invoices: [invoice, ...(fees.invoices || [])] } }
    }))
    const patient = patients.find((item) => item.id === patientId)
    addPatientNotification(patient, 'New bill available', `${invoice.title} · ₹${amount.toLocaleString('en-IN')}`, 'billing')
    notify('Bill added to the patient ledger.', 'lime')
    return true
  }, [patients, addPatientNotification, notify])

  // Sync settings into live
  useEffect(() => {
    const L = live.current
    L.min = settings.min
    L.max = settings.max
    L.freq = settings.freq
    L.duration = settings.duration
  }, [settings])

  useEffect(() => {
    live.current.speed = prefs.speed
  }, [prefs.speed])

  // Finish session
  const finish = useCallback((kind) => {
    const L = live.current
    if (L.status === 'idle') return
    const currentActivePatientId = L.activePatientId || selectedRef.current
    const p = patients.find((x) => x.id === currentActivePatientId)
    const patName = p ? p.name : 'Patient'

    if (L.elapsed > 4) {
      const newSession = {
        id: 'S-' + Math.floor(1000 + Math.random() * 9000),
        patientId: currentActivePatientId,
        patient: patName,
        createdAt: new Date().toISOString(),
        when: 'Today, ' + new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
        minutes: Math.max(1, Math.round(L.elapsed / 60)),
        cycles: L.cycles,
        min: L.min,
        max: L.max,
        status: kind === 'completed' ? 'Completed' : kind === 'estop' ? 'Emergency stop' : 'Ended early'
      }
      setLog((l) => [newSession, ...l])
    }

    // Set device to offline for this patient and mark status
    setPatients((prevList) =>
      prevList.map((pt) => {
        if (pt.id === currentActivePatientId) {
          const scheduledSessions = (pt.scheduledSessions || []).map((session) => session.id === L.activeScheduleId
            ? { ...session, status: kind === 'completed' ? 'Completed' : 'Ended', finishedAt: new Date().toISOString() }
            : session)
          return {
            ...pt,
            device: 'offline', // Device goes offline to respective patient
            status: kind === 'completed' ? 'Completed' : 'Idle',
            scheduledSessions,
            last: 'Today, ' + new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
          }
        }
        return pt
      })
    )

    // In-app notification regarding session completion.
    const newNotifId = Date.now()
    setNotifications((prev) => [
      {
        id: newNotifId,
        patientId: currentActivePatientId,
        type: 'session_completed',
        title: `${patName} completed session`,
        body: `Continuous passive motion session of ${Math.max(1, Math.round(L.elapsed / 60))} min finished. Device disconnected and offline.`,
        time: 'Just now',
        tone: kind === 'completed' ? 'lime' : 'ember'
      },
      ...prev
    ])

    const cyc = L.cycles
    L.status = 'idle'
    L.hold = L.min
    L.phase = 0
    L.elapsed = 0
    L.cycles = 0
    L.activePatientId = null
    L.activeScheduleId = null

    if (kind === 'completed') notify(`Session complete — ${cyc} cycles delivered. Device set to offline.`, 'lime')
    else if (kind === 'ended') notify('Session ended. Device offline.', 'ink')
  }, [patients, notify])

  // ESP32 sensor polling
  useEffect(() => {
    let active = true
    let timer
    let controller
    const poll = async () => {
      const started = performance.now()
      controller = new AbortController()
      const timeout = setTimeout(() => controller.abort(), 1000)
      try {
        const data = await fetchESP32Data({ signal: controller.signal })
        if (!active) return
        const latency = Math.round(performance.now() - started)
        const L = live.current
        L.angle = data.angle
        const nextConnection = { connected: true, lastSeen: Date.now(), sensorStatus: data.status, latency }
        connectionRef.current = nextConnection
        setConnection(nextConnection)
      } catch (error) {
        if (active) {
          const nextConnection = { ...connectionRef.current, connected: false, sensorStatus: 'DISCONNECTED' }
          connectionRef.current = nextConnection
          setConnection(nextConnection)
        }
      } finally {
        clearTimeout(timeout)
        if (active) timer = setTimeout(poll, 250)
      }
    }
    poll()
    return () => { active = false; clearTimeout(timer); controller?.abort() }
  }, [])

  // Animation frame loop
  useEffect(() => {
    let raf, last = performance.now(), pubSnap = 0, pubHist = 0
    const loop = (now) => {
      const dt = Math.min(0.1, (now - last) / 1000); last = now
      const L = live.current
      L.clock += dt
      if (L.status === 'running') {
        const sdt = dt * L.speed
        L.phase += (L.freq / 60) * sdt
        L.elapsed += sdt
        L.cycles = Math.max(L.cycles, Math.floor(L.phase))
        L.target = L.min + (L.max - L.min) * (0.5 - 0.5 * Math.cos(2 * Math.PI * L.phase))
        if (!connectionRef.current.connected) {
          L.angle = L.target
        }
        if (L.elapsed >= L.duration * 60) finish('completed')
      } else if (L.status === 'idle') {
        L.target = L.hold
      } else if (L.status === 'estop') {
        L.target = L.angle
      }

      const fTarget = L.status === 'running' ? L.freq * (1 + 0.05 * Math.sin(L.clock * 1.3) + 0.025 * Math.sin(L.clock * 5.1)) : 0
      L.freqMeas += (fTarget - L.freqMeas) * (1 - Math.exp(-dt * 4))
      pubSnap += dt; pubHist += dt

      if (pubSnap >= 0.1) {
        pubSnap = 0
        const link = connectionRef.current
        setSnap({
          angle: L.angle,
          measured: L.angle,
          angle1: L.angle,
          angle2: L.angle2 || 0,
          difference: L.difference || 0,
          sensorStatus: link.connected ? link.sensorStatus : 'DISCONNECTED',
          deviceOnline: link.connected || L.status === 'running',
          target: L.target,
          elapsed: L.elapsed,
          cycles: L.cycles,
          status: L.status,
          freq: L.freqMeas,
          clock: L.clock,
          latency: link.connected ? link.latency : 0,
          activePatientId: L.activePatientId
        })
      }
      if (pubHist >= 0.2) {
        pubHist = 0
        setHistory((h) => {
          const n = h.length ? h[h.length - 1].i + 1 : 0
          const next = [...h, { i: n, angle: +L.angle.toFixed(1), angle2: +(L.angle2 || 0).toFixed(1), difference: +(L.difference || 0).toFixed(1), target: +L.target.toFixed(1), freq: +L.freqMeas.toFixed(2) }]
          return next.length > 120 ? next.slice(next.length - 120) : next
        })
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [finish])

  const canEdit = role === 'therapist'

  const updateSetting = useCallback((key, value) => {
    if (role !== 'therapist') { notify('Only your physiotherapist can change treatment parameters.', 'ember'); return }
    setSettings((s) => {
      const n = { ...s }
      if (key === 'min') n.min = clamp(value, 0, s.max - 10)
      else if (key === 'max') n.max = clamp(value, s.min + 10, prefs.safeMax)
      else n[key] = value
      const L = live.current
      if (key === 'min') L.hold = n.min
      if (key === 'max') L.hold = n.max
      return n
    })
  }, [role, notify, prefs.safeMax])

  const selectPatient = useCallback((id) => {
    const p = patients.find((x) => x.id === id)
    if (!p) return
    if (live.current.status !== 'idle') finish('ended')
    setSelectedId(id)
    setSettings({ ...p.rx })
    const L = live.current
    L.min = p.rx.min; L.max = p.rx.max; L.freq = p.rx.freq; L.duration = p.rx.duration; L.hold = p.rx.max
  }, [patients, finish])

  // Adding a new patient
  const addPatient = useCallback((newPt) => {
    const id = 'P-' + Date.now().toString(36).toUpperCase()
    const createdPatient = {
      id,
      name: newPt.name || 'New Patient',
      email: (newPt.email || '').trim().toLowerCase(),
      assignedDoctorId: newPt.assignedDoctorId || currentDoctorId || '',
      age: Number(newPt.age) || 0,
      tone: Math.floor(Math.random() * 4),
      condition: newPt.condition || 'Post-operative rehabilitation',
      device: 'offline',
      status: 'Not scheduled',
      last: 'None',
      next: 'Not scheduled',
      rx: {
        min: Number(newPt.rxMin) || 15,
        max: Number(newPt.rxMax) || 105,
        freq: Number(newPt.rxFreq) || 5,
        duration: Number(newPt.rxDuration) || 15
      },
      rom: {
        start: Number(newPt.romStart) || 45,
        now: Number(newPt.romStart) || 45,
        goal: Number(newPt.romGoal) || 130
      },
      phone: newPt.phone || '',
      since: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
      fees: {
        total: Math.max(0, Number(newPt.feeTotal) || 0),
        paid: Math.max(0, Number(newPt.feePaid) || 0),
        currency: '₹',
        plan: newPt.feePlan || 'Therapy Plan',
        lastPayment: Number(newPt.feePaid) > 0 ? 'Today' : 'None',
        payments: Number(newPt.feePaid) > 0 ? [
          { id: 'TXN-' + Date.now().toString(36).toUpperCase(), date: 'Today', amount: Number(newPt.feePaid), method: 'UPI' }
        ] : []
      }
    }
    setPatients((prev) => [createdPatient, ...prev])
    setSelectedId(id)
    setSettings({ ...createdPatient.rx })
    notify(`Patient ${createdPatient.name} enrolled successfully`, 'lime')
    return createdPatient
  }, [notify, currentDoctorId])

  const assignPatientDoctor = useCallback((patientId, doctorId) => {
    setPatients((prev) => prev.map((patient) => patient.id === patientId ? { ...patient, assignedDoctorId: doctorId } : patient))
  }, [])

  const referPatientSession = useCallback((patientId, sessionId, doctorId) => {
    const sessionDate = (patients.find((patient) => patient.id === patientId)?.scheduledSessions || []).find((session) => session.id === sessionId)?.scheduledAt
    if (!sessionDate || !doctorId || doctorId === currentDoctorId) return false
    setPatients((prev) => prev.map((patient) => patient.id !== patientId ? patient : {
      ...patient,
      scheduledSessions: (patient.scheduledSessions || []).map((session) => session.id === sessionId ? { ...session, coveringDoctorId: doctorId } : session)
    }))
    notify('Session coverage assigned for that day.', 'lime')
    return true
  }, [patients, currentDoctorId, notify])

  const updateDoctor = useCallback((doctorId, changes) => {
    setDoctors((prev) => prev.map((doctor) => doctor.id === doctorId ? { ...doctor, ...changes } : doctor))
  }, [])

  const loginWithEmail = useCallback(async (nextRole, email) => {
    const state = await loadBackendState()
    const normalizedEmail = email.trim().toLowerCase()
    const accounts = nextRole === 'therapist' ? state.doctors || [] : state.patients || []
    const account = accounts.find((person) => person.email?.trim().toLowerCase() === normalizedEmail)
    if (!account) return false
    const nextDoctors = Array.isArray(state.doctors) ? state.doctors : []
    const nextPatients = (Array.isArray(state.patients) ? state.patients : []).map((patient) => patient.assignedDoctorId || !nextDoctors[0]?.id ? patient : { ...patient, assignedDoctorId: nextDoctors[0].id })
    setRole(nextRole)
    setDoctors(nextDoctors)
    setCurrentDoctorId(nextRole === 'therapist' ? account.id : (nextDoctors[0]?.id || ''))
    setPatients(nextPatients)
    setSelectedId(nextRole === 'patient' ? account.id : (nextPatients[0]?.id || ''))
    if (nextRole === 'patient' && account.rx) setSettings({ ...defaultRx, ...account.rx })
    setLog(Array.isArray(state.sessions) ? state.sessions : [])
    setNotifications(Array.isArray(state.notifications) ? state.notifications : [])
    setReadNotifIds(Array.isArray(state.readNotifIds) ? state.readNotifIds : [])
    backendRevision.current = Number(state.revision) || 0
    setBackendReady(true)
    return true
  }, [])

  // Pay fee for patient
  const recordPatientPayment = useCallback((patientId, amount, method = 'UPI') => {
    setPatients((prevList) =>
      prevList.map((pt) => {
        if (pt.id === patientId) {
          const currentFees = pt.fees || { total: 0, paid: 0, currency: '₹', plan: 'Therapy Plan', payments: [] }
          const newPaid = currentFees.paid + amount
          const newTxn = {
            id: 'TXN-' + Math.floor(100000 + Math.random() * 900000),
            date: new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
            amount,
            method
          }
          return {
            ...pt,
            fees: {
              ...currentFees,
              paid: newPaid,
              lastPayment: 'Today',
              payments: [newTxn, ...(currentFees.payments || [])]
            }
          }
        }
        return pt
      })
    )
    notify(`Payment of ₹${amount} recorded successfully`, 'lime')
  }, [notify])

  // Session start/pause/resume/end
  const start = useCallback(() => {
    const L = live.current
    if (L.status === 'estop') { notify('Reset the emergency stop first.', 'alert'); return }
    if (L.status !== 'idle') return

    const activePatId = selectedRef.current || (patients[0]?.id)
    if (!activePatId) {
      notify('Please select or add a patient first.', 'alert')
      return
    }

    const scheduled = (patients.find((patient) => patient.id === activePatId)?.scheduledSessions || [])
      .filter((session) => session.status === 'Scheduled' && Number.isFinite(new Date(session.scheduledAt).getTime()))
      .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime())
    const nextScheduledSession = scheduled.find((session) => new Date(session.scheduledAt).getTime() > Date.now())
    const scheduledSession = nextScheduledSession || scheduled[scheduled.length - 1]
    if (role === 'patient') {
      notify('Your therapist will start the session. You can join once it begins.', 'alert')
      return
    }
    setPatients((prev) => prev.map((p) => p.id === activePatId ? {
      ...p,
      device: 'connected',
      status: 'In session',
      sessionStartedAt: new Date().toISOString(),
      sessionJoinedAt: null,
      scheduledSessions: (p.scheduledSessions || []).map((session) => session.id === scheduledSession?.id ? { ...session, status: 'In session' } : session)
    } : p))

    L.activePatientId = activePatId
    L.activeScheduleId = scheduledSession?.id || null
    L.phase = 0
    L.elapsed = 0
    L.cycles = 0
    L.status = 'running'
    addPatientNotification(patients.find((patient) => patient.id === activePatId), 'Your therapy session has started', 'Your therapist started the CPM session. Open the Session tab to join.', 'session_started')
    notify('Session started · Real-time monitoring active', 'lime')
  }, [patients, role, notify, addPatientNotification])

  const pause = useCallback(() => {
    if (live.current.status === 'running') {
      live.current.status = 'paused'
      live.current.target = live.current.angle
      setPatients((prev) =>
        prev.map((p) => p.id === live.current.activePatientId ? { ...p, status: 'Paused' } : p)
      )
    }
  }, [])

  const resume = useCallback(() => {
    if (live.current.status === 'paused') {
      live.current.status = 'running'
      setPatients((prev) =>
        prev.map((p) => p.id === live.current.activePatientId ? { ...p, status: 'In session' } : p)
      )
    }
  }, [])

  const end = useCallback(() => finish('ended'), [finish])

  const estop = useCallback(() => {
    const L = live.current
    if (L.status === 'idle') { L.status = 'estop'; L.target = L.angle; notify('Emergency stop engaged — motor locked', 'alert'); return }
    finish('estop')
    L.status = 'estop'; L.target = L.angle
    notify('Emergency stop engaged — motor locked', 'alert')
  }, [finish, notify])

  const resetEstop = useCallback(() => {
    const L = live.current
    if (L.status === 'estop') { L.status = 'idle'; L.hold = L.angle; notify('System reset — ready', 'ink') }
  }, [notify])

  const setPref = useCallback((k, v) => {
    setPrefs((p) => ({ ...p, [k]: v }))
  }, [])

  const activePat = patients.find((p) => p.id === selectedId) || patients[0] || {
    id: 'NEW',
    name: 'No Patient Selected',
    age: 0,
    condition: 'Awaiting patient enrolment',
    device: 'offline',
    status: 'Idle',
    rx: defaultRx,
    rom: { start: 45, now: 45, goal: 130 },
    fees: { total: 0, paid: 0, currency: '₹', plan: 'None', payments: [] }
  }

  const clinicianPatients = useMemo(() => role !== 'therapist' ? patients : patients.filter((patient) =>
    patient.assignedDoctorId === currentDoctorId || (patient.scheduledSessions || []).some((session) => {
      if (session.coveringDoctorId !== currentDoctorId) return false
      return new Date(session.scheduledAt).toDateString() === new Date().toDateString()
    })
  ), [patients, role, currentDoctorId])
  const clinicianPatientIds = useMemo(() => new Set(clinicianPatients.map((patient) => patient.id)), [clinicianPatients])
  const clinicianLog = role === 'therapist' ? log.filter((entry) => clinicianPatientIds.has(entry.patientId)) : log
  const clinicianNotifications = role === 'therapist' ? notifications.filter((item) => !item.patientId || clinicianPatientIds.has(item.patientId)) : notifications
  const visibleSelected = role === 'therapist'
    ? (clinicianPatients.find((patient) => patient.id === selectedId) || clinicianPatients[0] || { ...activePat, id: '', name: 'No Patient Assigned', condition: 'No patients are assigned to this therapist' })
    : activePat

  const motor = { idle: 'Standby', running: 'Driving', paused: 'Holding', estop: 'Locked' }[snap.status]
  const isOnline = snap.status === 'running' || connection.connected
  const deviceStatus = !isOnline ? 'Offline' : snap.status === 'estop' ? 'Locked' : 'Connected'

  const value = {
    role, setRole, loginWithEmail, registerDoctor,
    doctors, currentDoctor, currentDoctorId, setCurrentDoctorId, addDoctor,
    patients: clinicianPatients, selected: visibleSelected, selectedId, selectPatient, addPatient, assignPatientDoctor, recordPatientPayment,
    schedulePatientSession, alertPatientSession, joinPatientSession, createPatientBill, referPatientSession, updateDoctor,
    query, setQuery,
    settings, updateSetting, canEdit,
    prefs: { ...prefs, deviceOnline: isOnline }, setPref,
    snap, history, live, log: clinicianLog, connection,
    esp32Status: connection.connected ? connection.sensorStatus : 'DISCONNECTED',
    notifications: clinicianNotifications, readNotifIds, markNotifRead, markAllNotifsRead,
    start, pause, resume, end, estop, resetEstop, notify, toasts, motor, deviceStatus
  }

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
