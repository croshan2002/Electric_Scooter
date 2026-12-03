# Raahi E1 — electric scooter site (Day 20)

Concept product site for a fictional Indore electric scooter. Next.js 16 (App Router) + React Three Fiber + GSAP ScrollTrigger + Lenis + Motion.

## Run

```bash
npm install
npm run dev      # http://localhost:3000
npm run build && npm start
```

Set `NEXT_PUBLIC_SITE_URL=https://your-domain` before building for real canonical URLs, sitemap and JSON-LD.

## What it does

- **Scroll = ride.** A 24 km demo loop through Indore. The street is endless and procedural: every instanced layer (two building rows, lamps, trees, painted kerbs, planters) is refilled each frame from a hash of its slot number, and the district (old city → market → towers → corridor) sets the building style.
- **Range simulation.** Speed comes from how fast you scroll, capped by the riding mode. Battery drains with distance at real Wh/km per mode, so switching Eco / Ride / Sport changes the range left instantly. At the showroom the fast charger tops it back up.
- **Day / night = theme.** Dark theme turns on street lamps, lit windows drawn in a facade shader, shopfronts and the scooter's headlight.
- **Range planner** shares the mode and variant with the ride, and compares monthly electricity cost with a petrol scooter.
- Specs table, prices, test-ride form (no backend: wire `submit()` in `components/sections/Prices.jsx` to your CRM), FAQ.

## SEO / AEO / GEO

All facts live in `lib/content.js`. Server-rendered HTML (only the canvas is client-only), JSON-LD (Organization, MotorcycleDealer, ProductGroup with Product + Motorcycle variants and Offers, HowTo, FAQPage), `robots.txt` open to AI crawlers, `sitemap.xml`, `/llms.txt`, generated OG image.

## Files

- `components/three/Scene.jsx` — street, facade shader, recycled instancing, camera rig, showroom + charger
- `components/three/Scooter.jsx` — scooter traced from a reference side profile (`docs/scooter-reference.png`, Ather 450X / iQube class): tapered nose with LED headlight, two-tone rear body, stepped seat, lathed tyres, twin-spoke alloys, telescopic fork, disc brake, hub motor
- `lib/sim.js` — ride simulation (position, speed, energy) on the GSAP ticker, works without WebGL
- `lib/range.js` — range and cost maths shared by the dashboard, planner, specs and llms.txt
