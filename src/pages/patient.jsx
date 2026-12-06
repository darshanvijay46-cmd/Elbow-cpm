import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'motion/react'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, ReferenceLine } from 'recharts'
import { ArrowRight, CalendarClock, Flame, Lock, Mail, Phone, Play, Pause, RotateCw, OctagonAlert, Target, Trophy, CheckCircle2, Moon, Sun, CreditCard, IndianRupee, QrCode, CheckCircle, ShieldCheck, BellRing } from 'lucide-react'
import { useCPM } from '../lib/store'
import { useTheme } from '../lib/theme'
import { useScrollFx } from '../lib/fx'
import ElbowArm3D from '../components/ElbowArm3D'
import AngleDial from '../components/AngleDial'
import VoiceCall from '../components/VoiceCall'
import { AnimatedNumber, Avatar, Button, Card, DeviceDot, Float, Ring, Rise, Stagger, StatusBadge, Tabs, cn, fmtTime } from '../components/ui'
import { DEVICE } from '../lib/data'
import { AnimatePresence } from 'motion/react'

const tipStyle = { borderRadius: 14, border: '1px solid #E5E5E5', boxShadow: 'none', fontSize: 12, fontWeight: 600 }

function patientActivityData(sessions, range) {
  const now = Date.now()
  const oldestStamp = sessions.reduce((oldest, session) => {
    const stamp = session.createdAt ? new Date(session.createdAt).getTime() : NaN
    return Number.isFinite(stamp) ? Math.min(oldest, stamp) : oldest
  }, now)
  const length = range === 'Week' ? 7 : range === 'Month' ? 5 : Math.max(1, Math.ceil((now - oldestStamp) / (7 * 86400000)) + 1)
  const daysPerBin = range === 'Week' ? 1 : 7
  const labels = Array.from({ length }, (_, i) => range === 'Week'
    ? new Date(Date.now() - (length - i - 1) * 86400000).toLocaleDateString('en', { weekday: 'short' })
    : range === 'Month' ? `Week ${i + 1}` : `Week ${i + 1}`)
  const bins = labels.map((day) => ({ day, sessions: 0, minutes: 0, cycles: 0 }))
  const maxAge = length * daysPerBin
  for (const session of sessions) {
    const stamp = session.createdAt ? new Date(session.createdAt).getTime() : NaN
    const age = Math.floor((now - stamp) / 86400000)
    if (!Number.isFinite(age) || age < 0 || age >= maxAge) continue
    const idx = length - Math.floor(age / daysPerBin) - 1
    bins[idx].sessions += 1
    bins[idx].minutes += Number(session.minutes) || 0
    bins[idx].cycles += Number(session.cycles) || 0
  }
  return bins
}

