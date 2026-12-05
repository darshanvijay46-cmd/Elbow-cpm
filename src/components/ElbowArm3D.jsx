import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls, Environment, Lightformer, ContactShadows, Html, Float, useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { useReducedMotion, AnimatePresence, motion } from 'motion/react'
import { RotateCcw, Orbit } from 'lucide-react'
import { useCPM } from '../lib/store'
import { cn } from './ui'

const D2R = Math.PI / 180
const C = {
  lime: '#C6F550',
  orange: '#FF7043',
  blue: '#438DFF',
  graphite: '#181A18',
  metal: '#B0B5B0'
}

// Preload the GLTF leg brace model
useGLTF.preload('/assets/models/legbrace.glb')

/**
 * LegBraceModel - loads the real GLB leg brace model, splits it into upper brace,
 * hinge axis, and lower movable brace, and articulates in real-time according to live CPM angle.
 */
function LegBraceModel({ live }) {
  const { scene } = useGLTF('/assets/models/legbrace.glb')
  const lowerRef = useRef()
  const ledRef = useRef()

  // Clone and partition the GLTF scene into articulated groups
  const { upperGroup, hingeGroup, lowerGroup } = useMemo(() => {
    const cloned = scene.clone(true)

    // Hinge pivot point identified in the model coordinate space
    const hingeCenter = new THREE.Vector3(0.48, -3.47, 0.18)

    // Nodes belonging to lower section of the brace
    const lowerNames = new Set([
      'Plane019', 'Plane018', 'Plane017', 'Plane016', 'Plane015', 'Plane014', 'Plane011',
      'Cylinder004', 'Cylinder003', 'Cube007', 'Cube006'
    ])

    const upper = new THREE.Group()
    upper.name = 'UpperBraceGroup'
    const hinge = new THREE.Group()
    hinge.name = 'HingeGroup'
    const lower = new THREE.Group()
    lower.name = 'LowerBraceGroup'

    // Reparent each object relative to the hinge pivot
    const children = [...cloned.children]
    children.forEach((child) => {
      child.position.sub(hingeCenter)

      // Enhance material appearance for high-contrast medical tech styling
      child.traverse((node) => {
        if (node.isMesh && node.material) {
          const mat = node.material
          mat.roughness = Math.max(0.2, mat.roughness * 0.85)
          mat.metalness = Math.min(0.9, mat.metalness * 1.1)
          mat.envMapIntensity = 1.3
        }
      })

      if (lowerNames.has(child.name)) {
        lower.add(child)
      } else if (child.name === 'Cylinder001' || child.name === 'Circle') {
        hinge.add(child)
      } else {
        upper.add(child)
      }
    })

    return { upperGroup: upper, hingeGroup: hinge, lowerGroup: lower }
  }, [scene])

  // Articulate the lower brace and pulse the status indicator LED
  useFrame((state) => {
    const L = live.current
    if (lowerRef.current) {
      // Rotate the movable lower brace so it tracks along the prescribed CPM arc / needle
      const baseRestOffset = 69.9 * D2R
      const angle = L.angle || 0
      // Keep the forearm on the outward side of the hinge after a right angle.
      // The model's local rotation wraps it inward if rotation continues increasing.
      const articulatedAngle = angle <= 90 ? angle : 180 - angle
      lowerRef.current.rotation.z = baseRestOffset + articulatedAngle * D2R
    }

    if (ledRef.current) {
      const running = L.status === 'running'
      const c = L.status === 'estop' ? C.orange : C.lime
      ledRef.current.color.set(c)
      ledRef.current.emissive.set(c)
      ledRef.current.emissiveIntensity = running
        ? 1.5 + Math.sin(state.clock.elapsedTime * 7) * 0.8
        : L.status === 'estop'
        ? 1.8
        : 0.6
    }
  })

  // Align upper segment horizontally to match HUD protractor track
  // Turn the brace so the fixed upper arm points up and the moving arm hangs down.
  const alignAngle = (180 - 128.7 - 90) * D2R

  return (
    <group scale={1.05}>
      {/* Root rotation to orient the brace horizontally */}
      <group rotation={[0, 0, alignAngle]}>
        {/* Upper Brace Frame */}
        <primitive object={upperGroup} />

        {/* Hinge Joint Center with glowing status dial */}
        <primitive object={hingeGroup} />

        {/* Dynamic status LED ring at joint center */}
        <mesh position={[0, 0, 0.28]}>
          <ringGeometry args={[0.22, 0.28, 36]} />
          <meshStandardMaterial
            ref={ledRef}
            color={C.lime}
            emissive={C.lime}
            emissiveIntensity={1.2}
            toneMapped={false}
          />
        </mesh>

        {/* Movable Lower Brace Articulating with live angle */}
        <group ref={lowerRef}>
          <primitive object={lowerGroup} />
        </group>
      </group>
    </group>
  )
}

