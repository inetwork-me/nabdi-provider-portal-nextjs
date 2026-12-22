import 'server-only'
import { readCollection, updateCollection } from './store'
import { check, insertRow, patchRow } from './booking-actions'
import { outbox } from './schedule-actions'
import { isOrgAdmin } from '@/lib/domain/settings'
import { personalDataIn } from '@/lib/domain/reviews'
import {
  CHIPS, FAQ, HELP_TOPICS, IMAGE_MAX_BYTES, IMAGE_TYPES, TICKET_MAX, TICKET_MIN, TOPIC_ICONS, nextTicketId,
  searchArticles as search, toursFor as legacyToursFor,
} from '@/lib/domain/help'
import { SUPPORT_PHONE } from '@/lib/domain/settings'
import {
  TOUR_BY_KEY, TOUR_MODULES, fillRoute, normalizeTourKey, stepsFor, suggestedFor, tokensOf, tourAccess, tourProgress, tourRoles, toursFor,
} from '@/lib/domain/tours'
import { access } from '@/lib/domain/roles'
import { shiftConflicts } from '@/lib/domain/availability'
import { weekStart } from '@/lib/domain/settlement'
import { nowFor } from './clock'
import { scopeIds } from './bookings'
import { dashboardRedirect } from './dashboard'
import { ownVehicleCode } from './vehicles'
import { outOfServiceOn } from '@/lib/domain/coverage'

/**
 * Help centre reads + writes (Wave 6 map §6.8–§6.9, §7.7, Q18–Q23). Pages pass `await getSession()`.
 *
 * helpPage(s) → {
 *   topics: [{ key, icon, count (= articles.length), articles: [{ id, title, readMin }] (the topic's articles) }],
 *   chips: [{ key, articleId }] (4), faq: [{ key, articleId, title }] (5), tours: [{ key, minutes, audience, href,
 *   pending (this user started it) }] (Wave 6 card, by role — legacy, Wave 6 keys; builder B moves to tourCard),
 *   tourCard: TourCard (Wave 7, Q20 — see tourCardFor), tickets: TicketRow[] (ticketsFor), supportPhone,
 *   branches: [{ id, name }] (the user's, for the Support dialog), branchId (the working branch), feedback: { [articleId]:
 *   'yes'|'no' } (this user's votes: the Article sheet shows «شكرًا» instead of the buttons) }
 * articleById(id) → Article { id, topic, readMin, title, lead, steps[], note, related[] } | null
 * searchArticles(query) → Article[] (best first; [] = «ما لقينا شي…»)
 * ticketsFor(s) → admin on all branches: the org's tickets; others: their own. Newest first.
 *   TicketRow = { id, subject {ar,en}|null, text|null, topic, branchId, by: { id, name }, openedAt, status, attachment }
 */
const titleOf = (a) => ({ id: a.id, title: a.title, readMin: a.readMin })

export async function helpPage(s) {
  const [articles, feedback] = await Promise.all([readCollection('helpArticles'), readCollection('helpFeedback')])
  const byId = new Map(articles.map((a) => [a.id, a]))
  const pending = tourProgress(s.user?.prefs).pending
  return {
    // v1.1 review: the card count is the articles the sheet lists (the stored catalogue count could open a short list).
    topics: HELP_TOPICS.map((k) => {
      const list = articles.filter((a) => a.topic === k).map(titleOf)
      return { key: k, icon: TOPIC_ICONS[k], count: list.length, articles: list }
    }),
    chips: CHIPS,
    faq: FAQ.map((f) => ({ ...f, title: byId.get(f.articleId)?.title ?? null })),
    tours: legacyToursFor(s.role).map((t) => ({ key: t.key, minutes: t.minutes, audience: t.audience, href: t.href, pending: pending === normalizeTourKey(t.key) })),
    tourCard: tourCardFor(s),
    tickets: await ticketsFor(s),
    supportPhone: SUPPORT_PHONE,
    branches: s.branches.map((b) => ({ id: b.id, name: b.short ?? b.name })),
    branchId: s.branch?.id ?? null,
    feedback: Object.fromEntries(feedback.filter((f) => f.userId === s.user?.id).map((f) => [f.articleId, f.helpful ? 'yes' : 'no'])),
  }
}
export async function articleById(id) {
  const articles = await readCollection('helpArticles')
  return articles.find((a) => a.id === id) ?? null
}
export async function searchArticles(query) {
  return search(await readCollection('helpArticles'), String(query ?? '').slice(0, 200))
}
export async function ticketsFor(s) {
  const [tickets, users] = await Promise.all([readCollection('tickets'), readCollection('users')])
  const all = isOrgAdmin(s.user, s.role)
  return tickets
    .filter((t) => all || t.by === s.user?.id)
    .sort((a, b) => b.openedAt.localeCompare(a.openedAt) || b.id.localeCompare(a.id))
    .map((t) => {
      const u = users.find((x) => x.id === t.by)
      return { ...t, by: u ? { id: u.id, name: u.name } : { id: t.by, name: null } }
    })
}