/* --------------------------------- Home -------------------------------- */
export function PatientHome() {
  const nav = useNavigate()
  const root = useRef(null)
  useScrollFx(root)
  const { selected, selectedId, snap, prefs, settings, log } = useCPM()
  const h = new Date().getHours()
  const greet = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
  const first = selected.name.split(' ')[0]
  const todayDone = log.filter((session) => session.patientId === selected.id && session.createdAt && new Date(session.createdAt).toDateString() === new Date().toDateString()).length
  const upcomingSession = (selected.scheduledSessions || [])
    .filter((session) => session.status === 'Scheduled' && Number.isFinite(new Date(session.scheduledAt).getTime()) && new Date(session.scheduledAt).getTime() > Date.now())
    .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime())[0] || null
  if (!selectedId) {
    return (
      <div className="mx-auto flex min-h-[55vh] max-w-[720px] items-center justify-center">
        <Card className="w-full p-8 text-center sm:p-12">
          <div className="label">Patient home</div>
          <h1 className="mt-3 font-display text-3xl font-bold">Your care profile isn’t set up yet.</h1>
          <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-mute">Ask your therapist to add your patient record. Your sessions, progress, device, and fees will appear here once it’s available.</p>
          <Button className="mt-6" variant="dark" onClick={() => nav('/login')}>Back to sign in</Button>
        </Card>
      </div>
    )
  }
  return (
    <div ref={root} className="mx-auto max-w-[1200px]">
      <div className="relative overflow-hidden pt-4 sm:pt-10">
        <div data-parallax="0.3" className="pointer-events-none absolute -top-2 right-0 select-none font-display text-[26vw] font-bold leading-none tracking-tighter text-black/[0.03] lg:text-[15vw]">RECOVER</div>
        <Stagger className="relative">
          <Rise><div className="label">{new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}</div></Rise>
          <Rise><h1 className="mt-3 font-display text-5xl font-bold leading-[1.02] tracking-tight sm:text-7xl">{greet},<br />{first}.</h1></Rise>
          <Rise><p className="mt-5 max-w-md text-[17px] leading-relaxed text-mute">Your range of motion has improved by <b className="text-ink">{selected.rom.now - selected.rom.start}°</b> since you started. Keep the rhythm going.</p></Rise>
          <Rise className="mt-7 flex flex-wrap gap-3"><Button size="lg" variant="lime" icon={selected.status === 'In session' ? BellRing : Play} onClick={() => nav('/patient/session')}>{selected.status === 'In session' ? 'Join live session' : 'Waiting for therapist'}</Button><Button size="lg" variant="ghost" onClick={() => nav('/patient/rehabilitation')}>View my arm <ArrowRight size={18} /></Button></Rise>
        </Stagger>
      </div>

      <Stagger className="mt-12 grid gap-4 md:grid-cols-12">
        <Rise className="md:col-span-5">
          <Card className="flex h-full flex-col items-center justify-center p-8 text-center">
            <div className="label self-start">Today’s recovery</div>
            <Ring value={Math.min(todayDone, 1)} size={190} stroke={14} duration={1.2}>
              <div className="font-display text-5xl font-bold"><AnimatedNumber value={todayDone} fromZero /></div><div className="text-xs text-mute">sessions today</div>
            </Ring>
            <p className="mt-5 text-sm text-mute">Sessions completed today.</p>
          </Card>
        </Rise>
        <div className="grid gap-4 md:col-span-7">
          <Rise>
            <Card className="flex items-center gap-5 p-6">
              <div className="grid h-14 w-14 place-items-center rounded-2xl bg-lime"><CalendarClock size={24} /></div>
              <div className="flex-1"><div className="label">Next scheduled session</div><div className="font-display text-xl font-bold">{upcomingSession ? new Date(upcomingSession.scheduledAt).toLocaleString() : 'No upcoming session'}</div><div className="text-sm text-mute">{upcomingSession?.plan || 'Your therapist will notify you when a session is scheduled.'}</div></div>
              <StatusBadge status={snap.status === 'running' ? 'In session' : upcomingSession ? 'Scheduled' : 'Not scheduled'} />
            </Card>
          </Rise>
          <div className="grid grid-cols-2 gap-4">
            <Rise><Card className="p-6"><div className="label">Device</div><div className="mt-4"><DeviceDot status={prefs.deviceOnline ? 'connected' : 'offline'} /></div><div className="mt-2 text-xs text-mute">{DEVICE.model} · Battery {DEVICE.battery}%</div></Card></Rise>
            <Rise>
              <Card className="p-6 cursor-pointer hover:border-ink transition-colors" onClick={() => nav('/patient/profile')}>
                <div className="flex items-center justify-between"><div className="label">Therapy Fees</div><CreditCard size={14} className="text-mute" /></div>
                <div className="mt-3 font-display text-2xl font-bold">
                    {Math.max(0, (selected.fees?.total || 0) - (selected.fees?.paid || 0)) > 0 ? (
                    <span className="text-ember">₹{(Math.max(0, (selected.fees?.total || 0) - (selected.fees?.paid || 0))).toLocaleString()} <span className="text-xs font-semibold text-mute">due</span></span>
                  ) : (
                    <span className="text-lime-dark text-lg">Settled</span>
                  )}
                </div>
                <div className="mt-1 text-xs text-mute">Tap to view / pay fees</div>
              </Card>
            </Rise>
          </div>
        </div>
      </Stagger>

      <div data-reveal className="mt-4">
        <Card className="relative grid items-center gap-6 overflow-hidden p-8 md:grid-cols-2 md:p-10">
          <div>
            <div className="label">Your progress</div>
            <h2 className="mt-2 font-display text-3xl font-bold leading-tight sm:text-4xl">From {selected.rom.start}° to {selected.rom.now}°.<br /><span className="text-mute">Goal: {selected.rom.goal}°.</span></h2>
            <div className="mt-6 h-2.5 overflow-hidden rounded-full bg-line"><motion.div className="h-full rounded-full bg-ink" initial={{ width: 0 }} whileInView={{ width: ((selected.rom.now - selected.rom.start) / (selected.rom.goal - selected.rom.start)) * 100 + '%' }} viewport={{ once: true }} transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }} /></div>
            <Button className="mt-6" variant="dark" onClick={() => nav('/patient/progress')}>See full progress <ArrowRight size={16} /></Button>
          </div>
          <Float className="flex justify-center"><AngleDial size={340} className="w-full max-w-[360px]" /></Float>
        </Card>
      </div>
    </div>
  )
}

