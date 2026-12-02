import '@fontsource-variable/unbounded/wght.css'
import '@fontsource-variable/albert-sans/wght.css'
import './globals.css'
import { SITE_URL, BRAND } from '@/lib/content'

const title = 'Raahi E1 electric scooter: 151 km range, 95 km/h, from ₹99,999 | Indore'
const description =
  'Raahi E1 and E1 Pro electric scooters from Indore. Up to 3.9 kWh battery, about 120 km real-world range, 95 km/h top speed, home charging in 3 h 10 min. Ride a 24 km loop through Indore in 3D, plan your range and book a test ride.'

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: title, template: `%s | ${BRAND.name}` },
  description,
  applicationName: BRAND.product,
  keywords: ['electric scooter Indore', 'Raahi E1', 'electric scooter range', 'EV scooter price Indore', 'electric scooter test ride Indore'],
  alternates: { canonical: '/' },
  openGraph: { type: 'website', url: '/', siteName: BRAND.product, title, description, locale: 'en_IN' },
  twitter: { card: 'summary_large_image', title, description },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 } },
  category: 'Vehicles',
}

export const viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#e6ecef' },
    { media: '(prefers-color-scheme: dark)', color: '#0d1122' },
  ],
}

const themeScript = `(function(){var t;try{t=localStorage.getItem('raahi-theme')}catch(e){}
if(t!=='light'&&t!=='dark')t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';
document.documentElement.dataset.theme=t;})()`

export default function RootLayout({ children }) {
  return (
    <html lang="en-IN" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  )
}
