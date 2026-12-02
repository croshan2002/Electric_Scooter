import { VARIANTS, COMMON, CHARGE_STEPS, inr } from '@/lib/content'
import { rangeKm } from '@/lib/range'

const ROWS = [
  ['Ex-showroom price, Indore', (v) => inr(v.price)],
  ['Battery', (v) => `${v.batteryKwh} kWh lithium-ion`],
  ['Claimed range (IDC)', (v) => `${v.idcKm} km`],
  ['Real-world range, Eco / Ride / Sport', (v) => ['eco', 'ride', 'sport'].map((m) => Math.round(rangeKm(v.id, m))).join(' / ') + ' km'],
  ['Top speed', (v) => `${v.topKmh} km/h`],
  ['Motor peak power', (v) => `${v.peakKw} kW hub motor`],
  ['0 to 40 km/h', (v) => `${v.zeroTo40} s`],
  ['Home charging, 0 to 80%', (v) => `${v.charge80} (${v.charger})`],
  ['Kerb weight', (v) => `${v.weightKg} kg`],
  ['Rear brake', (v) => v.rearBrake],
]

export default function Specs() {
  return (
    <section id="specs" className="band specs" aria-labelledby="specs-title">
      <h2 id="specs-title" className="h2">
        Specifications
      </h2>
      <div className="table-wrap" tabIndex={0} role="region" aria-label="E1 and E1 Pro specifications">
        <table className="table">
          <thead>
            <tr>
              <th scope="col">
                <span className="sr-only">Specification</span>
              </th>
              {VARIANTS.map((v) => (
                <th key={v.id} scope="col">
                  {v.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ROWS.map(([label, f]) => (
              <tr key={label}>
                <th scope="row">{label}</th>
                {VARIANTS.map((v) => (
                  <td key={v.id}>{f(v)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="specs__lower">
        <div>
          <h3 className="h3">On both scooters</h3>
          <dl className="common">
            {COMMON.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div id="charging">
          <h3 className="h3">How to charge at home</h3>
          <ol className="steps">
            {CHARGE_STEPS.map((s) => (
              <li key={s.name}>
                <strong>{s.name}.</strong> {s.text}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}
