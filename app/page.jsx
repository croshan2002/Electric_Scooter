import Experience from '@/components/Experience'
import { SITE_URL, BRAND, VARIANTS, COMMON, CHARGE_STEPS, FAQ, LAST_UPDATED } from '@/lib/content'
import { rangeKm } from '@/lib/range'

function jsonLd() {
  const org = { '@id': `${SITE_URL}/#org` }
  const address = {
    '@type': 'PostalAddress',
    streetAddress: BRAND.street,
    addressLocality: BRAND.city,
    addressRegion: BRAND.region,
    postalCode: BRAND.postcode,
    addressCountry: BRAND.country,
  }
  const common = COMMON.map(([name, value]) => ({ '@type': 'PropertyValue', name, value }))
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${SITE_URL}/#org`,
        name: BRAND.name,
        legalName: BRAND.legal,
        url: SITE_URL,
        logo: `${SITE_URL}/icon.svg`,
        email: BRAND.email,
        telephone: BRAND.phone,
        address,
      },
      {
        '@type': 'MotorcycleDealer',
        '@id': `${SITE_URL}/#showroom`,
        name: `${BRAND.showroom}, ${BRAND.city}`,
        parentOrganization: org,
        url: `${SITE_URL}/#test-ride`,
        telephone: BRAND.phone,
        address,
        geo: { '@type': 'GeoCoordinates', latitude: BRAND.geo.lat, longitude: BRAND.geo.lng },
        openingHoursSpecification: [
          { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], opens: '10:00', closes: '20:00' },
          { '@type': 'OpeningHoursSpecification', dayOfWeek: 'Sunday', opens: '11:00', closes: '18:00' },
        ],
        priceRange: '₹99,999–₹1,24,999',
      },
      {
        '@type': 'ProductGroup',
        '@id': `${SITE_URL}/#e1`,
        name: BRAND.product,
        description: BRAND.summary,
        brand: { '@type': 'Brand', name: BRAND.name },
        manufacturer: org,
        category: 'Electric scooter',
        image: `${SITE_URL}/opengraph-image`,
        productGroupID: 'raahi-e1',
        variesBy: 'https://schema.org/model',
        additionalProperty: common,
        hasVariant: VARIANTS.map((v) => ({
          '@type': ['Product', 'Motorcycle'],
          '@id': `${SITE_URL}/#${v.id}`,
          name: v.name,
          model: v.name,
          sku: `RAAHI-${v.id.toUpperCase()}`,
          brand: { '@type': 'Brand', name: BRAND.name },
          fuelType: 'Electric',
          speed: { '@type': 'QuantitativeValue', maxValue: v.topKmh, unitCode: 'KMH' },
          weightTotal: { '@type': 'QuantitativeValue', value: v.weightKg, unitCode: 'KGM' },
          accelerationTime: { '@type': 'QuantitativeValue', value: v.zeroTo40, unitCode: 'SEC', valueReference: { '@type': 'QuantitativeValue', value: '0–40', unitCode: 'KMH' } },
          additionalProperty: [
            { '@type': 'PropertyValue', name: 'Battery capacity', value: v.batteryKwh, unitCode: 'KWH' },
            { '@type': 'PropertyValue', name: 'Claimed range (IDC)', value: v.idcKm, unitCode: 'KMT' },
            { '@type': 'PropertyValue', name: 'Real-world range, Ride mode', value: Math.round(rangeKm(v.id, 'ride')), unitCode: 'KMT' },
            { '@type': 'PropertyValue', name: 'Motor peak power', value: v.peakKw, unitCode: 'KWT' },
            { '@type': 'PropertyValue', name: 'Home charging 0–80%', value: v.charge80 },
          ],
          offers: {
            '@type': 'Offer',
            price: v.price,
            priceCurrency: 'INR',
            availability: 'https://schema.org/InStock',
            itemCondition: 'https://schema.org/NewCondition',
            seller: { '@id': `${SITE_URL}/#showroom` },
            areaServed: { '@type': 'City', name: BRAND.city },
          },
        })),
      },
      {
        '@type': 'HowTo',
        '@id': `${SITE_URL}/#charging`,
        name: 'How to charge a Raahi E1 at home',
        totalTime: 'PT3H10M',
        tool: [{ '@type': 'HowToTool', name: 'Raahi portable charger (in the box)' }, { '@type': 'HowToTool', name: 'Earthed 6 A or 16 A home socket' }],
        step: CHARGE_STEPS.map((s, i) => ({ '@type': 'HowToStep', position: i + 1, name: s.name, text: s.text, url: `${SITE_URL}/#charging` })),
      },
      { '@type': 'WebSite', '@id': `${SITE_URL}/#website`, url: SITE_URL, name: BRAND.product, publisher: org, inLanguage: 'en-IN' },
      {
        '@type': 'WebPage',
        '@id': `${SITE_URL}/#webpage`,
        url: SITE_URL,
        name: 'Raahi E1 electric scooter',
        isPartOf: { '@id': `${SITE_URL}/#website` },
        about: { '@id': `${SITE_URL}/#e1` },
        dateModified: LAST_UPDATED,
        inLanguage: 'en-IN',
      },
      { '@type': 'FAQPage', '@id': `${SITE_URL}/#faq`, mainEntity: FAQ.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) },
    ],
  }
}

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd()).replace(/</g, '\\u003c') }} />
      <Experience />
    </>
  )
}
