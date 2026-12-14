import createNextIntlPlugin from 'next-intl/plugin'

const withNextIntl = createNextIntlPlugin('./src/i18n/request.js')

// Brief §5c route names → the routes built from the Figma map (WAVE1_MAP §2). Both spellings keep working.
const ALIASES = [
  ['/bookings/requests', '/bookings'],
  ['/schedule/working-days', '/schedule'],
  ['/schedule/doctors/:id', '/schedule/staff/:id'],
  ['/home-care/dispatch', '/home-care'],
  ['/settings/facility', '/settings'],
  ['/pay/:id', '/bookings/cases/:id/pay'],
]

/** @type {import('next').NextConfig} */
const nextConfig = {
  async redirects() {
    return ALIASES.flatMap(([from, to]) => [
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