/* ---------------------------- My rehabilitation ------------------------ */
export function PatientRehab() {
  const { selected, snap, settings } = useCPM()
  const progress = Math.min(1, snap.elapsed / (settings.duration * 60))
  return (
    <div className="mx-auto max-w-[1300px]">
      <Stagger><Rise><div className="label">My rehabilitation</div><h1 className="font-display text-4xl font-bold tracking-tight sm:text-6xl">Your elbow, live.</h1></Rise></Stagger>
      <div className="relative mt-6 lg:h-[calc(100vh-230px)] lg:min-h-[600px]">
        <Card className="relative h-[460px] overflow-hidden rounded-4xl sm:h-[560px] lg:h-full">
          <ElbowArm3D className="absolute inset-0 lg:right-[340px]" />
        </Card>
        <div className="mt-4 grid gap-3 lg:absolute lg:bottom-4 lg:right-4 lg:top-4 lg:mt-0 lg:w-[320px] lg:grid-rows-[auto_auto_auto_1fr]">
          <Card className="glass p-5"><div className="label">Current elbow angle</div><div className="mt-2 font-display text-6xl font-bold leading-none"><AnimatedNumber value={snap.measured} decimals={1} duration={0.15} /><span className="text-2xl text-mute">°</span></div></Card>
          <Card className="glass p-5"><div className="label">Treatment target range</div><div className="mt-2 flex items-center gap-2 font-display text-3xl font-bold"><Target size={22} className="text-volt" />{settings.min}° – {settings.max}°</div><div className="mt-1 inline-flex items-center gap-1 text-xs text-mute"><Lock size={11} /> Set by your physiotherapist</div></Card>
          <div className="grid grid-cols-2 gap-3">
            <Card className="glass p-5"><div className="label">Cycles</div><div className="mt-2 font-display text-4xl font-bold"><AnimatedNumber value={snap.cycles} duration={0.3} /></div></Card>
            <Card className="glass p-5"><div className="label">Frequency</div><div className="mt-2 font-display text-4xl font-bold">{settings.freq}<span className="text-sm text-mute"> cpm</span></div></Card>
          </div>
          <Card className="glass flex flex-col justify-center p-5">
            <div className="flex justify-between text-xs"><span className="label">Session progress</span><b className="tabular-nums">{Math.round(progress * 100)}%</b></div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-line"><motion.div className="h-full rounded-full bg-lime" animate={{ width: progress * 100 + '%' }} transition={{ duration: 0.2 }} /></div>
            <div className="mt-2 text-xs text-mute">{snap.status === 'running' ? `${fmtTime(snap.elapsed)} elapsed` : 'No active session'}</div>
          </Card>
        </div>
      </div>
    </div>
  )
}

