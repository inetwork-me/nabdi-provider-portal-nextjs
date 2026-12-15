import { access } from './roles'
import { foldSearch } from './specialties'

/**
 * Help centre rules (Wave 6 map §6.8–§6.9, §7.7, Q18–Q23). Pure.
 */
export { foldSearch }
export const HELP_TOPICS = ['bookings', 'schedule', 'services', 'homeCare', 'finance', 'settings']
export const TOPIC_ICONS = { bookings: 'calendar-1', schedule: 'clock', services: 'tag', homeCare: 'routing-2', finance: 'wallet-money', settings: 'setting-2' }
/** Popular chips (4; 3 at 768) and the FAQ rows (5) → article ids. */
export const CHIPS = [
  { key: 'acceptBooking', articleId: 'accept-booking' },
  { key: 'checkIn', articleId: 'check-in' },
  { key: 'refunds', articleId: 'refunds' },
  { key: 'addUser', articleId: 'add-user' },
]
export const FAQ = [
  { key: 'settlement', articleId: 'settlement' },
  { key: 'noReply', articleId: 'no-reply' },
  { key: 'checkIn', articleId: 'check-in' },
  { key: 'priceReview', articleId: 'price-review' },
  { key: 'negativeReview', articleId: 'negative-review' },
]
/**
 * The 4 drawn tours of the Wave 6 Help card (Q20), with the flow that decides who sees them (full access; null =
 * everyone). Wave 7: the tour registry is `src/lib/domain/tours.js` (33 tours, flow keys); these Wave 6 keys are
 * aliases there (TOUR_ALIASES) and this list only feeds helpPage().tours until builder B moves the card to
 * helpPage().tourCard. Don't add to it.
 */
export const TOURS = [
  { key: 'firstDay', flow: null, minutes: 3, audience: 'everyone', href: '/' },
  { key: 'acceptBooking', flow: 'reply-request', minutes: 2, audience: 'adminFrontDesk', href: '/bookings' },
  { key: 'treatmentPlan', flow: 'case-plan', minutes: 4, audience: 'doctor', href: '/bookings' },
  { key: 'dispatch', flow: 'dispatch', minutes: 3, audience: 'coordinator', href: '/home-care' },
]
export const TOUR_KEYS = TOURS.map((t) => t.key)
export const toursFor = (role) => TOURS.filter((t) => !t.flow || access(role, t.flow) === 'full')

/**
 * Search (§7.7): folded title + lead + keywords (AR + EN). An article matches when at least half of the query words
 * (2+ letters) appear; best matches first. «كيف أغيّر سعر خدمة» → price-review first.
 */
export function searchArticles(articles, query) {
  const words = [...new Set(foldSearch(query).split(' ').filter((w) => w.length > 1))]
  if (!words.length) return []
  const hay = (a) => foldSearch([a.title?.ar, a.title?.en, a.lead?.ar, a.lead?.en, ...(a.keywords ?? [])].join(' '))
  const need = Math.max(1, Math.ceil(words.length / 2))
  return articles
    .map((a, i) => ({ a, i, score: words.filter((w) => hay(a).includes(w)).length }))
    .filter((x) => x.score >= need)
    .sort((x, y) => y.score - x.score || x.i - y.i)
    .map((x) => x.a)
}

// Support tickets (§7.7)
export const TICKET_MIN = 10
export const TICKET_MAX = 1000
export const IMAGE_TYPES = ['image/png', 'image/jpeg']
export const IMAGE_MAX_BYTES = 5 * 1024 * 1024
export const TICKET_STATUSES = ['in-review', 'solved']
export const nextTicketId = (seq) => `NB-T-${seq + 1}`
