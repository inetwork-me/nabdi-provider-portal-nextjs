// Wave 7 plumbing (docs/WAVE7_PLUMBING.md): the Dashboard read per role (never redirects), the 7-day backfill, the tour
// registry (Q18–Q22) and the help/tour-* actions. Same harness as wave6-routes.test.js: scratch store (PP_DATA_DIR),
// mocked Next request APIs, role from the mocked `pp_as` cookie (admin → u-sarah, receptionist → u-noura, doctor →
// u-khalid, coordinator → u-faisal-h, field → u-mona, accountant → u-abdulaziz).
import { describe, it, expect, beforeEach, afterAll, vi } from 'vitest'
import { mkdtempSync, rmSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const env = vi.hoisted(() => ({ role: 'admin' }))
process.env.PP_DATA_DIR = mkdtempSync(path.join(os.tmpdir(), 'pp-w7-'))

vi.mock('server-only', () => ({}))
vi.mock('next/server', () => ({ connection: async () => {} }))
vi.mock('next/headers', () => ({
  cookies: async () => ({ get: (k) => (k === 'pp_as' && env.role ? { value: env.role } : undefined) }),
}))
vi.mock('next-intl/server', () => ({ getLocale: async () => 'en' }))
vi.mock('@/i18n/navigation', () => ({
  redirect: ({ href, locale }) => {
    throw Object.assign(new Error('REDIRECT'), { href, locale })
  },
}))

const { resetStore, readCollection, updateCollection } = await import('@/lib/server/store')
const { getSession } = await import('@/lib/server/session')
const DASH = await import('@/lib/server/dashboard')
const HELP = await import('@/lib/server/help')
const { setAccessOverrides, ROLES } = await import('@/lib/domain/roles')
const T = await import('@/lib/domain/tours')
const D = await import('@/lib/domain/dashboard')

const routes = {}
for (const n of ['tour-start', 'tour-step', 'tour-end']) routes[n] = (await import(`@/app/api/actions/help/${n}/route.js`)).POST
const HOST = 'localhost:3400'
async function call(name, body, { role = 'admin' } = {}) {
  env.role = role
  const req = new Request(`http://${HOST}/api/actions/help/${name}`, { method: 'POST', headers: { 'content-type': 'application/json', host: HOST }, body: JSON.stringify(body) })
  const res = await routes[name](req)
  return { status: res.status, json: await res.json() }
}
async function sessionAs(role) {
  env.role = role
  return getSession()
}
/** Sign in as a specific seeded user (no `pp_as` cookie: settings.currentUserId). */
async function sessionOf(userId) {
  await updateCollection('settings', (x) => ({ ...x, currentUserId: userId }))
  return sessionAs(null)
}
const user = async (id) => (await readCollection('users')).find((u) => u.id === id)

beforeEach(async () => {
  setAccessOverrides(null)
  await resetStore()
})
afterAll(async () => {
  await resetStore()
  rmSync(process.env.PP_DATA_DIR, { recursive: true, force: true })
})

describe('seed: 7-day backfill (Q2, D2)', () => {
  it('Al Aziziyah 7–13 Dec: 44 · 46 · 41 · 38 · closed · 36 · 24 = 229, channels near 58 / 27 / 15', async () => {
    const d = await DASH.dashboardFor(await sessionAs('admin'))
    expect(d.chart.days.map((x) => (x.closed ? 'closed' : x.total))).toEqual([44, 46, 41, 38, 'closed', 36, 24])
    expect(d.chart.total).toBe(229)
    expect(d.chart.days.at(-1)).toMatchObject({ today: true, total: 24 })
    expect(Math.abs(d.chart.shares.nabdi - 58)).toBeLessThanOrEqual(2)
    expect(Math.abs(d.chart.shares.online - 27)).toBeLessThanOrEqual(2)
    expect(d.chart.shares.nabdi + d.chart.shares.online + d.chart.shares.walkin).toBe(100)
    expect(d.chart.closedNote).toMatchObject({ weekdays: [5] })
  })
  it('backfill numbers sit below the Wave 2 pool, so the next new booking is still NB-B-4825', async () => {
    const ids = (await readCollection('bookings')).map((b) => Number(b.id.slice(5)))
    expect(Math.max(...ids.filter((n) => n < 4560))).toBe(4559)
    const { nextBookingNo } = await import('@/lib/domain/ids')
    expect(nextBookingNo([...(await readCollection('requests')), ...(await readCollection('bookings'))])).toBe('NB-B-4825')
  })
})

describe('dashboardFor (map §1.3, §6.1) — never redirects', () => {
  it('admin: every section, live numbers (Q3–Q15)', async () => {
    const d = await DASH.dashboardFor(await sessionAs('admin'))
    expect(d.layout).toBe('full')
    expect(d.empty).toBe(false)
    expect(d.setup).toMatchObject({ done: 5, complete: true })
    expect(d.kpis.today).toEqual({ count: 24, nabdi: 15, online: 5, walkin: 4 })
    expect(d.kpis.awaiting).toEqual({ count: 4, nearestMin: 4 }) // 185 s left → «4 min», like the card's chip (m1)
    expect(d.awaiting.nearestSec).toBe(185)
    expect(d.kpis.acceptance).toEqual({ pct: 96, avgReplyMin: 6, noData: false }) // Sarah is on every branch: org stats
    expect(d.kpis.settlement).toMatchObject({ kind: 'paying-today', net: 3412238 }) // v1.1: VAT on commission + fee
    expect(d.awaiting.rows.map((r) => r.id)).toEqual(['NB-B-4823', 'NB-B-4822', 'NB-B-4821'])
    expect(d.awaiting.total).toBe(4)
    expect(d.today.count).toBe(24)
    expect(d.today.rows).toHaveLength(6)
    expect(d.today.rows[0]).toMatchObject({ status: 'no-show' })
    expect(d.homeCare.minis).toEqual({ visitsToday: 18, done: 5, awaiting: 3, late: 1 })
    expect(d.homeCare.late).toMatchObject({ visitId: 'NB-HV-4821', lateMin: 12, trackingSent: true })
    expect(d.homeCare.practitioners).toHaveLength(3)
    expect(d.homeCare.practitioners[0].live.key).toBe('late')
    expect(d.alerts.map((a) => a.kind)).toEqual(['conflict', 'paused', 'refund', 'reviews', 'service'])
    expect(d.alerts[0]).toMatchObject({ tone: 'destructive', href: '/schedule/staff?week=2026-12-13', data: { date: '2026-12-15' } })
    expect(d.alerts[0].data.otherBranch.ar).toBe('فرع النسيم')
    expect(d.alerts[1]).toMatchObject({ href: '/settings/branches', data: { branchId: 'sharaie', resumeAt: '2026-12-19T00:00:00+03:00' } })
    expect(d.alerts[2]).toMatchObject({ href: '/finance/payments?request=RQ-0001', data: { amountHalalas: 15000, patient: { ar: 'منيرة غ.' } } })
    expect(d.alerts[3].data).toMatchObject({ count: 2, nearestHours: 28 })
    expect(d.alerts[4]).toMatchObject({ href: '/services/log', data: { id: 'SL-2' } })
    expect(d.reviews).toMatchObject({ avg: 4.6, count: 1284, awaiting: 2, underReview: 1, replyRatePct: 92 })
    // v1.1: VAT on commission + fee and on the monthly Nabdi invoice (1,454.75); held split into done / prepaid (§6a.2)
    expect(d.money).toMatchObject({ collecting: { net: 220717, payday: '2026-12-20' }, held: { amount: 63000, count: 4 }, prepaid: { amount: 3486000, count: 180 }, refunds30: { amount: 122850 }, awaitingRequests: 1 })
  })
  it('receptionist: bookings cards, no alerts (paused shows only for own branches); no money / home care / reviews', async () => {
    const d = await DASH.dashboardFor(await sessionAs('receptionist'))
    expect(d.layout).toBe('full')
    expect(d.kpis.settlement).toBeUndefined()
    expect(d.awaiting.total).toBe(4)
    expect(d.homeCare).toBeUndefined()
    expect(d.reviews).toBeUndefined()
    expect(d.money).toBeUndefined()
    expect(d.alerts).toEqual([]) // Sharaie (paused) is not one of Noura's branches
    expect(d.rights).toMatchObject({ newBooking: true, checkIn: true, reports: false, reply: true })
  })
  it('doctor: today + chart, no awaiting card, reviews (own) + service alerts', async () => {
    const d = await DASH.dashboardFor(await sessionAs('doctor'))
    expect(d.awaiting).toBeUndefined()
    expect(d.kpis.awaiting).toBeUndefined()
    expect(d.today.count).toBe(24)
    expect(d.money).toBeUndefined()
    expect(d.alerts.map((a) => a.kind).filter((k) => k !== 'reviews')).toEqual(['service'])
    expect(d.rights).toMatchObject({ newBooking: false, checkIn: false })
  })
  it('coordinator (Q6): no redirect, home-care layout + KPI minis, service alert only', async () => {
    const s = await sessionAs('coordinator')
    expect(DASH.dashboardRedirect(s)).toBeNull()
    const d = await DASH.dashboardFor(s)
    expect(d.layout).toBe('home-care')
    expect(d.kpis).toEqual({ homeCare: { visitsToday: 18, done: 5, awaiting: 3, late: 1 } })
    expect(d.today).toBeUndefined()
    expect(d.chart).toBeUndefined()
    expect(d.homeCare.canAutoAssign).toBe(true)
    expect(d.alerts.map((a) => a.kind)).toEqual(['service'])
  })
  it('field (Q6): / redirects to their visits; the read itself still works (no loop)', async () => {
    const s = await sessionAs('field')
    expect(DASH.dashboardRedirect(s)).toBe('/home-care/visits')
    const d = await DASH.dashboardFor(s)
    expect(d.layout).toBe('minimal')
    expect(d.alerts).toEqual([])
  })
  it('accountant: money + settlement KPI, refund + paused + service alerts, no home care / reviews', async () => {
    const d = await DASH.dashboardFor(await sessionAs('accountant'))
    expect(d.kpis.settlement.net).toBe(3412238)
    expect(d.homeCare).toBeUndefined()
    expect(d.reviews).toBeUndefined()
    expect(d.alerts.map((a) => a.kind)).toEqual(['paused', 'refund', 'service'])
    expect(d.rights.reports).toBe(true)
  })
  it('m2: a branch admin with no requests in scope gets no rate / reply time (UI «—»), not the org-wide stats', async () => {
    const s = await sessionOf('u-turki')
    expect(s.branch.id).toBe('naseem')
    const d = await DASH.dashboardFor(s)
    expect(d.kpis.awaiting).toEqual({ count: 0, nearestMin: null })
    expect(d.kpis.acceptance).toEqual({ pct: null, avgReplyMin: null, noData: true })
    const { requestStats } = await import('@/lib/server/bookings')
    expect(await requestStats(s)).toMatchObject({ acceptancePct: null, avgReplyMin: null, acceptedToday: 0, receivedToday: 0, declinedWeek: 0, noData: true })
  })
  it('m2: branch-scoped users get the rate / reply time of their own branch requests', async () => {
    const base = (await readCollection('requests'))[0]
    const req = (id, status, createdAt, repliedAt) => ({ ...base, id, branchId: 'naseem', status, createdAt, repliedAt, repliedBy: repliedAt ? 'u-hind' : null })
    await updateCollection('requests', (rows) => [
      ...rows,
      req('NB-B-9001', 'accepted', '2026-12-13T09:00:00+03:00', '2026-12-13T09:04:00+03:00'),
      req('NB-B-9002', 'accepted', '2026-12-12T09:00:00+03:00', '2026-12-12T09:06:00+03:00'),
      req('NB-B-9003', 'declined', '2026-12-11T09:00:00+03:00', '2026-12-11T09:02:00+03:00'),
      req('NB-B-9004', 'expired', '2026-12-10T09:00:00+03:00', null),
    ])
    const d = await DASH.dashboardFor(await sessionOf('u-turki'))
    expect(d.kpis.acceptance).toEqual({ pct: 50, avgReplyMin: 4, noData: false }) // 2 of 4 decided; (4 + 6 + 2) / 3 min
    const { requestStats } = await import('@/lib/server/bookings')
    expect(await requestStats(await sessionOf('u-turki'))).toMatchObject({ acceptedToday: 1, receivedToday: 1, declinedWeek: 1, acceptanceDeltaPct: null })
    // «كل الفروع» (Aziziyah + others): Aziziyah's stored history (weight receivedToday 12) + Naseem's answered requests
    await updateCollection('users', (rows) => rows.map((u) => (u.id === 'u-sarah' ? { ...u, prefs: { ...u.prefs, currentBranchId: 'all' } } : u)))
    const all = await requestStats(await sessionAs('admin'))
    expect(all).toMatchObject({ acceptancePct: 85, avgReplyMin: 6, acceptedToday: 12, receivedToday: 13, declinedWeek: 3, acceptanceDeltaPct: null, noData: false })
  })
  it('m2 (lead): seeded bookingStats = Al Aziziyah (main) history; a scope without it and without answers stays «—»', async () => {
    const { requestStats } = await import('@/lib/server/bookings')
    const stored = { acceptancePct: 96, avgReplyMin: 6, acceptedToday: 11, receivedToday: 12, acceptanceDeltaPct: 2, noData: false }
    expect(await requestStats(await sessionAs('admin'))).toMatchObject(stored) // Sarah, working branch Aziziyah
    expect(await requestStats(await sessionAs('receptionist'))).toMatchObject(stored) // Noura, Aziziyah only
    expect(await requestStats(await sessionOf('u-turki'))).toMatchObject({ acceptancePct: null, avgReplyMin: null, acceptedToday: 0, noData: true })
    // an org-wide user working in Naseem sees Naseem's (none), not Aziziyah's
    await updateCollection('users', (rows) => rows.map((u) => (u.id === 'u-sarah' ? { ...u, prefs: { ...u.prefs, currentBranchId: 'naseem' } } : u)))
    expect(await requestStats(await sessionAs('admin'))).toMatchObject({ acceptancePct: null, avgReplyMin: null, noData: true })
    // all branches with no answers elsewhere: the Aziziyah numbers as stored
    await updateCollection('users', (rows) => rows.map((u) => (u.id === 'u-sarah' ? { ...u, prefs: { ...u.prefs, currentBranchId: 'all' } } : u)))
    expect(await requestStats(await sessionAs('admin'))).toMatchObject(stored)
  })
  it('Empty (Q16): forced in dev, or when a required step is missing', async () => {
    expect((await DASH.dashboardFor(await sessionAs('admin'), { forceEmpty: true })).empty).toBe(true)
    const st = D.setupState({ org: { name: 'x', logo: {}, mohLicence: '1', email: 'a@b', bank: null }, services: [], schedules: [], users: [{}] })
    expect(st).toMatchObject({ done: 1, complete: false, next: 'services' })
  })
  it('greeting by Riyadh hour (Q27)', () => {
    expect(D.greetingKey('2026-12-13T10:40:00+03:00')).toBe('morning')
    expect(D.greetingKey('2026-12-13T12:00:00+03:00')).toBe('evening')
  })
})

describe('tour registry (map §2.9, Q18–Q21)', () => {
  it('38 tours, ids 0–37, keys = flow keys (tours v2: 33 re-authored + 3 v1.2 vehicle tours + 2 v1.3 offer tours; 257 steps in all — practitioners gained «الخدمات» 2026-12-28)', () => {
    // V1.4 adds every-flow tours (ids ≥ 100) on top: these counts are about the 38 core tours.
    const core = T.TOURS.filter(T.isCoreTour)
    expect(core).toHaveLength(38)
    expect(core.reduce((n, t) => n + t.steps.length, 0)).toBe(257)
    expect(core.map((t) => t.id)).toEqual(Array.from({ length: 38 }, (_, i) => i))
  })
  it('Q18: full or doing partials, never read', () => {
    const keys = (role) => T.toursFor(role).filter(T.isCoreTour).map((t) => t.key)
    expect(keys('field')).toEqual(['firstDay', 'leave-holidays', 'track-visit', 'visit-status', 'notification-prefs', 'vehicle-kit-check'])
    expect(keys('accountant')).not.toContain('contract-bank')
    expect(keys('accountant')).not.toContain('edit-service')
    expect(keys('receptionist')).toContain('case-plan')
    expect(keys('coordinator')).toContain('edit-service')
    expect(keys('doctor')).toContain('reply-review')
    expect(T.stepsFor(T.TOUR_BY_KEY['case-plan'], 'receptionist').map((s) => s.key)).toEqual(['case', 'plan'])
    expect(T.stepsFor(T.TOUR_BY_KEY.firstDay, 'doctor').map((s) => s.key)).toEqual(['nav', 'branch', 'bell', 'account', 'help', 'tours'])
    expect(T.tourRoles('reply-review')).toEqual([{ role: 'admin', scope: null }, { role: 'doctor', scope: 'own' }])
    for (const r of ROLES) expect(T.suggestedFor(r)).toHaveLength(4)
    expect(T.suggestedFor('admin').map((t) => t.key)).toEqual(['firstDay', 'reply-request', 'case-plan', 'dispatch'])
  })
  it('Q21 aliases', () => {
    expect(T.normalizeTourKey('acceptBooking')).toBe('reply-request')
    expect(T.tourProgress({ tours: { pending: 'treatmentPlan' } })).toMatchObject({ pending: 'case-plan', step: 0 })
  })
})

describe('help/tour-* actions (Q22)', () => {
  it('start resolves live routes; step / end store progress per user', async () => {
    const r = await call('tour-start', { tour: 'pay-at-clinic' })
    expect(r.json).toMatchObject({ ok: true, tour: 'pay-at-clinic', href: '/bookings/cases/NB-C-2207', missing: [] })
    expect(r.json.steps.map((s) => s.target)).toEqual(['case-pay', 'pay-code', 'pay-cash', 'cash-confirm'])
    expect(r.json.steps.map((s) => s.route)).toEqual(['/bookings/cases/NB-C-2207', '/bookings/cases/NB-C-2207/pay', null, null])
    expect((await user('u-sarah')).prefs.tours).toMatchObject({ pending: 'pay-at-clinic', step: 0 })
    expect((await call('tour-step', { tour: 'pay-at-clinic', step: 2 })).json).toMatchObject({ ok: true, step: 2 })
    expect((await call('tour-step', { tour: 'pay-at-clinic', step: 9 })).json.error).toBe('invalidStep')
    expect((await call('tour-step', { tour: 'dispatch', step: 0 })).status).toBe(409)
    const active = await HELP.activeTourFor(await sessionAs('admin'))
    expect(active).toMatchObject({ tour: 'pay-at-clinic', step: 2 })
    expect((await call('tour-end', { tour: 'pay-at-clinic', outcome: 'done' })).json).toMatchObject({ ok: true, outcome: 'done' })
    const tr = (await user('u-sarah')).prefs.tours
    expect(tr.pending).toBeNull()
    expect(tr.done['pay-at-clinic']).toBe('2026-12-13T10:40:00+03:00')
    expect(await HELP.activeTourFor(await sessionAs('admin'))).toBeNull()
    expect((await call('tour-end', { tour: 'pay-at-clinic', outcome: 'closed' })).status).toBe(409)
  })
  it('tokens: conflict week, assigned visit, field own visit; Wave 6 keys; role refusals', async () => {
    expect((await call('tour-start', { tour: 'schedule-conflict' })).json.href).toBe('/schedule/staff?week=2026-12-13')
    expect((await call('tour-start', { tour: 'substitute' })).json.href).toBe('/home-care/visits') // v2: starts on the visits list
    expect((await call('tour-start', { tour: 'acceptBooking' })).json.tour).toBe('reply-request')
    const f = await call('tour-start', { tour: 'visit-status' }, { role: 'field' })
    expect(f.json.steps.at(-1)).toMatchObject({ key: 'code', advanceOn: 'manual' })
    expect(f.json.steps.at(-1).target).toBeUndefined()
    expect(f.json.steps[0].route).toBe('/home-care/visits')
    expect((await call('tour-start', { tour: 'dispatch' }, { role: 'field' })).status).toBe(403)
    // v1.2 :vehicle — admin: the first vehicle in service (HC-01); field (Mona): her own vehicle today (HC-01 on the seed).
    expect((await call('tour-start', { tour: 'vehicle-kit-check' })).json).toMatchObject({ href: '/home-care/vehicles/HC-01', missing: [] })
    expect((await call('tour-start', { tour: 'vehicle-kit-check' }, { role: 'field' })).json).toMatchObject({ href: '/home-care/vehicles/HC-01', missing: [] })
    expect((await call('tour-start', { tour: 'vehicle-add' }, { role: 'field' })).status).toBe(403)
    expect((await call('tour-start', { tour: 'vehicle-change' }, { role: 'receptionist' })).status).toBe(403)
    expect((await call('tour-start', { tour: 'contract-bank' }, { role: 'accountant' })).status).toBe(403)
    expect((await call('tour-start', { tour: 'nope' })).json.error).toBe('invalidBody')
  })
  it('invalidBody is 422 on every tour action (WAVE7_PLUMBING §3; review N1)', async () => {
    expect(await call('tour-start', { tour: 'nope' })).toMatchObject({ status: 422, json: { error: 'invalidBody' } })
    await call('tour-start', { tour: 'firstDay' })
    expect(await call('tour-step', { tour: 'nope', step: 0 })).toMatchObject({ status: 422, json: { error: 'invalidBody' } })
    expect(await call('tour-end', { tour: 'firstDay', outcome: 'maybe' })).toMatchObject({ status: 422, json: { error: 'invalidBody' } })
  })
  it('M1: a `/` route resolves where `/` sends the user (field → /home-care/visits); other roles keep `/`', async () => {
    const f = await call('tour-start', { tour: 'firstDay' }, { role: 'field' })
    expect(f.status).toBe(200)
    expect(f.json.href).toBe('/home-care/visits')
    expect(f.json.steps.length).toBeGreaterThan(0)
    // v2: routes aren't inherited; the first step's '/' lands on the field user's page, the Help step keeps /help.
    expect(f.json.steps[0].route).toBe('/home-care/visits')
    for (const st of f.json.steps) expect(st.route).not.toBe('/')
    expect((await user('u-mona')).prefs.tours.routes.nav).toEqual({ route: '/home-care/visits', path: null })
    const active = await HELP.activeTourFor(await sessionAs('field'))
    expect(active).toMatchObject({ tour: 'firstDay', step: 0, href: '/home-care/visits' })
    expect(active.steps[0].route).toBe('/home-care/visits')
    // progress stored by Wave 7 (routes keyed by step number, '/') is re-planned: the landing page again
    await updateCollection('users', (rows) => rows.map((u) => (u.id === 'u-mona' ? { ...u, prefs: { ...u.prefs, tours: { ...u.prefs.tours, routes: { 1: '/', 2: '/' } } } } : u)))
    expect((await HELP.activeTourFor(await sessionAs('field'))).steps[0].route).toBe('/home-care/visits')
    const a = await call('tour-start', { tour: 'firstDay' }, { role: 'admin' })
    expect(a.json.href).toBe('/')
    expect(a.json.steps.map((st) => st.route)).toEqual(['/', null, null, null, null, null, '/help'])
  })
  it('M1: no tour × role starts or steps on `/` for a role that `/` redirects', async () => {
    for (const role of ROLES) {
      const s = await sessionAs(role)
      const home = DASH.dashboardRedirect(s)
      for (const t of T.toursFor(role, { hiddenModules: s.hiddenModules ?? [] })) {
        const plan = await HELP.tourPlan(s, t)
        const routes = [plan.href, ...plan.steps.map((st) => st.route)].filter(Boolean).map((r) => r.split('?')[0])
        if (home) expect(routes, `${role} ${t.key}`).not.toContain('/')
      }
    }
  })
  it('helpPage().tourCard: 4 suggested + groups by module with role badges and done ticks', async () => {
    await call('tour-start', { tour: 'firstDay' })
    await call('tour-end', { tour: 'firstDay', outcome: 'done' })
    const card = (await HELP.helpPage(await sessionAs('admin'))).tourCard
    // Core tours: every tour but visit-status (field only); v1.2 adds the 3 vehicle tours, v1.3 the 2 offer tours.
    expect(card.groups.flatMap((g) => g.tours).filter((r) => T.TOUR_BY_KEY[r.key].id < 100)).toHaveLength(37)
    expect(card.total).toBe(T.toursFor('admin').length)
    expect(card.suggested.map((t) => t.key)).toEqual(['firstDay', 'reply-request', 'case-plan', 'dispatch'])
    expect(card.suggested[0]).toMatchObject({ done: true, minutes: 3, steps: 7 })
    expect(card.groups.map((g) => g.module)).toEqual(T.TOUR_MODULES)
    const doc = (await HELP.helpPage(await sessionAs('doctor'))).tourCard
    expect(doc.groups.flatMap((g) => g.tours).find((t) => t.key === 'reply-review')).toMatchObject({ scope: 'own' })
  })
})
