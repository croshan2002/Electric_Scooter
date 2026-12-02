'use client'

import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { ride } from '@/lib/store'

/* Raahi E1, built from its side profile (metres). Front of the scooter faces +x.
   Wheelbase 1.32 m, 12-inch wheels (0.285 m outer radius). */
const R = 0.285
const FRONT = 0.66
const REAR = -0.66

function extrude(shape, depth, bevel = 0.03) {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 4, curveSegments: 24 })
  g.translate(0, 0, -depth / 2)
  g.computeVertexNormals()
  return g
}

function Wheel({ x, spin, mats, hub = false }) {
  return (
    <group position={[x, R, 0]}>
      <group ref={spin}>
        <mesh material={mats.tyre} castShadow>
          <torusGeometry args={[0.215, 0.07, 14, 40]} />
        </mesh>
        <mesh material={mats.rim} rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[0.165, 0.165, 0.07, 32]} />
        </mesh>
        {Array.from({ length: 5 }, (_, i) => (
          <mesh key={i} material={mats.dark} rotation-z={(i / 5) * Math.PI * 2} position={[0, 0, 0.04]}>
            <boxGeometry args={[0.03, 0.3, 0.012]} />
          </mesh>
        ))}
      </group>
      <mesh material={hub ? mats.motor : mats.dark} rotation-x={Math.PI / 2}>
        <cylinderGeometry args={[hub ? 0.11 : 0.05, hub ? 0.11 : 0.05, hub ? 0.16 : 0.1, 24]} />
      </mesh>
    </group>
  )
}

