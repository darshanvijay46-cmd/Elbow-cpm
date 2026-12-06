import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { Activity, ArrowLeft, ArrowRight, Eye, EyeOff, Radio, Stethoscope, UserRound, Moon, Sun, Sparkles, ShieldCheck } from 'lucide-react'
import ElbowArm3D from '../components/ElbowArm3D'
import SoundWavesCanvas from '../components/SoundWavesCanvas'
import { useTheme } from '../lib/theme'
import { useCPM } from '../lib/store'
import '../launch.css'

function Brand({ isDark }) {
  return (
    <span className="launch-brand">
      <i style={{
        background: isDark ? '#141a14' : '#0f172a',
        color: '#c6f550',
        border: isDark ? '1px solid rgba(198, 245, 80, 0.35)' : 'none',
        boxShadow: isDark ? '0 0 16px rgba(198, 245, 80, 0.25)' : '0 2px 8px rgba(15, 23, 42, 0.18)'
      }}>
        EC
      </i>
      <b style={{ color: isDark ? '#ffffff' : '#0f172a' }}>
        ELBOW <em style={{ color: '#c6f550' }}>CPM</em>
        <small style={{ color: isDark ? '#94a3b8' : '#64748b' }}>PRECISION THERAPY</small>
      </b>
    </span>
  )
}

const loginDemo = { current: { angle: 35, target: 35, min: 10, max: 125, status: 'running' } }