// ── Actions (route files under src/app/api/actions/help/*) ─────────────────────────────────────────────────────
/**
 * help/ticket { topic (HELP_TOPICS, 422 topicRequired), branchId (the user's, 422 branchRequired), text (10–1000:
 * 422 textRequired / tooShort / tooLong; mobile / ID / email → 422 personalData), image? {name,size,type} (PNG / JPG
 * ≤ 5 MB: 422 imageType / imageTooBig) } → a ticket NB-T-<settings.ticketSeq + 1> 'in-review' at the top of «تذاكركم».
 * → { ticket }
 */
export async function openTicket({ body, s, now, user }) {
  check(HELP_TOPICS.includes(body.topic), 'topicRequired', 422)
  check(typeof body.branchId === 'string' && s.branches.some((b) => b.id === body.branchId), 'branchRequired', 422)
  const text = typeof body.text === 'string' ? body.text.trim() : ''
  check(text.length > 0, 'textRequired', 422)
  check(text.length >= TICKET_MIN, 'tooShort', 422)
  check(text.length <= TICKET_MAX, 'tooLong', 422)
  check(!personalDataIn(text), 'personalData', 422)
  let attachment = null
  if (body.image != null) {
    const f = body.image
    check(f && typeof f === 'object' && typeof f.name === 'string' && f.name.length <= 200 && Number.isFinite(f.size) && f.size > 0, 'invalidBody')
    check(IMAGE_TYPES.includes(f.type), 'imageType', 422)
    check(f.size <= IMAGE_MAX_BYTES, 'imageTooBig', 422)
    attachment = { name: f.name, size: f.size, type: f.type }
  }
  let id
  await updateCollection('settings', (st) => {
    id = nextTicketId(st.ticketSeq ?? 30454)
    return { ...st, ticketSeq: (st.ticketSeq ?? 30454) + 1 }
  })
  const row = { id, subject: null, text, topic: body.topic, branchId: body.branchId, by: user.id, openedAt: now, status: 'in-review', attachment }
  await insertRow('tickets', row)
  await outbox([{ at: now, kind: 'support-ticket', ref: id, to: { nabdi: 'support' }, channels: ['email'] }])
  return { ticket: { ...row, by: { id: user.id, name: user.name } } }
}
/** help/feedback { articleId, helpful: bool } — one vote per user and article (409 alreadyVoted). → { articleId, helpful } */
export async function articleFeedback({ body, now, user }) {
  check(typeof body.articleId === 'string' && typeof body.helpful === 'boolean', 'invalidBody')
  check(await articleById(body.articleId), 'notFound')
  const rows = await readCollection('helpFeedback')
  check(!rows.some((f) => f.userId === user.id && f.articleId === body.articleId), 'alreadyVoted', 409)
  await insertRow('helpFeedback', { id: `HF-${String(rows.length + 1).padStart(4, '0')}`, articleId: body.articleId, userId: user.id, helpful: body.helpful, at: now })
  return { articleId: body.articleId, helpful: body.helpful }
}
// ── Guided tours (Wave 7, map §2.9, §6.3, Q18–Q25; registry src/lib/domain/tours.js) ─────────────────────────────
/**
 * tourCardFor(s) → the Help tours card + «كل الجولات (N)» Sheet (Q20):
 * { suggested: TourRow[4], groups: [{ module, tours: TourRow[] }] (TOUR_MODULES order, empty groups dropped), total,
 *   pending: key|null }
 * TourRow = { key, id, module, minutes, steps (this role's count), roles: [{ role, scope }] (Q19 badges), scope (this
 *   role's partial: null | 'own' | 'request-only' | 'home-services' | 'open-case-only'), done (bool), doneAt, pending }
 */