/* ----------------------------- Active session -------------------------- */
export function PatientSession() {
  const { selected, snap, settings, pause, resume, end, estop, resetEstop, motor, joinPatientSession } = useCPM()
  const s = snap.status
  const remoteSession = selected.status === 'In session' && s === 'idle'
  const total = settings.duration * 60
  const progress = Math.min(1, snap.elapsed / total)
  const locked = s === 'estop'
  return (
    <div className="mx-auto max-w-[1100px]">
      <Stagger className="text-center">
        <Rise><div className="label">Active session</div><h1 className="font-display text-3xl font-bold tracking-tight sm:text-5xl">{s === 'running' ? 'Relax. The motor is moving your arm.' : s === 'paused' ? 'Session paused.' : locked ? 'Emergency stop engaged.' : 'Ready when you are.'}</h1></Rise>
      </Stagger>
      {remoteSession && <Card className="mt-5 flex flex-wrap items-center justify-between gap-3 border-lime/40 bg-lime/10 p-4" role="status"><div><div className="font-display font-bold">Your therapist has started a session</div><div className="text-sm text-mute">Join to open your session view. The device remains under therapist control.</div></div><Button variant="lime" icon={Play} onClick={() => joinPatientSession(selected.id)} disabled={Boolean(selected.sessionJoinedAt)}>{selected.sessionJoinedAt ? 'Session joined' : 'Join session'}</Button></Card>}
      {selected.status === 'In session' && selected.sessionJoinedAt && selected.sessionStartedAt && <div className="mt-5"><VoiceCall roomId={`${selected.id}:${selected.sessionStartedAt}`} role="patient" patientName={selected.name} /></div>}
      <div className="mt-8 grid gap-4 lg:grid-cols-[1.2fr_1fr]">
        <Card className="flex flex-col items-center justify-center p-6 sm:p-10">
          <Ring value={progress} size={320} stroke={16} color={locked ? '#F04444' : '#C6F550'} duration={0.35}>
            <div className="label">Elbow angle</div>
            <div className="font-display text-[84px] font-bold leading-none tracking-tight sm:text-[96px]"><AnimatedNumber value={snap.measured} decimals={0} duration={0.15} /><span className="text-3xl text-mute">°</span></div>
            <div className="mt-2 font-display text-2xl font-semibold tabular-nums">{fmtTime(snap.elapsed)}</div>
            <div className="text-xs text-mute">of {fmtTime(total)}</div>
          </Ring>
          <div className="mt-6 grid w-full max-w-sm grid-cols-3 gap-3 text-center">
            <div><div className="label">Cycles</div><div className="font-display text-2xl font-bold"><AnimatedNumber value={snap.cycles} duration={0.3} /></div></div>
            <div><div className="label">Range</div><div className="font-display text-2xl font-bold">{settings.min}–{settings.max}°</div></div>
            <div><div className="label">Motor</div><div className="font-display text-2xl font-bold">{motor}</div></div>
          </div>
        </Card>

        <div className="grid gap-4">
          <Card className="flex flex-col items-center overflow-hidden p-4">
            <div className="label self-start">Live movement · 3D arm model</div>
            <ElbowArm3D className="mt-2 h-[280px] w-full" toolbar={false} camera={[1.2, 1.8, 9.5]} />
          </Card>
          <Card className="p-5">
            <div className="grid grid-cols-2 gap-3">
              {s === 'idle' && !remoteSession && <div className="col-span-2 rounded-2xl border border-line bg-bg p-4 text-center text-sm text-mute">Your therapist will start the session when it is ready. You can join from here once it begins.</div>}
              {s === 'running' && <Button size="lg" variant="dark" icon={Pause} onClick={pause}>Pause</Button>}
              {s === 'paused' && <Button size="lg" variant="lime" icon={RotateCw} onClick={resume}>Resume</Button>}
              {(s === 'running' || s === 'paused') && <Button size="lg" variant="ghost" onClick={end}>End session</Button>}
              {locked && <Button size="lg" variant="dark" icon={RotateCw} className="col-span-2" onClick={resetEstop}>Reset system</Button>}
            </div>
            <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-mute"><Lock size={11} /> Treatment parameters are set by your physiotherapist.</p>
          </Card>
        </div>
      </div>

      <motion.button whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.97 }} onClick={estop} disabled={locked}
        className={cn('mt-5 flex w-full items-center justify-center gap-3 rounded-[28px] bg-alert py-6 font-display text-xl font-bold text-white transition-opacity disabled:opacity-40', !locked && 'estop-glow')} aria-label="Emergency stop">
        <OctagonAlert size={28} /> EMERGENCY STOP
      </motion.button>
    </div>
  )
}

