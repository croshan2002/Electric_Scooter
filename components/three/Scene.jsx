'use client'

import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { ride, UNITS_PER_KM } from '@/lib/store'
import { END_X } from '@/lib/sim'
import Scooter from './Scooter'

/* ------------------------------------------------------------------------------------------------
   An endless side-on street. The road runs along +x; the camera sits at +z looking back at it.
   Nothing is laid out in advance: every frame, each instanced layer works out which slots are in
   view around the camera and fills them from a hash of the slot number, so the city never ends
   and never repeats. The district (and so the building style) comes from the km of the demo loop.
     z  3.2  low planters (foreground parallax)
     z  2.0  kerb, painted yellow / black
     z  0.9  scooter lane       z 0 centre line
     z -2.0  kerb, far pavement, street lamps, trees
     z -5.5  near building row (facades face +z)
     z -22   far building row
------------------------------------------------------------------------------------------------- */

const hash = (n) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return s - Math.floor(s)
}
const DAY = { bg: new THREE.Color('#cfdde4'), sky: new THREE.Color('#e3edf1'), ground: new THREE.Color('#8d8579') }
const NIGHT = { bg: new THREE.Color('#0e1226'), sky: new THREE.Color('#2b3561'), ground: new THREE.Color('#0b0c14') }

// building palettes by district (km along the loop)
const DISTRICTS = [
  { to: 5, h: [3.6, 7], cols: ['#e7b86a', '#d98c6a', '#7fb7b0', '#e6d3a8', '#c97c8e', '#9bb0d0', '#e0a15a'], empty: 0.04 },
  { to: 11, h: [4.5, 10], cols: ['#d8c3a0', '#b9a58a', '#c98f73', '#9fb3a8', '#e2d5bf', '#a8a9c8'], empty: 0.08 },
  { to: 18, h: [8, 22], cols: ['#8fa3b5', '#a9b8c4', '#6f8397', '#c8cfd6', '#9aa7a0', '#7d8ea8'], empty: 0.05 },
  { to: 99, h: [3, 6.5], cols: ['#b8b2a6', '#c9c1b0', '#a3a9a2', '#d4cbbb'], empty: 0.45 },
]
const districtAt = (x) => {
  const km = x / UNITS_PER_KM
  return DISTRICTS.find((d) => km < d.to) || DISTRICTS[DISTRICTS.length - 1]
}
// slots that stay empty for the set pieces (Rajwada at the start, the showroom at the end)
const reserved = (x0, x1) => (x1 > -9 && x0 < 9) || (x1 > END_X - 12 && x0 < END_X + 14)

/* ---- facade material: windows are drawn in the shader from world position, lit at night ---- */
function useFacadeMaterial() {
  return useMemo(() => {
    const m = new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0 })
    m.userData.uNight = { value: 0 }
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uNight = m.userData.uNight
      sh.vertexShader =
        'attribute float aTop;\nvarying vec3 vWP;\nvarying vec3 vWN;\nvarying float vTop;\n' +
        sh.vertexShader.replace(
          '#include <project_vertex>',
          `#include <project_vertex>
          vec4 wp4 = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            wp4 = instanceMatrix * wp4;
          #endif
          wp4 = modelMatrix * wp4;
          vWP = wp4.xyz;
          vWN = objectNormal;
          vTop = aTop;`
        )
      sh.fragmentShader =
        'uniform float uNight;\nvarying vec3 vWP;\nvarying vec3 vWN;\nvarying float vTop;\n' +
        'float hash21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }\n' +
        sh.fragmentShader
          .replace(
            '#include <color_fragment>',
            `#include <color_fragment>
            float top = vTop > 0.0 ? vTop : 999.0;
            float facade = step(0.5, vWN.z);
            vec2 cell = vec2(vWP.x / 1.25, (vWP.y - 1.0) / 1.45);
            vec2 fc = fract(cell);
            float win = facade * step(0.22, fc.x) * step(fc.x, 0.78) * step(0.24, fc.y) * step(fc.y, 0.76)
                      * step(1.0, vWP.y) * step(vWP.y, top - 0.45);
            float lit = step(0.42, hash21(floor(cell)));
            float shop = facade * step(0.12, vWP.y) * step(vWP.y, 0.82) * step(0.45, hash21(vec2(floor(vWP.x / 2.6), 7.0)))
                       * step(0.12, fract(vWP.x / 2.6)) * step(fract(vWP.x / 2.6), 0.88);
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.15, 0.19, 0.25), win * 0.78);
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.22, 0.2, 0.2), shop * 0.6);`
          )
          .replace(
            '#include <emissivemap_fragment>',
            `#include <emissivemap_fragment>
            totalEmissiveRadiance += vec3(1.0, 0.62, 0.26) * win * lit * uNight * 0.55;
            totalEmissiveRadiance += vec3(1.0, 0.72, 0.4) * shop * uNight * 0.42;`
          )
    }
    m.customProgramCacheKey = () => 'raahi-facade'
    return m
  }, [])
}