export function tourCardFor(s) {
  const p = tourProgress(s.user?.prefs)
  const opts = { hiddenModules: s.hiddenModules ?? [] }
  const row = (t) => {
    const a = tourAccess(s.role, t)
    return {
      key: t.key, id: t.id, module: t.module, minutes: t.minutes, steps: stepsFor(t, s.role).length, roles: tourRoles(t.key),
      scope: a === 'full' ? null : a, done: Boolean(p.done[t.key]), doneAt: p.done[t.key] ?? null, pending: p.pending === t.key,
    }
  }
  const mine = toursFor(s.role, opts)
  return {
    suggested: suggestedFor(s.role, opts).map(row),
    groups: TOUR_MODULES.map((m) => ({ module: m, tours: mine.filter((t) => t.module === m).map(row) })).filter((g) => g.tours.length),
    total: mine.length,
    pending: p.pending,
  }
}

/** Live values of the route tokens a tour needs (TOUR_TOKENS in tours.js), in the session's branch scope. */
async function tokenValues(s, user, tokens) {
  const want = new Set(tokens)
  if (!want.size) return {}
  const now = nowFor(s.settings)
  const today = now.slice(0, 10)
  const ids = new Set(scopeIds(s))
  const mine = (r) => ids.has(r.branchId)
  const out = {}
  const need = (...keys) => keys.some((k) => want.has(k))
  if (need('booking')) {
    const rows = (await readCollection('bookings')).filter((b) => mine(b) && ['confirmed', 'rescheduled'].includes(b.status) && Date.parse(b.startsAt) >= Date.parse(now))
    out.booking = rows.sort((a, b) => a.startsAt.localeCompare(b.startsAt))[0]?.id ?? null
  }
  if (need('case', 'payCase')) {
    const cases = (await readCollection('cases')).filter((c) => mine(c) && ['draft', 'sent'].includes(c.status)).sort((a, b) => b.openedAt.localeCompare(a.openedAt))
    out.case = cases[0]?.id ?? null
    if (want.has('payCase')) {
      const pays = (await readCollection('payments')).filter((x) => mine(x) && x.status === 'pending' && x.caseId)
      out.payCase = pays.find((x) => cases.some((c) => c.id === x.caseId))?.caseId ?? out.case
    }
  }
  if (need('conflictWeek')) {
    const shifts = (await readCollection('shifts')).filter((x) => x.date >= today)
    const dates = shiftConflicts(shifts).filter(({ a, b }) => ids.has(a.branchId) || ids.has(b.branchId)).map(({ a }) => a.date).sort()
    out.conflictWeek = weekStart(`${dates[0] ?? today}T12:00:00+03:00`)
  }
  if (need('assignedVisit', 'ownVisit')) {
    const [visits, pracs] = await Promise.all([readCollection('visits'), readCollection('practitioners')])
    const todays = visits.filter((v) => mine(v) && v.date === today && v.status !== 'cancelled').sort((a, b) => a.time.localeCompare(b.time) || a.id.localeCompare(b.id))
    out.assignedVisit = todays.find((v) => v.status === 'assigned')?.id ?? null
    if (access(s.role, 'track-visit') === 'own') {
      const me = pracs.find((x) => x.userId && x.userId === user?.id)
      out.ownVisit = me ? (todays.find((v) => v.practitionerId === me.id)?.id ?? null) : null
    } else out.ownVisit = todays[0]?.id ?? null
  }
  if (need('plan')) out.plan = (await readCollection('carePlans')).filter((x) => mine(x) && x.status === 'active').sort((a, b) => a.id.localeCompare(b.id))[0]?.id ?? null
  if (need('week')) {
    const sent = (await readCollection('transfers')).filter((x) => x.sentAt && Date.parse(x.sentAt) <= Date.parse(now)).sort((a, b) => b.weekStart.localeCompare(a.weekStart))
    out.week = sent[0]?.weekStart ?? null
  }
  if (need('invoice')) out.invoice = (await readCollection('invoices')).filter(mine).sort((a, b) => b.id.localeCompare(a.id))[0]?.id ?? null
  // v1.2 (tour 35): the field user's own vehicle today; everyone else the first vehicle of the scope not out of service.
  if (need('vehicle')) {
    if (access(s.role, 'vehicle-kit-check') === 'own') out.vehicle = await ownVehicleCode(s)
    else {
      const vehicles = (await readCollection('vehicles')).filter((v) => mine(v) && !outOfServiceOn(v, today)).sort((a, b) => a.code.localeCompare(b.code))
      out.vehicle = vehicles[0]?.code ?? null
    }
  }
  return out
}

