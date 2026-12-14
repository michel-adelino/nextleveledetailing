import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import { CITY_SLUGS, SERVICE_SLUGS } from './src/data/launch-routes.ts'
import { renderSitemap } from './src/lib/sitemap.ts'

const root = path.dirname(fileURLToPath(import.meta.url))

function writeSitemap() {
  return {
    name: 'write-sitemap',
    apply: 'build' as const,
    buildStart() {
      const xml = renderSitemap({
        services: SERVICE_SLUGS.map((slug) => ({ slug })),
        cities: CITY_SLUGS.map((slug) => ({ slug })),
      })
      fs.writeFileSync(path.join(root, 'public/sitemap.xml'), xml)
    },
  }
}

export default defineConfig({
  plugins: [react(), writeSitemap()],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