/* -------------------------------- Progress ----------------------------- */
export function PatientProgress() {
  const [range, setRange] = useState('Week')
  const { selected, log } = useCPM()
  const patientSessions = log.filter((session) => session.patientId === selected.id)
  const data = patientActivityData(patientSessions, range)
  const totals = data.reduce((a, d) => ({ s: a.s + d.sessions, m: a.m + d.minutes, c: a.c + d.cycles }), { s: 0, m: 0, c: 0 })
  const mine = patientSessions.slice(0, 4)
  return (
    <div className="mx-auto max-w-[1200px]">
      <Stagger className="flex flex-wrap items-end justify-between gap-4"><Rise><div className="label">My progress</div><h1 className="font-display text-4xl font-bold tracking-tight sm:text-6xl">Getting stronger.</h1></Rise><Rise><Tabs id="pr" value={range} onChange={setRange} options={['Week', 'Month', 'All']} /></Rise></Stagger>
      <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {[['Completed sessions', totals.s, '', CheckCircle2], ['Minutes of therapy', totals.m, '', Flame], ['Total cycles', totals.c, '', RotateCw], ['ROM gained', selected.rom.now - selected.rom.start, '°', Trophy]].map(([l, v, u, Icon], i) => (
          <motion.div key={l + range} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}>
            <Card className="p-5"><div className="flex items-center justify-between"><span className="label">{l}</span><Icon size={16} className="text-mute" /></div><div className="mt-4 font-display text-4xl font-bold sm:text-5xl"><AnimatedNumber value={v} suffix={u} /></div></Card>
          </motion.div>
        ))}
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card className="p-6">
          <div className="label">Rehabilitation history</div><div className="font-display text-xl font-bold">Sessions completed</div>
          <div className="mt-5 h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data} barCategoryGap="26%" margin={{ left: -20 }}>
                <CartesianGrid vertical={false} stroke="#EFEFEF" /><XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#777', fontWeight: 600 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#777' }} /><Tooltip cursor={{ fill: '#F5F5F2' }} contentStyle={tipStyle} />
                <Bar dataKey="sessions" name="Sessions" fill="#111" radius={10} animationDuration={900} key={range} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card className="p-6">
          <div className="label">Range of motion</div><div className="font-display text-xl font-bold">Max angle achieved</div>
          <div className="mt-5 h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={[]} margin={{ left: -14, right: 8 }}>
                <defs><linearGradient id="rg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#C6F550" stopOpacity={0.6} /><stop offset="100%" stopColor="#C6F550" stopOpacity={0} /></linearGradient></defs>
                <CartesianGrid vertical={false} stroke="#EFEFEF" /><XAxis dataKey="w" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#777', fontWeight: 600 }} />
                <YAxis domain={[40, 140]} axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#777' }} unit="°" />
                <ReferenceLine y={selected.rom.goal} stroke="#438DFF" strokeDasharray="4 4" label={{ value: 'Goal', fill: '#438DFF', fontSize: 11, position: 'insideTopRight' }} />
                <Tooltip contentStyle={tipStyle} formatter={(v) => [v + '°', 'Max angle']} />
                <Area type="monotone" dataKey="rom" stroke="#111" strokeWidth={2.5} fill="url(#rg)" animationDuration={1400} dot={{ r: 3, fill: '#111' }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
      <Card className="mt-4 p-6">
        <div className="label">Recent</div><div className="font-display text-xl font-bold">Latest sessions</div>
        <div className="mt-3">{mine.map((r) => <div key={r.id} className="flex items-center justify-between border-t border-line py-3.5 first:border-0"><div><div className="text-sm font-bold">{r.when}</div><div className="text-xs text-mute">{r.minutes} min · {r.cycles} cycles · {r.min}°–{r.max}°</div></div><StatusBadge status={r.status} /></div>)}</div>
      </Card>
    </div>
  )
}

