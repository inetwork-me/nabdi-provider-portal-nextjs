import { fileURLToPath } from 'node:url'
import createNextIntlPlugin from 'next-intl/plugin'
import { ROUTE_ALIASES } from './src/lib/route-aliases.mjs'

const withNextIntl = createNextIntlPlugin('./src/i18n/request.js')

// `npm run build:pages` → a static export for GitHub Pages (plain files under a base path, no server). The portal's
// server code then runs in the browser (src/lib/static/*): scripts/static-loader.cjs points the server-only modules it
// imports to browser stand-ins. scripts/build-pages.mjs explains the rest.
const staticExport = process.env.NEXT_PUBLIC_STATIC_EXPORT === '1'
const staticLoader = fileURLToPath(new URL('./scripts/static-loader.cjs', import.meta.url))

/** @type {import('next').NextConfig} */
const nextConfig = staticExport
  ? {
      output: 'export',
      basePath: process.env.NEXT_PUBLIC_BASE_PATH || undefined,
      // /ar/bookings/ → /ar/bookings/index.html (GitHub Pages serves a folder's index.html)
      trailingSlash: true,
      images: { unoptimized: true },
      devIndicators: false,
      turbopack: {
        rules: {
          '*.css': { loaders: ['@tailwindcss/turbopack'], as: '*.css' },
          '*.js': { condition: { not: 'foreign' }, loaders: [staticLoader] },
          '*.jsx': { condition: { not: 'foreign' }, loaders: [staticLoader] },
        },
      },
    }
  : {
      async redirects() {
        return ROUTE_ALIASES.flatMap(([from, to]) => [
          { source: from, destination: to, permanent: false },
          { source: `/:locale(ar|en)${from}`, destination: `/:locale${to}`, permanent: false },
        ])
      },
      cacheComponents: true,
      partialPrefetching: true,
      turbopack: {
        rules: {
          '*.css': {
            loaders: ['@tailwindcss/turbopack'],
            as: '*.css',
          },
        },
      },
    }

export default withNextIntl(nextConfig)
