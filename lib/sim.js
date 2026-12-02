import { gsap } from './smooth'
import { ride, UNITS_PER_KM, prefersReducedMotion } from './store'
import { ROUTE_KM } from './content'
import { whPerKm, usableWh, topSpeed } from './range'

const damp = (a, b, lambda, dt) => b + (a - b) * Math.exp(-lambda * dt)
export const END_X = ROUTE_KM * UNITS_PER_KM

// world units per second → shown km/h. Tuned so an ordinary scroll reads as city speed.
const K = 1.45

/**
 * Runs the ride simulation on the GSAP ticker, independent of WebGL, so the dashboard
 * still works if the 3D scene fails. `get()` returns the live { mode, variant }.
 */
export function startSim(get) {
  ride.used = 0
  ride.limited = false
  ride.charging = false
  let last = performance.now()
  const tick = () => {
    const now = performance.now()
    const dt = Math.min(0.1, (now - last) / 1000) || 0.016
    last = now
    const { mode, variant } = get()

    const target = ride.p * END_X
    const prev = ride.x
    ride.x = prefersReducedMotion ? target : damp(ride.x, target, 3.2, dt)
    const dx = ride.x - prev

    const raw = (Math.abs(dx) / dt) * K
    const limit = topSpeed(variant, mode)
    ride.limited = raw > limit + 2
    ride.kmh = damp(ride.kmh, Math.min(raw, limit), 5, dt)
    if (ride.kmh < 0.4) ride.kmh = 0

    // energy follows distance (riding back refunds it, so the numbers always match the position)
    ride.used = Math.max(0, ride.used + (dx / UNITS_PER_KM) * whPerKm(mode))
    if (ride.x < 0.3) ride.used = 0

    // arriving at the showroom: the fast charger tops the battery back up (sped up for the page)
    const usable = usableWh(variant)
    ride.used = Math.min(ride.used, usable)
    ride.charging = ride.p > 0.985 && ride.used > 0.5
    if (ride.charging) ride.used = Math.max(0, ride.used - usable * 0.12 * dt)
  }
  gsap.ticker.add(tick)
  return () => gsap.ticker.remove(tick)
}
