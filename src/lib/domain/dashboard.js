import { addDays } from '@/lib/dates'
import { reviewerName } from './reviews'

/**
 * Dashboard rules (Wave 7 map §2, §6.1, Q2–Q16; WAVE7_PLUMBING D2–D7). Pure: src/lib/server/dashboard.js feeds them
 * the store rows. Copy lives in messages/<l>/dashboard/*.json (builder A).
 */

// ── Greeting (Q27): Riyadh hour < 12 → «صباح الخير», else «مساء الخير».
export const greetingKey = (nowIso) => (Number(new Date(Date.parse(nowIso) + 3 * 3600000).toISOString().slice(11, 13)) < 12 ? 'morning' : 'evening')

// ── 7-day chart (Q2): oldest → today; a day closed in every branch in scope reads «مقفل».
export const CHART_DAYS = 7
export const lastDays = (today, n = CHART_DAYS) => Array.from({ length: n }, (_, i) => addDays(today, i - (n - 1)))
export const weekdayOf = (date) => new Date(`${date}T12:00:00Z`).getUTCDay()
/**
 * chartFrom(bookings (not cancelled, in scope), days, closed: Set(date)) →
 * { days: [{ date, weekday, today, closed, nabdi, online, walkin, total }], total, shares: { nabdi, online, walkin } (%,
 *   computed from the 7 days, largest-remainder so they add up to 100; null with 0 bookings), todayCount }
 */
export function chartFrom(bookings, days, closed = new Set()) {
  const today = days[days.length - 1]
  const rows = days.map((date) => {
    const mine = bookings.filter((b) => b.startsAt.slice(0, 10) === date && b.status !== 'cancelled')
    const by = (c) => mine.filter((b) => b.channel === c).length
    return { date, weekday: weekdayOf(date), today: date === today, closed: closed.has(date) && mine.length === 0, nabdi: by('nabdi'), online: by('online'), walkin: by('walkin'), total: mine.length }
  })
  const total = rows.reduce((n, d) => n + d.total, 0)
  const sums = { nabdi: 0, online: 0, walkin: 0 }
  for (const d of rows) for (const k of Object.keys(sums)) sums[k] += d[k]
  return { days: rows, total, shares: total ? percentShares(sums, total) : null, todayCount: rows[rows.length - 1].total }
}
/** Whole percentages that add up to 100 (largest remainder). */
export function percentShares(counts, total) {
  const keys = Object.keys(counts)
  const raw = keys.map((k) => ({ k, v: (counts[k] * 100) / total }))
  const out = Object.fromEntries(raw.map((x) => [x.k, Math.floor(x.v)]))
  let left = 100 - Object.values(out).reduce((a, b) => a + b, 0)
  for (const x of [...raw].sort((a, b) => (b.v % 1) - (a.v % 1))) {
    if (left <= 0) break
    out[x.k]++
    left--
  }
  return out
}

// ── Today's appointments (Q8): the not-finished bookings of today, by time, 6 rows.
export const TODAY_ROWS = 6
export const openToday = (rows) => rows.filter((b) => !['done', 'cancelled'].includes(b.status)).sort((a, b) => a.startsAt.localeCompare(b.startsAt) || a.id.localeCompare(b.id))

// ── Home care practitioners (Q9): late first, then by load (done / total) descending; 3 shown.
export const PRACTITIONER_ROWS = 3
export function topPractitioners(cards, visitRows, n = PRACTITIONER_ROWS) {
  const rows = cards.map((p) => {
    const mine = visitRows.filter((v) => v.practitioner?.id === p.id)
    const done = mine.filter((v) => v.status === 'done').length
    return { ...p, today: { done, total: mine.length, limit: p.load?.limit ?? null } }
  })
  const ratio = (p) => (p.today.total ? p.today.done / p.today.total : 0)
  return rows
    .filter((p) => p.today.total > 0 || p.live?.key === 'late')
    .sort((a, b) => (b.live?.key === 'late') - (a.live?.key === 'late') || ratio(b) - ratio(a) || b.today.total - a.today.total || a.id.localeCompare(b.id))
    .slice(0, n)
}

// ── Alerts «يحتاج انتباهك» (Q12, Q13): max 5, danger → warning → success.
export const ALERT_KINDS = {
  conflict: { tone: 'destructive', icon: 'danger' },
  paused: { tone: 'warning', icon: 'timer-1' },
  refund: { tone: 'warning', icon: 'empty-wallet' },
  reviews: { tone: 'warning', icon: 'star-1' },
  service: { tone: 'success', icon: 'tick-circle' },
}
export const ALERT_ORDER = Object.keys(ALERT_KINDS)
export const MAX_ALERTS = 5
const TONE_RANK = { destructive: 0, warning: 1, success: 2 }
export const sortAlerts = (rows) =>
  [...rows].sort((a, b) => TONE_RANK[ALERT_KINDS[a.kind].tone] - TONE_RANK[ALERT_KINDS[b.kind].tone] || ALERT_ORDER.indexOf(a.kind) - ALERT_ORDER.indexOf(b.kind)).slice(0, MAX_ALERTS)
/** «منيرة غ.» / "Munira G." from a { ar, en } name (as the drawn «فهد س.»). */
export const shortName = (name) => (name ? { ar: reviewerName(name.ar), en: reviewerName(name.en) } : null)

// ── Empty / setup (Q16): 5 steps, the first 4 required; Empty shows until those 4 are done.
export const SETUP_STEPS = [
  { key: 'facility', href: '/settings', required: true },
  { key: 'services', href: '/services', required: true },
  { key: 'schedule', href: '/schedule', required: true },
  { key: 'bank', href: '/settings/bank', required: true },
  { key: 'team', href: '/settings/users', required: false },
]
/**
 * setupState({ org, services, schedules, users }) → { steps: [{ key, href, required, done }], done (count of 5), total 5,
 *   complete (the 4 required done), next (first not-done key | null) }
 *   facility: name + MOH licence + a contact (e-mail / phone; the logo is optional, Taiba has none) · services: ≥ 1 approved (live / price-review, not deleted) ·
 *   schedule: a branch with ≥ 1 open working day · bank: verified account · team: > 1 active user.
 */
export function setupState({ org, services = [], schedules = [], users = [] }) {
  const has = {
    facility: Boolean(org?.name && org?.mohLicence && (org?.email || org?.phone)), // logo optional: the seed has none (initial tile)
    services: services.some((x) => !x.deletedAt && ['live', 'price-review'].includes(x.status)),
    schedule: schedules.some((w) => (w.days ?? []).some((d) => d.open)),
    bank: Boolean(org?.bank?.verifiedAt),
    team: users.filter((u) => (u.status ?? 'active') === 'active').length > 1,
  }
  const steps = SETUP_STEPS.map((x) => ({ ...x, done: has[x.key] }))
  return {
    steps,
    done: steps.filter((x) => x.done).length,
    total: steps.length,
    complete: steps.filter((x) => x.required).every((x) => x.done),
    next: steps.find((x) => !x.done)?.key ?? null,
  }
}

/** Empty help card «أكثر الأسئلة عند البداية» (Q28) → Help articles, opened with /help?article=<id>. */
export const SETUP_FAQ = [
  { key: 'addService', articleId: 'price-review' },
  { key: 'commission', articleId: 'commission' },
  { key: 'settlement', articleId: 'settlement' },
]
export const articleHref = (id) => `/help?article=${encodeURIComponent(id)}`
