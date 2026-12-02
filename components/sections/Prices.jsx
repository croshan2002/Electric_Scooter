'use client'

import { useId, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { BRAND, VARIANTS, inr } from '@/lib/content'
import { rangeKm } from '@/lib/range'

const ease = [0.23, 1, 0.32, 1]
const SLOTS = ['Morning, 10–12', 'Afternoon, 12–4', 'Evening, 4–8']

const today = () => {
  const d = new Date()
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset())
  return d.toISOString().slice(0, 10)
}

export default function Prices({ variant, setVariant }) {
  const ids = { name: useId(), phone: useId(), date: useId() }
  const [form, setForm] = useState({ name: '', phone: '', date: '', slot: SLOTS[0] })
  const [errors, setErrors] = useState({})
  const [done, setDone] = useState(null)
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  // This concept site has no backend: wire submit() to your CRM, WhatsApp API or email service.
  const submit = (e) => {
    e.preventDefault()
    const err = {}
    if (form.name.trim().length < 2) err.name = 'Enter your name.'
    const digits = form.phone.replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '')
    if (!/^[6-9]\d{9}$/.test(digits)) err.phone = 'Enter a 10-digit mobile number, like 98260 12345.'
    if (!form.date) err.date = 'Pick a day.'
    else if (form.date < today()) err.date = 'Pick today or a later day.'
    setErrors(err)
    if (Object.keys(err).length) return
    setDone({ ...form, phone: `${digits.slice(0, 5)} ${digits.slice(5)}`, variant: VARIANTS.find((v) => v.id === variant).name })
  }

  const dateLabel = (iso) => new Date(iso + 'T00:00').toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })

  return (
    <section id="prices" className="band prices" aria-labelledby="prices-title">
      <h2 id="prices-title" className="h2">
        Prices and test rides
      </h2>
      <p className="lede">Ex-showroom Indore, before any subsidy. Registration and insurance are extra and handled at the showroom.</p>

      <div className="prices__grid">
        <ul className="offers" aria-label="Variants">
          {VARIANTS.map((v) => {
            const on = v.id === variant
            return (
              <li key={v.id} className={`offer ${on ? 'is-on' : ''}`}>
                <h3 className="offer__name">{v.name}</h3>
                <p className="offer__price">{inr(v.price)}</p>
                <ul className="offer__facts">
                  <li>{v.batteryKwh} kWh battery</li>
                  <li>About {Math.round(rangeKm(v.id, 'ride'))} km in Ride mode</li>
                  <li>{v.topKmh} km/h top speed</li>
                  <li>0 to 80% at home in {v.charge80}</li>
                </ul>
                <button className="btn btn--ghost btn--sm" aria-pressed={on} onClick={() => setVariant(v.id)}>
                  {on ? 'Selected for test ride' : 'Test ride this one'}
                </button>
              </li>
            )
          })}
        </ul>

        <div id="test-ride" className="booking">
          <AnimatePresence mode="popLayout" initial={false}>
            {done ? (
              <motion.div key="done" className="booking__done" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease }} role="status">
                <h3 className="h3">Test ride requested</h3>
                <p>
                  {done.name}, we have you down for the {done.variant} on {dateLabel(done.date)}, {done.slot.toLowerCase()}. We will call {done.phone} to confirm.
                </p>
                <p>
                  Bring your two-wheeler licence to {BRAND.showroom}, {BRAND.street}, {BRAND.city}.
                </p>
                <button className="btn btn--ghost btn--sm" onClick={() => setDone(null)}>
                  Change booking
                </button>
              </motion.div>
            ) : (
              <motion.form key="form" className="form" onSubmit={submit} noValidate exit={{ opacity: 0, transition: { duration: 0.15 } }}>
                <h3 className="h3">Book a test ride</h3>
                <p className="form__for">
                  Riding the <strong>{VARIANTS.find((v) => v.id === variant).name}</strong>. To switch, use the button on the other scooter’s card.
                </p>
                <div className="form__field">
                  <label htmlFor={ids.name}>Your name</label>
                  <input id={ids.name} autoComplete="name" value={form.name} onChange={set('name')} aria-invalid={!!errors.name} aria-describedby={errors.name ? `${ids.name}-e` : undefined} />
                  {errors.name && (
                    <p className="form__err" id={`${ids.name}-e`}>
                      {errors.name}
                    </p>
                  )}
                </div>
                <div className="form__field">
                  <label htmlFor={ids.phone}>Mobile number</label>
                  <input id={ids.phone} type="tel" inputMode="tel" autoComplete="tel" value={form.phone} onChange={set('phone')} aria-invalid={!!errors.phone} aria-describedby={errors.phone ? `${ids.phone}-e` : undefined} />
                  {errors.phone && (
                    <p className="form__err" id={`${ids.phone}-e`}>
                      {errors.phone}
                    </p>
                  )}
                </div>
                <div className="form__field">
                  <label htmlFor={ids.date}>Day</label>
                  <input id={ids.date} type="date" min={today()} value={form.date} onChange={set('date')} aria-invalid={!!errors.date} aria-describedby={errors.date ? `${ids.date}-e` : undefined} />
                  {errors.date && (
                    <p className="form__err" id={`${ids.date}-e`}>
                      {errors.date}
                    </p>
                  )}
                </div>
                <fieldset className="form__slots">
                  <legend>Time</legend>
                  {SLOTS.map((s) => (
                    <label key={s} className="chip">
                      <input type="radio" name="slot" value={s} checked={form.slot === s} onChange={set('slot')} />
                      <span>{s}</span>
                    </label>
                  ))}
                </fieldset>
                <button className="btn" type="submit">
                  Request test ride
                </button>
              </motion.form>
            )}
          </AnimatePresence>
          <address className="showroom">
            <strong>{BRAND.showroom}</strong>
            <br />
            {BRAND.street}, {BRAND.city} {BRAND.postcode}
            <br />
            {BRAND.hours}
            <br />
            <a href={`tel:${BRAND.phone}`}>{BRAND.phoneDisplay}</a>
          </address>
        </div>
      </div>
    </section>
  )
}