/* -------------------------------- Profile ------------------------------ */
export function PatientProfile() {
  const { selected, settings, recordPatientPayment, doctors } = useCPM()
  const { theme, setTheme, isDark, toggleTheme } = useTheme()
  const nav = useNavigate()
  const [showPayModal, setShowPayModal] = useState(false)
  const [payAmount, setPayAmount] = useState('2500')
  const [payMethod, setPayMethod] = useState('UPI')
  const [paySuccess, setPaySuccess] = useState(false)
  const [bank, setBank] = useState('')
  const [showCallDetails, setShowCallDetails] = useState(false)

  const fees = selected.fees || { total: 0, paid: 0, plan: 'Therapy Plan', payments: [] }
  const assignedDoctor = doctors.find((doctor) => doctor.id === selected.assignedDoctorId) || null
  const pendingAmount = Math.max(0, fees.total - fees.paid)

  const handlePay = (e) => {
    e.preventDefault()
    const amt = Number(payAmount)
    if (!amt || amt <= 0) return
    recordPatientPayment(selected.id, amt, payMethod)
    setPaySuccess(true)
    setTimeout(() => {
      setPaySuccess(false)
      setShowPayModal(false)
    }, 1200)
  }

  const rows = (items) => items.map(([a, b]) => <div key={a} className="flex items-center justify-between border-t border-line py-3.5 text-sm first:border-0"><span className="text-mute">{a}</span><span className="font-semibold text-right">{b}</span></div>)
  return (
    <div className="mx-auto max-w-[1000px]">
      <Stagger className="flex flex-col items-center text-center">
        <Rise><Avatar name={selected.name} tone={selected.tone} size={110} ring="#C6F550" /></Rise>
        <Rise><h1 className="mt-5 font-display text-4xl font-bold tracking-tight sm:text-5xl">{selected.name}</h1><p className="mt-1 text-mute">{selected.id} · {selected.condition}</p></Rise>
      </Stagger>

      {/* Therapy Fees & Payment Options Card */}
      <Card className="mt-8 p-6 sm:p-8 border-2 border-line/80">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-line">
          <div>
            <div className="label">Therapy Fees & Billing</div>
            <h2 className="font-display text-2xl font-bold mt-1">Recovery Plan Fees</h2>
            <p className="text-xs text-mute mt-0.5">{fees.plan || '12-Session CPM Therapy'}</p>
          </div>
          {pendingAmount > 0 ? (
            <Button size="md" variant="lime" icon={CreditCard} onClick={() => { setPayAmount(String(pendingAmount)); setShowPayModal(true) }}>
              Make Payment · ₹{pendingAmount.toLocaleString()}
            </Button>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-lime/20 text-lime-dark font-extrabold px-4 py-2 text-xs">
              <CheckCircle size={15} /> All Fees Paid
            </span>
          )}
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl bg-bg p-5 text-center">
            <div className="label">Total Package Fee</div>
            <div className="mt-2 font-display text-3xl font-bold">₹{fees.total.toLocaleString()}</div>
            <div className="text-[11px] text-mute mt-1">Prescribed therapy program</div>
          </div>
          <div className="rounded-2xl bg-bg p-5 text-center">
            <div className="label">Fees Paid</div>
            <div className="mt-2 font-display text-3xl font-bold text-lime-dark">₹{fees.paid.toLocaleString()}</div>
            <div className="text-[11px] text-mute mt-1">Receipts verified</div>
          </div>
          <div className="rounded-2xl bg-bg p-5 text-center">
            <div className="label">Pending Balance</div>
            <div className={cn('mt-2 font-display text-3xl font-bold', pendingAmount > 0 ? 'text-ember' : 'text-slate-400')}>
              ₹{pendingAmount.toLocaleString()}
            </div>
            <div className="text-[11px] text-mute mt-1">{pendingAmount > 0 ? 'Due upon session completion' : 'Fully settled'}</div>
          </div>
        </div>

        {fees.payments && fees.payments.length > 0 && (
          <div className="mt-6">
            <div className="label mb-3">Recent Payment History</div>
            <div className="divide-y divide-line rounded-2xl border border-line bg-bg/40">
              {fees.payments.map((p) => (
                <div key={p.id} className="flex items-center justify-between p-3.5 text-xs">
                  <div className="flex items-center gap-2.5">
                    <span className="grid h-7 w-7 place-items-center rounded-full bg-lime/20 text-lime-dark font-bold"><IndianRupee size={13} /></span>
                    <div>
                      <div className="font-bold text-slate-800">{p.method} Payment</div>
                      <div className="text-mute">{p.date} · {p.id}</div>
                    </div>
                  </div>
                  <span className="font-display font-bold text-sm text-lime-dark">+₹{p.amount.toLocaleString()}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </Card>

      {/* Payment Modal */}
      <AnimatePresence>
        {showPayModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="w-full max-w-md rounded-3xl bg-white p-6 sm:p-8 shadow-2xl">
              <div className="flex items-center justify-between pb-3 border-b border-line">
                <div>
                  <h3 className="font-display text-2xl font-bold">Therapy Fee Payment</h3>
                  <p className="text-xs text-mute mt-0.5">Instant settlement for ELBOW CPM sessions.</p>
                </div>
                <button type="button" onClick={() => setShowPayModal(false)} className="rounded-full p-2 text-mute hover:bg-bg">✕</button>
              </div>

              {paySuccess ? (
                <div className="py-8 text-center space-y-2">
                  <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-lime text-slate-900"><CheckCircle size={32} /></div>
                  <h4 className="font-display text-xl font-bold">Payment Successful!</h4>
                  <p className="text-xs text-mute">Receipt issued and fee balance updated.</p>
                </div>
              ) : (
                <form onSubmit={handlePay} className="mt-5 space-y-4">
                  <div>
                    <label className="label block mb-1">Payment Amount (₹)</label>
                    <input
                      type="number"
                      required
                      min={100}
                      max={pendingAmount || 50000}
                      value={payAmount}
                      onChange={(e) => setPayAmount(e.target.value)}
                      className="h-11 w-full rounded-xl border border-line px-3 text-lg font-bold outline-none focus:border-volt"
                    />
                    <div className="text-[11px] text-mute mt-1">Pending balance: ₹{pendingAmount.toLocaleString()}</div>
                  </div>

                  <div>
                    <label className="label block mb-2">Select Payment Method</label>
                    <div className="grid grid-cols-3 gap-2">
                      {['UPI', 'Card', 'NetBanking'].map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setPayMethod(m)}
                          className={cn(
                            'py-2.5 rounded-xl border text-xs font-bold transition-all',
                            payMethod === m ? 'border-lime bg-lime/10 text-lime-dark font-extrabold shadow-xs' : 'border-line text-mute hover:text-ink'
                          )}
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                  </div>

                  {payMethod === 'UPI' && (
                    <div className="rounded-2xl border border-line bg-bg p-4 flex items-center gap-3">
                      <div className="grid h-28 w-28 shrink-0 place-items-center rounded-xl bg-white border border-line p-2 shadow-2xs" aria-label="Sample UPI QR code">
                        <svg viewBox="0 0 21 21" className="h-full w-full" role="img" aria-label="Decorative sample QR code">
                          <rect width="21" height="21" fill="white" />
                          {Array.from({ length: 21 * 21 }, (_, index) => {
                            const x = index % 21, y = Math.floor(index / 21)
                            const finder = [[0,0],[14,0],[0,14]].some(([ox,oy]) => x >= ox && x < ox + 7 && y >= oy && y < oy + 7)
                            const inFinder = (ox,oy) => x >= ox && x < ox + 7 && y >= oy && y < oy + 7
                            const eye = [[0,0],[14,0],[0,14]].find(([ox,oy]) => inFinder(ox,oy))
                            const eyePixel = eye && (x === eye[0] || x === eye[0]+6 || y === eye[1] || y === eye[1]+6 || (x >= eye[0]+2 && x <= eye[0]+4 && y >= eye[1]+2 && y <= eye[1]+4))
                            const dark = finder ? eyePixel : ((x * 17 + y * 31 + x * y * 7) % 11 < 5)
                            return dark ? <rect key={index} x={x} y={y} width="1" height="1" fill="#111827" /> : null
                          })}
                        </svg>
                      </div>
                      <div className="text-xs">
                        <div className="font-bold">Sample QR preview</div>
                        <div className="text-mute">Demo only · no real payment is initiated</div>
                      </div>
                    </div>
                  )}

                  {payMethod === 'Card' && <div className="grid gap-3 rounded-2xl border border-line bg-bg p-4 sm:grid-cols-2">
                    <label className="label sm:col-span-2">Card number<input required inputMode="numeric" autoComplete="cc-number" minLength={12} maxLength={19} placeholder="1234 5678 9012 3456" className="mt-1 h-10 w-full rounded-xl border border-line bg-white px-3 text-sm" /></label>
                    <label className="label sm:col-span-2">Name on card<input required autoComplete="cc-name" placeholder="Cardholder name" className="mt-1 h-10 w-full rounded-xl border border-line bg-white px-3 text-sm" /></label>
                    <label className="label">Expiry<input required autoComplete="cc-exp" placeholder="MM/YY" pattern="(0[1-9]|1[0-2])/[0-9]{2}" className="mt-1 h-10 w-full rounded-xl border border-line bg-white px-3 text-sm" /></label>
                    <label className="label">CVV<input required type="password" inputMode="numeric" autoComplete="cc-csc" minLength={3} maxLength={4} placeholder="•••" className="mt-1 h-10 w-full rounded-xl border border-line bg-white px-3 text-sm" /></label>
                    <p className="text-[11px] text-mute sm:col-span-2">Demo checkout: card details are not stored or sent anywhere.</p>
                  </div>}

                  {payMethod === 'NetBanking' && <label className="label block rounded-2xl border border-line bg-bg p-4">Choose your bank<select required value={bank} onChange={(event) => setBank(event.target.value)} className="mt-2 h-11 w-full rounded-xl border border-line bg-white px-3 text-sm"><option value="">Select a bank</option>{['State Bank of India','HDFC Bank','ICICI Bank','Axis Bank','Kotak Mahindra Bank','Other bank'].map((item) => <option key={item}>{item}</option>)}</select><span className="mt-2 block text-[11px] text-mute">Demo checkout: no bank login or transfer is initiated.</span></label>}

                  <div className="flex justify-end gap-3 pt-3">
                    <Button type="button" variant="ghost" onClick={() => setShowPayModal(false)}>Cancel</Button>
                    <Button type="submit" variant="lime">Pay ₹{Number(payAmount || 0).toLocaleString()}</Button>
                  </div>
                </form>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <Card className="mt-6 p-6">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <div className="label">Display Theme</div>
            <div className="font-display text-lg font-bold">Light & Dark Mode</div>
            <p className="text-xs text-mute mt-0.5">Choose your preferred visual appearance.</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTheme('light')}
              className={cn('flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold transition-all border', !isDark ? 'border-lime bg-lime/10 text-lime-dark font-extrabold shadow-sm' : 'border-line text-mute hover:text-ink')}
            >
              <Sun size={15} /> Light mode
            </button>
            <button
              type="button"
              onClick={() => setTheme('dark')}
              className={cn('flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold transition-all border', isDark ? 'border-lime bg-lime/10 text-lime font-extrabold shadow-sm' : 'border-line text-mute hover:text-ink')}
            >
              <Moon size={15} /> Dark mode (Cypheir)
            </button>
          </div>
        </div>
      </Card>

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        <Card className="p-6"><div className="label mb-2">Personal details</div>{rows([['Email', selected.email || 'Not provided'], ['Age', selected.age ? `${selected.age} years` : 'Not provided'], ['Phone', selected.phone || 'Not provided'], ['Programme start', selected.since || 'Not recorded'], ['Condition', selected.condition.split(' — ')[0]]])}</Card>
        <Card className="p-6">
          <div className="label mb-1">Assigned physiotherapist</div>
          <p className="mb-4 text-xs text-mute">Your therapist has assigned this physiotherapist to your care.</p>
          {assignedDoctor ? <div className="flex items-center gap-3 rounded-2xl border border-lime bg-lime/10 p-3">
            <Avatar name={assignedDoctor.name} tone={3} size={40} />
            <div className="min-w-0 flex-1"><div className="truncate text-sm font-bold">{assignedDoctor.name}</div><div className="truncate text-xs text-mute">{assignedDoctor.role} · {assignedDoctor.clinic}</div><div className="truncate text-xs text-mute">{assignedDoctor.email || 'Email not provided'}</div>{assignedDoctor.phone && <div className="truncate text-xs text-mute">{assignedDoctor.phone}</div>}</div>
            <CheckCircle size={17} className="shrink-0 text-lime-dark" />
          </div> : <div className="rounded-2xl border border-dashed border-line p-4 text-sm text-mute">Your therapist has not assigned a physiotherapist yet.</div>}
          <div className="mt-5 grid gap-2">
            <a href={assignedDoctor?.email ? `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(assignedDoctor.email)}` : undefined} target="_blank" rel="noreferrer" aria-disabled={!assignedDoctor?.email} className={cn('inline-flex h-9 items-center justify-center gap-2 rounded-full border border-slate-200 bg-white/80 px-4 text-[13px] font-semibold text-ink shadow-sm transition-colors hover:border-slate-900/40 hover:bg-white', !assignedDoctor?.email && 'pointer-events-none opacity-35')}><Mail size={16} />Email assigned doctor in Gmail</a>
            <Button variant="ghost" size="sm" icon={Phone} disabled={!assignedDoctor} onClick={() => setShowCallDetails(true)}>Call assigned doctor</Button>
          </div>
        </Card>
        <Card className="p-6"><div className="label mb-2">Device</div>{rows([['Model', DEVICE.model], ['Device ID', DEVICE.id], ['Firmware', DEVICE.firmware], ['Battery', DEVICE.battery + '%'], ['Calibrated', DEVICE.calibrated]])}</Card>
      </div>
      <AnimatePresence>
        {showCallDetails && assignedDoctor && <motion.div className="fixed inset-0 z-50 grid place-items-center bg-black/55 p-4 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(event) => { if (event.target === event.currentTarget) setShowCallDetails(false) }}>
          <motion.div role="dialog" aria-modal="true" aria-labelledby="therapist-call-title" className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl" initial={{ y: 12, scale: 0.98 }} animate={{ y: 0, scale: 1 }} exit={{ y: 12, scale: 0.98 }}>
            <div className="label">Assigned physiotherapist</div>
            <h2 id="therapist-call-title" className="mt-1 font-display text-xl font-bold">Call {assignedDoctor.name}</h2>
            {assignedDoctor.phone ? <><a href={`tel:${assignedDoctor.phone.replace(/[^\d+]/g, '')}`} className="mt-4 block rounded-2xl border border-line bg-bg p-4 text-center font-display text-2xl font-bold tracking-wide">{assignedDoctor.phone}</a><a href={`tel:${assignedDoctor.phone.replace(/[^\d+]/g, '')}`} className="mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-ink px-5 text-sm font-semibold text-white"><Phone size={16} />Call now</a></> : <p className="mt-4 rounded-2xl border border-line bg-bg p-4 text-sm text-mute">A phone number hasn’t been added to this therapist’s profile yet.</p>}
            <Button className="mt-3 w-full" variant="ghost" onClick={() => setShowCallDetails(false)}>Close</Button>
          </motion.div>
        </motion.div>}
      </AnimatePresence>
      <Card className="mt-4 p-6">
        <div className="flex items-center justify-between"><div className="label">Prescription (read-only)</div><span className="inline-flex items-center gap-1 text-xs font-semibold text-mute"><Lock size={12} /> Set by your physiotherapist</span></div>
        <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">{[['Min', settings.min + '°'], ['Max', settings.max + '°'], ['Frequency', settings.freq + ' cpm'], ['Duration', settings.duration + ' min']].map(([a, b]) => <div key={a} className="rounded-2xl bg-bg p-4"><div className="label">{a}</div><div className="mt-1 font-display text-2xl font-bold">{b}</div></div>)}</div>
      </Card>
      <div className="mt-6 text-center"><Button variant="ghost" onClick={() => nav('/login')}>Sign out</Button></div>
    </div>
  )
}