export default function Login() {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const role = params.get('role') === 'patient' ? 'patient' : 'therapist'
  const reduced = useReducedMotion()
  const { loginWithEmail, registerDoctor } = useCPM()
  const { theme, toggleTheme, isDark } = useTheme()
  const [email, setEmail] = useState('')
  const [pin, setPin] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPin, setShowPin] = useState(false)
  const [isRegistering, setIsRegistering] = useState(false)
  const [doctorName, setDoctorName] = useState('')
  const [clinicName, setClinicName] = useState('')
  const [doctorPhone, setDoctorPhone] = useState('')
  const [angle, setAngle] = useState(35)
  const emailRef = useRef(null)

  useEffect(() => {
    if (reduced) return
    let frame
    const tick = (time) => {
      const target = Math.round(15 + (Math.sin(time / 2200) + 1) * 51)
      loginDemo.current.target = target
      loginDemo.current.angle += (target - loginDemo.current.angle) * 0.07
      setAngle(Math.round(loginDemo.current.angle))
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [reduced])

  useEffect(() => {
    setError('')
  }, [role])

  async function submit(event) {
    event.preventDefault()
    if (!email.trim()) {
      setError('Enter your registered email address.')
      emailRef.current?.focus()
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Enter a valid email address.')
      emailRef.current?.focus()
      return
    }
    if (pin.trim().length < 4) {
      setError('Your PIN must contain at least 4 characters.')
      return
    }
    setLoading(true)
    try {
      const found = await loginWithEmail(role, email)
      if (!found) {
        setError(`No ${isTherapist ? 'doctor' : 'patient'} profile matches this email. Check the address or ask the therapist to add it.`)
        setLoading(false)
        return
      }
      setError('')
      window.setTimeout(() => navigate(role === 'therapist' ? '/therapist/dashboard' : '/patient/dashboard'), reduced ? 0 : 350)
    } catch {
      setError('Clinic backend is unavailable. Start the app backend and try again.')
      setLoading(false)
    }
  }

  async function register(event) {
    event.preventDefault()
    if (!doctorName.trim()) {
      setError('Enter your name.')
      return
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Enter a valid email address.')
      return
    }
    setLoading(true)
    try {
      await registerDoctor({ name: doctorName, email, clinic: clinicName, phone: doctorPhone })
      setError('')
      window.setTimeout(() => navigate('/therapist/dashboard'), reduced ? 0 : 350)
    } catch (registrationError) {
      setError(registrationError.message || 'Could not create your doctor account. Please try again.')
      setLoading(false)
    }
  }

  const setRole = (nextRole) => {
    setParams({ role: nextRole }, { replace: true })
    setEmail('')
    setPin('')
    setIsRegistering(false)
  }

  const isTherapist = role === 'therapist'
  const RoleIcon = isTherapist ? Stethoscope : UserRound

  return (
    <motion.main
      className={`auth-screen ${isDark ? '' : 'light-mode'}`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: reduced ? 0 : 0.45 }}
    >
      {/* Sound waves interactive particle layer all around the login page */}
      <SoundWavesCanvas isDark={isDark} />

      {/* Left Showcase Section with 3D Cyber-Physical Arm & Cypheir Dial */}
      <div className="auth-showcase">
        <header className="auth-header">
          <Link to="/" aria-label="Return to ELBOW CPM home">
            <Brand isDark={isDark} />
          </Link>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={toggleTheme}
              className="auth-theme-btn"
              title={`Switch to ${isDark ? 'Light' : 'Dark'} mode`}
              aria-label="Toggle theme"
            >
              {isDark ? <Sun size={14} /> : <Moon size={14} />}
              <span>{isDark ? 'Light' : 'Dark'}</span>
            </button>
            <Link className="auth-home" to="/">
              <ArrowLeft size={14} /> Back to home
            </Link>
          </div>
        </header>

        <div className="auth-stage-glow" />

        <div className="auth-stage-copy">
          <span className="auth-eyebrow">
            <i /> CONNECTED REHABILITATION SYSTEM
          </span>
          <h1>
            Movement in<br />
            <em>good hands.</em>
          </h1>
          <p>
            Precision Continuous Passive Motion therapy. Touch the interactive sound waves and monitor bio-mechanical feedback in real time.
          </p>
        </div>

        {/* 3D Model Display */}
        <div className="auth-arm">
          <ElbowArm3D liveRef={loginDemo} toolbar={false} autoRotate camera={[1.4, 2.1, 12.5]} />
        </div>

        {/* Cypheir-style Circular Ring Gauge & Telemetry Data */}
        <div className="auth-stage-data">
          <div>
            <span>
              <i /> LIVE CPM ANGLE
            </span>
            <b style={{ color: '#c6f550', textShadow: isDark ? '0 0 20px rgba(198,245,80,0.5)' : 'none' }}>
              {angle}°
            </b>
            <small>Dynamic flexion arc</small>
          </div>
          <div>
            <span>
              <Radio size={12} className={isDark ? 'text-lime' : ''} /> TELEMETRY
            </span>
            <b className="auth-online">Active</b>
            <small>ESP32 wave synced</small>
          </div>
          <div>
            <span>
              <ShieldCheck size={12} className={isDark ? 'text-lime' : ''} /> REHAB SCORE
            </span>
            <b style={{ color: isDark ? '#ffffff' : '#0f172a' }}>88%</b>
            <small>Clinical compliance</small>
          </div>
        </div>

        <span className="auth-product-mark">EC—01 / CYPHEIR EDITION</span>
      </div>

      {/* Right Login Panel */}
      <section className="auth-panel">
        <div className="auth-form-wrap">
          <div className="auth-mobile-brand">
            <Link to="/">
              <Brand isDark={isDark} />
            </Link>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleTheme}
                className="auth-theme-btn"
                aria-label="Toggle theme"
              >
                {isDark ? <Sun size={13} /> : <Moon size={13} />}
              </button>
              <Link className="auth-home" to="/">
                <ArrowLeft size={14} /> Home
              </Link>
            </div>
          </div>

          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55, delay: 0.08 }}>
            <div className="flex items-center justify-between mb-4">
              <div className="auth-role-mark">
                <span>
                  <RoleIcon size={18} />
                </span>
                <div>
                  <small>ELBOW CPM PORTAL</small>
                  <b>{isTherapist ? 'Therapist access' : 'Patient access'}</b>
                </div>
              </div>

              {/* Quick switch between light and dark */}
              <button
                type="button"
                onClick={toggleTheme}
                className="auth-theme-btn hidden sm:inline-flex"
                aria-label="Toggle light or dark mode"
              >
                {isDark ? <Sun size={13} className="text-amber-300" /> : <Moon size={13} className="text-slate-700" />}
                <span>{isDark ? 'Light mode' : 'Dark mode'}</span>
              </button>
            </div>

            <h2>
              {isRegistering ? <>Create your<br /><em>doctor account.</em></> : <>Welcome<br />back.</>}
            </h2>
            <p className="auth-intro">
              {isRegistering ? 'Register to set up your therapist workspace.' : `Sign in to continue to your ${isTherapist ? 'care workspace' : 'recovery dashboard'}.`}
            </p>

            <div className="role-switch" aria-label="Select portal role">
              <button
                type="button"
                className={isTherapist ? 'selected' : ''}
                onClick={() => setRole('therapist')}
              >
                <Stethoscope size={15} /> Therapist
              </button>
              <button
                type="button"
                className={!isTherapist ? 'selected' : ''}
                onClick={() => setRole('patient')}
              >
                <UserRound size={15} /> Patient
              </button>
            </div>

            {isRegistering ? <form className="auth-form" onSubmit={register} noValidate>
              <label htmlFor="doctor-name">Full name</label>
              <input id="doctor-name" name="name" autoComplete="name" value={doctorName} onChange={(e) => { setDoctorName(e.target.value); setError('') }} placeholder="Dr. Your Name" />

              <label htmlFor="auth-email">Work email</label>
              <input ref={emailRef} id="auth-email" name="email" type="email" autoComplete="email" value={email} onChange={(e) => { setEmail(e.target.value); setError('') }} placeholder="you@clinic.com" />

              <label htmlFor="clinic-name">Clinic name <span className="text-slate-500">(optional)</span></label>
              <input id="clinic-name" name="clinic" value={clinicName} onChange={(e) => setClinicName(e.target.value)} placeholder="Rehabilitation Center" />

              <label htmlFor="doctor-phone">Phone number <span className="text-slate-500">(optional)</span></label>
              <input id="doctor-phone" name="phone" type="tel" autoComplete="tel" value={doctorPhone} onChange={(e) => setDoctorPhone(e.target.value)} placeholder="+91 98000 00000" />

              <p className="text-xs text-slate-500">Account access currently uses email only. Password/PIN verification is not implemented yet.</p>

              <AnimatePresence>
                {error && <motion.p id="auth-error" className="auth-error" role="alert" initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>{error}</motion.p>}
              </AnimatePresence>

              <button type="submit" className="auth-submit" disabled={loading}>
                <span>{loading ? 'Creating your account' : 'Create doctor account'}</span>
                <ArrowRight size={16} />
              </button>
              <button type="button" className="w-full pt-2 text-sm text-slate-500 hover:text-ink" onClick={() => { setIsRegistering(false); setError('') }}>Back to sign in</button>
            </form> : <form className="auth-form" onSubmit={submit} noValidate>
              <label htmlFor="auth-email">Registered email</label>
              <input
                ref={emailRef}
                id="auth-email"
                name="email"
                type="email"
                autoComplete="username"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value)
                  setError('')
                }}
                placeholder="you@example.com"
                aria-invalid={error.toLowerCase().includes('email')}
                aria-describedby={error ? 'auth-error' : undefined}
              />

              <div className="auth-label-row">
                <label htmlFor="auth-pin">Password or access PIN</label>
                <button type="button" onClick={() => setShowPin((v) => !v)} aria-label={showPin ? 'Hide PIN' : 'Show PIN'}>
                  {showPin ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
              <input
                id="auth-pin"
                name="password"
                type={showPin ? 'text' : 'password'}
                autoComplete="current-password"
                value={pin}
                onChange={(e) => {
                  setPin(e.target.value)
                  setError('')
                }}
                placeholder="Enter your password or PIN"
                aria-invalid={error.includes('PIN')}
              />

              <AnimatePresence>
                {error && (
                  <motion.p
                    id="auth-error"
                    className="auth-error"
                    role="alert"
                    initial={{ opacity: 0, y: -5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                  >
                    {error}
                  </motion.p>
                )}
              </AnimatePresence>

              <button type="submit" className="auth-submit" disabled={loading}>
                <span>{loading ? 'Preparing your workspace' : `Continue as ${isTherapist ? 'therapist' : 'patient'}`}</span>
                <ArrowRight size={16} />
              </button>
              {isTherapist && <button type="button" className="w-full pt-2 text-sm text-slate-500 hover:text-ink" onClick={() => { setIsRegistering(true); setError('') }}>New here? Register as a doctor</button>}
            </form>}

            {/* Interactive hint */}
            <div className="mt-4 flex items-center justify-center gap-1.5 text-xs text-slate-500 text-center">
              <Sparkles size={12} className={isDark ? 'text-lime' : 'text-blue-500'} />
              <span>Interactive sound waves react to your cursor and touches</span>
            </div>
          </motion.div>

          <div className="auth-privacy">
            <span>SECURE REHABILITATION WORKSPACE</span>
            <span>ELBOW CPM © 2026</span>
          </div>
        </div>
      </section>

      <AnimatePresence>
        {loading && (
          <motion.div
            className="auth-transition"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div className="auth-transition-mark">
              <Activity size={24} color="#c6f550" />
            </div>
            <span>PREPARING YOUR WORKSPACE</span>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.main>
  )
}
