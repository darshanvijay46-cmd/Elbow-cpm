import { useEffect, useRef } from 'react'

/**
 * Interactive Sound Wave Particles Canvas
 * Renders glowing audio-frequency / sound-wave waveforms with responsive particles
 * that react dynamically to mouse movement, hover ripples, touch, and clicks.
 */
export default function SoundWavesCanvas({ className = '', isDark = true }) {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let animationFrameId
    let width = 0
    let height = 0
    let mouse = { x: -1000, y: -1000, targetX: -1000, targetY: -1000, active: false, radius: 180, impulse: 0 }
    let ripples = []

    const handleResize = () => {
      const rect = canvas.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = rect.width
      height = rect.height
      canvas.width = width * dpr
      canvas.height = height * dpr
      ctx.scale(dpr, dpr)
    }

    handleResize()
    window.addEventListener('resize', handleResize)

    // Setup particles for ambient sound-wave field
    const particleCount = 75
    const particles = []
    for (let i = 0; i < particleCount; i++) {
      particles.push({
        x: Math.random() * (width || window.innerWidth),
        y: Math.random() * (height || window.innerHeight),
        baseX: Math.random() * (width || window.innerWidth),
        baseY: Math.random() * (height || window.innerHeight),
        vx: (Math.random() - 0.5) * 0.4,
        vy: (Math.random() - 0.5) * 0.4,
        size: Math.random() * 2.2 + 1.2,
        alpha: Math.random() * 0.6 + 0.2,
        freq: Math.random() * 0.03 + 0.01,
        phase: Math.random() * Math.PI * 2,
        glowColor: i % 5 === 0 ? '#bbf610' : i % 3 === 0 ? '#72ec11' : '#d2ff4d'
      })
    }

    // Number of animated sound-wave frequency ribbons
    const waveCount = 5
    const waves = []
    for (let i = 0; i < waveCount; i++) {
      waves.push({
        baseYOffset: (i - 2) * 55, // vertical spread around center
        amplitude: 24 + i * 14,
        frequency: 0.007 + i * 0.002,
        speed: 0.018 + i * 0.008,
        phase: i * 1.3,
        color: i === 0 ? '#c6f550' : i === 1 ? '#9ef01a' : i === 2 ? '#bbf610' : '#4ade80',
        lineWidth: i === 1 ? 2.5 : 1.5,
        alpha: isDark ? (0.35 + i * 0.12) : (0.25 + i * 0.08)
      })
    }

    const onPointerMove = (e) => {
      const rect = canvas.getBoundingClientRect()
      const clientX = e.touches ? e.touches[0].clientX : e.clientX
      const clientY = e.touches ? e.touches[0].clientY : e.clientY
      mouse.targetX = clientX - rect.left
      mouse.targetY = clientY - rect.top
      mouse.active = true
      mouse.impulse = Math.min(mouse.impulse + 0.25, 2.0)
    }

    const onPointerLeave = () => {
      mouse.active = false
      mouse.targetX = -1000
      mouse.targetY = -1000
    }

    const onPointerDown = (e) => {
      const rect = canvas.getBoundingClientRect()
      const clientX = e.touches ? e.touches[0].clientX : e.clientX
      const clientY = e.touches ? e.touches[0].clientY : e.clientY
      const clickX = clientX - rect.left
      const clickY = clientY - rect.top
      mouse.impulse = 3.0
      ripples.push({
        x: clickX,
        y: clickY,
        radius: 5,
        maxRadius: 280,
        speed: 5.5,
        alpha: 0.85
      })
    }

    window.addEventListener('mousemove', onPointerMove)
    window.addEventListener('touchmove', onPointerMove, { passive: true })
    window.addEventListener('mouseleave', onPointerLeave)
    window.addEventListener('mousedown', onPointerDown)
    window.addEventListener('touchstart', onPointerDown, { passive: true })

    let time = 0

    const render = () => {
      time += 0.02
      mouse.impulse *= 0.94

      // Smooth mouse interpolation
      if (mouse.active) {
        mouse.x += (mouse.targetX - mouse.x) * 0.15
        mouse.y += (mouse.targetY - mouse.y) * 0.15
      } else {
        mouse.x += (-1000 - mouse.x) * 0.1
        mouse.y += (-1000 - mouse.y) * 0.1
      }

      ctx.clearRect(0, 0, width, height)

      // 1. Draw glowing background grid / subtle radial aura behind wave center
      const centerY = height * 0.58
      const grad = ctx.createRadialGradient(
        mouse.active ? mouse.x : width * 0.5,
        mouse.active ? mouse.y : centerY,
        20,
        mouse.active ? mouse.x : width * 0.5,
        mouse.active ? mouse.y : centerY,
        380
      )
      if (isDark) {
        grad.addColorStop(0, 'rgba(198, 245, 80, 0.09)')
        grad.addColorStop(0.5, 'rgba(114, 236, 17, 0.03)')
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)')
      } else {
        grad.addColorStop(0, 'rgba(132, 204, 22, 0.10)')
        grad.addColorStop(0.5, 'rgba(198, 245, 80, 0.04)')
        grad.addColorStop(1, 'rgba(255, 255, 255, 0)')
      }
      ctx.fillStyle = grad
      ctx.fillRect(0, 0, width, height)

      // 2. Update and draw click ripples
      for (let r = ripples.length - 1; r >= 0; r--) {
        const rip = ripples[r]
        rip.radius += rip.speed
        rip.alpha *= 0.96
        if (rip.alpha < 0.01 || rip.radius > rip.maxRadius) {
          ripples.splice(r, 1)
          continue
        }
        ctx.save()
        ctx.beginPath()
        ctx.arc(rip.x, rip.y, rip.radius, 0, Math.PI * 2)
        ctx.strokeStyle = `rgba(198, 245, 80, ${rip.alpha})`
        ctx.lineWidth = 2
        ctx.stroke()
        ctx.restore()
      }

      // 3. Draw Sound Waves with equalizer-like frequency bars & harmonic sine curves
      const step = 8
      waves.forEach((w) => {
        ctx.save()
        ctx.beginPath()
        const currentCenterY = centerY + w.baseYOffset

        let first = true
        for (let x = 0; x <= width; x += step) {
          // Distance from mouse
          const dx = x - mouse.x
          const dy = currentCenterY - mouse.y
          const dist = Math.sqrt(dx * dx + dy * dy)
          let mouseEffect = 0
          if (mouse.active && dist < mouse.radius) {
            const factor = (1 - dist / mouse.radius)
            // Gaussian bell curve + sound wave oscillation
            mouseEffect = Math.sin(dist * 0.12 - time * 6) * factor * 45 * (1 + mouse.impulse)
          }

          // Dynamic ripple effect from clicks
          let rippleEffect = 0
          for (let k = 0; k < ripples.length; k++) {
            const rip = ripples[k]
            const rdist = Math.abs(Math.sqrt((x - rip.x) ** 2 + (currentCenterY - rip.y) ** 2) - rip.radius)
            if (rdist < 40) {
              rippleEffect += Math.sin(rdist * 0.15) * rip.alpha * 32
            }
          }

          // Harmonic sound wave equation
          const waveHarmonic =
            Math.sin(x * w.frequency + time * w.speed * 8 + w.phase) * w.amplitude +
            Math.sin(x * (w.frequency * 2.3) - time * 1.5) * (w.amplitude * 0.35) +
            Math.cos(x * 0.003 + time) * (w.amplitude * 0.2)

          const y = currentCenterY + waveHarmonic + mouseEffect + rippleEffect

          if (first) {
            ctx.moveTo(x, y)
            first = false
          } else {
            ctx.lineTo(x, y)
          }
        }

        ctx.strokeStyle = isDark ? `rgba(198, 245, 80, ${w.alpha})` : `rgba(101, 163, 13, ${w.alpha})`
        ctx.lineWidth = w.lineWidth
        ctx.shadowColor = '#c6f550'
        ctx.shadowBlur = isDark ? 14 : 6
        ctx.stroke()

        // Draw frequency sound bar lines / nodes along the main wave
        if (w.lineWidth > 2) {
          for (let x = 20; x <= width - 20; x += 36) {
            const dx = x - mouse.x
            const dist = Math.abs(dx)
            const boost = mouse.active && dist < 140 ? (1 - dist / 140) * 22 : 0
            const nodeY =
              currentCenterY +
              Math.sin(x * w.frequency + time * w.speed * 8 + w.phase) * w.amplitude +
              (mouse.active && Math.hypot(x - mouse.x, currentCenterY - mouse.y) < mouse.radius
                ? Math.sin(Math.hypot(x - mouse.x, currentCenterY - mouse.y) * 0.12 - time * 6) * 35
                : 0)

            const barHeight = Math.abs(Math.sin(x * 0.015 + time * 3)) * 26 + boost + 6

            ctx.beginPath()
            ctx.moveTo(x, nodeY - barHeight / 2)
            ctx.lineTo(x, nodeY + barHeight / 2)
            ctx.strokeStyle = isDark ? 'rgba(198, 245, 80, 0.45)' : 'rgba(101, 163, 13, 0.4)'
            ctx.lineWidth = 1.5
            ctx.stroke()

            // Micro particle node on top
            ctx.beginPath()
            ctx.arc(x, nodeY - barHeight / 2, 1.8, 0, Math.PI * 2)
            ctx.fillStyle = '#c6f550'
            ctx.fill()
          }
        }
        ctx.restore()
      })

      // 4. Update and draw floating sound-wave particles (react to cursor)
      particles.forEach((p) => {
        p.x += p.vx
        p.y += p.vy

        // Wrap around boundaries
        if (p.x < 0) p.x = width
        if (p.x > width) p.x = 0
        if (p.y < 0) p.y = height
        if (p.y > height) p.y = 0

        // Repel from mouse smoothly like audio pressure wave
        if (mouse.active) {
          const dx = p.x - mouse.x
          const dy = p.y - mouse.y
          const dist = Math.hypot(dx, dy)
          if (dist < mouse.radius && dist > 0) {
            const force = (1 - dist / mouse.radius) * (3.5 + mouse.impulse * 2)
            p.x += (dx / dist) * force
            p.y += (dy / dist) * force
          }
        }

        // Slight vertical oscillation as sound wave
        const oscY = p.y + Math.sin(time * 3 + p.phase) * 3.5

        ctx.save()
        ctx.beginPath()
        ctx.arc(p.x, oscY, p.size, 0, Math.PI * 2)
        ctx.fillStyle = isDark
          ? `rgba(198, 245, 80, ${p.alpha})`
          : `rgba(101, 163, 13, ${p.alpha * 0.85})`
        ctx.shadowColor = '#c6f550'
        ctx.shadowBlur = isDark ? 8 : 4
        ctx.fill()
        ctx.restore()
      })

      // 5. Connect close particles with delicate glowing wave threads
      ctx.save()
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const p1 = particles[i]
          const p2 = particles[j]
          const dist = Math.hypot(p1.x - p2.x, p1.y - p2.y)
          if (dist < 75) {
            const lineAlpha = (1 - dist / 75) * (isDark ? 0.2 : 0.12)
            ctx.beginPath()
            ctx.moveTo(p1.x, p1.y)
            ctx.lineTo(p2.x, p2.y)
            ctx.strokeStyle = `rgba(198, 245, 80, ${lineAlpha})`
            ctx.lineWidth = 0.8
            ctx.stroke()
          }
        }
      }
      ctx.restore()

      animationFrameId = requestAnimationFrame(render)
    }

    render()

    return () => {
      cancelAnimationFrame(animationFrameId)
      window.removeEventListener('resize', handleResize)
      window.removeEventListener('mousemove', onPointerMove)
      window.removeEventListener('touchmove', onPointerMove)
      window.removeEventListener('mouseleave', onPointerLeave)
      window.removeEventListener('mousedown', onPointerDown)
      window.removeEventListener('touchstart', onPointerDown)
    }
  }, [isDark])

  return (
    <canvas
      ref={canvasRef}
      className={`pointer-events-auto absolute inset-0 h-full w-full ${className}`}
      style={{ touchAction: 'none' }}
    />
  )
}