/* ---- one row of buildings, recycled around the camera ---- */
function Row({ mat, slot, z, depth, count, far = false }) {
  const ref = useRef()
  const geo = useMemo(() => {
    const g = new THREE.BoxGeometry(1, 1, 1)
    g.translate(0, 0.5, 0)
    g.setAttribute('aTop', new THREE.InstancedBufferAttribute(new Float32Array(count), 1))
    return g
  }, [count])
  const tmp = useMemo(() => ({ m: new THREE.Matrix4(), c: new THREE.Color(), q: new THREE.Quaternion(), p: new THREE.Vector3(), s: new THREE.Vector3() }), [])
  const lastBase = useRef(null)

  useEffect(() => {
    // instanceColor has to exist before the first compile
    ref.current.setColorAt(0, tmp.c.set('#ffffff'))
  }, [tmp])

  useFrame(({ camera }) => {
    const mesh = ref.current
    const base = Math.floor(camera.position.x / slot) - Math.floor(count / 2.6)
    if (base === lastBase.current) return
    lastBase.current = base
    const top = geo.attributes.aTop
    for (let k = 0; k < count; k++) {
      const i = base + k
      const x0 = i * slot
      const d = districtAt(x0)
      const r1 = hash(i * 3.1 + (far ? 91 : 0))
      const r2 = hash(i * 7.7 + (far ? 13 : 0))
      const r3 = hash(i * 1.3 + (far ? 47 : 5))
      const empty = reserved(x0, x0 + slot) && !far ? true : r3 < d.empty
      const w = slot * (0.72 + r1 * 0.24)
      let h = d.h[0] + r2 * (d.h[1] - d.h[0])
      if (far) h = h * 1.25 + 3
      tmp.p.set(x0 + slot / 2, 0, z - depth / 2)
      tmp.s.set(empty ? 0.0001 : w, empty ? 0.0001 : h, depth)
      tmp.m.compose(tmp.p, tmp.q, tmp.s)
      mesh.setMatrixAt(k, tmp.m)
      tmp.c.set(d.cols[Math.floor(r1 * 97) % d.cols.length])
      if (far) tmp.c.lerp(DAY.bg, 0.35)
      mesh.setColorAt(k, tmp.c)
      top.array[k] = h
    }
    mesh.instanceMatrix.needsUpdate = true
    mesh.instanceColor.needsUpdate = true
    top.needsUpdate = true
  })

  return <instancedMesh ref={ref} args={[geo, mat, count]} castShadow={!far} receiveShadow frustumCulled={false} />
}

/* ---- generic recycled instanced props (lamps, trees, kerbs, dashes, planters) ---- */
function Recycled({ geometry, material, every, count, place, castShadow = false, colors }) {
  const ref = useRef()
  const tmp = useMemo(() => ({ m: new THREE.Matrix4(), o: new THREE.Object3D(), c: new THREE.Color() }), [])
  const last = useRef(null)
  useEffect(() => {
    if (colors) ref.current.setColorAt(0, tmp.c.set('#ffffff'))
  }, [colors, tmp])
  useFrame(({ camera }) => {
    const base = Math.floor(camera.position.x / every) - Math.floor(count / 2.6)
    if (base === last.current) return
    last.current = base
    const mesh = ref.current
    for (let k = 0; k < count; k++) {
      const i = base + k
      const o = tmp.o
      o.position.set(i * every, 0, 0)
      o.rotation.set(0, 0, 0)
      o.scale.set(1, 1, 1)
      const show = place(i, o)
      if (!show) o.scale.setScalar(0.0001)
      o.updateMatrix()
      mesh.setMatrixAt(k, o.matrix)
      if (colors) mesh.setColorAt(k, tmp.c.set(colors(i)))
    }
    mesh.instanceMatrix.needsUpdate = true
    if (colors) mesh.instanceColor.needsUpdate = true
  })
  return <instancedMesh ref={ref} args={[geometry, material, count]} castShadow={castShadow} receiveShadow frustumCulled={false} />
}

