export const SITE_ORIGIN = 'https://nextleveledetailing.com'

export function renderSitemap(input: {
  origin?: string
  services: { slug: string }[]
  cities: { slug: string }[]
}): string {
  const origin = (input.origin || SITE_ORIGIN).replace(/\/$/, '')
  const paths = [
    '/',
    '/book',
    '/club',
    ...input.services.map((item) => `/services/${item.slug}`),
    ...input.cities.map((item) => `/areas/${item.slug}`),
  ]
  const urls = paths
    .map((path) => `  <url><loc>${origin}${path}</loc></url>`)
    .join('\n')
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`
}
