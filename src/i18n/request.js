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

/**
 * Part files deep-merged into a namespace, so parallel builders never edit the same JSON:
 * messages/<locale>/<ns>/<part>.json (every listed part must exist in both locales, even as {}).
 */
export const PARTS = { common: ['offer-demo'], dashboard: ['home', 'setup'], tours: ['bookings', 'schedule', 'home-care', 'money', 'all-bookings', 'all-schedule', 'all-services', 'all-home-care', 'all-finance', 'all-reviews', 'all-settings', 'all-general'], bookings: ['requests', 'calendar', 'case', 'offers'], schedule: ['hours', 'leave'], services: ['catalog'], homeCare: ['dispatch', 'visit', 'practitioners', 'plans', 'vehicles', 'offers'], finance: ['settlements', 'invoices', 'payments'], reviews: ['list'], settings: ['org', 'team', 'money', 'prefs'], notifications: ['list'], help: ['center'] }

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v)
function deepMerge(a, b) {
  const out = { ...a }
  for (const [k, v] of Object.entries(b)) out[k] = isObj(v) && isObj(out[k]) ? deepMerge(out[k], v) : v
  return out
}

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale
  const base = (await import(`../../messages/${locale}.json`)).default
  const parts = await Promise.all(
    NAMESPACES.map(async (ns) => {
      let messages = (await import(`../../messages/${locale}/${ns}.json`)).default
      for (const part of PARTS[ns] ?? []) messages = deepMerge(messages, (await import(`../../messages/${locale}/${ns}/${part}.json`)).default)
      return [ns, messages]
    }),
  )
  return { locale, messages: { ...base, ...Object.fromEntries(parts) }, timeZone: 'Asia/Riyadh' }
})