const LAMP_EVERY = 12
const lampAt = () => true

function Street({ mats, night }) {
  const g = useMemo(() => {
    const pole = new THREE.CylinderGeometry(0.05, 0.07, 4.3, 8)
    pole.translate(0, 2.15, 0)
    const arm = new THREE.BoxGeometry(0.06, 0.06, 1.0)
    arm.translate(0, 4.25, 0.45)
    const lampHead = new THREE.BoxGeometry(0.42, 0.08, 0.2)
    lampHead.translate(0, 4.2, 0.9)
    const trunk = new THREE.CylinderGeometry(0.09, 0.14, 2.2, 7)
    trunk.translate(0, 1.1, 0)
    const crown = new THREE.IcosahedronGeometry(1, 1)
    const kerb = new THREE.BoxGeometry(0.78, 0.16, 0.22)
    kerb.translate(0, 0.08, 0)
    const dash = new THREE.BoxGeometry(1.6, 0.012, 0.1)
    const planter = new THREE.BoxGeometry(1.1, 0.26, 0.45)
    planter.translate(0, 0.13, 0)
    const pool = new THREE.CircleGeometry(1, 32)
    pool.rotateX(-Math.PI / 2)
    return { pole, arm, lampHead, trunk, crown, kerb, dash, planter, pool }
  }, [])

  return (
    <group>
      {/* street lamps on the far pavement, arms reaching over the road */}
      <Recycled geometry={g.pole} material={mats.metal} every={LAMP_EVERY} count={12} castShadow place={(i, o) => (o.position.set(i * LAMP_EVERY + 6, 0, -2.75), lampAt(i))} />
      <Recycled geometry={g.arm} material={mats.metal} every={LAMP_EVERY} count={12} place={(i, o) => (o.position.set(i * LAMP_EVERY + 6, 0, -2.75), lampAt(i))} />
      <Recycled geometry={g.lampHead} material={mats.lamp} every={LAMP_EVERY} count={12} place={(i, o) => (o.position.set(i * LAMP_EVERY + 6, 0, -2.75), lampAt(i))} />
      <Recycled geometry={g.pool} material={mats.pool} every={LAMP_EVERY} count={12} place={(i, o) => (o.position.set(i * LAMP_EVERY + 6, 0.02, -1.2), o.scale.set(2.6, 1, 1.6), lampAt(i))} />
      <NightLights night={night} />

      {/* trees on the far pavement; thinner in the tower district, more on the corridor */}
      <Recycled
        geometry={g.trunk}
        material={mats.bark}
        every={7}
        count={16}
        castShadow
        place={(i, o) => {
          const x = i * 7 + 2.5
          o.position.set(x, 0, -3.7)
          return hash(i * 5.3) > 0.3 && !reserved(x - 1.5, x + 1.5)
        }}
      />
      <Recycled
        geometry={g.crown}
        material={mats.leaf}
        every={7}
        count={16}
        castShadow
        colors={(i) => ['#5f8f4e', '#4f7f46', '#6f9a52', '#7a9a48'][Math.floor(hash(i * 2.2) * 4)]}
        place={(i, o) => {
          const x = i * 7 + 2.5
          const s = 0.9 + hash(i * 9.1) * 0.55
          o.position.set(x, 2.3 + s * 0.6, -3.7)
          o.scale.set(s * 1.2, s, s)
          return hash(i * 5.3) > 0.3 && !reserved(x - 1.5, x + 1.5)
        }}
      />

      {/* painted kerbs, yellow and black like Indian city roads */}
      <Recycled geometry={g.kerb} material={mats.kerb} every={0.8} count={110} colors={(i) => (i % 2 ? '#1c1c1f' : '#f2c230')} place={(i, o) => (o.position.set(i * 0.8, 0, 2.08), true)} />
      <Recycled geometry={g.kerb} material={mats.kerb} every={0.8} count={110} colors={(i) => (i % 2 ? '#1c1c1f' : '#f2c230')} place={(i, o) => (o.position.set(i * 0.8, 0, -2.08), true)} />
      <Recycled geometry={g.dash} material={mats.paint} every={3.4} count={30} place={(i, o) => (o.position.set(i * 3.4, 0.006, 0), true)} />
      <Recycled
        geometry={g.planter}
        material={mats.planter}
        every={5}
        count={22}
        place={(i, o) => {
          o.position.set(i * 5 + 1.5, 0.14, 3.15)
          return hash(i * 4.4) > 0.45
        }}
      />

      {/* road, pavements and ground travel with the camera; they have no texture so they never slide */}
      <Follow>
        <mesh material={mats.road} position={[0, 0, 0]} rotation-x={-Math.PI / 2} receiveShadow>
          <planeGeometry args={[220, 4]} />
        </mesh>
        <mesh material={mats.pavement} position={[0, 0.07, -3.9]} receiveShadow>
          <boxGeometry args={[220, 0.14, 3.6]} />
        </mesh>
        <mesh material={mats.pavement} position={[0, 0.07, 3.1]} receiveShadow>
          <boxGeometry args={[220, 0.14, 2]} />
        </mesh>
        <mesh material={mats.ground} position={[0, -0.01, -40]} rotation-x={-Math.PI / 2} receiveShadow>
          <planeGeometry args={[400, 75]} />
        </mesh>
        <mesh material={mats.ground} position={[0, -0.01, 12]} rotation-x={-Math.PI / 2}>
          <planeGeometry args={[220, 16]} />
        </mesh>
      </Follow>
    </group>
  )
}

