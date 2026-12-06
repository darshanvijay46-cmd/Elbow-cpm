import { motion } from 'motion/react'
import { Play, Pause, RotateCw, Square, OctagonAlert, Lock, ChevronLeft } from 'lucide-react'
import ElbowArm3D from './ElbowArm3D'
import { AnimatedNumber, Avatar, Button, Card, DeviceDot, Slider, StatusBadge, cn, fmtTime } from './ui'
import { useCPM } from '../lib/store'
import VoiceCall from './VoiceCall'

export function SessionButtons({ size = 'md', className }) {
  const { snap, start, pause, resume, end, prefs } = useCPM()
  const s = snap.status
  return (
    <div className={cn('grid grid-cols-2 gap-2.5', className)}>
      <Button size={size} variant="lime" icon={Play} onClick={start} disabled={s !== 'idle' || !prefs.deviceOnline}>Start</Button>
      <Button size={size} variant="ghost" icon={Pause} onClick={pause} disabled={s !== 'running'}>Pause</Button>
      <Button size={size} variant="dark" icon={RotateCw} onClick={resume} disabled={s !== 'paused'}>Resume</Button>
      <Button size={size} variant="ghost" icon={Square} onClick={end} disabled={s !== 'running' && s !== 'paused'}>End</Button>
    </div>
  )
}