/** The route a tour falls back to when its start token has no row: the path before the first token / query. */
const staticPart = (href) => href.split('?')[0].split('/:')[0] || '/'

/**
 * tourPlan(s, tour, user) → { href (start), steps: [PlanStep], routes: { [stepKey]: { route, path } }, missing: [token] }
 * — the role's steps (stepsFor, Q18) with their :tokens resolved from live data (v2 step format, docs/TOURS.md).
 * PlanStep = the registry step with `route` / `path` filled; a step whose route or path names a token with no live row
 * gets route/path null and `noRow: true` (the runner explains it and carries on). Routes are NOT inherited in v2: a step
 * without a route happens wherever the user is (the previous step took them there).
 * A `/` route goes where `/` sends this user (dashboardRedirect, the Dashboard page's own rule; Wave 7 review M1: a field
 * user lands on /home-care/visits), so the runner never waits on a page the user can't be on.
 */
export async function tourPlan(s, tour, user = s.user) {
  const steps = stepsFor(tour, s.role)
  const land = landing(s)
  const tokens = [...new Set(steps.flatMap((st) => [...tokensOf(st.route), ...tokensOf(st.path)]))]
  const values = await tokenValues(s, user, tokens)
  return planFrom(tour, steps, land, (href) => fillRoute(href, values), tokens.filter((k) => values[k] == null))
}
/** stored: routes saved at tour-start ({ [stepKey]: { route, path } }, already filled and landed) instead of fill. */
function planFrom(tour, steps, land, fill, missing = [], stored = null) {
  const routes = {}
  const out = steps.map((st) => {
    const route = st.route ? (stored ? stored[st.key].route : land(fill(st.route))) : null
    const path = st.path ? (stored ? stored[st.key].path : land(fill(st.path))) : null
    const noRow = Boolean((st.route && !route) || (st.path && !path))
    routes[st.key] = { route, path }
    return { ...st, route, path, ...(noRow ? { noRow: true } : {}) }
  })
  const first = out[0]?.route ?? land(staticPart(tour.start))
  return { href: first, steps: out, routes, missing }
}
/** route → the page the user actually lands on: `/` (+ query) → dashboardRedirect(s) when it sends them away. */
const landing = (s) => {
  const home = dashboardRedirect(s)
  return (route) => (home && route != null && route.split('?')[0] === '/' ? home : route)
}

/**
 * activeTourFor(s) → the tour this user is running (for the TourProvider, mounted in the app layout), or null:
 * { tour, step (index into steps), steps: [PlanStep], href, startedAt }. Never redirects, never writes.
 * A tour the role can no longer take (permissions changed, module off) reads as null. Routes stored at tour-start are
 * reused (same rows after a reload); routes stored by Wave 7 (keyed by step number) are re-planned.
 */
