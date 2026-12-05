import type { Catalog } from '../types'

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
