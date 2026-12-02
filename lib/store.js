export const prefersReducedMotion =
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

// Ride state shared between the scroll trigger, the 3D scene and the dashboard.
// Mutable on purpose: it changes every frame and must not re-render React.
export const ride = {
  p: 0, // scroll progress through the ride section, 0–1
  x: 0, // scooter position in world units (smoothed)
  kmh: 0, // shown speed
  night: 0, // 0 day → 1 night, eased in the scene
  charging: 0, // 0–1 while the charge animation runs
}

// world units per km of the demo loop
export const UNITS_PER_KM = 40
