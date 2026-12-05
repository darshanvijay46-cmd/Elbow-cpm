import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'motion/react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Activity, ArrowDown, ArrowRight, Check, Cpu, Gauge, Link2, MoveHorizontal, MoveUpRight, Radio, ShieldCheck, SlidersHorizontal, Zap } from 'lucide-react'
import ElbowArm3D from '../components/ElbowArm3D'

function Brand() { return <span className="launch-brand"><i>EC</i><b>ELBOW <em>CPM</em><small>PRECISION THERAPY</small></b></span> }

gsap.registerPlugin(ScrollTrigger)
const demo = { current: { angle: 18, target: 18, min: 10, max: 125, status: 'running' } }

export default function Landing() {
  const page = useRef(null)
  const reduced = useReducedMotion()
  const [angle, setAngle] = useState(18)
  const [showcaseVisible, setShowcaseVisible] = useState(false)
  const showcaseRef = useRef(null)
  const showcaseVideo = useRef(null)

  useEffect(() => {
    if (reduced) return
    let raf
    const tick = (time) => {
      const target = Math.round(14 + (Math.sin(time / 2300) + 1) * 53)
      demo.current.target = target
      demo.current.angle += (target - demo.current.angle) * 0.08
      setAngle(Math.round(demo.current.angle))
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [reduced])

  useEffect(() => {
    const section = showcaseRef.current
    if (!section) return
    if (!('IntersectionObserver' in window)) { setShowcaseVisible(true); return }
    const observer = new IntersectionObserver(([entry]) => setShowcaseVisible(entry.isIntersecting), { threshold: 0.18 })
    observer.observe(section)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const video = showcaseVideo.current
    if (!video) return
    if (!showcaseVisible) { video.pause(); return }
    video.muted = true
    const play = () => video.play().catch(() => {})
    if (video.readyState >= 2) play()
    else video.addEventListener('canplay', play, { once: true })
    return () => video.removeEventListener('canplay', play)
  }, [showcaseVisible])

  useEffect(() => {
    if (reduced) return
    const ctx = gsap.context(() => {
      gsap.utils.toArray('[data-reveal]').forEach((el) => gsap.from(el, {
        y: 42, opacity: 0, duration: 0.9, ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 83%' },
      }))
      gsap.to('.hero-device', { yPercent: 8, ease: 'none', scrollTrigger: { trigger: '.launch-hero', start: 'top top', end: 'bottom top', scrub: 1 } })
      gsap.from('.joint-visual', { scale: .88, opacity: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: '.how-section', start: 'top 68%' } })
    }, page)
    return () => ctx.revert()
  }, [reduced])

  return (
    <main ref={page} className="launch-site">
      <header className="launch-header"><Link to="/" aria-label="ELBOW CPM home"><Brand /></Link><nav><a href="#meet-technology">Technology</a><a href="#intelligence">Connected care</a><a href="#portals">Portals</a></nav><Link className="header-portal" to="/login">Access portal <MoveUpRight size={14}/></Link></header>

      <section className="launch-hero">
        <div className="hero-ambient"/><div className="hero-ruler" aria-hidden="true"/>
        <div className="hero-heading"><motion.div className="launch-eyebrow" initial={{ opacity:0,y:12 }} animate={{ opacity:1,y:0 }} transition={{ duration:.7 }}><span/> A NEW STANDARD IN ELBOW REHABILITATION</motion.div><motion.h1 initial={{ opacity:0,y:25 }} animate={{ opacity:1,y:0 }} transition={{ duration:.9,delay:.08 }}>Precision in<br/><em>every movement.</em></motion.h1><motion.p initial={{ opacity:0 }} animate={{ opacity:1 }} transition={{ duration:.8,delay:.28 }}>Continuous passive motion, thoughtfully engineered<br className="desktop-break"/> to help bring movement back into reach.</motion.p><motion.div className="hero-actions" initial={{ opacity:0,y:10 }} animate={{ opacity:1,y:0 }} transition={{ duration:.65,delay:.4 }}><a className="button-black" href="#meet-technology">Explore technology <ArrowDown size={15}/></a><a className="button-quiet" href="#portals">Access portal <ArrowRight size={15}/></a></motion.div></div>
        <div className="hero-device" aria-label="Three dimensional elbow CPM brace flexing through its prescribed range"><ElbowArm3D liveRef={demo} toolbar={false} autoRotate camera={[0.9,2.2,11.4]}/></div>
        <motion.div className="hero-readout" animate={reduced?{}:{y:[0,-7,0]}} transition={{duration:5,repeat:Infinity,ease:'easeInOut'}}><div><span className="readout-dot"/> RANGE OF MOTION <small>LIVE DEMONSTRATION</small></div><b>{angle}<sup>°</sup></b><div className="readout-rule"><i style={{width:`${angle/1.4}%`}}/></div><span className="readout-foot">CONTROLLED FLEXION / EXTENSION</span></motion.div>
        <div className="hero-device-id"><span>EC—01</span><i/> REMOTE-CONTROLLED CPM SYSTEM</div><div className="hero-scroll">SCROLL TO EXPLORE <span/></div>
      </section>

      <section id="meet-technology" ref={showcaseRef} className="showcase-section">
        <div className="showcase-heading" data-reveal><div className="launch-eyebrow"><span/> INSIDE ELBOW CPM <i>—</i> PRODUCT FILM</div><h2>Engineering Movement.<br/><em>Enabling Recovery.</em></h2><p>Discover the technology behind intelligent elbow rehabilitation.</p></div>
        <motion.div className={`showcase-video-frame${showcaseVisible?' is-visible':''}`} initial={reduced?false:{opacity:0,y:28}} animate={{opacity:showcaseVisible?1:0,y:showcaseVisible?0:28}} transition={{duration:reduced?0:.8,ease:[.22,1,.36,1]}}>
          <video ref={showcaseVideo} className="showcase-video" src="/assets/videos/elbow-cpm-showcase.mp4" muted loop playsInline preload="metadata" aria-label="Cinematic product film showing the ELBOW CPM brace assembling and demonstrating its motorized elbow joint" />
          <div className="video-corner video-corner-tl">ELBOW CPM <i>·</i> EC—01</div><div className="video-corner video-corner-br"><span/> PRECISION MOTION SYSTEM</div>
        </motion.div>
        <div className="showcase-features">
          <div className="feature-intro" data-reveal><span>ENGINEERED AROUND THE ELBOW</span><h3>Every detail<br/>has a purpose.</h3><p>From the first adjustment to every guided cycle, thoughtful engineering supports the therapy experience.</p></div>
          <div className="feature-list">
            {[
              { Icon: Cpu, title: 'Precision Elbow Joint', desc: 'Controlled mechanical articulation for smooth movement.', tone: 'lime' },
              { Icon: Zap, title: 'Motorized Movement', desc: 'Supports controlled flexion and extension.', tone: 'blue' },
              { Icon: MoveHorizontal, title: 'Adjustable Arm Supports', desc: 'Designed to accommodate different arm positions.', tone: 'lime' },
              { Icon: Link2, title: 'Secure Fastening', desc: 'Adjustable straps help maintain proper positioning.', tone: 'blue' },
              { Icon: Gauge, title: 'Range of Motion Control', desc: 'Configurable movement limits for therapy sessions.', tone: 'lime' },
              { Icon: Radio, title: 'Remote Monitoring', desc: 'Allows therapists to monitor device sessions remotely.', tone: 'blue' },
            ].map(({Icon,title,desc,tone}, index) => <article className="showcase-feature" data-reveal key={title}><span className="feature-index">0{index+1}</span><span className={`showcase-feature-icon ${tone}`}><Icon size={17}/></span><div><h4>{title}</h4><p>{desc}</p></div><ArrowRight className="feature-arrow" size={15}/></article>)}
          </div>
        </div>
        <div className="product-reveal" data-reveal><div className="product-orbit"/><div className="launch-eyebrow"><span/> THE COMPLETE SYSTEM</div><h3>Smarter Rehabilitation<br/><em>Starts Here.</em></h3><p>Explore a connected approach to guided recovery.</p><a className="button-black" href="#portals">Explore the Portal <ArrowRight size={15}/></a><span className="product-signature">ELBOW CPM <i>·</i> MOTION TECHNOLOGY</span></div>
      </section>

      <section id="technology" className="how-section launch-section"><div className="section-head"><div data-reveal><div className="launch-eyebrow"><span/> 01 — THE MECHANISM</div><h2>Movement,<br/><em>by design.</em></h2></div><p data-reveal>A controlled cycle. A carefully engineered hinge. An experience designed to make consistent movement feel simple.</p></div><div className="mechanism-layout"><div className="joint-visual"><div className="joint-caption">ELBOW JOINT / MECHANICAL DETAIL <span>01:1</span></div><div className="joint-halo"/><div className="joint-rail rail-upper"><i/><i/></div><div className="joint-rail rail-lower"><i/><i/></div><div className="joint-shell upper-shell"/><div className="joint-shell lower-shell"/><div className="joint-disc"><div className="joint-core"><span>CPM</span></div></div><div className="joint-motor"><span/><i/><i/><i/></div><div className="joint-leader leader-one"><i/> PRECISION HINGE</div><div className="joint-leader leader-two"><i/> LOW-PROFILE DRIVE</div><div className="joint-angle"><b>0°—140°</b><span>CONTROLLED RANGE</span></div><div className="joint-sweep"/></div><div className="mechanism-copy" data-reveal><div className="launch-eyebrow">A GENTLE, REPEATABLE CYCLE</div><h3>Flex.<br/>Extend.<br/><em>Repeat.</em></h3><p>The motorized brace guides the forearm through a clinician-prescribed range at a consistent pace. Each cycle follows the same measured path, while the hinge keeps the movement aligned at the elbow.</p><div className="motion-legend"><span><i className="legend-lime"/> FLEXION</span><span><i className="legend-blue"/> EXTENSION</span><span><i className="legend-gray"/> PRESCRIBED RANGE</span></div></div></div></section>

      <section id="intelligence" className="intelligence-section"><div className="intelligence-inner"><div className="intelligence-copy"><div className="launch-eyebrow" data-reveal><span/> 02 — INTELLIGENT REHABILITATION</div><h2 data-reveal>In sync with<br/><em>your recovery.</em></h2><p data-reveal>Connected tools give clinicians a clearer view of therapy and patients a simpler way to stay engaged between appointments.</p><div className="intelligence-list" data-reveal><div><span className="intel-icon"><Activity size={17}/></span><p><b>Range of motion</b><small>Set and review the prescribed limits.</small></p><Check size={15}/></div><div><span className="intel-icon"><SlidersHorizontal size={17}/></span><p><b>Therapy duration</b><small>Keep every session on plan.</small></p><Check size={15}/></div><div><span className="intel-icon"><Radio size={17}/></span><p><b>Device status</b><small>See connection and session activity.</small></p><Check size={15}/></div><div><span className="intel-icon"><ShieldCheck size={17}/></span><p><b>Cloud synchronization</b><small>Keep care teams and sessions aligned.</small></p><Check size={15}/></div></div></div><div className="control-visual" data-reveal><div className="control-top"><span>THERAPY / LIVE VIEW</span><span><i/> DEVICE CONNECTED</span></div><div className="control-number"><small>ELBOW ANGLE</small><b>{angle}<sup>°</sup></b><div className="control-chart">{Array.from({length:40},(_,i)=><i key={i} style={{'--bar':`${12+(Math.sin(i*.44)+1)*32}%`}}/>)}</div></div><div className="control-bottom"><div><small>RANGE</small><b>10°—125°</b></div><div><small>SESSION</small><b>18 <i>MIN</i></b></div><div><small>STATUS</small><b className="control-ready"><i/> Active</b></div></div><div className="control-note"><span className="readout-dot"/> SYNCHRONIZED WITH CARE TEAM</div></div></div></section>

      <section id="portals" className="portals-section launch-section"><div className="portals-title" data-reveal><div className="launch-eyebrow"><span/> 03 — DESIGNED FOR BOTH SIDES OF CARE</div><h2>Better together.</h2><p>One connected rehabilitation experience, shaped around the people who make progress happen.</p></div><div className="portal-choices"><Link to="/login?role=therapist" className="choice-card choice-therapist" data-reveal><div className="choice-top"><span>01 / CARE TEAM</span><Activity size={20}/></div><div><h3>Therapist<br/><em>Portal</em></h3><p>Monitor patients, configure therapy settings, and guide device sessions remotely.</p></div><div className="choice-bottom"><span>CONTINUE AS THERAPIST</span><i><ArrowRight size={17}/></i></div><div className="choice-art therapist-art"><i/><i/><i/></div></Link><Link to="/login?role=patient" className="choice-card choice-patient" data-reveal><div className="choice-top"><span>02 / YOUR RECOVERY</span><Radio size={20}/></div><div><h3>Patient<br/><em>Portal</em></h3><p>View your session, follow progress over time, and stay connected to your care team.</p></div><div className="choice-bottom"><span>CONTINUE AS PATIENT</span><i><ArrowRight size={17}/></i></div><div className="choice-art patient-art"><i/><i/><i/></div></Link></div></section>

      <section className="closing-section"><div className="closing-ring ring-one"/><div className="closing-ring ring-two"/><div className="launch-eyebrow"><span/> KEEP MOVING FORWARD</div><h2>Care in motion.<br/><em>Progress in reach.</em></h2><p>Start your next session with a system made for steady, guided movement.</p><Link to="/login" className="button-black">Access your rehabilitation portal <ArrowRight size={15}/></Link><div className="closing-code">ELBOW CPM <i>·</i> MOTION TECHNOLOGY</div></section>
      <footer className="launch-footer"><Link to="/"><Brand/></Link><span>CONTINUOUS PASSIVE MOTION · ELBOW REHABILITATION</span><a href="#top" onClick={e=>{e.preventDefault();window.scrollTo({top:0,behavior:reduced?'auto':'smooth'})}}>BACK TO TOP ↑</a></footer>
    </main>
  )
}