function Follow({ children }) {
  const ref = useRef()
  useFrame(({ camera }) => {
    ref.current.position.x = Math.round(camera.position.x / 20) * 20
  })
  return <group ref={ref}>{children}</group>
}

// three real lights that hop to the street lamps nearest the scooter after dark
function NightLights({ night }) {
  const refs = [useRef(), useRef(), useRef()]
  useFrame(() => {
    const n = night.current
    const nearest = Math.round((ride.x - 6) / LAMP_EVERY)
    refs.forEach((r, k) => {
      const i = nearest - 1 + k
      r.current.position.set(i * LAMP_EVERY + 6, 3.9, -1.75)
      r.current.intensity = lampAt(i) ? n * 9 : 0
    })
  })
  return refs.map((r, k) => <pointLight key={k} ref={r} color="#ffbf6b" distance={9} decay={1.3} intensity={0} />)
}

/* ---- Rajwada: a stepped seven-storey palace gate at the start of the loop ---- */
function Rajwada({ mat }) {
  const tiers = [
    [13, 3.2],
    [12, 2.4],
    [11, 2.2],
    [10, 2],
    [9, 1.8],
    [8, 1.6],
    [7, 1.4],
  ]
  let y = 0
  return (
    <group position={[0, 0, -8.2]}>
      {tiers.map(([w, h], i) => {
        const el = (
          <mesh key={i} position={[0, y + h / 2, -i * 0.12]} material={mat} castShadow receiveShadow>
            <boxGeometry args={[w, h, 5]} />
          </mesh>
        )
        y += h
        return el
      })}
      {[-3.2, 3.2, -1.6, 1.6, 0].map((x, i) => (
        <mesh key={x} position={[x, y + 0.02, -0.8]} material={mat} castShadow>
          <sphereGeometry args={[i === 4 ? 0.9 : 0.55, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
        </mesh>
      ))}
    </group>
  )
}

/* ---- the showroom and its fast charger at the end of the loop ---- */
function Showroom({ mats }) {
  const sign = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = 512
    c.height = 128
    const x = c.getContext('2d')
    x.fillStyle = '#16131c'
    x.fillRect(0, 0, 512, 128)
    x.fillStyle = '#ff5c93'
    x.font = '800 78px "Unbounded Variable", "Arial Black", sans-serif'
    x.textAlign = 'center'
    x.textBaseline = 'middle'
    x.fillText('RAAHI', 256, 68)
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    return t
  }, [])
  const cable = useRef()
  const screen = useRef()
  useFrame(({ clock }) => {
    const on = ride.charging ? 0.6 + Math.sin(clock.elapsedTime * 6) * 0.4 : 0
    cable.current.emissiveIntensity = on * 2.2
    screen.current.emissiveIntensity = 0.6 + on
  })
  const cableCurve = useMemo(
    () => new THREE.CatmullRomCurve3([new THREE.Vector3(END_X + 1.9, 1.0, -2.3), new THREE.Vector3(END_X + 1.4, 0.35, -1.2), new THREE.Vector3(END_X + 0.4, 0.25, 0.1), new THREE.Vector3(END_X - 0.25, 0.62, 0.75)]),
    []
  )
  return (
    <group>
      {/* glass box with a pink fascia */}
      <mesh position={[END_X + 2, 3, -8.3]} material={mats.glass} receiveShadow>
        <boxGeometry args={[18, 6, 5.6]} />
      </mesh>
      <mesh position={[END_X + 2, 6.15, -5.45]} material={mats.fascia}>
        <boxGeometry args={[18.2, 0.5, 0.2]} />
      </mesh>
      <mesh position={[END_X - 2.5, 4.4, -5.38]}>
        <planeGeometry args={[4, 1]} />
        <meshBasicMaterial map={sign} toneMapped={false} />
      </mesh>
      {/* charger kiosk */}
      <mesh position={[END_X + 2, 0.85, -2.5]} material={mats.kiosk} castShadow>
        <boxGeometry args={[0.55, 1.7, 0.4]} />
      </mesh>
      <mesh position={[END_X + 2, 1.25, -2.29]}>
        <planeGeometry args={[0.38, 0.3]} />
        <meshStandardMaterial ref={screen} color="#101418" emissive="#3fd0c4" emissiveIntensity={0.6} />
      </mesh>
      <mesh>
        <tubeGeometry args={[cableCurve, 40, 0.025, 6]} />
        <meshStandardMaterial ref={cable} color="#1c1c22" emissive="#3fd0c4" emissiveIntensity={0} />
      </mesh>
    </group>
  )
}

