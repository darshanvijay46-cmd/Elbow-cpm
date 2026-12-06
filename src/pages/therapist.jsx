import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ArrowUpRight, ChevronRight, Download, Cpu, Users, Radio, Clock, Zap, Wifi, ChevronDown, Moon, Sun, UserPlus, CreditCard, Stethoscope, Plus, CheckCircle, IndianRupee, ShieldCheck, BellRing, CalendarPlus } from 'lucide-react'
import { useCPM } from '../lib/store'
import { useTheme } from '../lib/theme'
import { useScrollFx } from '../lib/fx'
import ElbowArm3D from '../components/ElbowArm3D'
import AngleDial from '../components/AngleDial'
import Cockpit, { SessionButtons } from '../components/Cockpit'
import { AnimatedNumber, Avatar, Button, Card, DeviceDot, Rise, Stagger, StatusBadge, Tabs, Float, cn, fmtTime } from '../components/ui'
import { DEVICE } from '../lib/data'

function activityData(log, range) {
  const count = range === 'Week' ? 7 : range === 'Month' ? 5 : 3
  const labels = range === 'Week'
    ? Array.from({ length: count }, (_, i) => new Date(Date.now() - (count - i - 1) * 86400000).toLocaleDateString('en', { weekday: 'short' }))
    : range === 'Month' ? Array.from({ length: count }, (_, i) => `Week ${i + 1}`) : ['Month 1', 'Month 2', 'Month 3']
  const bins = labels.map((day) => ({ day, sessions: 0, cycles: 0 }))
  const now = Date.now()
  const windowDays = range === 'Week' ? 7 : range === 'Month' ? 35 : 90
  for (const session of log) {
    const stamp = session.createdAt ? new Date(session.createdAt).getTime() : NaN
    const age = Math.floor((now - stamp) / 86400000)
    if (!Number.isFinite(age) || age < 0 || age >= windowDays) continue
    const idx = range === 'Week' ? count - age - 1 : range === 'Month' ? Math.min(4, 4 - Math.floor(age / 7)) : Math.min(2, 2 - Math.floor(age / 30))
    bins[idx].sessions += 1
    bins[idx].cycles += Number(session.cycles) || 0
  }
  return bins
}

const tipStyle = { borderRadius: 14, border: '1px solid #E5E5E5', boxShadow: 'none', fontSize: 12, fontWeight: 600 }

/* ------------------------------ Dashboard ------------------------------ */
export function TherapistDashboard() {
  const nav = useNavigate()
  const root = useRef(null)
  useScrollFx(root)
  const { patients, log, selectPatient, snap, selected, motor, currentDoctor } = useCPM()
  const active = patients.filter((p) => p.status === 'In session')
  const connected = patients.filter((p) => p.device === 'connected' || p.device === 'standby').length
  const pending = patients.filter((p) => p.status === 'Scheduled')
  const weeklySessions = activityData(log, 'Week').reduce((sum, day) => sum + day.sessions, 0)
  const stats = [
    ['Total patients', patients.length, Users, 'under clinical care'],
    ['Active sessions', active.length, Radio, active.length ? 'in progress now' : 'none running'],
    ['Connected devices', connected, Cpu, `of ${Math.max(1, patients.length)} units`],
    ['Pending sessions', pending.length, Clock, 'scheduled today']
  ]
  const open = (id, to) => { selectPatient(id); nav(to) }
  return (
    <div ref={root}>
      <div className="relative overflow-hidden">
        <div data-parallax="0.25" className="pointer-events-none absolute -top-6 left-0 select-none font-display text-[22vw] font-bold leading-none tracking-tighter text-black/[0.03] lg:text-[13vw]">CONTROL</div>
        <Stagger className="relative grid gap-5 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <Rise><h1 className="font-display text-4xl font-bold leading-[1.05] tracking-tight sm:text-6xl">Today’s clinic,<br />at a glance.</h1></Rise>
            <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-4">
              {stats.map(([l, v, Icon, sub], i) => (
                <Rise key={l}>
                  <Card className="group p-5 transition-colors hover:border-ink sm:p-6">
                    <div className="flex items-center justify-between"><span className="label">{l}</span><span className={cn('grid h-8 w-8 place-items-center rounded-full', i === 1 ? 'bg-lime text-slate-900' : 'bg-bg')}><Icon size={15} /></span></div>
                    <div className="mt-5 font-display text-5xl font-bold leading-none sm:text-6xl"><AnimatedNumber value={v} fromZero duration={1.2} /></div>
                    <div className="mt-2 text-xs text-mute">{sub}</div>
                  </Card>
                </Rise>
              ))}
            </div>
          </div>
          <Rise className="lg:col-span-5">
            <Card className="relative h-[420px] overflow-hidden rounded-4xl lg:h-full lg:min-h-[420px]">
              <ElbowArm3D toolbar={false} autoRotate className="absolute inset-0" camera={[3, 2, 17]} />
              <div className="pointer-events-none absolute left-5 top-5">
                <div className="label">Device {DEVICE.id}</div>
                <div className="mt-1 font-display text-2xl font-bold">{selected?.name || 'Ready for Patient'}</div>
                <div className="mt-2 flex items-center gap-2"><StatusBadge status={selected?.status || 'Idle'} /><span className="text-xs text-mute">Motor · {motor}</span></div>
              </div>
              <div className="absolute bottom-4 right-4 flex gap-2">
                <Button size="sm" variant="ghost" onClick={() => nav('/therapist/patients')}>Patients</Button>
                <Button size="sm" variant="dark" onClick={() => nav('/therapist/device-control')}>Open control <ArrowUpRight size={14} /></Button>
              </div>
            </Card>
          </Rise>
        </Stagger>
      </div>

      <div className="mt-8 grid gap-5 lg:grid-cols-12">
        <Card data-reveal className="p-6 lg:col-span-7">
          <div className="flex items-center justify-between"><div><div className="label">Clinic activity</div><div className="font-display text-xl font-bold">Sessions this week</div></div><span className="rounded-full bg-bg px-3 py-1 text-xs font-bold text-mute">{weeklySessions} recorded</span></div>
          <div className="mt-6 h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={activityData(log, 'Week')} barCategoryGap="28%">
                <CartesianGrid vertical={false} stroke="#EFEFEF" />
                <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#777', fontWeight: 600 }} />
                <YAxis axisLine={false} tickLine={false} width={28} tick={{ fontSize: 12, fill: '#777' }} />
                <Tooltip cursor={{ fill: '#F5F5F2' }} contentStyle={tipStyle} />
                <Bar dataKey="sessions" fill="#111" radius={[10, 10, 10, 10]} animationDuration={1200} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card data-reveal className="p-6 lg:col-span-5">
          <div className="label">Live now</div><div className="font-display text-xl font-bold">Active sessions</div>
          <div className="mt-4 flex flex-col">
            {active.length === 0 && <div className="py-8 text-center text-sm text-mute">No sessions running right now. Starting a session activates individual patient monitoring.</div>}
            {active.map((p, i) => {
              const isLive = p.id === selected.id && snap.status === 'running'
              const ang = isLive ? snap.measured : p.rx.min + (p.rx.max - p.rx.min) * 0.5
              return (
                <button key={p.id} onClick={() => open(p.id, '/therapist/monitoring')} className="flex items-center gap-3 border-t border-line py-3.5 text-left first:border-0 transition-colors hover:bg-bg/60">
                  <Avatar name={p.name} tone={p.tone} size={40} ring="#C6F550" />
                  <div className="min-w-0 flex-1"><div className="truncate text-sm font-bold">{p.name}</div><div className="text-xs text-mute">{p.rx.min}°–{p.rx.max}° · {p.rx.freq} cpm</div></div>
                  <div className="text-right"><div className="font-display text-xl font-bold text-lime-dark"><AnimatedNumber value={ang} decimals={0} duration={0.2} />°</div><div className="text-[11px] text-mute">live angle</div></div>
                </button>
              )
            })}
          </div>
        </Card>

        <Card data-reveal className="p-6 lg:col-span-12">
          <div className="flex items-center justify-between"><div><div className="label">Schedule</div><div className="font-display text-xl font-bold">Enrolled patients</div></div><Button size="sm" variant="dark" icon={UserPlus} onClick={() => nav('/therapist/patients')}>Add New Patient</Button></div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {patients.slice(0, 6).map((p) => (
              <button key={p.id} onClick={() => open(p.id, '/therapist/device-control')} className="group flex items-center gap-4 rounded-2xl border border-line p-4 text-left transition-colors hover:border-ink">
                <Avatar name={p.name} tone={p.tone} size={44} ring={p.device === 'connected' ? '#C6F550' : undefined} />
                <div className="min-w-0 flex-1"><div className="truncate text-sm font-bold">{p.name}</div><div className="text-xs text-mute">{p.condition} · {p.device === 'connected' ? 'Connected' : 'Offline'}</div></div>
                <ChevronRight size={18} className="text-mute transition-transform group-hover:translate-x-1" />
              </button>
            ))}
            {patients.length === 0 && <div className="col-span-3 py-6 text-center text-sm text-mute">No patients added yet. Click &quot;Add New Patient&quot; to begin.</div>}
          </div>
        </Card>
      </div>
    </div>
  )
}

