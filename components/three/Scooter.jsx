'use client'

import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { ride } from '@/lib/store'

/* Raahi E1. The side profile is traced from a reference render of a modern Indian e-scooter
   (Ather 450X / TVS iQube class: 1.32 m wheelbase, 12-inch wheels, ~800 mm seat, sharp nose
   with an LED strip, step-through floor, long sloping seat and a tucked tail).
   Points are written in the reference image's pixels (front of the scooter on the left,
   ground at y = 520) and converted to metres; in the scene the front faces +x. */
const S = 0.00224
const X = (x) => (485 - x) * S
const Y = (y) => (520 - y) * S
const R = 0.246 // 90/90-12 tyre, outer radius
const FRONT = X(190)
const REAR = X(780)

/* Build a shape from segments: ['M', x, y] move, ['L', x, y] line, ['C', [[x, y], ...]] smooth curve through points. */
function shape(segs) {
  const s = new THREE.Shape()
  for (const [op, a, b] of segs) {
    if (op === 'M') s.moveTo(X(a), Y(b))
    else if (op === 'L') s.lineTo(X(a), Y(b))
    else s.splineThru(a.map(([x, y]) => new THREE.Vector2(X(x), Y(y))))
  }
  return s
}

/* Extrude a side profile, centre it on z and pinch its width with width(x, y) (1 = full depth). */
function body(s, depth, bevel = 0.025, width) {
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 5, curveSegments: 32 })
  g.translate(0, 0, -depth / 2)
  if (width) {
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) * width(p.getX(i), p.getY(i)))
  }
  g.computeVertexNormals()
  return g
}

const lerp = THREE.MathUtils.lerp
const clamp01 = (v) => Math.min(1, Math.max(0, v))

/* Tyre, rim barrel and disc are lathed so they read as real round sections, not tori and cylinders. */
function lathe(points, segs = 48) {
  const g = new THREE.LatheGeometry(points.map(([r, z]) => new THREE.Vector2(r, z)), segs)
  g.rotateX(Math.PI / 2)
  return g
}

function useWheelGeo(width) {
  return useMemo(() => {
    const w = width / 2
    const rim = 0.152
    const tyre = lathe([
      [rim, -w * 0.82],
      [rim + 0.02, -w * 0.98],
      [R - 0.045, -w],
      [R - 0.016, -w * 0.82],
      [R - 0.002, -w * 0.45],
      [R, 0],
      [R - 0.002, w * 0.45],
      [R - 0.016, w * 0.82],
      [R - 0.045, w],
      [rim + 0.02, w * 0.98],
      [rim, w * 0.82],
    ])
    const barrel = lathe([
      [rim - 0.012, -w * 0.78],
      [rim + 0.004, -w * 0.86],
      [rim + 0.004, -w * 0.7],
      [rim - 0.01, -w * 0.6],
      [rim - 0.01, w * 0.6],
      [rim + 0.004, w * 0.7],
      [rim + 0.004, w * 0.86],
      [rim - 0.012, w * 0.78],
    ])
    return { tyre, barrel, rim }
  }, [width])
}