export default function Scooter({ night }) {
  const root = useRef()
  const body = useRef()
  const front = useRef()
  const rear = useRef()
  const head = useRef()
  const tail = useRef()
  const spot = useRef()
  const cone = useRef()
  const fill = useRef()
  const st = useRef({ px: 0, v: 0, angle: 0, pitch: 0 })

  const mats = useMemo(
    () => ({
      paint: new THREE.MeshPhysicalMaterial({ color: '#d6336c', roughness: 0.32, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.12 }),
      dark: new THREE.MeshStandardMaterial({ color: '#1d1d24', roughness: 0.55, metalness: 0.2 }),
      trim: new THREE.MeshStandardMaterial({ color: '#2a2a33', roughness: 0.35, metalness: 0.5 }),
      seat: new THREE.MeshStandardMaterial({ color: '#25222a', roughness: 0.8 }),
      tyre: new THREE.MeshStandardMaterial({ color: '#17171a', roughness: 0.9 }),
      rim: new THREE.MeshStandardMaterial({ color: '#c9ccd2', roughness: 0.3, metalness: 0.8 }),
      motor: new THREE.MeshStandardMaterial({ color: '#8d9199', roughness: 0.35, metalness: 0.8 }),
      lens: new THREE.MeshStandardMaterial({ color: '#f5f3ea', emissive: '#fff4dc', emissiveIntensity: 0.4 }),
      tail: new THREE.MeshStandardMaterial({ color: '#6b0d12', emissive: '#ff2a3a', emissiveIntensity: 0.4 }),
      drl: new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 1.2 }),
      beam: new THREE.MeshBasicMaterial({ color: '#fff0c8', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }),
    }),
    []
  )

  const geo = useMemo(() => {
    // rear body panel: from the floorboard up under the seat, out to the tail
    const rearS = new THREE.Shape()
    rearS.moveTo(-0.3, 0.34)
    rearS.lineTo(-0.27, 0.5)
    rearS.quadraticCurveTo(-0.3, 0.72, -0.5, 0.74)
    rearS.lineTo(-0.9, 0.79)
    rearS.quadraticCurveTo(-1.03, 0.79, -1.0, 0.66)
    rearS.quadraticCurveTo(-0.92, 0.43, -0.62, 0.37)
    rearS.lineTo(-0.3, 0.34)

    // leg shield / front apron, rising to the handlebar
    const apron = new THREE.Shape()
    apron.moveTo(0.3, 0.3)
    apron.lineTo(0.47, 0.3)
    apron.quadraticCurveTo(0.66, 0.58, 0.71, 1.0)
    apron.lineTo(0.6, 1.05)
    apron.quadraticCurveTo(0.5, 0.64, 0.33, 0.44)
    apron.lineTo(0.3, 0.3)

    // seat cushion
    const seat = new THREE.Shape()
    seat.moveTo(-0.33, 0.76)
    seat.quadraticCurveTo(-0.34, 0.86, -0.46, 0.87)
    seat.lineTo(-0.9, 0.9)
    seat.quadraticCurveTo(-0.97, 0.9, -0.96, 0.83)
    seat.lineTo(-0.9, 0.8)
    seat.lineTo(-0.33, 0.76)

    // front fender arc over the front wheel
    const fender = new THREE.TorusGeometry(0.33, 0.035, 8, 28, Math.PI * 0.62)
    fender.rotateZ(Math.PI * 0.2)

    return {
      rear: extrude(rearS, 0.34),
      apron: extrude(apron, 0.4),
      seat: extrude(seat, 0.28, 0.025),
      fender,
    }
  }, [])

  const spotTarget = useMemo(() => {
    const o = new THREE.Object3D()
    o.position.set(9, 0, 0)
    return o
  }, [])

  useFrame((_, dt) => {
    const s = st.current
    const dx = ride.x - s.px
    s.px = ride.x
    const v = dx / Math.max(dt, 1e-3)
    const accel = (v - s.v) / Math.max(dt, 1e-3)
    s.v = v
    s.angle -= dx / R
    root.current.position.x = ride.x
    front.current.rotation.z = s.angle
    rear.current.rotation.z = s.angle
    // nose lifts a touch under acceleration and dips under braking (pivots on the rear axle)
    s.pitch = THREE.MathUtils.damp(s.pitch, THREE.MathUtils.clamp(accel * 0.00012, -0.025, 0.025), 6, dt)
    body.current.rotation.z = s.pitch

    const n = night.current
    head.current.emissiveIntensity = 0.4 + n * 4
    tail.current.emissiveIntensity = 0.5 + n * 2.5
    spot.current.intensity = n * 38
    fill.current.intensity = n * 2.2
    cone.current.opacity = n * 0.05
  })

  return (
    <group ref={root} position={[0, 0, 0.9]}>
      <Wheel x={FRONT} spin={front} mats={mats} />
      <Wheel x={REAR} spin={rear} mats={mats} hub />

      {/* everything above the wheels pitches around the rear axle */}
      <group position={[REAR, R, 0]}>
        <group ref={body}>
          <group position={[-REAR, -R, 0]}>
            <mesh geometry={geo.rear} material={mats.paint} castShadow />
            <mesh geometry={geo.apron} material={mats.paint} castShadow />
            <mesh geometry={geo.seat} material={mats.seat} castShadow />
            {/* floorboard */}
            <mesh material={mats.dark} position={[0.02, 0.32, 0]} castShadow>
              <boxGeometry args={[0.66, 0.07, 0.36]} />
            </mesh>
            {/* swingarm to the hub motor */}
            <mesh material={mats.trim} position={[-0.46, 0.31, 0.12]} rotation-z={0.12}>
              <boxGeometry args={[0.46, 0.07, 0.05]} />
            </mesh>
            {/* front fork, along the steering axis */}
            <mesh material={mats.trim} position={[0.63, 0.62, 0.1]} rotation-z={0.1}>
              <cylinderGeometry args={[0.022, 0.022, 0.72, 10]} />
            </mesh>
            <mesh material={mats.trim} position={[0.63, 0.62, -0.1]} rotation-z={0.1}>
              <cylinderGeometry args={[0.022, 0.022, 0.72, 10]} />
            </mesh>
            <mesh geometry={geo.fender} material={mats.paint} position={[FRONT, R, 0]} castShadow />
            {/* stem and handlebar */}
            <mesh material={mats.dark} position={[0.6, 1.09, 0]} rotation-z={0.1}>
              <cylinderGeometry args={[0.03, 0.035, 0.16, 10]} />
            </mesh>
            <mesh material={mats.dark} position={[0.58, 1.16, 0]} rotation-x={Math.PI / 2}>
              <cylinderGeometry args={[0.018, 0.018, 0.68, 10]} />
            </mesh>
            {[0.3, -0.3].map((z) => (
              <mesh key={z} material={mats.seat} position={[0.58, 1.16, z]} rotation-x={Math.PI / 2}>
                <cylinderGeometry args={[0.026, 0.026, 0.12, 10]} />
              </mesh>
            ))}
            {/* mirrors */}
            {[0.22, -0.22].map((z) => (
              <group key={z} position={[0.56, 1.18, z]}>
                <mesh material={mats.dark} position={[-0.02, 0.1, 0]} rotation-z={0.25}>
                  <cylinderGeometry args={[0.008, 0.008, 0.2, 6]} />
                </mesh>
                <mesh material={mats.dark} position={[-0.05, 0.22, 0]} scale={[0.6, 1, 1.4]}>
                  <sphereGeometry args={[0.05, 12, 8]} />
                </mesh>
              </group>
            ))}
            {/* TFT housing */}
            <mesh material={mats.dark} position={[0.55, 1.13, 0]} rotation-z={0.5}>
              <boxGeometry args={[0.03, 0.12, 0.2]} />
            </mesh>
            {/* headlight and DRL strip on the apron nose */}
            <mesh position={[0.705, 0.9, 0]} rotation-z={-0.35}>
              <boxGeometry args={[0.05, 0.1, 0.18]} />
              <meshStandardMaterial ref={head} color="#f5f3ea" emissive="#fff4dc" emissiveIntensity={0.4} />
            </mesh>
            <mesh material={mats.drl} position={[0.62, 0.62, 0]} rotation-z={-0.62}>
              <boxGeometry args={[0.018, 0.34, 0.06]} />
            </mesh>
            {/* tail light */}
            <mesh position={[-1.02, 0.72, 0]}>
              <boxGeometry args={[0.04, 0.05, 0.2]} />
              <meshStandardMaterial ref={tail} color="#6b0d12" emissive="#ff2a3a" emissiveIntensity={0.5} />
            </mesh>
            {/* grab rail */}
            <mesh material={mats.trim} position={[-0.86, 0.86, 0]}>
              <boxGeometry args={[0.16, 0.03, 0.3]} />
            </mesh>

            {/* headlight beam (after dark) */}
            <group position={[0.72, 0.9, 0]}>
              <primitive object={spotTarget} />
              <spotLight ref={spot} target={spotTarget} angle={0.42} penumbra={0.7} distance={16} decay={1.4} color="#fff2d6" intensity={0} />
              <mesh position={[2.6, -0.32, 0]} rotation-z={Math.PI / 2 + 0.12}>
                <coneGeometry args={[1.1, 5.2, 24, 1, true]} />
                <meshBasicMaterial ref={cone} color="#fff0c8" transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} />
              </mesh>
            </group>
          </group>
        </group>
      </group>

      {/* after dark, a soft fill from the camera side keeps the paint readable */}
      <pointLight ref={fill} position={[0.3, 1.6, 2.6]} color="#ffd9b0" distance={6} decay={1.2} intensity={0} />

      {/* soft contact shadow so it never floats, even at night */}
      <mesh position={[0, 0.012, 0]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[2.2, 0.7]} />
        <meshBasicMaterial color="#000" transparent opacity={0.22} depthWrite={false} alphaMap={contactMap()} />
      </mesh>
    </group>
  )
}

let _contact
function contactMap() {
  if (_contact) return _contact
  const c = document.createElement('canvas')
  c.width = 128
  c.height = 128
  const x = c.getContext('2d')
  const g = x.createRadialGradient(64, 64, 4, 64, 64, 62)
  g.addColorStop(0, '#fff')
  g.addColorStop(1, '#000')
  x.fillStyle = g
  x.fillRect(0, 0, 128, 128)
  _contact = new THREE.CanvasTexture(c)
  return _contact
}
