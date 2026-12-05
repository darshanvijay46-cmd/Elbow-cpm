import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { animate, motion, useReducedMotion } from 'motion/react'

export const cn = (...a) => a.filter(Boolean).join(' ')

export function AnimatedNumber({ value, decimals = 0, prefix = '', suffix = '', duration = 0.9, fromZero = false, className }) {
  const ref = useRef(null)
  const prev = useRef(fromZero ? 0 : value)
  const reduce = useReducedMotion()
  useEffect(() => {
    const node = ref.current
    if (!node) return
    const fmt = (v) => prefix + Number(v).toFixed(decimals) + suffix
    if (reduce) { node.textContent = fmt(value); prev.current = value; return }
    const c = animate(prev.current, value, { duration, ease: [0.22, 1, 0.36, 1], onUpdate: (v) => { node.textContent = fmt(v) } })
    prev.current = value
    return () => c.stop()
  }, [value, decimals, prefix, suffix, duration, reduce])
  return <span ref={ref} className={cn('tabular-nums', className)}>{prefix + Number(fromZero ? 0 : value).toFixed(decimals) + suffix}</span>
}

export function Card({ className, children, hover = false, ...p }) {
  return (
    <div
      className={cn(
        'rounded-3xl bg-white/90 backdrop-blur-md border border-slate-200/80 shadow-[0_4px_20px_-2px_rgba(15,23,42,0.05),0_1px_3px_rgba(0,0,0,0.02)] transition-all duration-300',
        hover && 'hover:shadow-[0_16px_36px_-6px_rgba(15,23,42,0.09)] hover:border-slate-300/90 hover:-translate-y-0.5',
        className
      )}
      {...p}
    >
      {children}
    </div>
  )
}

const variants = {
  dark: 'bg-ink text-white hover:bg-slate-800 shadow-sm shadow-slate-900/10 active:scale-[0.98]',
  lime: 'bg-lime text-ink hover:brightness-105 shadow-sm shadow-lime/30 active:scale-[0.98]',
  ghost: 'bg-white/80 backdrop-blur-sm border border-slate-200 text-ink hover:border-slate-900/40 hover:bg-white shadow-sm active:scale-[0.98]',
  danger: 'bg-alert text-white hover:brightness-110 shadow-sm shadow-alert/20 active:scale-[0.98]',
  ember: 'bg-ember text-white hover:brightness-105 shadow-sm shadow-ember/20 active:scale-[0.98]',
  soft: 'bg-slate-100/80 text-ink hover:bg-slate-200/80 active:scale-[0.98]'
}
export function Button({ variant = 'dark', size = 'md', icon: Icon, children, className, ...p }) {
  const sizes = { sm: 'h-9 px-4 text-[13px]', md: 'h-11 px-5 text-sm', lg: 'h-14 px-7 text-base' }
  return (
    <motion.button whileHover={{ scale: p.disabled ? 1 : 1.025 }} whileTap={{ scale: p.disabled ? 1 : 0.96 }} transition={{ type: 'spring', stiffness: 420, damping: 24 }}
      className={cn('inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-colors disabled:opacity-35 disabled:cursor-not-allowed select-none', variants[variant], sizes[size], className)} {...p}>
      {Icon && <Icon size={size === 'lg' ? 20 : 16} strokeWidth={2.2} />}{children}
    </motion.button>
  )
}

export function Slider({ label, value, min, max, step = 1, unit = '', decimals = 0, onChange, disabled, accent = '#111', hint }) {
  const pct = ((value - min) / (max - min)) * 100
  return (
    <div>
      <div className="flex items-baseline justify-between mb-2.5">
        <span className="label">{label}</span>
        <span className="font-display text-lg font-semibold"><AnimatedNumber value={value} decimals={decimals} duration={0.25} /><span className="text-mute text-sm font-medium ml-0.5">{unit}</span></span>
      </div>
      <input type="range" className="cpm-range" min={min} max={max} step={step} value={value} disabled={disabled} aria-label={label}
        style={{ '--p': pct + '%', '--accent': accent }} onChange={(e) => onChange(parseFloat(e.target.value))} />
      {hint && <div className="mt-1.5 text-[11px] text-mute">{hint}</div>}
    </div>
  )
}

export function Ring({ value, size = 220, stroke = 12, color = '#C6F550', track = '#E5E5E5', children, duration = 0.4 }) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        <motion.circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c} initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c * (1 - Math.min(1, Math.max(0, value))) }} transition={{ duration, ease: 'easeOut' }} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">{children}</div>
    </div>
  )
}

const TONES = ['#E8E6DF', '#DCDCD6', '#D2D1CA', '#EEECE5']
export function Avatar({ name = '', tone = 0, size = 56, ring }) {
  const initials = name.split(' ').map((w) => w[0]).join('').slice(0, 2)
  return (
    <div className="relative shrink-0 rounded-full overflow-hidden" style={{ width: size, height: size, background: TONES[tone % 4], boxShadow: ring ? `0 0 0 2px #fff, 0 0 0 4px ${ring}` : undefined }}>
      <svg viewBox="0 0 64 64" className="absolute inset-0 w-full h-full" aria-hidden>
        <circle cx="32" cy="25" r="11" fill="#111" opacity=".86" />
        <path d="M10 64c2-16 12-23 22-23s20 7 22 23z" fill="#111" opacity=".86" />
      </svg>
      <span className="sr-only">{initials}</span>
    </div>
  )
}

