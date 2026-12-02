'use client'

import { useId, useState } from 'react'
import { DEFAULTS, MODES, VARIANTS, inr } from '@/lib/content'
import { plan } from '@/lib/range'

function Segmented({ label, value, options, onChange }) {
  const id = useId()
  return (
    <div className="field">
      <span className="field__label" id={id}>
        {label}
      </span>
      <div className="seg" role="radiogroup" aria-labelledby={id}>
        {options.map((o) => (
          <button key={o.id} role="radio" aria-checked={value === o.id} onClick={() => onChange(o.id)}>
            {o.name}
          </button>
        ))}
      </div>
    </div>
  )
}

function Num({ label, value, onChange, step, min, max, prefix, suffix }) {
  const id = useId()
  return (
    <div className="field field--num">
      <label className="field__label" htmlFor={id}>
        {label}
      </label>
      <div className="num">
        {prefix && <span aria-hidden="true">{prefix}</span>}
        <input
          id={id}
          type="number"
          inputMode="decimal"
          step={step}
          min={min}
          max={max}
          value={value}
          onChange={(e) => onChange(e.target.value === '' ? '' : Number(e.target.value))}
        />
        {suffix && <span aria-hidden="true">{suffix}</span>}
      </div>
    </div>
  )
}

export default function Planner({ mode, setMode, variant, setVariant }) {
  const [pillion, setPillion] = useState(false)
  const [dailyKm, setDailyKm] = useState(30)
  const [unitPrice, setUnitPrice] = useState(DEFAULTS.unitPrice)
  const [petrolPrice, setPetrolPrice] = useState(DEFAULTS.petrolPrice)
  const [petrolKmpl, setPetrolKmpl] = useState(DEFAULTS.petrolKmpl)
  const kmId = useId()

  // empty or silly inputs fall back to the defaults instead of showing NaN
  const ok = (v, d) => (typeof v === 'number' && v > 0 && v < 10000 ? v : d)
  const r = plan({
    variantId: variant,
    modeId: mode,
    pillion,
    dailyKm,
    unitPrice: ok(unitPrice, DEFAULTS.unitPrice),
    petrolPrice: ok(petrolPrice, DEFAULTS.petrolPrice),
    petrolKmpl: ok(petrolKmpl, DEFAULTS.petrolKmpl),
  })
  const max = Math.max(r.petrol, r.elec, 1)
  const days = r.daysPerCharge
  const every = days >= 2 ? `Every ${Math.floor(days)} days` : days >= 1 ? 'Every day' : `${Math.ceil(1 / days)} times a day`

  return (
    <section id="planner" className="band planner" aria-labelledby="planner-title">
      <div className="planner__head">
        <h2 id="planner-title" className="h2">
          Plan your range
        </h2>
        <p className="lede">Set your daily distance and how you ride. The numbers use real-world energy use for city riding, not the IDC test figure.</p>
      </div>

      <div className="planner__grid">
        <div className="planner__controls">
          <Segmented label="Scooter" value={variant} options={VARIANTS} onChange={setVariant} />
          <Segmented label="Riding mode" value={mode} options={MODES} onChange={setMode} />
          <div className="field">
            <span className="field__label">Riders</span>
            <div className="seg" role="radiogroup" aria-label="Riders">
              <button role="radio" aria-checked={!pillion} onClick={() => setPillion(false)}>
                Just me
              </button>
              <button role="radio" aria-checked={pillion} onClick={() => setPillion(true)}>
                With pillion
              </button>
            </div>
          </div>
          <div className="field">
            <label className="field__label" htmlFor={kmId}>
              Daily distance <output htmlFor={kmId}>{dailyKm} km</output>
            </label>
            <input id={kmId} className="slider" type="range" min="5" max="150" step="5" value={dailyKm} onChange={(e) => setDailyKm(Number(e.target.value))} />
          </div>
          <div className="planner__nums">
            <Num label="Electricity" value={unitPrice} onChange={setUnitPrice} step="0.5" min="1" max="30" prefix="₹" suffix="/unit" />
            <Num label="Petrol" value={petrolPrice} onChange={setPetrolPrice} step="1" min="50" max="200" prefix="₹" suffix="/litre" />
            <Num label="Petrol scooter" value={petrolKmpl} onChange={setPetrolKmpl} step="1" min="10" max="90" suffix="km/l" />
          </div>
        </div>

        <div className="planner__out" aria-live="polite">
          <dl className="readout">
            <div className="readout__hero">
              <dt>Range on a full charge</dt>
              <dd>
                {Math.round(r.range)} <span>km</span>
              </dd>
            </div>
            <div>
              <dt>Charge</dt>
              <dd>{every}</dd>
            </div>
            <div>
              <dt>Charges a month</dt>
              <dd>{r.chargesPerMonth < 1 ? 'Less than 1' : Math.round(r.chargesPerMonth)}</dd>
            </div>
            <div>
              <dt>Electricity a month</dt>
              <dd>
                {inr(r.elec)} <span>({Math.round(r.kwh)} units)</span>
              </dd>
            </div>
            <div>
              <dt>Cost per km</dt>
              <dd>{(r.perKm * 100).toFixed(0)} paise</dd>
            </div>
          </dl>

          <div className="compare" aria-label="Monthly running cost compared">
            <div className="compare__row">
              <span>Raahi</span>
              <span className="compare__bar compare__bar--ev" style={{ '--w': r.elec / max }} />
              <span className="compare__val">{inr(r.elec)}</span>
            </div>
            <div className="compare__row">
              <span>Petrol</span>
              <span className="compare__bar" style={{ '--w': r.petrol / max }} />
              <span className="compare__val">{inr(r.petrol)}</span>
            </div>
            <p className="compare__save">
              You keep <strong>{inr(Math.max(0, r.saving))}</strong> a month, about {inr(Math.max(0, r.saving) * 12)} a year, riding {dailyKm} km a day.
            </p>
          </div>
          <p className="note">Assumes 30 riding days a month, 10% charging losses and flat roads. Hills, heavy loads and hard braking use more.</p>
        </div>
      </div>
    </section>
  )
}