/** Range arcs, min/max ticks, and the distinct ACTUAL (orange) and TARGET (lime) indicators. */
function Indicators({ live }) {
  const sector = useRef()
  const arc = useRef()
  const minG = useRef(), maxG = useRef(), actG = useRef(), tgtG = useRef()
  const sm = useRef({ min: live.current.min, max: live.current.max, built: { min: -99, max: -99 } })
  const R = 3.3

  useFrame((_, dt) => {
    const L = live.current, s = sm.current
    const k = 1 - Math.exp(-dt * 7)
    s.min += (L.min - s.min) * k
    s.max += (L.max - s.max) * k
    if (Math.abs(s.min - s.built.min) > 0.05 || Math.abs(s.max - s.built.max) > 0.05) {
      s.built = { min: s.min, max: s.max }
      const start = s.min * D2R, len = Math.max(0.001, (s.max - s.min) * D2R)
      if (arc.current) { arc.current.geometry.dispose(); arc.current.geometry = new THREE.RingGeometry(R - 0.045, R + 0.045, 96, 1, start, len) }
      if (sector.current) { sector.current.geometry.dispose(); sector.current.geometry = new THREE.RingGeometry(0.5, R - 0.06, 96, 1, start, len) }
    }
    if (minG.current) minG.current.rotation.z = s.min * D2R
    if (maxG.current) maxG.current.rotation.z = s.max * D2R
    if (actG.current) actG.current.rotation.z = (L.angle || 0) * D2R
    if (tgtG.current) tgtG.current.rotation.z = (L.target || 0) * D2R
  })

  const tick = (ref, color, label) => (
    <group ref={ref}>
      <mesh position={[R, 0, 0]}><boxGeometry args={[0.7, 0.035, 0.02]} /><meshBasicMaterial color={color} /></mesh>
      <Html position={[R + 0.75, 0, 0]} center distanceFactor={9} style={{ pointerEvents: 'none' }}>
        <div className="rounded-full bg-white/90 border border-line px-2 py-0.5 text-[10px] font-bold tracking-wider text-ink whitespace-nowrap shadow-xs">{label}</div>
      </Html>
    </group>
  )

  return (
    <group position={[0, 0, 1.4]}>
      {/* 0–150° protractor track */}
      <mesh><ringGeometry args={[R - 0.012, R + 0.012, 128, 1, 0, 150 * D2R]} /><meshBasicMaterial color="#BDBDBD" transparent opacity={0.5} /></mesh>
      <mesh ref={sector}><ringGeometry args={[0.5, R - 0.06, 8, 1, 0, 0.1]} /><meshBasicMaterial color={C.blue} transparent opacity={0.07} side={THREE.DoubleSide} /></mesh>
      <mesh ref={arc}><ringGeometry args={[R - 0.045, R + 0.045, 8, 1, 0, 0.1]} /><meshBasicMaterial color={C.blue} /></mesh>
      {tick(minG, C.blue, 'MIN')}
      {tick(maxG, C.blue, 'MAX')}

      {/* ACTUAL — orange needle + dot */}
      <group ref={actG}>
        <mesh position={[1.7, 0, 0]}><boxGeometry args={[2.6, 0.03, 0.02]} /><meshBasicMaterial color={C.orange} /></mesh>
        <mesh position={[R - 0.4, 0, 0]}><sphereGeometry args={[0.13, 24, 24]} /><meshBasicMaterial color={C.orange} /></mesh>
        <Html position={[R - 0.4, -0.38, 0]} center distanceFactor={9} style={{ pointerEvents: 'none' }}>
          <div className="rounded-full bg-ember text-white px-2 py-0.5 text-[10px] font-bold tracking-wider shadow-xs">ACTUAL</div>
        </Html>
      </group>

      {/* TARGET — lime ring marker */}
      <group ref={tgtG}>
        <mesh position={[R + 0.32, 0, 0]}><torusGeometry args={[0.15, 0.04, 16, 40]} /><meshBasicMaterial color={C.lime} /></mesh>
        <mesh position={[R + 0.32, 0, 0]}><circleGeometry args={[0.15, 32]} /><meshBasicMaterial color={C.lime} transparent opacity={0.28} /></mesh>
        <mesh position={[R - 0.45, 0, 0]}><boxGeometry args={[0.5, 0.025, 0.02]} /><meshBasicMaterial color={C.lime} /></mesh>
        <Html position={[R + 0.32, 0.4, 0]} center distanceFactor={9} style={{ pointerEvents: 'none' }}>
          <div className="rounded-full bg-lime text-ink px-2 py-0.5 text-[10px] font-bold tracking-wider shadow-xs">TARGET</div>
        </Html>
      </group>
    </group>
  )
}

