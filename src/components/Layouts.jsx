import { useEffect, useRef, useState } from 'react'
import { NavLink, useLocation, useNavigate, useOutlet } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { Activity, BarChart3, Bell, Cpu, FileText, Gauge, Home, LogOut, Search, Settings, User, Users, Wifi, X, TrendingUp, Play, HeartPulse, Moon, Sun, CreditCard } from 'lucide-react'
import { useCPM } from '../lib/store'
import { useTheme } from '../lib/theme'
import { THERAPIST, DEVICE, NOTIFICATIONS } from '../lib/data'
import { Avatar, Button, DeviceDot, cn, useOutside } from './ui'

export function Logo({ dark }) {
  return (
    <div className="flex items-center gap-3 group">
      <div className="relative grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-br from-slate-900 to-slate-800 shadow-md shadow-slate-900/20 group-hover:scale-105 transition-transform duration-300">
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#C6F550" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 17h9l6-9" />
          <circle cx="12" cy="17" r="2.2" fill="#C6F550" />
        </svg>
        <span className="absolute -bottom-0.5 -right-0.5 flex h-2.5 w-2.5">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-lime opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-lime"></span>
        </span>
      </div>
      <div className="leading-tight">
        <div className={cn('font-display text-[17px] font-extrabold tracking-tight', dark ? 'text-white' : 'text-slate-900')}>
          ELBOW <span className="text-volt">CPM</span>
        </div>
        <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">
          Precision Therapy
        </div>
      </div>
    </div>
  )
}

/** Holds the outlet it first rendered with, so a route that is animating out keeps its own content. */
function Frozen({ children }) {
  const [frozen] = useState(children)
  return frozen
}

export function PageTransition() {
  const outlet = useOutlet()
  const loc = useLocation()
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div key={loc.pathname} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}>
        <Frozen>{outlet}</Frozen>
      </motion.div>
    </AnimatePresence>
  )
}