export function ControlPanel({ className }) {
  const { settings, updateSetting, canEdit, snap, motor, deviceStatus, prefs, estop, resetEstop, selected } = useCPM()
  const dev = !prefs.deviceOnline ? 'offline' : 'connected'
  const progress = Math.min(1, snap.elapsed / (settings.duration * 60))
  const locked = snap.status === 'estop'
  return (
    <div className={cn('glass-card rounded-3xl p-6 flex flex-col gap-5 overflow-y-auto no-scrollbar shadow-xl', className)}>
      <div className="flex items-center justify-between">
        <div><div className="label">Treatment control</div><div className="font-display text-xl font-bold text-slate-900 mt-0.5">Prescription</div></div>
        {canEdit ? <span className="rounded-full bg-lime/90 text-slate-950 px-3 py-1 text-[11px] font-bold shadow-xs">EDITABLE</span> : <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 border border-slate-200 px-3 py-1 text-[11px] font-bold text-slate-500"><Lock size={11} /> LOCKED</span>}
      </div>

      <div className="grid grid-cols-3 gap-2.5">
        {[
          ['Current', snap.measured, '°', 'current', 1],
          ['Target', snap.target, '°', 'target', 1],
          ['Cycles', snap.cycles, '', 'cycles', 0]
        ].map(([l, v, u, tone, d]) => (
          <div key={l} className="rounded-2xl bg-slate-50/80 border border-slate-200/60 p-3.5 shadow-2xs">
            <div className="device-metric-label flex items-center gap-1.5 label text-[10px]"><span aria-hidden="true" className="device-metric-dot" data-tone={tone} />{l}</div>
            <div className="font-display text-[26px] leading-none font-extrabold text-slate-900 mt-2"><AnimatedNumber value={v} decimals={d} duration={0.2} />{u && <span className="text-xs text-slate-400 font-semibold">{u}</span>}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-[13px] bg-slate-50/50 rounded-2xl p-3 border border-slate-100">
        <div className="flex items-center justify-between"><span className="text-slate-500">Device</span><span className="font-semibold inline-flex items-center gap-1.5 text-slate-800"><DeviceDot status={dev} label={false} />{deviceStatus}</span></div>
        <div className="flex items-center justify-between"><span className="text-slate-500">Motor</span><span className={cn('font-semibold', snap.status === 'running' && 'text-volt', locked && 'text-alert')}>{motor}</span></div>
      </div>

      <div className="flex flex-col gap-5">
        <Slider label="Min angle" unit="°" value={settings.min} min={0} max={Math.max(10, settings.max - 10)} disabled={!canEdit || locked} accent="#438DFF" onChange={(v) => updateSetting('min', v)} />
        <Slider label="Max angle" unit="°" value={settings.max} min={Math.min(140, settings.min + 10)} max={prefs.safeMax} disabled={!canEdit || locked} accent="#438DFF" onChange={(v) => updateSetting('max', v)} hint={`Safety ceiling ${prefs.safeMax}°`} />
        <Slider label="Frequency" unit=" cpm" value={settings.freq} min={1} max={12} step={0.5} decimals={1} disabled={!canEdit || locked} onChange={(v) => updateSetting('freq', v)} />
        <Slider label="Duration" unit=" min" value={settings.duration} min={5} max={45} step={5} disabled={!canEdit || locked} onChange={(v) => updateSetting('duration', v)} />
      </div>

      <div>
        <div className="flex justify-between text-xs mb-1.5"><span className="label">Session</span><span className="font-semibold tabular-nums text-slate-700">{fmtTime(snap.elapsed)} / {fmtTime(settings.duration * 60)}</span></div>
        <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden shadow-inner"><motion.div className="h-full rounded-full bg-gradient-to-r from-lime to-emerald-400" animate={{ width: progress * 100 + '%' }} transition={{ duration: 0.2 }} /></div>
      </div>

      <SessionButtons />
      {locked
        ? <Button variant="dark" onClick={resetEstop} icon={RotateCw}>Reset emergency stop</Button>
        : <Button variant="danger" onClick={estop} icon={OctagonAlert}>Emergency stop</Button>}
    </div>
  )
}

export function Hud({ patient }) {
  const { snap, settings } = useCPM()
  const mode = snap.status === 'running' ? 'LIVE' : snap.status === 'paused' ? 'PAUSED' : snap.status === 'estop' ? 'LOCKED' : 'PREVIEW'
  const modeCls = snap.status === 'running' ? 'bg-lime text-ink' : snap.status === 'estop' ? 'bg-alert text-white' : snap.status === 'paused' ? 'bg-ember text-white' : 'bg-ink text-white'
  return (
    <div className="pointer-events-none absolute left-5 top-5 sm:left-7 sm:top-7 flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <Avatar name={patient.name} tone={patient.tone} size={44} />
        <div><div className="font-display font-bold leading-tight">{patient.name}</div><div className="text-xs text-mute">{patient.id} · {patient.condition}</div></div>
      </div>
      <div className="flex items-center gap-2">
        <span className={cn('rounded-full px-3 py-1 text-[11px] font-bold tracking-widest', modeCls)}>{mode}</span>
        <span className="text-xs text-mute">{mode === 'PREVIEW' ? 'Showing selected position' : 'Motor-driven motion'}</span>
      </div>
      <div>
        <div className="label">Elbow angle</div>
        <div className="font-display font-bold leading-none text-[60px] sm:text-[76px] tracking-tight"><AnimatedNumber value={snap.measured} decimals={1} duration={0.15} /><span className="text-mute text-3xl sm:text-4xl">°</span></div>
        <div className="mt-2 flex gap-4 text-xs font-semibold">
          <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-ember" /> Actual</span>
          <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-lime border border-[#8DB82E]" /> Target <AnimatedNumber value={snap.target} decimals={1} duration={0.2} />°</span>
          <span className="inline-flex items-center gap-1.5 text-volt"><span className="h-2 w-2 rounded-full bg-volt" /> Range {settings.min}°–{settings.max}°</span>
        </div>
      </div>
    </div>
  )
}

/** Immersive patient-control interface: big 3D arm + floating control panel. */
export default function Cockpit({ patient, onBack }) {
  return (
    <motion.div initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 40 }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}>
      {onBack && <button onClick={onBack} className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-mute hover:text-ink transition-colors"><ChevronLeft size={16} /> All patients</button>}
      {patient.status === 'In session' && patient.sessionStartedAt && <VoiceCall roomId={`${patient.id}:${patient.sessionStartedAt}`} role="therapist" patientName={patient.name} />}
      <div className="relative lg:h-[calc(100vh-210px)] lg:min-h-[640px]">
        <Card className="relative overflow-hidden rounded-4xl h-[460px] sm:h-[560px] lg:h-full">
          <div className="absolute inset-0 lg:right-[390px]"><ElbowArm3D className="absolute inset-0" /></div>
          <Hud patient={patient} />
        </Card>
        <ControlPanel className="mt-4 lg:mt-0 lg:absolute lg:right-4 lg:top-4 lg:bottom-4 lg:w-[360px]" />
      </div>
    </motion.div>
  )
}
