import { describe, expect, it } from 'vitest'
import { CITY_SLUGS, SERVICE_SLUGS } from '../data/launch-routes'
import { SEED } from '../data/seed'
import { cityGraphLd } from './schema'
import { renderSitemap } from './sitemap'

describe('sitemap', () => {
  it('matches the launch menu the build writes', () => {
    const services = [...SEED.packages, ...SEED.singles].filter((item) => item.active).map((item) => item.slug)
    const cities = SEED.areas.filter((area) => area.active).map((area) => area.slug)
    expect(services).toEqual([...SERVICE_SLUGS])
    expect(cities).toEqual([...CITY_SLUGS])
  })

  it('lists active services, cities, and the main pages', () => {
    const xml = renderSitemap({
      services: [...SEED.packages, ...SEED.singles].filter((item) => item.active),
      cities: SEED.areas.filter((area) => area.active),
    })
    expect(xml.startsWith('<?xml')).toBe(true)
    expect(xml).toContain('/book')
    expect(xml).toContain('/club')
    expect(xml).toContain('/areas/santa-monica')
    expect(xml).toContain('/services/diamond')
    expect(xml).not.toContain('<loc></loc>')
  })
})

describe('city JSON-LD', () => {
  it('parses and includes the city-page types without a street address', () => {
    const area = SEED.areas[0]
    if (!area) throw new Error('missing city')
    const data = cityGraphLd(SEED, area)
    const again = JSON.parse(JSON.stringify(data)) as typeof data
    const types = again['@graph'].map((node) => node['@type'])
    expect(types).toEqual(['AutomotiveBusiness', 'Service', 'FAQPage', 'BreadcrumbList'])
    const business = JSON.stringify(again['@graph'][0])
    expect(business).not.toContain('streetAddress')
    expect(business).toContain('areaServed')
  })
})