/* ---- camera: side-scroller dolly with look-ahead in the direction of travel ---- */
function Rig() {
  const { camera, size } = useThree()
  const s = useRef({ lead: 0, px: 0 })
  useFrame((_, dt) => {
    const st = s.current
    const v = (ride.x - st.px) / Math.max(dt, 1e-3)
    st.px = ride.x
    const portrait = size.width / size.height < 0.8
    const lead = THREE.MathUtils.clamp(v * 0.035, -1.2, 1.8)
    st.lead = THREE.MathUtils.damp(st.lead, lead, 2, dt)
    // the opening frame starts close on the scooter and pulls out as the ride begins
    const intro = THREE.MathUtils.smoothstep(ride.p, 0, 0.05)
    const dist = portrait ? THREE.MathUtils.lerp(10, 15, intro) : THREE.MathUtils.lerp(6.2, 11.5, intro)
    const y = portrait ? 1.3 : THREE.MathUtils.lerp(1.0, 2.0, intro)
    const ax = ride.x + st.lead + (portrait ? 0.2 : THREE.MathUtils.lerp(-0.6, 1.4, intro))
    camera.position.set(ax, y, dist)
    camera.lookAt(ax, portrait ? 0.35 : THREE.MathUtils.lerp(0.75, 1.75, intro), 0)
  })
  return null
}