/** Adjust field of view on narrow viewports so model fits cleanly */
function FitFov({ base = 30 }) {
  const { camera, size } = useThree()
  useEffect(() => {
    const aspect = size.width / Math.max(1, size.height)
    const need = Math.max(1, 1.2 / aspect)
    camera.fov = Math.min(70, 2 * Math.atan(Math.tan((base * D2R) / 2) * need) / D2R)
    camera.updateProjectionMatrix()
  }, [camera, size, base])
  return null
}

function Rig({ live, reduce, showIndicators = true }) {
  return (
    <Float speed={reduce ? 0 : 1.2} rotationIntensity={0} floatIntensity={reduce ? 0 : 0.35} floatingRange={[-0.08, 0.08]}>
      <group rotation={[0, -0.28, 0]} position={[-0.15, 0.2, 0]}>
        <LegBraceModel live={live} />
        {showIndicators && <Indicators live={live} />}
      </group>
    </Float>
  )
}

/**
 * ElbowArm3D (Leg Brace Edition)
 * Props: `liveRef`, `toolbar`, `className`, `autoRotate`, `camera`, `showIndicators`
 */
export default function ElbowArm3D({ liveRef, toolbar = true, className, autoRotate: autoDefault = false, camera = [1.5, 1.6, 15], showIndicators = true }) {
  const store = useCPM()
  const live = liveRef || store.live
  const reduce = useReducedMotion()
  const controls = useRef()
  const [auto, setAuto] = useState(autoDefault)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => setReady(true), 600)
    return () => clearTimeout(t)
  }, [])

  return (
    <div className={cn('relative w-full h-full touch-none select-none', className)}>
      <Canvas dpr={[1, 2]} camera={{ position: camera, fov: 30 }} gl={{ antialias: true, alpha: true }} style={{ touchAction: 'none' }}>
        <ambientLight intensity={0.7} />
        <directionalLight position={[5, 8, 7]} intensity={2.0} />
        <directionalLight position={[-6, 2, -4]} intensity={0.8} />
        <Environment resolution={256}>
          <Lightformer form="rect" intensity={2.4} position={[0, 6, -4]} scale={[14, 5, 1]} />
          <Lightformer form="rect" intensity={1.4} position={[-6, 1, 3]} rotation-y={Math.PI / 2} scale={[8, 3, 1]} />
          <Lightformer form="rect" intensity={1.8} position={[6, 2, 4]} rotation-y={-Math.PI / 2} scale={[8, 3, 1]} />
          <Lightformer form="ring" intensity={1.2} position={[0, 0, 8]} scale={4} />
        </Environment>
        <FitFov />
        <Rig live={live} reduce={reduce} showIndicators={showIndicators} />
        <ContactShadows position={[0, -1.1, 0]} opacity={0.22} scale={16} blur={2.8} far={4} />
        <OrbitControls
          ref={controls}
          makeDefault
          enablePan={false}
          enableDamping
          dampingFactor={reduce ? 0.3 : 0.07}
          minDistance={6}
          maxDistance={28}
          minPolarAngle={0.35}
          maxPolarAngle={Math.PI - 0.5}
          target={[-0.9, 1.1, 0]}
          autoRotate={auto && !reduce}
          autoRotateSpeed={0.9}
          rotateSpeed={0.7}
        />
      </Canvas>

      <AnimatePresence>
        {!ready && (
          <motion.div key="load" className="absolute inset-0 grid place-items-center bg-white/80 dark:bg-black/80 backdrop-blur-sm" exit={{ opacity: 0 }} transition={{ duration: 0.6 }}>
            <div className="flex flex-col items-center gap-3">
              <div className="h-1 w-32 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                <motion.div className="h-full bg-lime" initial={{ x: '-100%' }} animate={{ x: '0%' }} transition={{ duration: 0.6, ease: 'easeInOut' }} />
              </div>
              <span className="label">Loading 3D Brace Model</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {toolbar && (
        <div className="absolute bottom-3 left-3 flex items-center gap-2">
          <button onClick={() => controls.current?.reset()} className="glass inline-flex h-9 items-center gap-1.5 rounded-full border border-slate-200 dark:border-slate-700 px-3.5 text-xs font-semibold hover:border-slate-800 transition-colors" aria-label="Reset camera view">
            <RotateCcw size={14} /> Reset view
          </button>
          <button onClick={() => setAuto((a) => !a)} aria-pressed={auto} className={cn('inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition-colors', auto ? 'bg-slate-900 text-white border-slate-900' : 'glass border-slate-200 dark:border-slate-700 hover:border-slate-800')}>
            <Orbit size={14} /> Auto-rotate
          </button>
          <span className="hidden sm:inline text-[11px] text-slate-400 ml-1">Drag to inspect · scroll to zoom</span>
        </div>
      )}
    </div>
  )
}
