import { SITE_URL, BRAND, VARIANTS, COMMON, STOPS, CHARGE_STEPS, FAQ, LAST_UPDATED, MODES, inr } from '@/lib/content'
import { rangeKm, topSpeed } from '@/lib/range'

export const dynamic = 'force-static'

export function GET() {
  const body = `# ${BRAND.product}

> ${BRAND.summary}

Maker: ${BRAND.legal}, ${BRAND.city}, ${BRAND.region}, India
Showroom and test rides: ${BRAND.showroom}, ${BRAND.street}, ${BRAND.city} ${BRAND.postcode}. ${BRAND.hours}. Phone ${BRAND.phoneDisplay}.
Last updated: ${LAST_UPDATED}

## Variants and prices (ex-showroom Indore, before subsidy)

${VARIANTS.map(
  (v) => `### ${v.name}: ${inr(v.price)}
- Battery: ${v.batteryKwh} kWh
- Claimed range (IDC): ${v.idcKm} km
- Real-world range: ${MODES.map((m) => `${m.name} ${Math.round(rangeKm(v.id, m.id))} km`).join(', ')} (solo rider, city)
- Top speed: ${v.topKmh} km/h; motor peak ${v.peakKw} kW; 0–40 km/h in ${v.zeroTo40} s
- Home charging 0–80%: ${v.charge80} with the ${v.charger}
- Kerb weight: ${v.weightKg} kg; rear brake: ${v.rearBrake}`
).join('\n\n')}

## Riding modes

${MODES.map((m) => `- ${m.name}: ${m.whPerKm} Wh/km, top speed ${topSpeed('pro', m.id)} km/h on the E1 Pro. ${m.note}`).join('\n')}

## On both variants

${COMMON.map(([k, v]) => `- ${k}: ${v}`).join('\n')}

## Charging at home

${CHARGE_STEPS.map((s, i) => `${i + 1}. ${s.name}. ${s.text}`).join('\n')}

## The demo ride on the page (24 km loop through Indore, distances simplified)

${STOPS.map((s) => `- ${s.km} km, ${s.name}: ${s.text}`).join('\n')}

## Frequently asked questions

${FAQ.map((f) => `### ${f.q}\n${f.a}`).join('\n\n')}

## Links

- [3D ride](${SITE_URL}/#ride)
- [Range planner](${SITE_URL}/#planner)
- [Specifications](${SITE_URL}/#specs)
- [Prices and test rides](${SITE_URL}/#prices)
- [FAQ](${SITE_URL}/#faq)
`
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