function Wheel({ x, spin, mats, rear = false }) {
  const { tyre, barrel, rim } = useWheelGeo(rear ? 0.1 : 0.09)
  const spokeLen = rim - 0.045
  return (
    <group position={[x, R, 0]}>
      <group ref={spin}>
        <mesh geometry={tyre} material={mats.tyre} castShadow />
        <mesh geometry={barrel} material={mats.alloy} />
        {/* five twin spokes */}
        {Array.from({ length: 5 }, (_, i) =>
          [-0.13, 0.13].map((o) => (
            <group key={`${i}${o}`} rotation-z={(i / 5) * Math.PI * 2 + o}>
              <mesh material={mats.alloy} position={[0, 0.045 + spokeLen / 2, 0.012]} rotation-x={0.08}>
                <boxGeometry args={[0.016, spokeLen, 0.022]} />
              </mesh>
            </group>
          ))
        )}
        <mesh material={mats.alloy} rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[0.05, 0.05, 0.06, 20]} />
        </mesh>
        {!rear && (
          /* front disc on the camera side */
          <mesh material={mats.disc} position={[0, 0, 0.045]} rotation-x={Math.PI / 2}>
            <cylinderGeometry args={[0.11, 0.11, 0.004, 40]} />
          </mesh>
        )}
      </group>
      {rear ? (
        /* hub motor */
        <group>
          <mesh material={mats.motor} rotation-x={Math.PI / 2}>
            <cylinderGeometry args={[0.1, 0.1, 0.13, 32]} />
          </mesh>
          <mesh material={mats.dark} position={[0, 0, 0.066]} rotation-x={Math.PI / 2}>
            <cylinderGeometry args={[0.06, 0.07, 0.01, 24]} />
          </mesh>
        </group>
      ) : (
        <>
          {/* red brake caliper, behind the fork, does not spin */}
          <mesh material={mats.caliper} position={[-0.075, 0.065, 0.055]} rotation-z={0.9}>
            <boxGeometry args={[0.07, 0.035, 0.03]} />
          </mesh>
          <mesh material={mats.trim} rotation-x={Math.PI / 2}>
            <cylinderGeometry args={[0.014, 0.014, 0.2, 10]} />
          </mesh>
        </>
      )}
    </group>
  )
}

/* A tube from a to b (metres, scene space). */
function Tube({ a, b, r, mat, z = 0 }) {
  const dx = b[0] - a[0]
  const dy = b[1] - a[1]
  const len = Math.hypot(dx, dy)
  return (
    <mesh material={mat} position={[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z]} rotation-z={-Math.atan2(dx, dy)}>
      <cylinderGeometry args={[r, r, len, 12]} />
    </mesh>
  )
}