function World({ theme }) {
  const { scene } = useThree()
  const night = useRef(theme === 'dark' ? 1 : 0)
  const facade = useFacadeMaterial()
  const mats = useMemo(
    () => ({
      road: new THREE.MeshStandardMaterial({ color: '#3b3f47', roughness: 0.95 }),
      pavement: new THREE.MeshStandardMaterial({ color: '#b9b4ab', roughness: 1 }),
      ground: new THREE.MeshStandardMaterial({ color: '#a69d8c', roughness: 1 }),
      paint: new THREE.MeshBasicMaterial({ color: '#e9e6dc' }),
      kerb: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.8 }),
      metal: new THREE.MeshStandardMaterial({ color: '#4a4f58', roughness: 0.5, metalness: 0.4 }),
      lamp: new THREE.MeshStandardMaterial({ color: '#d9d4c7', emissive: '#ffc070', emissiveIntensity: 0 }),
      pool: new THREE.MeshBasicMaterial({ color: '#ffb547', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }),
      bark: new THREE.MeshStandardMaterial({ color: '#6b5443', roughness: 1 }),
      leaf: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9, flatShading: true }),
      planter: new THREE.MeshStandardMaterial({ color: '#8a8479', roughness: 1 }),
      glass: new THREE.MeshStandardMaterial({ color: '#7f97a8', roughness: 0.15, metalness: 0.3, emissive: '#ffe2b8', emissiveIntensity: 0 }),
      fascia: new THREE.MeshStandardMaterial({ color: '#d6336c', emissive: '#ff5c93', emissiveIntensity: 0.3 }),
      kiosk: new THREE.MeshStandardMaterial({ color: '#f2f0ec', roughness: 0.4 }),
      rajwada: (() => {
        const m = facade.clone()
        m.color = new THREE.Color('#d8a45c')
        m.onBeforeCompile = facade.onBeforeCompile
        m.userData.uNight = facade.userData.uNight
        m.customProgramCacheKey = () => 'raahi-facade-solid'
        return m
      })(),
    }),
    [facade]
  )
  const sun = useRef()
  const hemi = useRef()
  const target = useMemo(() => new THREE.Object3D(), [])
  const bg = useMemo(() => new THREE.Color(), [])

  useEffect(() => {
    scene.add(target)
    scene.background = bg
    scene.fog = new THREE.Fog(bg, 32, 95)
    return () => {
      scene.remove(target)
      scene.fog = null
    }
  }, [scene, target, bg])

  useFrame((_, dt) => {
    night.current = THREE.MathUtils.damp(night.current, theme === 'dark' ? 1 : 0, 2.2, dt)
    const n = night.current
    bg.copy(DAY.bg).lerp(NIGHT.bg, n)
    scene.fog?.color.copy(bg)
    hemi.current.color.copy(DAY.sky).lerp(NIGHT.sky, n)
    hemi.current.groundColor.copy(DAY.ground).lerp(NIGHT.ground, n)
    hemi.current.intensity = THREE.MathUtils.lerp(1.15, 0.5, n)
    sun.current.intensity = THREE.MathUtils.lerp(2.6, 0.9, n)
    sun.current.color.set(n > 0.5 ? '#9fb2ff' : '#fff1dc')
    sun.current.position.set(ride.x - 6, 14, 9)
    target.position.set(ride.x, 0, 0)
    sun.current.target = target
    facade.userData.uNight.value = n
    mats.lamp.emissiveIntensity = n * 3
    mats.pool.opacity = n * 0.32
    mats.glass.emissiveIntensity = n * 0.22
    mats.road.color.set(n > 0.5 ? '#2a2d35' : '#3b3f47')
  })

  return (
    <>
      <hemisphereLight ref={hemi} />
      <directionalLight
        ref={sun}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-14}
        shadow-camera-right={14}
        shadow-camera-top={10}
        shadow-camera-bottom={-6}
        shadow-camera-far={40}
        shadow-bias={-0.0004}
      />
      <Row mat={facade} slot={6} z={-5.5} depth={5} count={22} />
      <Row mat={facade} slot={9} z={-21} depth={8} count={18} far />
      <Rajwada mat={mats.rajwada} />
      <Showroom mats={mats} />
      <Street mats={mats} night={night} />
      <Scooter night={night} />
      <Rig />
    </>
  )
}

export default function Scene({ theme, running }) {
  return (
    <Canvas
      className="ride__canvas"
      shadows
      dpr={[1, 1.75]}
      frameloop={running ? 'always' : 'never'}
      camera={{ fov: 30, near: 0.1, far: 160, position: [0, 1.2, 7] }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      aria-hidden="true"
    >
      <World theme={theme} />
    </Canvas>
  )
}