export function DeviceDot({ status, label = true }) {
  const map = {
    connected: ['#84cc16', 'Connected', 'bg-emerald-50 text-emerald-800 border-emerald-200'],
    standby: ['#3b82f6', 'Standby', 'bg-blue-50 text-blue-800 border-blue-200'],
    offline: ['#94a3b8', 'Offline', 'bg-slate-100 text-slate-600 border-slate-200']
  }
  const [c, t] = map[status] || map.offline
  return (
    <span className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
      <span className="relative inline-flex h-2.5 w-2.5">
        {status === 'connected' && <span className="pulse-ring absolute inset-0 rounded-full" style={{ background: c }} />}
        <span className="relative h-2.5 w-2.5 rounded-full" style={{ background: c }} />
      </span>
      {label && <span>{t}</span>}
    </span>
  )
}

const STATUS = {
  'In session': 'bg-lime text-slate-900 border-lime-dark shadow-2xs',
  Scheduled: 'bg-blue-50 border border-blue-200 text-blue-700',
  Completed: 'bg-slate-100 text-slate-600 border border-slate-200',
  Idle: 'bg-slate-100 text-slate-600 border border-slate-200',
  Paused: 'bg-amber-50 text-amber-800 border border-amber-200',
  Stopped: 'bg-red-50 text-red-700 border border-red-200',
  Ended: 'bg-amber-50 text-amber-800 border border-amber-200',
  'Ended early': 'bg-amber-50 text-amber-800 border border-amber-200',
  'Emergency stop': 'bg-red-100 text-red-800 border border-red-300 font-extrabold'
}
export function StatusBadge({ status }) {
  return (
    <span className={cn('inline-flex items-center rounded-full px-3 py-1 text-xs font-bold whitespace-nowrap transition-colors', STATUS[status] || STATUS.Idle)}>
      {status}
    </span>
  )
}

export function Tabs({ options, value, onChange, className }) {
  const wrap = useRef(null)
  const [pill, setPill] = useState(null)
  // measured sliding pill (no shared-layout ids, so it can never block a parent's exit animation)
  useLayoutEffect(() => {
    const measure = () => {
      const el = wrap.current?.querySelector('[aria-selected="true"]')
      if (el) setPill({ x: el.offsetLeft, w: el.offsetWidth })
    }
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [value, options])
  return (
    <div ref={wrap} className={cn('relative inline-flex rounded-full bg-white border border-line p-1 max-w-full overflow-x-auto no-scrollbar', className)} role="tablist">
      {pill && <motion.span aria-hidden className="absolute top-1 bottom-1 left-0 rounded-full bg-ink" initial={false} animate={{ x: pill.x, width: pill.w }} transition={{ type: 'spring', stiffness: 400, damping: 34 }} />}
      {options.map((o) => {
        const v = o.value ?? o, l = o.label ?? o
        const on = v === value
        return (
          <button key={v} role="tab" aria-selected={on} onClick={() => onChange(v)} className={cn('relative z-10 rounded-full px-4 h-9 text-[13px] font-semibold whitespace-nowrap transition-colors', on ? 'text-white' : 'text-mute hover:text-ink')}>{l}</button>
        )
      })}
    </div>
  )
}

export const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.07, delayChildren: 0.05 } } }
export const rise = { hidden: { opacity: 0, y: 22 }, show: { opacity: 1, y: 0, transition: { duration: 0.65, ease: [0.22, 1, 0.36, 1] } } }
export function Stagger({ children, className, as = 'div' }) {
  const M = motion[as]
  return <M variants={stagger} initial="hidden" animate="show" className={className}>{children}</M>
}
export function Rise({ children, className, ...p }) {
  return <motion.div variants={rise} className={className} {...p}>{children}</motion.div>
}

export function Float({ children, className, amp = 6, delay = 0 }) {
  const reduce = useReducedMotion()
  return <motion.div className={className} animate={reduce ? {} : { y: [0, -amp, 0] }} transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut', delay }}>{children}</motion.div>
}

export function useOutside(ref, cb) {
  useEffect(() => {
    const h = (e) => { if (ref.current && !ref.current.contains(e.target)) cb() }
    document.addEventListener('mousedown', h); document.addEventListener('touchstart', h)
    return () => { document.removeEventListener('mousedown', h); document.removeEventListener('touchstart', h) }
  }, [ref, cb])
}

export function fmtTime(s) {
  const m = Math.floor(s / 60), r = Math.floor(s % 60)
  return String(m).padStart(2, '0') + ':' + String(r).padStart(2, '0')
}