export function Toasts() {
  const { toasts } = useCPM()
  const dot = { lime: 'bg-lime', alert: 'bg-alert', ember: 'bg-ember', ink: 'bg-white' }
  return (
    <div className="pointer-events-none fixed bottom-24 lg:bottom-6 left-1/2 z-[100] flex -translate-x-1/2 flex-col items-center gap-2 px-4" aria-live="polite">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div key={t.id} layout initial={{ opacity: 0, y: 20, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 10, scale: 0.96 }} transition={{ type: 'spring', stiffness: 380, damping: 30 }}
            className="flex items-center gap-3 rounded-full bg-ink px-5 py-3 text-sm font-semibold text-white shadow-lg">
            <span className={cn('h-2 w-2 rounded-full', dot[t.tone] || 'bg-white')} />{t.message}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}

/* ------------------------------ Therapist ------------------------------ */
const NAV = [
  ['Overview', '/therapist/dashboard', Gauge], ['Patients', '/therapist/patients', Users], ['Device Control', '/therapist/device-control', Cpu],
  ['Live Monitoring', '/therapist/monitoring', Activity], ['Sessions', '/therapist/sessions', Play], ['Billing', '/therapist/billing', CreditCard], ['Reports', '/therapist/reports', FileText], ['Profile', '/therapist/profile', User], ['Settings', '/therapist/settings', Settings]
]

function Pop({ open, children, className }) {
  return (
    <AnimatePresence>
      {open && <motion.div initial={{ opacity: 0, y: -8, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -6, scale: 0.97 }} transition={{ duration: 0.2 }}
        className={cn('absolute z-50 rounded-2xl border border-slate-200/90 bg-white/95 backdrop-blur-xl shadow-[0_20px_50px_-15px_rgba(15,23,42,0.18)]', className)}>{children}</motion.div>}
    </AnimatePresence>
  )
}

function TopBar() {
  const nav = useNavigate()
  const { query, setQuery, patients, selectPatient, prefs, snap, currentDoctor, notifications, readNotifIds, markNotifRead, markAllNotifsRead } = useCPM()
  const { isDark, toggleTheme } = useTheme()
  const [openS, setOpenS] = useState(false), [openN, setOpenN] = useState(false), [openD, setOpenD] = useState(false), [openP, setOpenP] = useState(false)
  const rs = useRef(), rn = useRef(), rd = useRef(), rp = useRef()
  useOutside(rs, () => setOpenS(false)); useOutside(rn, () => setOpenN(false)); useOutside(rd, () => setOpenD(false)); useOutside(rp, () => setOpenP(false))
  const h = new Date().getHours()
  const greet = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
  const results = query ? patients.filter((p) => (p.name + p.id).toLowerCase().includes(query.toLowerCase())).slice(0, 5) : []
  const unread = notifications.filter((n) => !readNotifIds.includes(n.id)).length
  const online = prefs.deviceOnline
  return (
    <header className="sticky top-0 z-20 flex flex-wrap items-center gap-x-4 gap-y-3 px-4 sm:px-6 lg:px-10 py-4 backdrop-blur-md bg-white/60 border-b border-slate-200/60 mb-6 transition-all">
      <div className="min-w-0 flex-1 basis-[200px]">
        <div className="text-[12px] font-semibold text-slate-500 uppercase tracking-wider">{new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}</div>
        <h2 className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 truncate">{greet}, {currentDoctor?.short || 'Doctor'}</h2>
      </div>

      <div ref={rs} className="relative order-last w-full sm:order-none sm:w-[280px] lg:w-[320px]">
        <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
        <input value={query} onChange={(e) => { setQuery(e.target.value); setOpenS(true) }} onFocus={() => setOpenS(true)} placeholder="Search patients or ID..." aria-label="Search patients"
          className="h-11 w-full rounded-full border border-slate-200/80 bg-white/90 shadow-sm pl-11 pr-10 text-sm outline-none transition-all focus:border-volt focus:ring-2 focus:ring-volt/20" />
        {query && <button onClick={() => setQuery('')} aria-label="Clear search" className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-900"><X size={15} /></button>}
        <Pop open={openS && !!query} className="left-0 right-0 top-14 p-2">
          {results.length === 0 && <div className="p-4 text-sm text-slate-500">No patients found</div>}
          {results.map((p) => (
            <button key={p.id} onClick={() => { selectPatient(p.id); setOpenS(false); setQuery(''); nav('/therapist/device-control') }} className="flex w-full items-center gap-3 rounded-xl p-2.5 text-left hover:bg-slate-100/70 transition-colors">
              <Avatar name={p.name} tone={p.tone} size={34} /><div className="min-w-0"><div className="truncate text-sm font-semibold text-slate-900">{p.name}</div><div className="text-xs text-slate-500">{p.id}</div></div>
            </button>
          ))}
        </Pop>
      </div>

      <div ref={rd} className="relative">
        <button onClick={() => setOpenD((o) => !o)} className="flex h-11 items-center gap-2.5 rounded-full border border-slate-200/80 bg-white/90 shadow-sm px-4 text-[13px] font-semibold hover:border-slate-300 transition-all hover:shadow" aria-label="Device connectivity">
          <DeviceDot status={online ? 'connected' : 'offline'} label={false} />
          <span className="hidden sm:inline text-slate-800">{DEVICE.id}</span>
          <span className="text-slate-500 font-medium tabular-nums text-xs px-2 py-0.5 rounded-full bg-slate-100">{online ? snap.latency + ' ms' : 'Offline'}</span>
        </button>
        <Pop open={openD} className="right-0 top-14 w-[300px] p-5">
          <div className="label">Device</div><div className="font-display text-lg font-bold text-slate-900">{DEVICE.model}</div>
          <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
            {[['Status', online ? 'Connected' : 'Offline'], ['Latency', online ? snap.latency + ' ms' : '—'], ['Battery', DEVICE.battery + '%'], ['Firmware', DEVICE.firmware], ['Serial', DEVICE.serial], ['Calibrated', DEVICE.calibrated]].map(([a, b]) => (
              <div key={a}><div className="text-[11px] font-medium text-slate-500">{a}</div><div className="font-semibold text-slate-800">{b}</div></div>
            ))}
          </div>
          <div className="mt-5 rounded-xl bg-slate-50 p-3 text-xs text-slate-500">Connection is checked automatically from the ESP32 data endpoint.</div>
        </Pop>
      </div>

      <div ref={rn} className="relative">
        <button onClick={() => setOpenN((o) => !o)} aria-label="Notifications" className="relative grid h-11 w-11 place-items-center rounded-full border border-slate-200/80 bg-white/90 shadow-sm hover:border-slate-300 transition-all hover:shadow">
          <Bell size={18} className="text-slate-700" />
          {unread > 0 && <span className="absolute right-2.5 top-2.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-ember" />}
        </button>
        <Pop open={openN} className="notification-pop right-0 top-14 w-[360px] max-w-[calc(100vw-2rem)] p-2">
          <div className="notification-heading flex items-center justify-between px-3 py-2 border-b border-slate-100">
            <span className="font-display font-bold">Notifications ({unread} new)</span>
            {unread > 0 && (
              <button onClick={markAllNotifsRead} className="text-xs font-semibold text-volt hover:underline">
                Mark all read
              </button>
            )}
          </div>
          <div className="max-h-72 overflow-y-auto">
            {notifications.map((n) => {
              const isCheckedOut = readNotifIds.includes(n.id)
              return (
                <button
                  key={n.id}
                  onClick={() => markNotifRead(n.id)}
                  data-read={isCheckedOut}
                  className={cn(
                    'notification-item flex w-full gap-3 rounded-xl p-3 text-left transition-colors border-b border-slate-50 last:border-0',
                    isCheckedOut ? 'opacity-65 hover:bg-slate-50' : 'bg-slate-50/70 hover:bg-slate-100/70'
                  )}
                >
                  <span className={cn('mt-1.5 h-2 w-2 shrink-0 rounded-full', isCheckedOut ? 'bg-slate-300' : 'bg-lime shadow-xs')} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between">
                      <span className={cn('notification-title text-sm font-semibold truncate', isCheckedOut ? 'text-slate-600' : 'text-slate-900')}>
                        {n.title}
                      </span>
                      {isCheckedOut ? (
                        <span className="text-[10px] text-slate-400 font-medium">Checked out</span>
                      ) : (
                        <span className="text-[10px] text-lime-dark font-extrabold uppercase">New</span>
                      )}
                    </div>
                    <span className="notification-body block text-xs text-slate-500 mt-0.5">{n.body}</span>
                    <span className="notification-time mt-1 block text-[11px] text-slate-400">{n.time}</span>
                  </div>
                </button>
              )
            })}
          </div>
        </Pop>
      </div>

      <button
        onClick={toggleTheme}
        aria-label="Toggle theme"
        title={`Switch to ${isDark ? 'light' : 'dark'} mode`}
        className="grid h-11 w-11 place-items-center rounded-full border border-slate-200/80 bg-white/90 shadow-sm hover:border-slate-300 transition-all hover:shadow text-slate-700"
      >
        {isDark ? <Sun size={17} className="text-lime" /> : <Moon size={17} />}
      </button>

      <div ref={rp} className="relative">
        <button onClick={() => setOpenP((o) => !o)} className="flex h-11 items-center gap-3 rounded-full border border-slate-200/80 bg-white/90 shadow-sm pl-1.5 pr-4 hover:border-slate-300 transition-all hover:shadow" aria-label="Profile menu">
          <Avatar name={currentDoctor?.name || 'Doctor'} tone={3} size={34} />
          <span className="hidden text-left md:block leading-tight">
            <span className="block text-[13px] font-bold text-slate-900">{currentDoctor?.name || 'Attending Doctor'}</span>
            <span className="block text-[11px] text-slate-500">{currentDoctor?.role || 'Physiotherapist'}</span>
          </span>
        </button>
        <Pop open={openP} className="right-0 top-14 w-[240px] p-2">
          <div className="px-3 py-2 text-xs font-medium text-slate-500 border-b border-slate-100">{currentDoctor?.clinic || 'Clinic'}</div>
          <div className="mt-1">
            <button onClick={() => nav('/therapist/profile')} className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 transition-colors"><User size={15} /> Therapist profile</button>
            <button onClick={() => nav('/therapist/settings')} className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 transition-colors"><Settings size={15} /> Clinic Settings & Doctors</button>
            <button onClick={() => nav('/patient/dashboard')} className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 transition-colors"><User size={15} /> View as patient</button>
            <button onClick={() => nav('/login')} className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-alert hover:bg-red-50 transition-colors"><LogOut size={15} /> Sign out</button>
          </div>
        </Pop>
      </div>
    </header>
  )
}

export function TherapistLayout() {
  const { setRole, snap, motor, selected } = useCPM()
  const nav = useNavigate()
  useEffect(() => { setRole('therapist') }, [setRole])
  return (
    <div className="min-h-screen text-slate-800 relative">
      {/* Decorative background ambient glows */}
      <div className="fixed top-[-10%] right-[-5%] -z-10 h-[500px] w-[500px] rounded-full bg-lime/10 blur-[130px] pointer-events-none" />
      <div className="fixed bottom-[-10%] left-[20%] -z-10 h-[450px] w-[450px] rounded-full bg-volt/10 blur-[140px] pointer-events-none" />

      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[260px] flex-col border-r border-slate-200/80 bg-white/80 backdrop-blur-xl px-5 py-7 lg:flex shadow-[4px_0_24px_rgba(15,23,42,0.02)]">
        <Logo />
        <nav className="mt-9 flex flex-col gap-1.5">
          {NAV.map(([label, to, Icon]) => (
            <NavLink key={to} to={to} className="relative rounded-2xl px-4 py-3 text-[14px] font-semibold transition-all">
              {({ isActive }) => (
                <>
                  {isActive && (
                    <motion.span
                      layoutId="t-pill"
                      className="absolute inset-0 rounded-2xl bg-slate-900 shadow-md shadow-slate-900/15"
                      transition={{ type: 'spring', stiffness: 400, damping: 34 }}
                    />
                  )}
                  <span className={cn('relative z-10 flex items-center gap-3 transition-colors', isActive ? 'text-white' : 'text-slate-600 hover:text-slate-900')}>
                    <Icon size={18} strokeWidth={2.2} className={cn(isActive ? 'text-lime' : 'text-slate-400')} />
                    {label}
                  </span>
                </>
              )}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto rounded-3xl bg-slate-50/90 border border-slate-200/70 p-4 shadow-sm">
          <div className="label">Active patient</div>
          <div className="mt-2.5 flex items-center gap-3">
            <Avatar name={selected.name} tone={selected.tone} size={38} ring="#C6F550" />
            <div className="min-w-0">
              <div className="truncate text-sm font-bold text-slate-900">{selected.name}</div>
              <div className="text-xs text-slate-500 font-medium">Motor · <span className="text-volt font-semibold">{motor}</span></div>
            </div>
          </div>
          <button onClick={() => nav('/login')} className="mt-4 flex w-full items-center justify-center gap-2 rounded-full border border-slate-200 bg-white py-2 text-xs font-bold text-slate-700 hover:border-slate-400 hover:bg-slate-50 transition-all shadow-xs">
            <LogOut size={13} /> Switch role
          </button>
        </div>
      </aside>

      <div className="pb-24 lg:pb-8 lg:pl-[260px]">
        <TopBar />
        <main className="px-4 sm:px-6 lg:px-10"><PageTransition /></main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-40 flex gap-1 overflow-x-auto border-t border-slate-200 bg-white/95 px-2 py-2 backdrop-blur-md no-scrollbar lg:hidden shadow-lg">
        {NAV.map(([label, to, Icon]) => (
          <NavLink key={to} to={to} className={({ isActive }) => cn('flex min-w-[72px] flex-1 flex-col items-center gap-1 rounded-2xl px-2 py-2 text-[10px] font-bold transition-all', isActive ? 'bg-slate-900 text-white' : 'text-slate-500')}>
            <Icon size={18} />{label.replace('Live ', '').replace(' Control', '')}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}

/* ------------------------------- Patient ------------------------------- */
const PNAV = [['Home', '/patient/dashboard', Home], ['Rehabilitation', '/patient/rehabilitation', HeartPulse], ['Session', '/patient/session', Play], ['Progress', '/patient/progress', TrendingUp], ['Billing', '/patient/billing', CreditCard], ['Profile', '/patient/profile', User]]

export function PatientLayout() {
  const { setRole, selectPatient, selected, selectedId, prefs, snap, notifications, readNotifIds, markNotifRead } = useCPM()
  const { isDark, toggleTheme } = useTheme()
  const nav = useNavigate()
  const [openN, setOpenN] = useState(false)
  useEffect(() => { setRole('patient') }, [setRole])
  const live = snap.status === 'running'
  const patientNotifications = notifications.filter((notification) => notification.patientId === selectedId)
  const unreadPatient = patientNotifications.filter((notification) => !readNotifIds.includes(notification.id)).length
  return (
    <div className="min-h-screen text-slate-800 relative">
      {/* Dynamic atmospheric orbs */}
      <div className="fixed top-[-5%] left-[20%] -z-10 h-[500px] w-[500px] rounded-full bg-volt/10 blur-[130px] pointer-events-none" />
      <div className="fixed top-[40%] right-[-10%] -z-10 h-[600px] w-[600px] rounded-full bg-lime/15 blur-[150px] pointer-events-none" />

      <header className="sticky top-0 z-40 flex items-center justify-between px-4 py-3.5 sm:px-8 backdrop-blur-md bg-white/70 border-b border-slate-200/60 shadow-xs">
        <Logo />
        <nav className="glass hidden items-center gap-1 rounded-full border border-slate-200/80 p-1.5 lg:flex shadow-sm">
          {PNAV.map(([label, to]) => (
            <NavLink key={to} to={to} className="relative rounded-full px-5 py-2 text-[13px] font-bold transition-all">
              {({ isActive }) => (
                <>
                  {isActive && <motion.span layoutId="p-pill" className="absolute inset-0 rounded-full bg-slate-900 shadow-md shadow-slate-900/15" transition={{ type: 'spring', stiffness: 400, damping: 34 }} />}
                  <span className={cn('relative z-10 transition-colors', isActive ? 'text-white' : 'text-slate-600 hover:text-slate-900')}>{label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <div className="hidden items-center gap-2 rounded-full border border-slate-200/80 bg-white/90 shadow-sm px-4 py-2 text-[13px] font-semibold sm:flex text-slate-700">
            <DeviceDot status={prefs.deviceOnline ? 'connected' : 'offline'} label={false} />
            {prefs.deviceOnline ? 'Device online' : 'Device offline'}
          </div>
          <div className="relative">
            <button onClick={() => setOpenN((open) => !open)} aria-label={`Notifications${unreadPatient ? `, ${unreadPatient} unread` : ''}`} className="relative grid h-10 w-10 place-items-center rounded-full border border-slate-200/80 bg-white/90 shadow-sm text-slate-700">
              <Bell size={17}/>{unreadPatient > 0 && <span className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full border-2 border-white bg-ember"/>}
            </button>
            <Pop open={openN} className="notification-pop right-0 top-12 w-[340px] max-w-[calc(100vw-2rem)] p-2">
              <div className="notification-heading flex items-center justify-between border-b border-slate-100 px-3 py-2"><b className="text-sm">Your notifications ({unreadPatient} new)</b>{unreadPatient > 0 && <button onClick={() => patientNotifications.forEach((notification) => markNotifRead(notification.id))} className="text-xs font-semibold text-volt">Mark read</button>}</div>
              <div className="max-h-72 overflow-y-auto">
                {patientNotifications.map((notification) => <button key={notification.id} data-read={readNotifIds.includes(notification.id)} onClick={() => { markNotifRead(notification.id); if (notification.type?.startsWith('session_')) nav('/patient/session'); setOpenN(false) }} className="notification-item flex w-full gap-3 border-b border-line p-3 text-left last:border-0 hover:bg-bg">
                  <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${readNotifIds.includes(notification.id) ? 'bg-slate-300' : 'bg-lime-dark'}`}/><span><b className="notification-title block text-sm">{notification.title}</b><span className="notification-body mt-0.5 block text-xs text-mute">{notification.body}</span><time className="notification-time mt-1 block text-[11px] text-mute">{new Date(notification.time).toLocaleString()}</time></span>
                </button>)}
                {patientNotifications.length === 0 && <div className="p-5 text-center text-sm text-mute">No new updates yet.</div>}
              </div>
            </Pop>
          </div>
          <button
            onClick={toggleTheme}
            aria-label="Toggle theme"
            title={`Switch to ${isDark ? 'light' : 'dark'} mode`}
            className="grid h-10 w-10 place-items-center rounded-full border border-slate-200/80 bg-white/90 shadow-sm hover:border-slate-300 transition-all text-slate-700"
          >
            {isDark ? <Sun size={16} className="text-lime" /> : <Moon size={16} />}
          </button>
          <button onClick={() => nav('/patient/profile')} aria-label="Open profile" className="transition-transform hover:scale-105 active:scale-95">
            <Avatar name={selected.name} tone={selected.tone} size={42} ring={live ? '#C6F550' : '#438DFF'} />
          </button>
        </div>
      </header>
      <main className="px-4 pb-28 pt-4 sm:px-8 lg:pb-12"><PageTransition /></main>
      <nav className="fixed inset-x-2 bottom-2 z-40 flex justify-between gap-0.5 rounded-3xl border border-slate-200/90 bg-white/95 p-1 shadow-[0_12px_36px_rgba(15,23,42,0.12)] backdrop-blur-md lg:hidden">
        {PNAV.map(([label, to, Icon]) => (
          <NavLink key={to} to={to} className={({ isActive }) => cn('flex min-w-0 flex-1 flex-col items-center gap-1 rounded-2xl px-0.5 py-2 text-[9px] font-bold transition-all', isActive ? 'bg-slate-900 text-white' : 'text-slate-500')}>
            <Icon size={17} />{label === 'Rehabilitation' ? 'Rehab' : label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