/* ------------------------------- Patients ------------------------------ */
export function Patients() {
  const { patients, query, selectedId, selectPatient, addPatient, assignPatientDoctor, doctors, currentDoctorId, schedulePatientSession, alertPatientSession, referPatientSession } = useCPM()
  const [filter, setFilter] = useState('All')
  const [opened, setOpened] = useState(false)
  const [showAddModal, setShowAddModal] = useState(false)
  const [showFeeModal, setShowFeeModal] = useState(false)
  const [activeFeePatient, setActiveFeePatient] = useState(null)

  // Form state for new patient
  const [newName, setNewName] = useState('')
  const [newAge, setNewAge] = useState('')
  const [newCondition, setNewCondition] = useState('')
  const [newEmail, setNewEmail] = useState('')
  const [newPhone, setNewPhone] = useState('')
  const [newDoctorId, setNewDoctorId] = useState('')
  const [newTotalFee, setNewTotalFee] = useState('0')
  const [newPaidFee, setNewPaidFee] = useState('0')
  const [newMin, setNewMin] = useState('15')
  const [newMax, setNewMax] = useState('110')
  const [newFreq, setNewFreq] = useState('5')
  const [newDuration, setNewDuration] = useState('20')
  const [scheduleFor, setScheduleFor] = useState('')
  const [scheduleAt, setScheduleAt] = useState('')
  const [schedulePlan, setSchedulePlan] = useState('CPM therapy session')
  const [coverDoctor, setCoverDoctor] = useState({})

  const submitSchedule = (event, patientId) => {
    event.preventDefault()
    if (schedulePatientSession(patientId, scheduleAt, schedulePlan)) {
      setScheduleFor('')
      setScheduleAt('')
    }
  }

  const list = useMemo(() => patients.filter((p) => {
    const q = !query || (p.name + p.id + p.condition).toLowerCase().includes(query.toLowerCase())
    const f = filter === 'All' || (filter === 'Connected' && p.device === 'connected') || (filter === 'In session' && p.status === 'In session') || (filter === 'Offline' && p.device === 'offline')
    return q && f
  }), [patients, query, filter])

  const sel = patients.find((p) => p.id === selectedId) || patients[0]

  const handleCreatePatient = (e) => {
    e.preventDefault()
    if (!newName.trim()) return
    addPatient({
      name: newName.trim(),
      age: newAge,
      condition: newCondition.trim() || 'Elbow CPM Recovery',
      email: newEmail.trim(),
      phone: newPhone.trim(),
      assignedDoctorId: newDoctorId || currentDoctorId,
      feeTotal: newTotalFee,
      feePaid: newPaidFee,
      rxMin: newMin,
      rxMax: newMax,
      rxFreq: newFreq,
      rxDuration: newDuration
    })
    setShowAddModal(false)
    setNewName('')
    setNewAge('')
    setNewCondition('')
    setNewEmail('')
    setNewPhone('')
  }

  return (
    <AnimatePresence mode="wait" initial={false}>
      {opened ? (
        <Cockpit key="cockpit" patient={sel} onBack={() => setOpened(false)} />
      ) : (
        <motion.div key="list" initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.3 }}>
          <Stagger className="flex flex-wrap items-end justify-between gap-4">
            <Rise>
              <h1 className="font-display text-4xl font-bold tracking-tight sm:text-5xl">Patients</h1>
              <p className="mt-2 text-mute">Manage individual recovery records, prescription, and therapy fee status.</p>
            </Rise>
            <Rise>
              <Button size="md" variant="lime" icon={UserPlus} onClick={() => setShowAddModal(true)}>
                Add New Patient
              </Button>
            </Rise>
          </Stagger>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
            <Tabs id="pf" value={filter} onChange={setFilter} options={['All', 'Connected', 'In session', 'Offline']} />
            <div className="text-xs font-semibold text-mute">
              {list.length} {list.length === 1 ? 'patient' : 'patients'} registered
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-3">
            <AnimatePresence initial>
              {list.map((p, i) => {
                const fees = p.fees || { total: 0, paid: 0, payments: [] }
                const pendingFee = Math.max(0, fees.total - fees.paid)
                return (
                  <motion.div
                    key={p.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.97 }}
                    transition={{ duration: 0.45, delay: i * 0.05, ease: [0.22, 1, 0.36, 1] }}
                    className={cn(
                      'group rounded-3xl border bg-white p-4 transition-all sm:p-5',
                      p.id === selectedId ? 'border-ink shadow-md' : 'border-line hover:border-ink'
                    )}
                  >
                    <div className="grid grid-cols-[auto_1fr_auto] items-center gap-x-4 gap-y-3 lg:grid-cols-[minmax(220px,1.3fr)_1fr_1fr_1.2fr_auto]">
                      <div className="flex items-center gap-3 cursor-pointer" onClick={() => { selectPatient(p.id); setOpened(true) }}>
                        <Avatar name={p.name} tone={p.tone} size={52} ring={p.device === 'connected' ? '#C6F550' : undefined} />
                        <div className="min-w-0">
                          <div className="truncate font-display text-lg font-bold">{p.name}</div>
                          <div className="truncate text-xs text-mute">{p.id} · {p.age} yrs · {p.condition}</div>
                        </div>
                      </div>

                      <div className="col-span-3 grid grid-cols-3 gap-3 lg:contents">
                        <div>
                          <div className="label mb-1">Device</div>
                          <DeviceDot status={p.device} />
                        </div>
                        <div>
                          <div className="label mb-1">Status</div>
                          <StatusBadge status={p.status} />
                        </div>
                        <div>
                          <div className="label mb-1">Therapy Fees</div>
                          <div className="text-xs font-bold text-slate-800">
                            ₹{fees.paid.toLocaleString()} paid <span className="text-mute font-normal">/ ₹{fees.total.toLocaleString()}</span>
                          </div>
                          <div className="text-[11px] font-semibold mt-0.5">
                            {pendingFee > 0 ? (
                              <span className="text-ember">₹{pendingFee.toLocaleString()} pending</span>
                            ) : (
                              <span className="text-lime-dark">All fees settled</span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 lg:order-last">
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); setActiveFeePatient(p); setShowFeeModal(true) }}
                          className="flex items-center gap-1.5 rounded-full border border-line bg-bg px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-ink transition-colors"
                          title="View Payment Details"
                        >
                          <CreditCard size={13} /> Fee details
                        </button>
                        <button
                          type="button"
                          onClick={() => { selectPatient(p.id); setOpened(true) }}
                          className="grid h-9 w-9 place-items-center rounded-full border border-line bg-bg text-mute hover:border-ink hover:text-ink transition-colors"
                        >
                          <ChevronRight size={18} />
                        </button>
                      </div>
                    </div>
                    <div className="col-span-full flex flex-wrap items-center gap-3 border-t border-line pt-3" onClick={(event) => event.stopPropagation()}>
                      <label htmlFor={`assigned-doctor-${p.id}`} className="label">Assigned physiotherapist</label>
                      <select id={`assigned-doctor-${p.id}`} aria-label={`Assigned physiotherapist for ${p.name}`} value={doctors.some((doctor) => doctor.id === p.assignedDoctorId) ? p.assignedDoctorId : ''} onChange={(event) => assignPatientDoctor(p.id, event.target.value)} className="h-9 min-w-52 rounded-xl border border-line bg-white px-3 text-sm outline-none focus:border-volt" disabled={doctors.length === 0}>
                        {doctors.length === 0 ? <option value="">No doctors registered</option> : <><option value="" disabled>Select a doctor</option>{doctors.map((doctor) => <option key={doctor.id} value={doctor.id}>{doctor.name}</option>)}</>}
                      </select>
                      {doctors.find((doctor) => doctor.id === p.assignedDoctorId) && <span className="inline-flex items-center gap-1 text-xs font-semibold text-lime-dark"><CheckCircle size={15} /> {doctors.find((doctor) => doctor.id === p.assignedDoctorId).name} assigned</span>}
                    </div>
                    <div className="col-span-full mt-4 border-t border-line pt-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="label">Upcoming session</div>
                          {p.scheduledSessions?.filter((session) => session.status === 'Scheduled').length ? p.scheduledSessions.filter((session) => session.status === 'Scheduled').slice(0, 2).map((session) => <div key={session.id} className="mt-2 flex flex-wrap items-center gap-2 text-sm"><span className="font-semibold">{new Date(session.scheduledAt).toLocaleString()}</span><span className="text-mute">· {session.plan}</span><button type="button" onClick={() => alertPatientSession(p.id, session.id)} className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-800 hover:bg-amber-100"><BellRing size={13}/> Send reminder</button>{p.assignedDoctorId === currentDoctorId && doctors.length > 1 && <><select aria-label={`Covering doctor for ${p.name}`} value={coverDoctor[session.id] || session.coveringDoctorId || ''} onChange={(event) => setCoverDoctor((items) => ({ ...items, [session.id]: event.target.value }))} className="h-8 rounded-lg border border-line bg-white px-2 text-xs"><option value="">Refer this session…</option>{doctors.filter((doctor) => doctor.id !== currentDoctorId).map((doctor) => <option key={doctor.id} value={doctor.id}>{doctor.name}</option>)}</select>{coverDoctor[session.id] && <button type="button" onClick={() => referPatientSession(p.id, session.id, coverDoctor[session.id])} className="rounded-full bg-lime/30 px-3 py-1 text-xs font-bold">Assign day coverage</button>}</>}</div>) : <div className="mt-1 text-sm text-mute">Nothing scheduled</div>}
                        </div>
                        <Button size="sm" variant="ghost" icon={CalendarPlus} onClick={() => { setScheduleFor(scheduleFor === p.id ? '' : p.id); setSchedulePlan('CPM therapy session') }}>Schedule session</Button>
                      </div>
                      {scheduleFor === p.id && <form onSubmit={(event) => submitSchedule(event, p.id)} className="mt-4 grid gap-2 rounded-2xl bg-bg/70 p-3 sm:grid-cols-[1fr_1.1fr_auto]">
                        <label className="sr-only" htmlFor={`plan-${p.id}`}>Session plan</label><input id={`plan-${p.id}`} required value={schedulePlan} onChange={(event) => setSchedulePlan(event.target.value)} placeholder="Session plan" className="h-10 rounded-xl border border-line bg-white px-3 text-sm"/>
                        <label className="sr-only" htmlFor={`datetime-${p.id}`}>Session date and time</label><input id={`datetime-${p.id}`} required type="datetime-local" value={scheduleAt} onChange={(event) => setScheduleAt(event.target.value)} className="h-10 rounded-xl border border-line bg-white px-3 text-sm"/>
                        <Button type="submit" size="sm" variant="dark">Save and notify</Button>
                      </form>}
                    </div>
                  </motion.div>
                )
              })}
            </AnimatePresence>
            {list.length === 0 && (
              <Card className="p-12 text-center text-mute">
                <p className="text-base font-semibold">No patients found</p>
                <p className="mt-1 text-xs">Click &quot;Add New Patient&quot; above to enroll your first rehabilitation patient.</p>
              </Card>
            )}
          </div>

          {/* Add New Patient Modal */}
          <AnimatePresence>
            {showAddModal && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
                <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="w-full max-w-lg rounded-3xl bg-white p-6 sm:p-8 shadow-2xl">
                  <div className="flex items-center justify-between pb-4 border-b border-line">
                    <div>
                      <h2 className="font-display text-2xl font-bold">Add New Patient</h2>
                      <p className="text-xs text-mute mt-0.5">Enrol patient for Continuous Passive Motion rehabilitation.</p>
                    </div>
                    <button type="button" onClick={() => setShowAddModal(false)} className="rounded-full p-2 text-mute hover:bg-bg">✕</button>
                  </div>
                  <form onSubmit={handleCreatePatient} className="mt-5 space-y-4">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="label block mb-1">Full name *</label>
                        <input required value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="e.g. Vikram Sharma" className="h-10 w-full rounded-xl border border-line px-3 text-sm outline-none focus:border-volt" />
                      </div>
                      <div>
                        <label className="label block mb-1">Age</label>
                        <input type="number" value={newAge} onChange={(e) => setNewAge(e.target.value)} placeholder="e.g. 42" className="h-10 w-full rounded-xl border border-line px-3 text-sm outline-none focus:border-volt" />
                      </div>
                    </div>
                    <div>
                      <label className="label block mb-1">Condition / Diagnosis</label>
                      <input value={newCondition} onChange={(e) => setNewCondition(e.target.value)} placeholder="e.g. Distal humerus fracture post-ORIF" className="h-10 w-full rounded-xl border border-line px-3 text-sm outline-none focus:border-volt" />
                    </div>
                    <div>
                      <label className="label block mb-1">Patient Gmail / email *</label>
                      <input type="email" required value={newEmail} onChange={(e) => setNewEmail(e.target.value)} placeholder="patient@gmail.com" className="h-10 w-full rounded-xl border border-line px-3 text-sm outline-none focus:border-volt" />
                    </div>
                    <div>
                      <label className="label block mb-1">Phone number</label>
                      <input value={newPhone} onChange={(e) => setNewPhone(e.target.value)} placeholder="+91 98000 00000" className="h-10 w-full rounded-xl border border-line px-3 text-sm outline-none focus:border-volt" />
                    </div>
                    <div>
                      <label className="label block mb-1">Assigned doctor</label>
                      <select value={newDoctorId || currentDoctorId} onChange={(e) => setNewDoctorId(e.target.value)} className="h-10 w-full rounded-xl border border-line bg-white px-3 text-sm outline-none focus:border-volt" disabled={doctors.length === 0}>
                        {doctors.length === 0 ? <option value="">Add a doctor in Settings first</option> : doctors.map((doctor) => <option key={doctor.id} value={doctor.id}>{doctor.name}</option>)}
                      </select>
                    </div>

                    <div className="rounded-2xl bg-bg p-3.5 border border-line space-y-3">
                      <div className="label">Therapy Fee Package</div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="text-[11px] font-bold text-mute block mb-1">Total Fee (₹)</label>
                          <input type="number" value={newTotalFee} onChange={(e) => setNewTotalFee(e.target.value)} className="h-9 w-full rounded-lg border border-line bg-white px-2.5 text-sm font-semibold" />
                        </div>
                        <div>
                          <label className="text-[11px] font-bold text-mute block mb-1">Initial Paid (₹)</label>
                          <input type="number" value={newPaidFee} onChange={(e) => setNewPaidFee(e.target.value)} className="h-9 w-full rounded-lg border border-line bg-white px-2.5 text-sm font-semibold" />
                        </div>
                      </div>
                    </div>

                    <div className="rounded-2xl bg-bg p-3.5 border border-line">
                      <div className="label mb-2">Initial Rx Prescription</div>
                      <div className="grid grid-cols-4 gap-2 text-center">
                        <div><span className="text-[10px] text-mute font-bold">Min°</span><input type="number" value={newMin} onChange={(e) => setNewMin(e.target.value)} className="mt-1 h-8 w-full rounded-lg border border-line bg-white text-center text-xs font-bold" /></div>
                        <div><span className="text-[10px] text-mute font-bold">Max°</span><input type="number" value={newMax} onChange={(e) => setNewMax(e.target.value)} className="mt-1 h-8 w-full rounded-lg border border-line bg-white text-center text-xs font-bold" /></div>
                        <div><span className="text-[10px] text-mute font-bold">CPM</span><input type="number" value={newFreq} onChange={(e) => setNewFreq(e.target.value)} className="mt-1 h-8 w-full rounded-lg border border-line bg-white text-center text-xs font-bold" /></div>
                        <div><span className="text-[10px] text-mute font-bold">Mins</span><input type="number" value={newDuration} onChange={(e) => setNewDuration(e.target.value)} className="mt-1 h-8 w-full rounded-lg border border-line bg-white text-center text-xs font-bold" /></div>
                      </div>
                    </div>

                    <div className="flex justify-end gap-3 pt-3">
                      <Button type="button" variant="ghost" onClick={() => setShowAddModal(false)}>Cancel</Button>
                      <Button type="submit" variant="dark">Enrol patient</Button>
                    </div>
                  </form>
                </motion.div>
              </div>
            )}
          </AnimatePresence>

          {/* Fee Details Modal for Therapist */}
          <AnimatePresence>
            {showFeeModal && activeFeePatient && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
                <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
                  <div className="flex items-center justify-between pb-3 border-b border-line">
                    <div className="flex items-center gap-3">
                      <Avatar name={activeFeePatient.name} tone={activeFeePatient.tone} size={40} />
                      <div>
                        <h3 className="font-display font-bold text-lg">{activeFeePatient.name}</h3>
                        <p className="text-xs text-mute">Payment & Therapy Fee Ledger</p>
                      </div>
                    </div>
                    <button type="button" onClick={() => setShowFeeModal(false)} className="rounded-full p-2 text-mute hover:bg-bg">✕</button>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-3">
                    <div className="rounded-2xl bg-bg p-4 text-center">
                      <div className="label">Total Fee</div>
                      <div className="mt-1 font-display text-2xl font-bold">₹{((activeFeePatient.fees?.total) || 0).toLocaleString()}</div>
                    </div>
                    <div className="rounded-2xl bg-bg p-4 text-center">
                      <div className="label">Amount Paid</div>
                      <div className="mt-1 font-display text-2xl font-bold text-lime-dark">₹{((activeFeePatient.fees?.paid) || 0).toLocaleString()}</div>
                    </div>
                  </div>

                  <div className="mt-3 rounded-2xl border border-line p-4">
                    <div className="flex justify-between items-center text-sm">
                      <span className="font-semibold text-mute">Pending Balance</span>
                      <span className="font-display text-xl font-bold text-ember">
                        ₹{Math.max(0, (activeFeePatient.fees?.total || 0) - (activeFeePatient.fees?.paid || 0)).toLocaleString()}
                      </span>
                    </div>
                  </div>

                  <div className="mt-4">
                    <div className="label mb-2">Payment Transactions</div>
                    <div className="max-h-48 overflow-y-auto divide-y divide-line rounded-xl border border-line">
                      {(activeFeePatient.fees?.payments && activeFeePatient.fees.payments.length > 0) ? (
                        activeFeePatient.fees.payments.map((tx) => (
                          <div key={tx.id} className="flex items-center justify-between p-3 text-xs">
                            <div>
                              <div className="font-bold">{tx.method} Payment</div>
                              <div className="text-mute">{tx.date} · {tx.id}</div>
                            </div>
                            <span className="font-display font-bold text-sm text-lime-dark">+₹{tx.amount.toLocaleString()}</span>
                          </div>
                        ))
                      ) : (
                        <div className="p-4 text-center text-xs text-mute">No prior transactions recorded.</div>
                      )}
                    </div>
                  </div>

                  <div className="mt-5 text-right">
                    <Button variant="dark" size="sm" onClick={() => setShowFeeModal(false)}>Close</Button>
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

/* ---------------------------- Device control --------------------------- */
export function DeviceControl() {
  const { patients, selectedId, selectPatient } = useCPM()
  const sel = patients.find((p) => p.id === selectedId) || patients[0]
  return (
    <div>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="font-display text-4xl font-bold tracking-tight sm:text-5xl">Device control</h1></div>
        <div className="no-scrollbar flex max-w-full gap-2 overflow-x-auto pb-1">
          {patients.map((p) => (
            <button key={p.id} onClick={() => selectPatient(p.id)} aria-pressed={p.id === selectedId} className={cn('flex shrink-0 items-center gap-2 rounded-full border py-1.5 pl-1.5 pr-4 text-[13px] font-semibold transition-colors', p.id === selectedId ? 'border-ink bg-ink text-white' : 'border-line bg-white hover:border-ink')}>
              <Avatar name={p.name} tone={p.tone} size={26} />{p.name.split(' ')[0]}
            </button>
          ))}
        </div>
      </div>
      {sel ? <Cockpit patient={sel} /> : <Card className="p-12 text-center text-mute">Please enrol or select a patient to control the device.</Card>}
    </div>
  )
}

/* ------------------------------ Monitoring ----------------------------- */
export function Monitoring() {
  const { snap, history, settings, motor, prefs, setPref, selected, esp32Status, patients, selectPatient } = useCPM()
  // Telemetry belongs to the patient whose session actually started. Switching
  // the patient selector must never make another patient's session look live.
  const patientSession = snap.activePatientId === selected?.id
  const running = patientSession && snap.status === 'running'
  const elapsed = patientSession ? snap.elapsed : 0
  const cycles = patientSession ? snap.cycles : 0
  const patientHistory = patientSession ? history : []
  const patientAngle = patientSession ? snap.measured : 0
  const patientOnline = selected?.device === 'connected' || selected?.device === 'standby'
  const patientMotor = patientSession ? motor : 'Standby'
  return (
    <div>
      <Stagger className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <Rise>
          <div className="label">Live monitoring · Individual patient</div>
          <h1 className="font-display text-4xl font-bold tracking-tight sm:text-5xl">
            {selected?.name || 'Live Telemetry'}
          </h1>
          <p className="text-xs text-mute mt-1">
            {running ? `Active session driving elbow recovery for ${selected?.name}.` : 'Standby. Telemetry begins automatically once a patient session starts.'}
          </p>
        </Rise>
        <Rise className="flex flex-wrap items-center gap-3">
          <div className="no-scrollbar flex max-w-full gap-1.5 overflow-x-auto">
            {patients.map((p) => (
              <button
                key={p.id}
                onClick={() => selectPatient(p.id)}
                className={cn('rounded-full px-3 py-1 text-xs font-bold transition-all border', p.id === selected?.id ? 'border-lime bg-lime/10 text-lime-dark' : 'border-line bg-white text-mute hover:text-ink')}
              >
                {p.name.split(' ')[0]}
              </button>
            ))}
          </div>
          <Tabs id="spd" value={prefs.speed} onChange={(v) => setPref('speed', v)} options={[{ value: 1, label: '1×' }, { value: 5, label: '5×' }, { value: 20, label: '20×' }]} />
        </Rise>
      </Stagger>

      <Stagger className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <Rise><Card className="p-5"><div className="label">Session timer</div><div className="mt-4 font-display text-5xl font-bold tabular-nums">{fmtTime(elapsed)}</div><div className="mt-2 text-xs text-mute">of {fmtTime(settings.duration * 60)}</div></Card></Rise>
        <Rise><Card className="p-5"><div className="label">Completed cycles</div><div className="mt-4 font-display text-5xl font-bold"><AnimatedNumber value={cycles} duration={0.4} /></div><div className="mt-2 text-xs text-mute">{Math.round(settings.freq * settings.duration)} planned</div></Card></Rise>
        <Rise><Card className="p-5">
          <div className="label">Motor activity</div>
          <div className={cn('mt-4 flex h-[52px] items-end gap-1', !running && 'eq-paused')}>
            {Array.from({ length: 16 }, (_, i) => <span key={i} className="eq-bar w-full rounded-full bg-ink" style={{ height: '100%', animationDelay: `${(i % 7) * 0.11}s`, animationDuration: `${0.5 + (i % 5) * 0.12}s`, background: running && i % 5 === 0 ? '#C6F550' : '#111' }} />)}
          </div>
          <div className="mt-2 text-xs text-mute">{patientMotor}</div>
        </Card></Rise>
        <Rise><Card className="p-5">
          <div className="label">Connectivity</div>
          <div className="mt-4 flex items-end gap-3"><DeviceDot status={patientOnline ? 'connected' : 'offline'} label={false} /><span className="font-display text-3xl font-bold leading-none">{patientOnline && prefs.deviceOnline ? snap.latency : '—'}<span className="ml-1 text-sm text-mute">ms</span></span></div>
          <div className="mt-3 flex items-end gap-1">{[1, 2, 3, 4].map((b) => <span key={b} className={cn('w-2.5 rounded-sm', patientOnline ? 'bg-ink' : 'bg-line')} style={{ height: 6 + b * 4, opacity: patientOnline && b === 4 && snap.latency > 20 ? 0.25 : 1 }} />)}</div>
        </Card></Rise>
      </Stagger>

      <div className="mt-4 grid gap-4 lg:grid-cols-12 lg:gap-5">
        <Card className="p-6 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2"><div><div className="label">Real-time</div><div className="font-display text-xl font-bold">Elbow angle</div></div>
            <div className="flex gap-4 text-xs font-semibold"><span className="flex items-center gap-1.5"><i className="h-0.5 w-4 bg-ember" />Actual</span><span className="flex items-center gap-1.5"><i className="h-0.5 w-4 border-t-2 border-dashed border-[#8DB82E]" />Target</span></div></div>
          <div className="mt-4 h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={patientHistory} margin={{ left: -10, right: 6 }}>
                <defs><linearGradient id="gA" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#FF7043" stopOpacity={0.22} /><stop offset="100%" stopColor="#FF7043" stopOpacity={0} /></linearGradient></defs>
                <CartesianGrid vertical={false} stroke="#EFEFEF" />
                <XAxis dataKey="i" hide />
                <YAxis domain={[0, 150]} ticks={[0, 50, 100, 150]} axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#777' }} unit="°" />
                <ReferenceLine y={settings.min} stroke="#438DFF" strokeDasharray="2 4" /><ReferenceLine y={settings.max} stroke="#438DFF" strokeDasharray="2 4" />
                <Tooltip contentStyle={tipStyle} labelFormatter={() => ''} formatter={(v, n) => [v + '°', n]} />
                <Line type="monotone" dataKey="target" name="Target" stroke="#8DB82E" strokeWidth={2} strokeDasharray="5 4" dot={false} isAnimationActive={false} />
                <Area type="monotone" dataKey="angle" name="Actual" stroke="#FF7043" strokeWidth={2.5} fill="url(#gA)" dot={false} isAnimationActive={false} />
                <Line type="monotone" dataKey="angle2" name="MPU2" stroke="#438DFF" strokeWidth={2} dot={false} isAnimationActive={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card className="flex flex-col items-center justify-center p-6 lg:col-span-4">
          <div className="label self-start">Movement</div>
          {running ? <AngleDial size={300} className="mt-2 w-full max-w-[320px]" /> : <div className="mt-2 grid h-[300px] w-full max-w-[320px] place-items-center rounded-full border border-dashed border-line text-sm text-mute">Waiting for this patient’s session</div>}
          <div className="-mt-6 text-center"><div className="font-display text-5xl font-bold"><AnimatedNumber value={patientAngle} decimals={1} duration={0.15} />°</div><div className="text-xs text-mute">{running ? `target ${snap.target.toFixed(1)}°` : 'Session not active'}</div></div>
          <div className="mt-4 grid w-full grid-cols-2 gap-2 rounded-2xl bg-slate-50 p-3 text-xs"><div>MPU1 angle <b>{snap.angle1.toFixed(1)}°</b></div><div>MPU2 angle <b>{snap.angle2.toFixed(1)}°</b></div><div>Angle difference <b>{snap.difference.toFixed(1)}°</b></div><div>ESP32 status <b>{esp32Status}</b></div></div>
        </Card>
        <Card className="p-6 lg:col-span-8">
          <div className="flex items-center justify-between"><div><div className="label">Real-time</div><div className="font-display text-xl font-bold">Movement frequency</div></div><div className="font-display text-2xl font-bold"><AnimatedNumber value={patientSession ? snap.freq : 0} decimals={1} duration={0.2} /><span className="text-sm text-mute"> cpm</span></div></div>
          <div className="mt-4 h-[180px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={patientHistory} margin={{ left: -10, right: 6 }}>
                <CartesianGrid vertical={false} stroke="#EFEFEF" /><XAxis dataKey="i" hide />
                <YAxis domain={[0, 12]} axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#777' }} />
                <ReferenceLine y={settings.freq} stroke="#438DFF" strokeDasharray="2 4" />
                <Tooltip contentStyle={tipStyle} labelFormatter={() => ''} formatter={(v) => [v + ' cpm', 'Frequency']} />
                <Line type="monotone" dataKey="freq" stroke="#111" strokeWidth={2.5} dot={false} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </div>
  )
}

/* ------------------------------- Sessions ------------------------------ */
export function Sessions() {
  const { log } = useCPM()
  const [f, setF] = useState('All')
  const [open, setOpen] = useState(null)
  const rows = log.filter((r) => f === 'All' || r.status === f)
  return (
    <div>
      <Stagger><Rise><h1 className="font-display text-4xl font-bold tracking-tight sm:text-5xl">Sessions</h1><p className="mt-2 text-mute">Every recorded session across your patients.</p></Rise>
        <Rise className="mt-6"><Tabs id="sf" value={f} onChange={setF} options={['All', 'Completed', 'Ended early', 'Emergency stop']} /></Rise></Stagger>
      <Card className="mt-6 overflow-hidden">
        {rows.map((r, i) => (
          <motion.div key={r.id} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 8) * 0.04 }} className="border-b border-line last:border-0">
            <button onClick={() => setOpen(open === r.id ? null : r.id)} className="grid w-full grid-cols-[1fr_auto] items-center gap-3 px-5 py-4 text-left transition-colors hover:bg-bg/60 sm:grid-cols-[1.4fr_1fr_1fr_auto_auto] sm:px-6">
              <div><div className="text-sm font-bold">{r.patient}</div><div className="text-xs text-mute">{r.id}</div></div>
              <div className="hidden text-sm text-mute sm:block">{r.when}</div>
              <div className="hidden text-sm font-semibold sm:block">{r.minutes} min · {r.cycles} cycles</div>
              <StatusBadge status={r.status} />
              <ChevronDown size={16} className={cn('hidden text-mute transition-transform sm:block', open === r.id && 'rotate-180')} />
            </button>
            <AnimatePresence initial={false}>
              {open === r.id && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden bg-bg/60">
                  <div className="grid grid-cols-2 gap-4 px-6 py-5 text-sm sm:grid-cols-4">
                    {[['Range', `${r.min}° – ${r.max}°`], ['Duration', r.minutes + ' min'], ['Cycles', r.cycles], ['When', r.when]].map(([a, b]) => <div key={a}><div className="label">{a}</div><div className="mt-1 font-display text-lg font-bold">{b}</div></div>)}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        ))}
        {rows.length === 0 && <div className="p-12 text-center text-mute">No session logs recorded yet.</div>}
      </Card>
    </div>
  )
}

/* -------------------------------- Reports ------------------------------ */
export function Reports() {
  const { log, patients, notify } = useCPM()
  const [range, setRange] = useState('Week')
  
  // Specific data for each range view
  const chartData = useMemo(() => {
    return activityData(log, range)
  }, [range, log])

  const totalCycles = chartData.reduce((a, b) => a + b.cycles, 0)
  const totalSessions = chartData.reduce((a, b) => a + b.sessions, 0)
  const avgGain = patients.length > 0 
    ? patients.reduce((a, p) => a + (p.rom.now - p.rom.start), 0) / patients.length 
    : 0

  const exportCsv = () => {
    const csv = ['id,patient,when,minutes,cycles,min,max,status', ...log.map((r) => [r.id, r.patient, `"${r.when}"`, r.minutes, r.cycles, r.min, r.max, r.status].join(','))].join('\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
    a.download = 'elbow-cpm-sessions.csv'; a.click()
    notify('Sessions exported as CSV', 'lime')
  }

  const romData = patients.length > 0
    ? patients.map((p) => ({ name: p.name.split(' ')[0], start: p.rom.start, now: p.rom.now }))
    : []

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><h1 className="font-display text-4xl font-bold tracking-tight sm:text-5xl">Reports</h1><p className="mt-2 text-mute">Outcomes and utilisation across the clinic.</p></div>
        <div className="flex items-center gap-3">
          <Tabs id="rr" value={range} onChange={setRange} options={['Week', 'Month', 'Quarter']} />
          <Button variant="dark" icon={Download} onClick={exportCsv}>Export CSV</Button>
        </div>
      </div>
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        {[['Sessions delivered', totalSessions, ''], ['Total cycles', totalCycles, ''], ['Avg. ROM gain', avgGain, '°']].map(([l, v, u]) => (
          <Card key={l} className="p-6"><div className="label">{l}</div><div className="mt-4 font-display text-5xl font-bold"><AnimatedNumber value={v} decimals={u ? 1 : 0} suffix={u} /></div></Card>
        ))}
      </div>

      {/* Dynamic Range Graph: Updates seamlessly between Week, Month, and Quarter */}
      <Card className="mt-4 p-6">
        <div className="flex items-center justify-between">
          <div>
            <div className="label">Activity Trend</div>
            <div className="font-display text-xl font-bold">Sessions & cycles ({range.toLowerCase()}ly breakdown)</div>
          </div>
          <span className="text-xs font-bold text-mute">{totalSessions ? `${totalSessions} sessions recorded` : 'No sessions recorded yet'}</span>
        </div>
        <div className="mt-6 h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart key={range} data={chartData} barCategoryGap="24%">
              <CartesianGrid vertical={false} stroke="#EFEFEF" />
              <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#777', fontWeight: 600 }} />
              <YAxis yAxisId="sessions" axisLine={false} tickLine={false} width={34} tick={{ fontSize: 12, fill: '#777' }} />
              <YAxis yAxisId="cycles" orientation="right" axisLine={false} tickLine={false} width={44} tick={{ fontSize: 12, fill: '#777' }} />
              <Tooltip cursor={{ fill: '#F5F5F2' }} contentStyle={tipStyle} />
              <Bar yAxisId="sessions" dataKey="sessions" name="Sessions" fill="#111" radius={[8, 8, 8, 8]} animationDuration={800} />
              <Bar yAxisId="cycles" dataKey="cycles" name="Cycles" fill="#C6F550" radius={[8, 8, 8, 8]} animationDuration={800} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Card className="mt-4 p-6">
        <div className="label">Outcomes</div><div className="font-display text-xl font-bold">Range of motion — start vs now</div>
        <div className="mt-6 h-[260px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={romData} barGap={4} margin={{ left: -10 }}>
              <CartesianGrid vertical={false} stroke="#EFEFEF" /><XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#777', fontWeight: 600 }} />
              <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#777' }} unit="°" /><Tooltip cursor={{ fill: '#F5F5F2' }} contentStyle={tipStyle} />
              <Bar dataKey="start" name="Start" fill="#D9D9D4" radius={8} animationDuration={1000} /><Bar dataKey="now" name="Now" fill="#111" radius={8} animationDuration={1200} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  )
}

/* ------------------------------- Settings ------------------------------ */
function Toggle({ on, onChange, label, sub }) {
  return (
    <button onClick={() => onChange(!on)} role="switch" aria-checked={on} className="flex w-full items-center justify-between gap-4 py-4 text-left">
      <span><span className="block text-sm font-bold">{label}</span><span className="block text-xs text-mute">{sub}</span></span>
      <span className={cn('relative h-7 w-12 shrink-0 rounded-full transition-colors', on ? 'bg-ink' : 'bg-line')}>
        <motion.span layout transition={{ type: 'spring', stiffness: 500, damping: 32 }} className={cn('absolute top-1 h-5 w-5 rounded-full', on ? 'right-1 bg-lime' : 'left-1 bg-white')} />
      </span>
    </button>
  )
}

export function SettingsPage() {
  const { prefs, setPref, notify, doctors, currentDoctor, currentDoctorId, setCurrentDoctorId, addDoctor } = useCPM()
  const { theme, setTheme, isDark } = useTheme()
  const [showDocModal, setShowDocModal] = useState(false)
  const [docName, setDocName] = useState('')
  const [docRole, setDocRole] = useState('')
  const [docClinic, setDocClinic] = useState('')
  const [docEmail, setDocEmail] = useState('')
  const [docPhone, setDocPhone] = useState('')

  const handleAddDoctor = (e) => {
    e.preventDefault()
    if (!docName.trim()) return
    const newDoc = addDoctor({
      name: docName.trim(),
      role: docRole.trim() || 'Consultant Physiotherapist',
      clinic: docClinic.trim() || 'Rehabilitation Clinic',
      email: docEmail.trim(),
      phone: docPhone.trim()
    })
    setCurrentDoctorId(newDoc.id)
    setShowDocModal(false)
    setDocName('')
    setDocRole('')
    setDocClinic('')
    setDocEmail('')
    setDocPhone('')
    notify(`Doctor ${newDoc.name} added to clinical staff`, 'lime')
  }

  return (
    <div className="max-w-3xl">
      <h1 className="font-display text-4xl font-bold tracking-tight sm:text-5xl">Settings</h1>

      {/* Clinical Staff / Doctors Management */}
      <Card className="mt-6 p-6">
        <div className="flex items-center justify-between pb-4 border-b border-line">
          <div>
            <div className="label">Staff & Practitioners</div>
            <div className="font-display text-xl font-bold">Attending Doctors</div>
            <p className="text-xs text-mute mt-0.5">Switch active practitioner profile or add new doctors.</p>
          </div>
          <Button size="sm" variant="lime" icon={Plus} onClick={() => setShowDocModal(true)}>
            Add Doctor
          </Button>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {doctors.map((doc) => (
            <div
              key={doc.id}
              onClick={() => setCurrentDoctorId(doc.id)}
              className={cn(
                'flex items-center justify-between p-4 rounded-2xl border cursor-pointer transition-all',
                doc.id === currentDoctorId ? 'border-lime bg-lime/10 shadow-sm' : 'border-line hover:border-ink'
              )}
            >
              <div className="flex items-center gap-3">
                <Avatar name={doc.name} tone={2} size={42} />
                <div>
                  <div className="font-display font-bold text-sm text-slate-900">{doc.name}</div>
                  <div className="text-xs text-mute">{doc.role}</div>
                  <div className="text-[11px] text-mute">{doc.clinic}</div>
                </div>
              </div>
              {doc.id === currentDoctorId && (
                <span className="flex items-center gap-1 text-[11px] font-bold text-lime-dark bg-white rounded-full px-2.5 py-1 shadow-2xs">
                  <CheckCircle size={12} /> Active
                </span>
              )}
            </div>
          ))}
        </div>
      </Card>

      <Card className="mt-6 divide-y divide-line px-6">
        <div className="py-5">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm font-bold">Appearance mode</div>
              <div className="text-xs text-mute">Toggle between high-contrast dark cyberpunk UI and classic light UI.</div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setTheme('light')}
                className={cn('flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition-all border', !isDark ? 'border-lime bg-lime/10 text-lime-dark font-extrabold' : 'border-line text-mute hover:text-ink')}
              >
                <Sun size={14} /> Light
              </button>
              <button
                type="button"
                onClick={() => setTheme('dark')}
                className={cn('flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition-all border', isDark ? 'border-lime bg-lime/10 text-lime font-extrabold shadow-sm' : 'border-line text-mute hover:text-ink')}
              >
                <Moon size={14} /> Dark (Cypheir)
              </button>
            </div>
          </div>
        </div>
        <div className="py-5">
          <div className="flex items-baseline justify-between"><div><div className="text-sm font-bold">Safety ceiling</div><div className="text-xs text-mute">Maximum flexion angle any prescription may reach.</div></div><span className="font-display text-2xl font-bold">{prefs.safeMax}°</span></div>
          <input type="range" className="cpm-range mt-4" min={90} max={150} step={5} value={prefs.safeMax} aria-label="Safety ceiling" style={{ '--p': ((prefs.safeMax - 90) / 60) * 100 + '%', '--accent': '#F04444' }} onChange={(e) => setPref('safeMax', +e.target.value)} />
        </div>
        <div className="py-5">
          <div className="text-sm font-bold">Simulation speed</div><div className="mb-3 text-xs text-mute">Fast-forward sessions for demonstrations.</div>
          <Tabs id="sp2" value={prefs.speed} onChange={(v) => setPref('speed', v)} options={[{ value: 1, label: '1× real-time' }, { value: 5, label: '5×' }, { value: 20, label: '20×' }]} />
        </div>
        <div className="py-4"><div className="text-sm font-bold">ESP32 connection</div><div className="text-xs text-mute">{prefs.deviceOnline ? 'Connected and receiving sensor data.' : 'Disconnected. Check the ESP32 IP, WiFi, and /data endpoint.'}</div></div>
        <Toggle on={prefs.sound} onChange={(v) => setPref('sound', v)} label="Alert sounds" sub="Audible cues for emergency stops and completed sessions." />
        <Toggle on={prefs.autoReport} onChange={(v) => { setPref('autoReport', v); notify(v ? 'Weekly reports will be generated automatically' : 'Automatic reports disabled', 'ink') }} label="Automatic weekly report" sub="Generate a clinic summary every Monday." />
      </Card>

      {/* Add Doctor Modal */}
      <AnimatePresence>
        {showDocModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="w-full max-w-md rounded-3xl bg-white p-6 sm:p-8 shadow-2xl">
              <div className="flex items-center justify-between pb-3 border-b border-line">
                <div>
                  <h3 className="font-display text-2xl font-bold">Add Doctor</h3>
                  <p className="text-xs text-mute mt-0.5">Register a specialist to the medical rehabilitation staff.</p>
                </div>
                <button type="button" onClick={() => setShowDocModal(false)} className="rounded-full p-2 text-mute hover:bg-bg">✕</button>
              </div>
              <form onSubmit={handleAddDoctor} className="mt-4 space-y-4">
                <div>
                  <label className="label block mb-1">Doctor full name *</label>
                  <input required value={docName} onChange={(e) => setDocName(e.target.value)} placeholder="e.g. Dr. Priya Sharma" className="h-10 w-full rounded-xl border border-line px-3 text-sm outline-none focus:border-volt" />
                </div>
                <div>
                  <label className="label block mb-1">Designation / Role</label>
                  <input value={docRole} onChange={(e) => setDocRole(e.target.value)} placeholder="e.g. Senior Orthopedic Surgeon" className="h-10 w-full rounded-xl border border-line px-3 text-sm outline-none focus:border-volt" />
                </div>
                <div>
                  <label className="label block mb-1">Clinic / Hospital</label>
                  <input value={docClinic} onChange={(e) => setDocClinic(e.target.value)} placeholder="e.g. Aster Ortho Care" className="h-10 w-full rounded-xl border border-line px-3 text-sm outline-none focus:border-volt" />
                </div>
                <div>
                  <label className="label block mb-1">Gmail / email address *</label>
                  <input type="email" required value={docEmail} onChange={(e) => setDocEmail(e.target.value)} placeholder="doctor@gmail.com" className="h-10 w-full rounded-xl border border-line px-3 text-sm outline-none focus:border-volt" />
                </div>
                <div>
                  <label className="label block mb-1">Phone number</label>
                  <input type="tel" value={docPhone} onChange={(e) => setDocPhone(e.target.value)} placeholder="+91 98000 00000" className="h-10 w-full rounded-xl border border-line px-3 text-sm outline-none focus:border-volt" />
                </div>
                <div className="flex justify-end gap-3 pt-3">
                  <Button type="button" variant="ghost" onClick={() => setShowDocModal(false)}>Cancel</Button>
                  <Button type="submit" variant="dark">Save doctor</Button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}

export function TherapistProfile() {
  const { currentDoctor, updateDoctor, notify } = useCPM()
  const [form, setForm] = useState(currentDoctor || null)
  const profile = form || currentDoctor || {}
  useEffect(() => {
    setForm(currentDoctor ? { ...currentDoctor } : null)
  }, [currentDoctor?.id])
  const save = (event) => {
    event.preventDefault()
    if (!currentDoctor) return
    updateDoctor(currentDoctor.id, { name: profile.name.trim(), short: profile.short.trim(), role: profile.role.trim(), clinic: profile.clinic.trim(), email: profile.email.trim().toLowerCase(), phone: profile.phone.trim() })
    notify('Therapist profile saved.', 'lime')
  }
  if (!currentDoctor) return <Card className="p-8 text-center text-mute">Create or select a therapist account to manage its profile.</Card>
  return <div className="max-w-2xl"><div className="label">Your account</div><h1 className="mt-2 font-display text-4xl font-bold">Therapist profile</h1><p className="mt-2 text-mute">Manage the details shown to patients and clinic staff.</p><Card className="mt-6 p-6"><form onSubmit={save} className="grid gap-4 sm:grid-cols-2">{[['name','Full name'],['short','Display name'],['role','Professional title'],['clinic','Clinic'],['email','Email'],['phone','Phone']].map(([key,label]) => <label key={key} className="label">{label}<input required={key === 'name' || key === 'email'} type={key === 'email' ? 'email' : 'text'} value={profile[key] || ''} onChange={(event) => setForm((value) => ({ ...value, [key]: event.target.value }))} className="mt-1 h-11 w-full rounded-xl border border-line bg-white px-3 text-sm font-medium normal-case tracking-normal" /></label>)}<div className="sm:col-span-2"><Button type="submit" variant="dark">Save profile</Button></div></form></Card></div>
}
