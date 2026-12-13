import { getRequestConfig } from 'next-intl/server'
import { hasLocale } from 'next-intl'
import { routing } from './routing'

/**
 * Messages = messages/<locale>.json (app, ds) + one file per namespace in messages/<locale>/<ns>.json,
 * so each module's builder owns its own file. Every namespace file must exist (even as {}).
 */
export const NAMESPACES = [
  'common', 'shell', 'dashboard', 'bookings', 'schedule', 'services', 'homeCare', 'finance', 'reviews', 'settings', 'notifications', 'help', 'tours',
]

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale
  const base = (await import(`../../messages/${locale}.json`)).default
  const parts = await Promise.all(NAMESPACES.map((ns) => import(`../../messages/${locale}/${ns}.json`).then((m) => [ns, m.default])))
  return { locale, messages: { ...base, ...Object.fromEntries(parts) }, timeZone: 'Asia/Riyadh' }
})
