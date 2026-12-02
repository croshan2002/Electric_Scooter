// Every fact on the page, in the JSON-LD and in llms.txt comes from this file.
// Raahi Electric is a fictional brand made for this concept site.

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://example.com').replace(/\/$/, '')
export const LAST_UPDATED = '2026-12-02'

export const BRAND = {
  name: 'Raahi',
  product: 'Raahi E1',
  legal: 'Raahi Electric Pvt. Ltd.',
  city: 'Indore',
  region: 'Madhya Pradesh',
  country: 'IN',
  showroom: 'Raahi Experience Centre',
  street: '14, Scheme No. 54, Vijay Nagar',
  postcode: '452010',
  geo: { lat: 22.7533, lng: 75.8937 },
  phone: '+917314002020',
  phoneDisplay: '0731 400 2020',
  email: 'ride@raahi.example',
  hours: 'Mon–Sat 10:00–20:00, Sun 11:00–18:00',
  summary:
    'Raahi E1 is an electric scooter built and sold in Indore. The E1 Pro has a 3.9 kWh battery, a claimed 151 km IDC range (about 120 km in Eco mode in real city riding), a 95 km/h top speed and 34 litres under the seat. It charges from 0 to 80% in 3 h 10 min on a home socket. Prices start at ₹99,999 ex-showroom Indore.',
}

// Modes: energy use in Wh per km (solo rider, flat city roads) and the top speed each mode allows.
export const MODES = [
  { id: 'eco', name: 'Eco', whPerKm: 30, top: 50, note: 'Gentle pick-up, top speed held at 50 km/h.' },
  { id: 'ride', name: 'Ride', whPerKm: 36, top: 70, note: 'Everyday mode, top speed 70 km/h.' },
  { id: 'sport', name: 'Sport', whPerKm: 46, top: null, note: 'Full power up to the scooter’s top speed.' },
]

export const PILLION_FACTOR = 1.12 // a second rider uses about 12% more energy
export const USABLE = 0.92 // share of the battery the scooter lets you use
export const CHARGER_LOSS = 1.1 // energy from the wall per kWh stored

export const VARIANTS = [
  {
    id: 'e1',
    name: 'Raahi E1',
    price: 99999,
    batteryKwh: 2.9,
    idcKm: 112,
    topKmh: 80,
    peakKw: 5.5,
    zeroTo40: 3.9,
    charge80: '2 h 30 min',
    charger: '750 W portable charger',
    weightKg: 112,
    rearBrake: '130 mm drum',
  },
  {
    id: 'pro',
    name: 'Raahi E1 Pro',
    price: 124999,
    batteryKwh: 3.9,
    idcKm: 151,
    topKmh: 95,
    peakKw: 7,
    zeroTo40: 3.1,
    charge80: '3 h 10 min',
    charger: '950 W portable charger',
    weightKg: 118,
    rearBrake: '190 mm disc',
  },
]

// Shared by both variants
export const COMMON = [
  ['Seat height', '780 mm'],
  ['Under-seat storage', '34 litres (fits one full-face helmet)'],
  ['Ground clearance', '165 mm'],
  ['Tyres', '12-inch tubeless, front and rear'],
  ['Front brake', '220 mm disc with combined braking'],
  ['Battery protection', 'IP67, removable for service only'],
  ['Display', '5-inch colour TFT with turn-by-turn navigation'],
  ['Colours', 'Rani Pink, Khajrana Teal, Chalk White, Night Ink'],
  ['Vehicle warranty', '3 years or 40,000 km'],
  ['Battery warranty', '8 years or 80,000 km'],
]

// A 24 km demo loop through Indore. Distances are simplified for the ride on this page.
export const ROUTE_KM = 24
export const STOPS = [
  { km: 0, name: 'Rajwada', text: 'Start in the old city, past the palace gate.' },
  { km: 3, name: 'Sarafa Bazaar', text: 'Jewellers by day, food stalls by night. Stop-start traffic suits Eco.' },
  { km: 8, name: '56 Dukan', text: 'Fifty-six food shops in one lane, then the open stretch of AB Road.' },
  { km: 14, name: 'Vijay Nagar', text: 'Office towers and flyovers. Ride mode keeps up with traffic.' },
  { km: 20, name: 'Super Corridor', text: 'The widest road in the city: Sport mode and the full 95 km/h.' },
  { km: 24, name: 'Raahi Experience Centre', text: 'End of the loop, at the showroom’s fast charger.' },
]

export const CHARGE_STEPS = [
  { name: 'Open the under-seat lid', text: 'The charging port is under the seat, beside the helmet space. The scooter must be switched off.' },
  { name: 'Plug the charger into a wall socket', text: 'Use any earthed 6 A or 16 A home socket. No wallbox or electrician visit is needed.' },
  { name: 'Connect the scooter', text: 'Push the charger’s plug into the port until it clicks. The TFT shows the time left to 80% and to 100%.' },
  { name: 'Unplug when done', text: 'Charging stops on its own at 100%. For daily use, stopping at 80% is quicker and kinder to the battery.' },
]

export const DEFAULTS = { unitPrice: 7.5, petrolPrice: 106, petrolKmpl: 45 }

export const FAQ = [
  {
    q: 'How far does the Raahi E1 Pro really go on one charge?',
    a: 'About 120 km in Eco mode, 100 km in Ride mode and 78 km in Sport mode for a solo rider in city traffic. The 151 km figure is the claimed IDC test range, which is measured at low, steady speeds. A pillion cuts range by about a tenth.',
  },
  {
    q: 'Can I charge it at home?',
    a: 'Yes. The portable charger comes in the box and plugs into any earthed 6 A or 16 A home socket. The E1 Pro charges from 0 to 80% in 3 h 10 min and to 100% in about 4 h 20 min. The Raahi fast charger at the Experience Centre does 0 to 80% in 1 h 15 min.',
  },
  {
    q: 'How much does it cost to run?',
    a: 'At ₹7.50 per unit of electricity, a full charge of the E1 Pro costs about ₹30, or roughly 30 paise per km in Ride mode. A 45 km/l petrol scooter at ₹106 per litre costs about ₹2.36 per km. The range planner on this page works it out for your own daily distance and tariff.',
  },
  {
    q: 'Do I need a licence and registration?',
    a: 'Yes. Both variants go faster than 25 km/h, so you need a two-wheeler driving licence, registration and insurance, the same as for a petrol scooter. The showroom handles registration when you buy.',
  },
  {
    q: 'Is the price before or after subsidy?',
    a: 'The prices on this page are ex-showroom Indore, before any central or state subsidy. Subsidy rules change, so ask at the showroom for the on-road price on the day you book.',
  },
  {
    q: 'What happens when the battery runs low?',
    a: 'At 15% the TFT shows the nearest chargers. Below 5% the scooter limits itself to 25 km/h so you can still get home or to a charger.',
  },
  {
    q: 'Can I ride it in the rain?',
    a: 'Yes. The battery and motor are sealed to IP67 and the scooter is built for monsoon roads. Do not ride through water deeper than the level given in the owner’s manual.',
  },
  {
    q: 'How do I book a test ride?',
    a: 'Fill in the form on this page or call 0731 400 2020. Test rides run from the Experience Centre in Vijay Nagar, Indore. Bring your two-wheeler licence.',
  },
]

export const inr = (n) => '₹' + Math.round(n).toLocaleString('en-IN')
