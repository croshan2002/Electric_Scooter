import { BRAND, LAST_UPDATED } from '@/lib/content'

export default function Footer() {
  const date = new Date(LAST_UPDATED).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })
  return (
    <footer className="footer">
      <p className="footer__mark" aria-hidden="true">
        Raahi
      </p>
      <p>
        {BRAND.legal}, {BRAND.street}, {BRAND.city} {BRAND.postcode}, {BRAND.region}. Write to <a href={`mailto:${BRAND.email}`}>{BRAND.email}</a> or call{' '}
        <a href={`tel:${BRAND.phone}`}>{BRAND.phoneDisplay}</a>.
      </p>
      <p>
        Page last updated <time dateTime={LAST_UPDATED}>{date}</time>. Concept site for a fictional scooter brand, built with Next.js, React Three Fiber and GSAP.
      </p>
    </footer>
  )
}
