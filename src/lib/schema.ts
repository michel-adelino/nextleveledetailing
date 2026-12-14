import type { Area, Catalog } from '../types'

const ORIGIN = 'https://nextleveledetailing.com'

function phone(catalog: Catalog): string {
  const digits = catalog.settings.phone.replace(/\D/g, '')
  return `+${digits.length === 10 ? '1' : ''}${digits}`
}

export function cityGraphLd(catalog: Catalog, area: Area) {
  const cities = catalog.areas.filter((item) => item.active !== false)
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'AutomotiveBusiness',
        '@id': `${ORIGIN}/#business`,
        name: 'Next Level E-Detailing',
        url: `${ORIGIN}/`,
        telephone: phone(catalog),
        description:
          'Eco-friendly, zero-runoff, battery-powered luxury mobile detailing for the Westside and South Bay coast.',
        areaServed: cities.map((item) => ({ '@type': 'City', name: item.name })),
        priceRange: '$$$',
      },
      {
        '@type': 'Service',
        name: `Mobile detailing in ${area.name}`,
        serviceType: 'Mobile auto detailing',
        provider: { '@id': `${ORIGIN}/#business` },
        areaServed: { '@type': 'City', name: area.name },
        url: `${ORIGIN}/areas/${area.slug}`,
      },
      {
        '@type': 'FAQPage',
        mainEntity: area.faqs.map((faq) => ({
          '@type': 'Question',
          name: faq.q,
          acceptedAnswer: { '@type': 'Answer', text: faq.a },
        })),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${ORIGIN}/` },
          { '@type': 'ListItem', position: 2, name: 'Service areas', item: `${ORIGIN}/#corridors` },
          { '@type': 'ListItem', position: 3, name: area.name, item: `${ORIGIN}/areas/${area.slug}` },
        ],
      },
    ],
  }
}

export function businessLd(catalog: Catalog, areaName?: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'AutomotiveBusiness',
    name: 'Next Level E-Detailing',
    url: 'https://nextleveledetailing.com/',
    telephone: `+${catalog.settings.phone.replace(/\D/g, '').length === 10 ? '1' : ''}${catalog.settings.phone.replace(/\D/g, '')}`,
    description:
      'Eco-friendly, zero-runoff, battery-powered luxury mobile detailing for the Westside and South Bay coast.',
    address: {
      '@type': 'PostalAddress',
      addressLocality: areaName || 'Los Angeles',
      addressRegion: 'CA',
      addressCountry: 'US',
    },
    areaServed: areaName ? areaName : catalog.areas.map((area) => area.name),
    priceRange: '$$$',
  }
}

export function faqLd(catalog: Catalog) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: catalog.faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.q,
      acceptedAnswer: { '@type': 'Answer', text: faq.a },
    })),
  }
}