export default function Scooter({ night }) {
  const root = useRef()
  const bodyRef = useRef()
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
      paint: new THREE.MeshPhysicalMaterial({ color: '#d6336c', roughness: 0.28, metalness: 0.25, clearcoat: 1, clearcoatRoughness: 0.08 }),
      dark: new THREE.MeshStandardMaterial({ color: '#16161b', roughness: 0.6, metalness: 0.15 }),
      gloss: new THREE.MeshPhysicalMaterial({ color: '#121216', roughness: 0.25, metalness: 0.2, clearcoat: 0.8 }),
      trim: new THREE.MeshStandardMaterial({ color: '#2a2a33', roughness: 0.35, metalness: 0.5 }),
      seat: new THREE.MeshStandardMaterial({ color: '#1f1d22', roughness: 0.85 }),
      tyre: new THREE.MeshStandardMaterial({ color: '#141416', roughness: 0.92 }),
      alloy: new THREE.MeshStandardMaterial({ color: '#1b1b20', roughness: 0.35, metalness: 0.6 }),
      disc: new THREE.MeshStandardMaterial({ color: '#b9bcc2', roughness: 0.25, metalness: 0.9 }),
      caliper: new THREE.MeshStandardMaterial({ color: '#d1202c', roughness: 0.4, metalness: 0.3 }),
      motor: new THREE.MeshStandardMaterial({ color: '#7f838b', roughness: 0.35, metalness: 0.8 }),
      fork: new THREE.MeshStandardMaterial({ color: '#c9a24a', roughness: 0.3, metalness: 0.85 }),
      visor: new THREE.MeshPhysicalMaterial({ color: '#2b3038', roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.55 }),
      drl: new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 1.4 }),
    }),
    []
  )

  const geo = useMemo(() => {
    // nose + leg shield: sharp front with the headlight, dropping to the floor in front of the rider's feet
    const nose = shape([
      ['M', 352, 122],
      ['C', [[322, 128], [282, 150], [240, 182], [212, 204]]],
      ['L', 204, 222],
      ['L', 214, 238],
      ['C', [[262, 252], [302, 266], [322, 296], [332, 340]]],
      ['L', 336, 440],
      ['L', 372, 440],
      ['C', [[370, 350], [364, 270], [360, 190], [362, 140]]],
      ['L', 352, 122],
    ])
    // rear body: rises from the floor, runs under the seat and tapers to a high, short tail
    const rearBody = shape([
      ['M', 500, 362],
      ['C', [[490, 320], [484, 280], [490, 252]]],
      ['C', [[600, 234], [760, 206], [868, 172]]],
      ['L', 886, 182],
      ['C', [[880, 200], [846, 216], [808, 240], [760, 266], [700, 292], [640, 322], [612, 350]]],
      ['L', 604, 364],
      ['L', 500, 362],
    ])
    // dark crease panel along the lower rear body (the two-tone side panel)
    const crease = shape([
      ['M', 520, 330],
      ['C', [[620, 300], [720, 270], [800, 238]]],
      ['L', 812, 246],
      ['C', [[760, 268], [700, 294], [640, 324], [612, 352]]],
      ['L', 604, 364],
      ['L', 506, 362],
      ['L', 520, 330],
    ])
    // long stepped seat
    const seat = shape([
      ['M', 486, 252],
      ['C', [[480, 220], [492, 190], [522, 176], [600, 168], [700, 160], [790, 150], [840, 144]]],
      ['L', 856, 150],
      ['C', [[840, 168], [800, 186], [760, 204]]],
      ['C', [[640, 226], [540, 242]]],
      ['L', 486, 252],
    ])
    // floorboard and the battery tray under it
    const floor = shape([
      ['M', 338, 440],
      ['L', 342, 372],
      ['L', 360, 365],
      ['L', 505, 362],
      ['L', 606, 362],
      ['C', [[640, 368], [660, 392]]],
      ['L', 650, 420],
      ['L', 610, 444],
      ['L', 338, 440],
    ])
    // handlebar cowl that carries the TFT
    const cowl = shape([
      ['M', 302, 88],
      ['C', [[330, 70], [372, 62], [400, 70]]],
      ['L', 408, 100],
      ['C', [[386, 118], [350, 124], [314, 112]]],
      ['L', 302, 88],
    ])
    // short smoked visor
    const visor = shape([
      ['M', 304, 86],
      ['C', [[312, 56], [330, 36], [356, 24]]],
      ['L', 366, 30],
      ['C', [[352, 52], [344, 70], [342, 76]]],
      ['L', 304, 86],
    ])
    // number-plate hugger arm off the tail
    const hugger = shape([
      ['M', 832, 214],
      ['L', 850, 208],
      ['C', [[880, 260], [908, 312], [918, 336]]],
      ['L', 900, 340],
      ['C', [[880, 300], [856, 256]]],
      ['L', 832, 214],
    ])

    // front mudguard hugging the top of the wheel (angles from the scene's +x, i.e. the front)
    const guard = new THREE.Shape()
    guard.absarc(0, 0, R + 0.06, THREE.MathUtils.degToRad(48), THREE.MathUtils.degToRad(152), false)
    guard.absarc(0, 0, R + 0.028, THREE.MathUtils.degToRad(152), THREE.MathUtils.degToRad(48), true)
    // rear hugger over the back of the rear wheel
    const rearGuard = new THREE.Shape()
    rearGuard.absarc(0, 0, R + 0.04, THREE.MathUtils.degToRad(85), THREE.MathUtils.degToRad(175), false)
    rearGuard.absarc(0, 0, R + 0.018, THREE.MathUtils.degToRad(175), THREE.MathUtils.degToRad(85), true)

    // widths: nose pinches towards the tip and the top; rear body narrows towards the tail
    const noseTip = X(206)
    const noseBack = X(360)
    const tailEnd = X(886)
    const seatFront = X(500)

    return {
      nose: body(nose, 0.4, 0.03, (x, y) => lerp(1, 0.55, clamp01((x - noseBack) / (noseTip - noseBack))) * lerp(1, 0.8, clamp01((y - 0.5) / 0.4))),
      rear: body(rearBody, 0.34, 0.03, (x) => lerp(1, 0.5, clamp01((seatFront - x) / (seatFront - tailEnd)) ** 1.6)),
      crease: body(crease, 0.36, 0.02, (x) => lerp(1, 0.62, clamp01((seatFront - x) / (seatFront - tailEnd)) ** 1.6)),
      seat: body(seat, 0.27, 0.035, (x) => lerp(1, 0.62, clamp01((seatFront - x) / (seatFront - tailEnd)) ** 1.3)),
      floor: body(floor, 0.36, 0.02),
      cowl: body(cowl, 0.26, 0.025),
      visor: body(visor, 0.2, 0.006),
      hugger: body(hugger, 0.05, 0.008),
      guard: body(guard, 0.13, 0.012),
      rearGuard: body(rearGuard, 0.11, 0.01),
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
    bodyRef.current.rotation.z = s.pitch

    const n = night.current
    head.current.emissiveIntensity = 0.5 + n * 4
    tail.current.emissiveIntensity = 0.5 + n * 2.5
    spot.current.intensity = n * 38
    fill.current.intensity = n * 2.2
    cone.current.opacity = n * 0.05
  })

  // steering axis: front axle up through the nose to the bars
  const axle = [FRONT, R]
  const crown = [X(262), Y(268)]
  const bar = [X(372), Y(88)]
  const head0 = [X(206), Y(214)]

  return (
    <group ref={root} position={[0, 0, 0.9]}>
      <Wheel x={FRONT} spin={front} mats={mats} />
      <Wheel x={REAR} spin={rear} mats={mats} rear />

      {/* telescopic fork, both legs */}
      {[0.065, -0.065].map((z) => (
        <group key={z}>
          <Tube a={axle} b={[lerp(axle[0], crown[0], 0.5), lerp(axle[1], crown[1], 0.5)]} r={0.024} mat={mats.dark} z={z} />
          <Tube a={[lerp(axle[0], crown[0], 0.45), lerp(axle[1], crown[1], 0.45)]} b={crown} r={0.018} mat={mats.fork} z={z} />
        </group>
      ))}
      <mesh geometry={geo.guard} material={mats.paint} position={[FRONT, R, 0]} castShadow />

      {/* everything sprung pitches around the rear axle */}
      <group position={[REAR, R, 0]}>
        <group ref={bodyRef}>
          <group position={[-REAR, -R, 0]}>
            <mesh geometry={geo.nose} material={mats.paint} castShadow />
            <mesh geometry={geo.rear} material={mats.paint} castShadow />
            <mesh geometry={geo.crease} material={mats.gloss} castShadow />
            <mesh geometry={geo.seat} material={mats.seat} castShadow />
            <mesh geometry={geo.floor} material={mats.dark} castShadow />
            <mesh geometry={geo.cowl} material={mats.paint} castShadow />
            <mesh geometry={geo.visor} material={mats.visor} />
            <mesh geometry={geo.hugger} material={mats.dark} position={[0, 0, 0]} />
            <mesh geometry={geo.rearGuard} material={mats.dark} position={[REAR, R, 0]} />

            {/* dark inner leg shield, seen between the nose and the floor */}
            <mesh material={mats.dark} position={[X(372) - 0.012, Y(300), 0]} rotation-z={0.04}>
              <boxGeometry args={[0.02, 0.52, 0.36]} />
            </mesh>
            {/* steering stem and handlebar */}
            <Tube a={crown} b={bar} r={0.026} mat={mats.dark} />
            <mesh material={mats.dark} position={[bar[0], bar[1], 0]} rotation-x={Math.PI / 2}>
              <cylinderGeometry args={[0.016, 0.016, 0.66, 10]} />
            </mesh>
            {[0.29, -0.29].map((z) => (
              <group key={z}>
                <mesh material={mats.seat} position={[bar[0], bar[1], z]} rotation-x={Math.PI / 2}>
                  <cylinderGeometry args={[0.022, 0.022, 0.11, 12]} />
                </mesh>
                {/* brake lever */}
                <mesh material={mats.trim} position={[bar[0] + 0.05, bar[1] + 0.01, z * 0.88]} rotation-y={z > 0 ? 0.25 : -0.25}>
                  <boxGeometry args={[0.012, 0.012, 0.15]} />
                </mesh>
              </group>
            ))}
            {/* mirrors */}
            {[0.2, -0.2].map((z) => (
              <group key={z} position={[bar[0] - 0.01, bar[1] + 0.02, z]}>
                <mesh material={mats.dark} position={[-0.015, 0.09, z > 0 ? 0.02 : -0.02]} rotation-z={0.18}>
                  <cylinderGeometry args={[0.007, 0.007, 0.18, 6]} />
                </mesh>
                <mesh material={mats.dark} position={[-0.04, 0.2, z > 0 ? 0.04 : -0.04]} scale={[0.45, 0.7, 1.3]}>
                  <sphereGeometry args={[0.055, 16, 10]} />
                </mesh>
              </group>
            ))}
            {/* TFT, tilted towards the rider */}
            <mesh material={mats.gloss} position={[X(385), Y(80), 0]} rotation-z={0.9}>
              <boxGeometry args={[0.012, 0.1, 0.17]} />
            </mesh>

            {/* LED headlight across the nose tip, DRL running up both flanks */}
            <mesh position={[X(206) + 0.012, Y(222), 0]} rotation-z={-0.3}>
              <boxGeometry args={[0.03, 0.06, 0.17]} />
              <meshStandardMaterial ref={head} color="#f5f3ea" emissive="#fff4dc" emissiveIntensity={0.5} />
            </mesh>
            {[1, -1].map((side) => (
              <mesh key={side} material={mats.drl} position={[X(232), Y(196), side * 0.135]} rotation-z={-0.65} rotation-y={side * -0.32}>
                <boxGeometry args={[0.13, 0.012, 0.012]} />
              </mesh>
            ))}
            {/* tail light wrapped round the tail tip */}
            <mesh position={[X(884) - 0.012, Y(186), 0]} rotation-z={-0.5}>
              <boxGeometry args={[0.03, 0.05, 0.15]} />
              <meshStandardMaterial ref={tail} color="#6b0d12" emissive="#ff2a3a" emissiveIntensity={0.5} />
            </mesh>
            {/* pillion grab rail */}
            {[0.15, -0.15].map((z) => (
              <mesh key={z} material={mats.gloss} position={[X(790), Y(170), z]} rotation-z={-0.2}>
                <boxGeometry args={[0.2, 0.025, 0.03]} />
              </mesh>
            ))}

            {/* swingarm / motor case and the mono shock */}
            <mesh material={mats.dark} position={[(REAR + X(620)) / 2, Y(392), 0.1]} rotation-z={0.08} castShadow>
              <boxGeometry args={[Math.abs(REAR - X(620)), 0.075, 0.06]} />
            </mesh>
            <Tube a={[X(740), Y(392)]} b={[X(708), Y(296)]} r={0.018} mat={mats.caliper} z={0.1} />
            {/* folding pillion footpeg and side stand */}
            <mesh material={mats.trim} position={[X(660), Y(428), 0.2]}>
              <boxGeometry args={[0.07, 0.015, 0.05]} />
            </mesh>

            {/* headlight beam (after dark) */}
            <group position={[X(200), Y(214), 0]}>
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
