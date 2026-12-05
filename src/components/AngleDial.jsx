import { useRef } from 'react'
import { motion } from 'motion/react'
import { useCPM, useLiveFrame } from '../lib/store'

const D2R = Math.PI / 180
const pt = (cx, cy, r, a) => [cx + r * Math.cos(a * D2R), cy - r * Math.sin(a * D2R)]
const arcPath = (cx, cy, r, a1, a2) => {
  const [x1, y1] = pt(cx, cy, r, a1), [x2, y2] = pt(cx, cy, r, a2)
  return `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 0 0 ${x2.toFixed(2)} ${y2.toFixed(2)}`
}

/** Live 2D movement visualisation: protractor with range arc, target marker and measured needle. */
export default function AngleDial({ className, size = 300 }) {
  const { settings } = useCPM()
  const needle = useRef(), target = useRef(), dot = useRef()
  const cx = 150, cy = 150, r = 118
  useLiveFrame((L) => {
    if (needle.current) needle.current.setAttribute('transform', `rotate(${-L.angle} ${cx} ${cy})`)
    if (target.current) target.current.setAttribute('transform', `rotate(${-L.target} ${cx} ${cy})`)
    if (dot.current) dot.current.setAttribute('transform', `rotate(${-L.angle} ${cx} ${cy})`)
  })
  const ticks = Array.from({ length: 16 }, (_, i) => i * 10)
  return (
    <svg viewBox="0 0 300 175" width={size} className={className} role="img" aria-label="Elbow angle dial">
      <path d={arcPath(cx, cy, r, 0, 150)} fill="none" stroke="#E5E5E5" strokeWidth="10" strokeLinecap="round" />
      <motion.path fill="none" stroke="#438DFF" strokeWidth="10" strokeLinecap="round" initial={false} animate={{ d: arcPath(cx, cy, r, settings.min, settings.max) }} transition={{ duration: 0.5, ease: 'easeOut' }} />
      {ticks.map((a) => {
        const [x1, y1] = pt(cx, cy, r - 14, a), [x2, y2] = pt(cx, cy, r - (a % 50 === 0 ? 24 : 19), a)
        const [tx, ty] = pt(cx, cy, r - 36, a)
        return (
          <g key={a}>
            <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#B5B5B5" strokeWidth="1.5" />
            {a % 50 === 0 && <text x={tx} y={ty + 3} textAnchor="middle" fontSize="9" fill="#777" fontWeight="600">{a}°</text>}
          </g>
        )
      })}
      <g ref={target}>
        <circle cx={cx + r} cy={cy} r="9" fill="#C6F550" stroke="#111" strokeWidth="1.5" />
      </g>
      <g ref={needle}>
        <line x1={cx} y1={cy} x2={cx + r - 30} y2={cy} stroke="#FF7043" strokeWidth="3" strokeLinecap="round" />
      </g>
      <g ref={dot}><circle cx={cx + r - 30} cy={cy} r="5" fill="#FF7043" /></g>
      <circle cx={cx} cy={cy} r="9" fill="#111" /><circle cx={cx} cy={cy} r="3" fill="#C6F550" />
    </svg>
  )
}
