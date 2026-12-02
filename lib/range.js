import { MODES, VARIANTS, USABLE, PILLION_FACTOR, CHARGER_LOSS } from './content'

export const modeOf = (id) => MODES.find((m) => m.id === id) || MODES[1]
export const variantOf = (id) => VARIANTS.find((v) => v.id === id) || VARIANTS[1]

export function whPerKm(modeId, pillion = false) {
  return modeOf(modeId).whPerKm * (pillion ? PILLION_FACTOR : 1)
}

export function usableWh(variantId) {
  return variantOf(variantId).batteryKwh * 1000 * USABLE
}

// Full-battery range in km
export function rangeKm(variantId, modeId, pillion = false) {
  return usableWh(variantId) / whPerKm(modeId, pillion)
}

export function topSpeed(variantId, modeId) {
  const m = modeOf(modeId)
  return m.top ?? variantOf(variantId).topKmh
}

// Monthly figures for the range planner (30 days)
export function plan({ variantId, modeId, pillion, dailyKm, unitPrice, petrolPrice, petrolKmpl }) {
  const range = rangeKm(variantId, modeId, pillion)
  const monthKm = dailyKm * 30
  const kwh = (monthKm * whPerKm(modeId, pillion) * CHARGER_LOSS) / 1000
  const elec = kwh * unitPrice
  const petrol = (monthKm / petrolKmpl) * petrolPrice
  return {
    range,
    daysPerCharge: range / Math.max(dailyKm, 1),
    chargesPerMonth: monthKm / range,
    kwh,
    elec,
    petrol,
    saving: petrol - elec,
    perKm: elec / Math.max(monthKm, 1),
  }
}