export async function activeTourFor(s) {
  const p = tourProgress(s.user?.prefs)
  if (!p.pending || !s.role) return null
  const t = toursFor(s.role, { hiddenModules: s.hiddenModules ?? [] }).find((x) => x.key === p.pending)
  if (!t) return null
  const mine = stepsFor(t, s.role)
  const stored = p.routes && mine.every((st) => p.routes[st.key] && typeof p.routes[st.key] === 'object') ? p.routes : null
  const plan = stored ? planFrom(t, mine, landing(s), null, [], stored) : await tourPlan(s, t)
  const step = Math.min(Math.max(p.step ?? 0, 0), Math.max(plan.steps.length - 1, 0))
  return { tour: t.key, step, steps: plan.steps, href: plan.href, startedAt: p.startedAt, runId: p.runId ?? null }
}

const patchTours = (user, fn) => patchRow('users', user.id, (u) => ({ ...u, prefs: { ...(u.prefs ?? {}), tours: fn(u.prefs?.tours ?? {}) } }))
/** The running tour of `user`, re-read inside the action's store lock. */
const runningKey = async (user) => tourProgress((await readCollection('users')).find((u) => u.id === user?.id)?.prefs).pending

/**
 * help/tour-start { tour } — a tour this role may take (Q18; Wave 6 keys accepted through TOUR_ALIASES). Stores
 * prefs.tours { pending, step: 0, routes, startedAt } (starting another tour replaces the running one) and returns
 * { tour, href, steps, missing } (tourPlan). 403 forbidden: not listed for the role / module hidden.
 */
export async function startTour({ body, s, now, user }) {
  const key = normalizeTourKey(body?.tour)
  check(key && TOUR_BY_KEY[key], 'invalidBody', 422)
  const t = toursFor(s.role, { hiddenModules: s.hiddenModules ?? [] }).find((x) => x.key === key)
  check(t, 'forbidden', 403)
  const plan = await tourPlan(s, t, user)
  // Names this run (a reload keeps the tab's run only when the server still runs the same one).
  const runId = globalThis.crypto.randomUUID()
  await patchTours(user, (tr) => ({ ...tr, pending: key, step: 0, routes: plan.routes, startedAt: now, runId }))
  return { tour: key, href: plan.href, steps: plan.steps, missing: plan.missing, startedAt: now, runId }
}
/**
 * help/tour-step { tour, step } — the engine moved (step = index into the role's steps). 409 notRunning when `tour` isn't
 * the running one; 422 invalidStep outside 0…steps-1. Only progress is written here (the user's own presses in a v2 tour
 * make the real changes through the module's actions). → { tour, step }
 */
export async function stepTour({ body, s, user }) {
  const key = normalizeTourKey(body?.tour)
  check(key && TOUR_BY_KEY[key], 'invalidBody', 422)
  check((await runningKey(user)) === key, 'notRunning', 409)
  const n = stepsFor(TOUR_BY_KEY[key], s.role).length
  check(Number.isInteger(body.step) && body.step >= 0 && body.step < n, 'invalidStep', 422)
  await patchTours(user, (tr) => ({ ...tr, pending: key, step: body.step }))
  return { tour: key, step: body.step }
}
/**
 * help/tour-end { tour, outcome: 'done' | 'closed' } — the last step finished (done) or «إنهاء الجولة» / Esc (closed).
 * Clears pending / step / routes and stamps done[tour] or dismissed[tour] = now. 409 notRunning. → { tour, outcome }
 */
export async function endTour({ body, now, user }) {
  const key = normalizeTourKey(body?.tour)
  check(key && TOUR_BY_KEY[key] && ['done', 'closed'].includes(body.outcome), 'invalidBody', 422)
  check((await runningKey(user)) === key, 'notRunning', 409)
  const field = body.outcome === 'done' ? 'done' : 'dismissed'
  await patchTours(user, (tr) => ({ ...tr, pending: null, step: null, routes: null, [field]: { ...(tr[field] ?? {}), [key]: now } }))
  return { tour: key, outcome: body.outcome }
}
