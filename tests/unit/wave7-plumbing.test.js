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

const { resetStore, readCollection } = await import('@/lib/server/store')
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
    expect(d.kpis.awaiting).toEqual({ count: 4, nearestMin: 3 })
    expect(d.kpis.acceptance).toEqual({ pct: 96, avgReplyMin: 6 })
    expect(d.kpis.settlement).toMatchObject({ kind: 'paying-today', net: 3468575 })
    expect(d.awaiting.rows.map((r) => r.id)).toEqual(['NB-B-4823', 'NB-B-4822', 'NB-B-4821'])
    expect(d.awaiting.total).toBe(4)
    expect(d.today.count).toBe(24)
    expect(d.today.rows).toHaveLength(6)
    expect(d.today.rows[0]).toMatchObject({ status: 'no-show' })
    expect(d.homeCare.minis).toEqual({ visitsToday: 16, done: 5, awaiting: 3, late: 1 })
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
    expect(d.money).toMatchObject({ collecting: { net: 246450, payday: '2026-12-20' }, held: { amount: 3549000 }, refunds30: { amount: 123000 }, awaitingRequests: 1 })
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
    expect(d.kpis).toEqual({ homeCare: { visitsToday: 16, done: 5, awaiting: 3, late: 1 } })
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
    expect(d.kpis.settlement.net).toBe(3468575)
    expect(d.homeCare).toBeUndefined()
    expect(d.reviews).toBeUndefined()
    expect(d.alerts.map((a) => a.kind)).toEqual(['paused', 'refund', 'service'])
    expect(d.rights.reports).toBe(true)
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
  it('33 tours, 147 steps (the map total «132» was a sum slip), ids 0–32, keys = flow keys', () => {
    expect(T.TOURS).toHaveLength(33)
    expect(T.STEP_COUNT).toBe(147)
    expect(T.TOURS.map((t) => t.id)).toEqual(Array.from({ length: 33 }, (_, i) => i))
  })
  it('Q18: full or doing partials, never read', () => {
    const keys = (role) => T.toursFor(role).map((t) => t.key)
    expect(keys('field')).toEqual(['firstDay', 'leave-holidays', 'track-visit', 'visit-status', 'notification-prefs'])
    expect(keys('accountant')).not.toContain('contract-bank')
    expect(keys('accountant')).not.toContain('edit-service')
    expect(keys('receptionist')).toContain('case-plan')
    expect(keys('coordinator')).toContain('edit-service')
    expect(keys('doctor')).toContain('reply-review')
    expect(T.stepsFor(T.TOUR_BY_KEY['case-plan'], 'receptionist').map((s) => s.n)).toEqual([1, 2])
    expect(T.stepsFor(T.TOUR_BY_KEY.firstDay, 'doctor').map((s) => s.n)).toEqual([1, 2, 4, 5, 6])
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
    expect(r.json).toMatchObject({ ok: true, tour: 'pay-at-clinic', href: '/bookings/cases/NB-C-2207/pay', missing: [] })
    expect(r.json.steps.map((s) => s.anchor)).toEqual(['pay-code', 'pay-newcode', 'pay-cash', 'cash-amount'])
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
    expect((await call('tour-start', { tour: 'substitute' })).json.href).toBe('/home-care/visits/NB-HV-4810') // first of today's assigned (12:30)
    expect((await call('tour-start', { tour: 'acceptBooking' })).json.tour).toBe('reply-request')
    const f = await call('tour-start', { tour: 'visit-status' }, { role: 'field' })
    expect(f.json.steps.at(-1)).toMatchObject({ n: 5, anchor: null })
    expect(f.json.steps[2].route).toMatch(/^\/home-care\/visits\/NB-HV-/)
    expect((await call('tour-start', { tour: 'dispatch' }, { role: 'field' })).status).toBe(403)
    expect((await call('tour-start', { tour: 'contract-bank' }, { role: 'accountant' })).status).toBe(403)
    expect((await call('tour-start', { tour: 'nope' })).json.error).toBe('invalidBody')
  })
  it('helpPage().tourCard: 4 suggested + groups by module with role badges and done ticks', async () => {
    await call('tour-start', { tour: 'firstDay' })
    await call('tour-end', { tour: 'firstDay', outcome: 'done' })
    const card = (await HELP.helpPage(await sessionAs('admin'))).tourCard
    expect(card.total).toBe(32) // visit-status is the field user's only
    expect(card.suggested.map((t) => t.key)).toEqual(['firstDay', 'reply-request', 'case-plan', 'dispatch'])
    expect(card.suggested[0]).toMatchObject({ done: true, minutes: 3, steps: 6 })
    expect(card.groups.map((g) => g.module)).toEqual(T.TOUR_MODULES)
    const doc = (await HELP.helpPage(await sessionAs('doctor'))).tourCard
    expect(doc.groups.flatMap((g) => g.tours).find((t) => t.key === 'reply-review')).toMatchObject({ scope: 'own' })
  })
})
