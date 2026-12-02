'use client'

import dynamic from 'next/dynamic'
import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { BRAND, MODES, STOPS, ROUTE_KM, VARIANTS, inr } from '@/lib/content'
import { ride, UNITS_PER_KM } from '@/lib/store'
import { ScrollTrigger, gsap, scrollToId, scrollToY } from '@/lib/smooth'
import { usableWh, whPerKm, variantOf, modeOf, topSpeed } from '@/lib/range'
import SceneBoundary from './SceneBoundary'

const Scene = dynamic(() => import('../three/Scene'), { ssr: false })
const ease = [0.23, 1, 0.32, 1]

const stopAt = (km) => {
  let i = 0
  STOPS.forEach((s, k) => {
    if (km >= s.km - 0.6) i = k
  })
  return i
}

export default function Ride({ mounted, theme, mode, setMode, variant, setVariant }) {
  const section = useRef()
  const [webgl, setWebgl] = useState(true)
  const [running, setRunning] = useState(true)
  const [intro, setIntro] = useState(true)
  const [stop, setStop] = useState(0)
  const [charging, setCharging] = useState(false)
  const el = {
    speed: useRef(),
    limit: useRef(),
    pct: useRef(),
    bar: useRef(),
    range: useRef(),
    km: useRef(),
  }
  const live = useRef({ mode, variant })
  live.current = { mode, variant }

  useEffect(() => {
    const st = ScrollTrigger.create({
      trigger: section.current,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: (self) => {
        ride.p = self.progress
      },
    })
    const io = new IntersectionObserver(([e]) => setRunning(e.isIntersecting))
    io.observe(section.current)

    // dashboard readouts are written straight to the DOM every frame; React only hears about stop changes
    let lastStop = -1
    let lastIntro = null
    let lastCharge = null
    const tick = () => {
      const { mode: m, variant: v } = live.current
      const usable = usableWh(v)
      const left = Math.max(0, usable - ride.used)
      const pct = (left / usable) * 100
      const km = Math.min(ROUTE_KM, Math.max(0, ride.x / UNITS_PER_KM))
      el.speed.current.textContent = Math.round(ride.kmh)
      el.limit.current.dataset.on = ride.limited ? 'true' : 'false'
      el.pct.current.textContent = `${Math.round(pct)}%`
      el.bar.current.style.transform = `scaleX(${pct / 100})`
      el.bar.current.dataset.low = pct < 20 ? 'true' : 'false'
      el.range.current.textContent = Math.round(left / whPerKm(m))
      el.km.current.textContent = km.toFixed(1)
      const s = stopAt(km)
      if (s !== lastStop) setStop((lastStop = s))
      const i = ride.p < 0.03
      if (i !== lastIntro) setIntro((lastIntro = i))
      if (ride.charging !== lastCharge) setCharging((lastCharge = ride.charging))
    }
    gsap.ticker.add(tick)
    return () => {
      st.kill()
      io.disconnect()
      gsap.ticker.remove(tick)
    }
  }, [])

  const goKm = (km) => {
    const s = section.current
    const len = s.offsetHeight - window.innerHeight
    scrollToY(s.offsetTop + len * Math.min(1, km / ROUTE_KM))
  }

  const v = variantOf(variant)
  const s = STOPS[stop]
  const showCaption = !intro

  return (
    <section id="ride" className="ride" ref={section} aria-labelledby="hero-title">
      <div className="ride__stage">
        {mounted && webgl && (
          <SceneBoundary onFail={() => setWebgl(false)}>
            <Scene theme={theme} running={running} />
          </SceneBoundary>
        )}
        {!webgl && <div className="ride__fallback" aria-hidden="true" />}

        <div className={`intro ${intro ? '' : 'is-gone'}`}>
          <h1 id="hero-title" className="h1">
            Raahi E1, the electric scooter from Indore
          </h1>
          <p className="summary">{BRAND.summary}</p>
          <div className="intro__cta">
            <a className="btn" href="#test-ride" onClick={(e) => (e.preventDefault(), scrollToId('test-ride'))}>
              Book a test ride
            </a>
            <a className="btn btn--ghost" href="#planner" onClick={(e) => (e.preventDefault(), scrollToId('planner'))}>
              Plan your range
            </a>
          </div>
          <p className="intro__cue">Scroll to ride a 24 km loop through Indore</p>
        </div>

        <AnimatePresence mode="popLayout">
          {showCaption && (
            <motion.div
              key={charging ? 'charge' : s.name}
              className="caption"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, transition: { duration: 0.15 } }}
              transition={{ duration: 0.3, ease }}
              aria-hidden="true"
            >
              {charging ? (
                <>
                  <p className="caption__km">Charging</p>
                  <p className="caption__name">Fast charger, 0 to 80% in 1 h 15 min</p>
                  <p className="caption__text">Sped up here. At home the {v.name} takes {v.charge80} on its {v.charger}.</p>
                </>
              ) : (
                <>
                  <p className="caption__km">{s.km} km</p>
                  <p className="caption__name">{s.name}</p>
                  <p className="caption__text">{s.text}</p>
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        <nav className="route" aria-label="Stops on the demo loop">
          <ol>
            {STOPS.map((st, i) => (
              <li key={st.name} aria-current={i === stop ? 'step' : undefined} data-past={i < stop ? 'true' : undefined}>
                <button onClick={() => goKm(st.km)}>
                  <span className="route__km">{st.km}</span>
                  <span className="route__name">{st.name}</span>
                </button>
              </li>
            ))}
          </ol>
        </nav>

        <div className="dash" role="group" aria-label="Ride dashboard">
          <div className="dash__speed">
            <span className="dash__big" ref={el.speed}>
              0
            </span>
            <span className="dash__unit">km/h</span>
            <span className="dash__limit" ref={el.limit} data-on="false">
              {modeOf(mode).name} limit {topSpeed(variant, mode)}
            </span>
          </div>
          <div className="dash__battery">
            <div className="dash__row">
              <span className="dash__label">Battery</span>
              <span className="dash__val" ref={el.pct}>
                100%
              </span>
            </div>
            <div className="bar" aria-hidden="true">
              <span ref={el.bar} />
            </div>
            <div className="dash__row">
              <span className="dash__label">Range left</span>
              <span className="dash__val">
                <span ref={el.range}>{Math.round(usableWh(variant) / whPerKm(mode))}</span> km
              </span>
            </div>
          </div>
          <div className="dash__trip">
            <span className="dash__label">Ridden</span>
            <span className="dash__val">
              <span ref={el.km}>0.0</span> / {ROUTE_KM} km
            </span>
            <button className="dash__variant" onClick={() => setVariant(variant === 'pro' ? 'e1' : 'pro')} aria-label={`Riding the ${v.name}. Switch to the ${VARIANTS.find((x) => x.id !== variant).name}`}>
              {v.name.replace('Raahi ', '')}
              <span aria-hidden="true">{inr(v.price)}</span>
            </button>
          </div>
          <div className="modes" role="radiogroup" aria-label="Riding mode">
            {MODES.map((m) => (
              <button key={m.id} role="radio" aria-checked={mode === m.id} className="modes__btn" onClick={() => setMode(m.id)}>
                {m.name}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* every stop in the HTML for readers and crawlers; the caption above shows one at a time */}
      <div className="sr-only">
        <h2>The demo ride: a 24 km loop through Indore</h2>
        <ol>
          {STOPS.map((st) => (
            <li key={st.name}>
              {st.name}, {st.km} km: {st.text}
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
