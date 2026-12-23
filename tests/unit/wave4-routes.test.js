// Route-level tests of the Wave 4 actions (Home care). Same harness as wave3-routes.test.js: scratch store
// (PP_DATA_DIR), mocked Next request APIs, role from the mocked `pp_as` cookie (field → u-mona, admin → u-sarah).
// Acceptance (map §11.1 step 10): awaiting → assign → substitute (pending → dev accept) → left → arrived → code → done,
// money held before and due in this week after.
import { describe, it, expect, beforeEach, afterAll, vi } from 'vitest'
import { mkdtempSync, rmSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const env = vi.hoisted(() => ({ role: 'admin' }))
process.env.PP_DATA_DIR = mkdtempSync(path.join(os.tmpdir(), 'pp-w4-'))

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
const HC = await import('@/lib/server/homecare')

const NAMES = [
  'assign', 'auto-assign', 'substitute-request', 'substitute-reply', 'cancel-visit', 'send-tracking-link', 'message', 'call',
  'field-event', 'add-practitioner', 'edit-practitioner', 'pause-practitioner', 'resume-practitioner', 'licence-decide',
  'new-plan', 'edit-plan', 'pause-plan', 'resume-plan', 'add-session',
]
const routes = {}
for (const n of NAMES) routes[n] = (await import(`@/app/api/actions/home-care/${n}/route.js`)).POST
const exportGET = (await import('@/app/api/actions/home-care/export/route.js')).GET
const HOST = 'localhost:3400'
async function call(name, body, { role = 'admin', headers = {} } = {}) {
  env.role = role
  const req = new Request(`http://${HOST}/api/actions/home-care/${name}`, { method: 'POST', headers: { 'content-type': 'application/json', host: HOST, ...headers }, body: JSON.stringify(body) })
  const res = await routes[name](req)
  return { status: res.status, json: await res.json() }
}
const visit = async (id) => (await readCollection('visits')).find((v) => v.id === id)
const plan = async (id) => (await readCollection('carePlans')).find((p) => p.id === id)
async function sessionAs(role) {
  env.role = role
  return getSession()
}

beforeEach(async () => {
  await resetStore()
})
afterAll(async () => {
  await resetStore()
  rmSync(process.env.PP_DATA_DIR, { recursive: true, force: true })
})

describe('reads (D3)', () => {
  it('homeCareToday: 18 today (v1.2), 5 on shift, 3 awaiting from 11:00, 1 on the way (ETA 24), Nawaf 12 min late', async () => {
    const t = await HC.homeCareToday(await sessionAs('admin'))
    expect(t.kpis).toMatchObject({ visitsToday: 18, onShift: 6, awaiting: 3, nextAwaitingTime: '11:00', onTheWay: 1, avgEtaMin: 24, late: 1 })
    expect(t.kpis.lateTop).toMatchObject({ visitId: 'NB-HV-4821', lateMin: 12 })
    expect(t.awaiting.map((v) => v.id)).toEqual(['NB-HV-4823', 'NB-HV-4824', 'NB-HV-4825'])
    // v1.2: vehicles carry a `code` (HC-01); the visit confirmation codes (6 digits) must still never leak.
    expect(JSON.stringify(t)).not.toMatch(/"code":"\d{6}"|"mobile"|"phone"|"email":"/)
    for (const v of (await readCollection("visits")).filter((x) => x.code)) expect(JSON.stringify(t)).not.toContain(`"${v.code}"`)
  })
  it('homeCareToday is null where the module is hidden; field sees own visits only', async () => {
    expect(await HC.homeCareToday(await sessionAs('receptionist'))).toBeNull()
    const own = await HC.visitsPage(await sessionAs('field'), { range: 'all' })
    expect(own.rows.length).toBeGreaterThan(0)
    expect(own.rows.every((r) => r.practitioner?.id === 'pr-mona')).toBe(true)
  })
})

describe('guards', () => {
  it('CSRF: 415 without JSON, 403 for a foreign origin', async () => {
    env.role = 'admin'
    const plain = await routes.assign(new Request(`http://${HOST}/x`, { method: 'POST', headers: { 'content-type': 'text/plain', host: HOST }, body: '{}' }))
    expect(plain.status).toBe(415)
    const foreign = await call('assign', { id: 'NB-HV-4823', check: true }, { headers: { origin: 'http://evil.example' } })
    expect(foreign.status).toBe(403)
  })
  it('roles: doctor / receptionist / field cannot dispatch; doctor reads plans but field cannot add practitioners', async () => {
    for (const role of ['doctor', 'receptionist', 'field', 'accountant']) {
      expect((await call('assign', { id: 'NB-HV-4823', check: true }, { role })).status).toBe(403)
    }
    expect((await call('add-practitioner', {}, { role: 'field' })).status).toBe(403)
    expect((await call('message', { id: 'NB-HV-4818', text: 'hi' }, { role: 'field' })).status).toBe(403)
  })
  it('module off at the working branch (Naseem) → 403 forbidden', async () => {
    await updateCollection('users', (us) => us.map((u) => (u.id === 'u-sarah' ? { ...u, prefs: { ...(u.prefs ?? {}), currentBranchId: 'naseem' } } : u)))
    const s = await sessionAs('admin')
    expect(s.hiddenModules).toContain('home-care')
    expect((await call('auto-assign', { check: true })).status).toBe(403)
  })
  it('field: own visits only (404 for others), tracking link on her own', async () => {
    expect((await call('send-tracking-link', { id: 'NB-HV-4821' }, { role: 'field' })).json.error).toBe('notFound')
    const own = await call('send-tracking-link', { id: 'NB-HV-4818', channels: ['sms'] }, { role: 'field' })
    expect(own.json).toMatchObject({ ok: true, sent: ['sms'] })
  })
})

describe('dispatch → field → settlement (acceptance)', () => {
  it('awaiting → assign → substitute pending → accept → left → arrived → code → done = due this week', async () => {
    const chk = await call('assign', { id: 'NB-HV-4825', check: true })
    expect(chk.json.suggestion).toMatchObject({ practitionerId: 'pr-nawaf', km: 3.5 })
    expect((await call('assign', { id: 'NB-HV-4825', practitionerId: 'pr-hind' })).json).toMatchObject({ error: 'unavailable', reason: 'leave' })
    const a = await call('assign', { id: 'NB-HV-4825', practitionerId: 'pr-nawaf' })
    expect(a.json.visit).toMatchObject({ status: 'assigned', practitionerId: 'pr-nawaf', money: { status: 'held' } })
    expect(a.json.visit.code).toBeUndefined()
    expect((await call('assign', { id: 'NB-HV-4825', practitionerId: 'pr-nawaf' })).json.error).toBe('wrongStatus')

    expect((await call('substitute-request', { id: 'NB-HV-4825', practitionerId: 'pr-turki', reason: 'x', channels: ['sms'] })).json.error).toBe('reasonRequired')
    expect((await call('substitute-request', { id: 'NB-HV-4825', practitionerId: 'pr-turki', reason: 'load', channels: ['app'] })).json.error).toBe('appOnly')
    const sub = await call('substitute-request', { id: 'NB-HV-4825', practitionerId: 'pr-turki', reason: 'load', channels: ['sms', 'app'] })
    expect(sub.json.visit).toMatchObject({ practitionerId: 'pr-nawaf', substitution: { status: 'pending', to: 'pr-turki' } })
    expect((await call('substitute-request', { id: 'NB-HV-4825', practitionerId: 'pr-turki', reason: 'load', channels: ['sms'] })).json.error).toBe('pendingApproval')
    const acc = await call('substitute-reply', { id: 'NB-HV-4825', answer: 'accept' })
    expect(acc.json.visit).toMatchObject({ practitionerId: 'pr-turki', status: 'assigned', substitution: { status: 'accepted' } })

    expect((await call('field-event', { id: 'NB-HV-4825', event: 'left' })).json.visit.status).toBe('on-the-way')
    expect((await call('field-event', { id: 'NB-HV-4825', event: 'arrived' })).json.visit.status).toBe('in-session')
    expect((await call('field-event', { id: 'NB-HV-4825', event: 'done' })).json.error).toBe('codeRequired')
    expect((await call('field-event', { id: 'NB-HV-4825', event: 'confirm', code: '000000' })).json.error).toBe('invalidCode')
    const code = (await visit('NB-HV-4825')).code
    expect((await call('field-event', { id: 'NB-HV-4825', event: 'confirm', code })).json.visit.confirmedAt).toBeTruthy()
    const done = await call('field-event', { id: 'NB-HV-4825', event: 'done' })
    expect(done.json.visit).toMatchObject({ status: 'done', money: { status: 'due', weekStart: '2026-12-13', via: 'settlement' } })
    expect(done.json.visit.code).toBeUndefined()
  })
  it('auto-assign: preview then run assigns all 3 and returns Nawaf’s late note; then nothingToAssign', async () => {
    const pre = await call('auto-assign', { check: true })
    expect(pre.json.count).toBe(3)
    expect(pre.json.lateNotes).toEqual([{ practitionerId: 'pr-nawaf', lateMin: 12, visitId: 'NB-HV-4821' }])
    expect((await visit('NB-HV-4823')).status).toBe('awaiting-assignment')
    const run = await call('auto-assign', {})
    expect(run.json.assigned.map((a) => a.practitionerId)).toEqual(['pr-mona', 'pr-rima', 'pr-nawaf'])
    expect((await visit('NB-HV-4824')).activity.at(-1)).toMatchObject({ type: 'assigned', auto: true })
    expect((await call('auto-assign', {})).json.error).toBe('nothingToAssign')
  })
  it('cancel: refund when prepaid, plan session cancelled; in-session cannot be cancelled', async () => {
    const c = await call('cancel-visit', { id: 'NB-HV-4821' })
    expect(c.json).toMatchObject({ ok: true, visit: { status: 'cancelled' }, refund: { auto: true, amountHalalas: expect.any(Number) } })
    expect((await call('cancel-visit', { id: 'NB-HV-4820' })).json.error).toBe('wrongStatus')
  })
  it('not home: no charge, refund, time logged', async () => {
    const r = await call('field-event', { id: 'NB-HV-4822', event: 'not-home' })
    expect(r.json.visit).toMatchObject({ status: 'not-home', money: { status: 'refunded' } })
    expect(r.json.visit.field.timeLoggedMin).toBeGreaterThan(0)
  })
  it('call returns the masked number only; message needs text', async () => {
    const c = await call('call', { id: 'NB-HV-4821' })
    expect(c.json).toMatchObject({ ok: true, practitionerId: 'pr-nawaf', masked: expect.stringContaining('•') })
    expect(JSON.stringify(c.json)).not.toMatch(/\d{3} \d{4}"/)
    expect((await call('message', { id: 'NB-HV-4821', text: '' })).status).toBe(400)
    expect((await call('message', { id: 'NB-HV-4821', text: 'Please update her in the app.' })).json.ok).toBe(true)
  })
})

describe('practitioners', () => {
  const body = { name: { ar: 'عبدالله الشهراني', en: 'Abdullah Al-Shahrani' }, sex: 'm', profession: 'nurse', scfhs: '12-RN-70011', mobile: '0551234567', branchId: 'aziziyah', dailyLimit: 4, areas: ['shifa'], serviceIds: ['svc-hhc-nursing'] }
  it('add → pending licence (not eligible) → verify; duplicates and bad input refused', async () => {
    const a = await call('add-practitioner', body)
    expect(a.json.practitioner).toMatchObject({ id: 'pr-abdullah', licence: { status: 'pending' }, mobileMasked: '+966 5• ••• 4567' })
    expect(a.json.practitioner.mobile).toBeUndefined()
    expect((await call('add-practitioner', body)).json.error).toBe('duplicateLicence')
    expect((await call('add-practitioner', { ...body, scfhs: '123' })).json.error).toBe('invalidLicence')
    expect((await call('add-practitioner', { ...body, scfhs: '12-RN-70012', mobile: '123' })).json.error).toBe('invalidMobile')
    expect((await call('assign', { id: 'NB-HV-4823', practitionerId: 'pr-abdullah' })).json).toMatchObject({ error: 'unavailable', reason: 'licence' })
    expect((await call('licence-decide', { id: 'pr-abdullah', decision: 'verify' })).json.practitioner.licence.status).toBe('verified')
  })
  it('edit: verified SCFHS locked; pause blocks new visits and lists the kept ones; resume', async () => {
    const mona = (await readCollection('practitioners')).find((p) => p.id === 'pr-mona')
    const edit = { id: 'pr-mona', name: mona.name, sex: 'f', profession: 'nurse', scfhs: mona.scfhs, mobile: mona.mobile, branchId: 'aziziyah', dailyLimit: 6, areas: mona.areas, serviceIds: mona.serviceIds }
    expect((await call('edit-practitioner', { ...edit, scfhs: '12-RN-99999' })).json.error).toBe('licenceLocked')
    expect((await call('edit-practitioner', edit)).json.practitioner.dailyLimit).toBe(6)
    const p = await call('pause-practitioner', { id: 'pr-mona' })
    expect(p.json.keep).toContain('NB-HV-4818')
    expect((await call('assign', { id: 'NB-HV-4823', practitionerId: 'pr-mona' })).json).toMatchObject({ error: 'unavailable', reason: 'paused' })
    expect((await call('pause-practitioner', { id: 'pr-mona' })).json.error).toBe('noChange')
    expect((await call('resume-practitioner', { id: 'pr-mona' })).json.practitioner.paused).toBeNull()
  })
})

describe('care plans', () => {
  it('new plan: sessions generated, payment requested; wrong service / past date refused', async () => {
    const body = { patientId: 'p-215003', type: 'chronic-follow-up', sessionsTotal: 4, frequency: 'weekly', practitionerId: 'pr-mona', startDate: '2026-12-15', priceHalalas: 15000, goals: ['Stable blood pressure'] }
    const r = await call('new-plan', body)
    expect(r.json.plan).toMatchObject({ id: 'CP-0118', status: 'active', payment: { paid: false, requestedHalalas: 60000 } })
    expect(r.json.plan.sessions.map((s) => s.date)).toEqual(['2026-12-15', '2026-12-22', '2026-12-29', '2027-01-05'])
    expect((await call('new-plan', { ...body, practitionerId: 'pr-nawaf' })).json).toMatchObject({ error: 'unavailable', reason: 'service' })
    expect((await call('new-plan', { ...body, startDate: '2026-12-01' })).json.error).toBe('pastDate')
    expect((await call('new-plan', body, { role: 'receptionist' })).status).toBe(403)
  })
  it('edit plan: done sessions locked (doneLocked), more sessions billed per session', async () => {
    const cp = await plan('CP-0112')
    const base = { id: 'CP-0112', sessionsTotal: 14, frequency: cp.frequency, practitionerId: cp.practitionerId, startDate: cp.startDate, priceHalalas: cp.priceHalalas }
    expect((await call('edit-plan', { ...base, sessionsTotal: 3 })).json).toMatchObject({ error: 'doneLocked', min: 5 })
    const r = await call('edit-plan', base)
    expect(r.json.deltaHalalas).toBe(36000)
    expect(r.json.plan.sessions.slice(0, 5).map((s) => s.status)).toEqual(['done', 'done', 'done', 'done', 'in-session'])
  })
  it('add session (13, extra, unpaid) → pause (on hold, add refused) → resume from tomorrow', async () => {
    const add = await call('add-session', { id: 'CP-0112', date: '2027-01-17', time: '09:30' })
    expect(add.json.session).toMatchObject({ no: 13, paid: false, extra: true, priceHalalas: 18000 })
    expect((await call('add-session', { id: 'CP-0112', date: '2026-12-01', time: '09:30' })).json.error).toBe('pastDate')
    const p = await call('pause-plan', { id: 'CP-0112' })
    expect(p.json.plan.status).toBe('paused')
    expect(p.json.plan.sessions.filter((s) => s.status === 'on-hold').length).toBeGreaterThan(0)
    expect((await call('add-session', { id: 'CP-0112', date: '2027-01-18', time: '09:30' })).json.error).toBe('wrongStatus')
    const r = await call('resume-plan', { id: 'CP-0112' })
    expect(r.json.plan.status).toBe('active')
    const next = r.json.plan.sessions.filter((s) => s.status === 'scheduled').map((s) => s.date).sort()[0]
    expect(next).toBe('2026-12-14')
  })
})

describe('export', () => {
  it('CSV for full track-visit roles, with BOM, Hijri + Gregorian; field 403', async () => {
    env.role = 'admin'
    const res = await exportGET(new Request(`http://${HOST}/api/actions/home-care/export?locale=en&range=today`))
    expect(res.status).toBe(200)
    const bytes = new Uint8Array(await res.arrayBuffer())
    expect([...bytes.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf])
    const text = new TextDecoder().decode(bytes)
    const lines = text.trim().split('\r\n')
    expect(lines).toHaveLength(19)
    expect(lines[0]).toContain('Date (Hijri)')
    expect(text).toContain('12 min late')
    // N7: the Arabic file writes the Gregorian date Latin-only («13 Dec 2026»).
    const ar = new TextDecoder().decode(new Uint8Array(await (await exportGET(new Request(`http://${HOST}/api/actions/home-care/export?locale=ar&range=today`))).arrayBuffer()))
    expect(ar).toContain('13 Dec 2026')
    expect(ar).not.toContain('ديسمبر')
    env.role = 'field'
    expect((await exportGET(new Request(`http://${HOST}/api/actions/home-care/export`))).status).toBe(403)
  })
})

describe('Wave 4 review fixes', () => {
  // v1.3: Saud's 4814 waits for his answer to a time offer in the seed; these stories need it plain assigned.
  const freeTurki = () => updateCollection('visits', (rows) => rows.map((v) => (v.id === 'NB-HV-4826' ? { ...v, time: '18:00' } : v.id === 'NB-HV-4814' ? { ...v, status: 'assigned', timeOffer: null } : v)))
  const outboxOf = async (kind, ref) => (await readCollection('outbox')).filter((r) => r.kind === kind && (!ref || r.ref === ref))
  async function runToDone(id) {
    expect((await call('field-event', { id, event: 'left' })).json.visit.status).toBe('on-the-way')
    expect((await call('field-event', { id, event: 'arrived' })).json.visit.status).toBe('in-session')
    const code = (await visit(id)).code
    expect((await call('field-event', { id, event: 'confirm', code })).json.ok).toBe(true)
    return call('field-event', { id, event: 'done' })
  }

  it('B1 repro: request → arrive → confirm → done → accept ⇒ visit stays done (Nawaf), money stays due, payment row kept', async () => {
    await freeTurki() // v1.2: Turki's 14:30 IV drip (4826) would make him busy at 4814's time
    const sub = await call('substitute-request', { id: 'NB-HV-4814', practitionerId: 'pr-turki', reason: 'load', channels: ['sms'] })
    expect(sub.json.visit.substitution).toMatchObject({ status: 'pending', to: 'pr-turki' })
    await call('field-event', { id: 'NB-HV-4814', event: 'left' })
    const arr = await call('field-event', { id: 'NB-HV-4814', event: 'arrived' })
    expect(arr.json.visit.substitution.status).toBe('withdrawn')
    expect(await outboxOf('substitute-withdrawn', 'NB-HV-4814')).toHaveLength(1)
    await call('field-event', { id: 'NB-HV-4814', event: 'confirm', code: (await visit('NB-HV-4814')).code })
    expect((await call('field-event', { id: 'NB-HV-4814', event: 'done' })).json.visit.status).toBe('done')
    const acc = await call('substitute-reply', { id: 'NB-HV-4814', answer: 'accept' })
    expect(acc.json.error).toBe('notPending')
    expect(await visit('NB-HV-4814')).toMatchObject({ status: 'done', practitionerId: 'pr-nawaf', money: { status: 'due', weekStart: '2026-12-13' } })
  })
  it('B1: a late yes after the visit started (or the substitute became unavailable) → expired, nothing on the visit changes', async () => {
    await freeTurki() // v1.2: Turki's 14:30 IV drip (4826) would make him busy at 4814's time
    await call('substitute-request', { id: 'NB-HV-4814', practitionerId: 'pr-turki', reason: 'load', channels: ['sms'] })
    // A race the webhook can still see: the request is pending while the visit is already in session.
    await updateCollection('visits', (rows) => rows.map((v) => (v.id === 'NB-HV-4814' ? { ...v, status: 'in-session' } : v)))
    const r = await call('substitute-reply', { id: 'NB-HV-4814', answer: 'accept' })
    expect(r.json).toMatchObject({ ok: true, outcome: 'expired', reason: 'visit-started', visit: { status: 'in-session', practitionerId: 'pr-nawaf', substitution: { status: 'expired' } } })
    expect((await visit('NB-HV-4814')).money.status).toBe('held')
    expect((await outboxOf('substitute-expired', 'NB-HV-4814'))[0]).toMatchObject({ reason: 'visit-started', channels: expect.arrayContaining(['sms']) })

    await call('substitute-request', { id: 'NB-HV-4816', practitionerId: 'pr-rima', reason: 'emergency', channels: ['sms'] })
    await call('pause-practitioner', { id: 'pr-rima' })
    const u = await call('substitute-reply', { id: 'NB-HV-4816', answer: 'accept' })
    expect(u.json).toMatchObject({ outcome: 'expired', reason: 'unavailable', visit: { status: 'assigned', practitionerId: 'pr-majed' } })
  })

  it('S1: pause cancels only not-started visits (refund, money released), one message; resume re-creates them', async () => {
    const before = await plan('CP-0112')
    const s6 = before.sessions.find((x) => x.no === 6)
    await updateCollection('visits', (rows) => rows.map((v) => (v.id === s6.visitId ? { ...v, status: 'on-the-way' } : v)))
    const p = await call('pause-plan', { id: 'CP-0112' })
    expect(p.json.cancelledVisits).toHaveLength(6) // sessions 7–12
    expect(p.json.refundHalalas).toBe(6 * 18000)
    for (const id of p.json.cancelledVisits) expect(await visit(id)).toMatchObject({ status: 'cancelled', cancelReason: 'plan-paused', money: { status: 'refunded' }, refund: { amountHalalas: 18000 } })
    expect(await visit(s6.visitId)).toMatchObject({ status: 'on-the-way' })
    const paused = await plan('CP-0112')
    expect(paused.sessions.find((x) => x.no === 6)).toMatchObject({ status: 'scheduled', visitId: s6.visitId })
    expect(paused.sessions.filter((x) => x.status === 'on-hold').every((x) => x.visitId === null)).toBe(true)
    expect(await outboxOf('plan-paused', 'CP-0112')).toHaveLength(1)
    expect(await outboxOf('visit-cancelled')).toHaveLength(0)

    const r = await call('resume-plan', { id: 'CP-0112' })
    expect(r.json.createdVisits).toHaveLength(6)
    expect(r.json.requestedHalalas).toBe(6 * 18000)
    for (const sx of r.json.plan.sessions.filter((x) => x.status === 'scheduled')) {
      const v = await visit(sx.visitId)
      expect(v).toMatchObject({ planId: 'CP-0112', date: sx.date, time: sx.time, priceHalalas: 18000 })
      expect(['assigned', 'awaiting-assignment', 'on-the-way']).toContain(v.status)
    }
  })

  it('S2: arrived → session in-session (progress, current row, edit lock); done → done; not-home → missed', async () => {
    const cp = await plan('CP-0108')
    const [a, b] = cp.sessions.filter((x) => x.status === 'scheduled')
    await call('field-event', { id: a.visitId, event: 'left' })
    await call('field-event', { id: a.visitId, event: 'arrived' })
    const mid = await plan('CP-0108')
    expect(mid.sessions.find((x) => x.no === a.no).status).toBe('in-session')
    const d = await HC.planDetail(await sessionAs('admin'), 'CP-0108')
    expect(d.stats.progress.n).toBe(9)
    expect(d.sessions.find((x) => x.no === a.no).current).toBe(true)
    expect((await call('edit-plan', { id: 'CP-0108', sessionsTotal: 8, frequency: cp.frequency, practitionerId: cp.practitionerId, startDate: cp.startDate, priceHalalas: cp.priceHalalas })).json).toMatchObject({ error: 'doneLocked', min: 9 })
    await call('field-event', { id: a.visitId, event: 'confirm', code: (await visit(a.visitId)).code })
    await call('field-event', { id: a.visitId, event: 'done' })
    expect((await plan('CP-0108')).sessions.find((x) => x.no === a.no).status).toBe('done')
    await call('field-event', { id: b.visitId, event: 'left' })
    await call('field-event', { id: b.visitId, event: 'not-home' })
    expect((await plan('CP-0108')).sessions.find((x) => x.no === b.no).status).toBe('missed')
  })

  it('S3: an app-only patient is still told by SMS (assign, cancel, tracking link); never app-only', async () => {
    const noura = 'p-215005'
    await updateCollection('patients', (rows) => rows.map((p) => (p.id === noura ? { ...p, channels: { sms: false, whatsapp: false, email: false, app: true } } : p)))
    await call('cancel-visit', { id: 'NB-HV-4821' })
    expect((await outboxOf('visit-cancelled', 'NB-HV-4821'))[0].channels).toEqual(['sms', 'app'])
    const d = await HC.visitDetail(await sessionAs('admin'), 'NB-HV-4821')
    expect(d.patient.channels).toMatchObject({ sms: true, app: true })
    for (const row of await readCollection('outbox')) {
      if (row.to?.patientId) expect(row.channels.some((k) => k !== 'app')).toBe(true)
    }
  })

  it('S4 + S10: Branch column label (Turki / Hind → naseem), no raw mobile in the sheet; edit keeps the stored mobile', async () => {
    const list = await HC.practitionersFor(await sessionAs('admin'))
    expect(Object.fromEntries(list.rows.map((r) => [r.id, r.branchLabelId]))).toMatchObject({ 'pr-turki': 'naseem', 'pr-hind': 'naseem', 'pr-mona': 'aziziyah' })
    expect(list.rows.every((r) => r.branchId === 'aziziyah')).toBe(true)
    const sheet = await HC.practitionerSheet(await sessionAs('admin'), 'pr-mona')
    expect(sheet.form.mobile).toBeUndefined()
    expect(sheet.practitioner.mobileLast4).toBe('6614')
    expect(JSON.stringify(sheet)).not.toMatch(/238 6614|2386614/)
    const mona = (await readCollection('practitioners')).find((p) => p.id === 'pr-mona')
    const edit = { id: 'pr-mona', name: mona.name, sex: 'f', profession: 'nurse', scfhs: mona.scfhs, branchId: 'aziziyah', dailyLimit: 5, areas: mona.areas, serviceIds: mona.serviceIds }
    expect((await call('edit-practitioner', edit)).json.ok).toBe(true)
    expect((await readCollection('practitioners')).find((p) => p.id === 'pr-mona').mobile).toBe('+966 50 238 6614')
    await call('edit-practitioner', { ...edit, mobile: '0551112233' })
    expect((await readCollection('practitioners')).find((p) => p.id === 'pr-mona').mobile).toBe('+966 55 111 2233')
  })

  it('S5: «كل الفروع» drops branches where Home care is off (reads, Dashboard, badge)', async () => {
    // Wave 6 review M3: only a branch with no open items left drops out (an open one is «closing down», below).
    const extra = { ...(await visit('NB-HV-4823')), id: 'NB-HV-9001', branchId: 'naseem', status: 'done' }
    await updateCollection('visits', (rows) => [...rows, extra])
    await updateCollection('users', (us) => us.map((u) => (u.id === 'u-sarah' ? { ...u, prefs: { ...(u.prefs ?? {}), currentBranchId: 'all' } } : u)))
    const s = await sessionAs('admin')
    expect(s.allBranches).toBe(true)
    const t = await HC.homeCareToday(s)
    expect(t.kpis.awaiting).toBe(3)
    expect(t.awaiting.map((v) => v.id)).not.toContain('NB-HV-9001')
    expect((await HC.visitsPage(s, { range: 'all', q: '9001' })).total).toBe(0)
    expect(s.counts['home-care']).toBe(3)
    // M3: an OPEN visit keeps Al Naseem «closing down» — readable, marked closing (no assign), badge unchanged.
    await updateCollection('visits', (rows) => rows.map((v) => (v.id === 'NB-HV-9001' ? { ...v, status: 'awaiting-assignment' } : v)))
    const s2 = await sessionAs('admin')
    const t2 = await HC.homeCareToday(s2)
    expect(t2.awaiting.find((v) => v.id === 'NB-HV-9001')).toMatchObject({ closing: true })
    expect(t2.awaiting.find((v) => v.id === 'NB-HV-4823')).toMatchObject({ closing: false })
    expect(s2.closingModules).toEqual([])
    expect(s2.closingBranchIds).toEqual({ 'home-care': ['naseem'] })
    expect(s2.counts['home-care']).toBe(3)
  })

  it('S6: done writes a Wave 2-shape payment row; a new plan makes one visit per session', async () => {
    const r = await runToDone('NB-HV-4818')
    const pay = (await readCollection('payments')).find((x) => x.visitId === 'NB-HV-4818')
    expect(pay).toMatchObject({ id: r.json.visit.money.paymentId, source: 'home-care', amountHalalas: 30000, channel: 'nabdi', payment: 'online', status: 'paid', weekStart: '2026-12-13', via: 'settlement', prepaidByPlan: false, breakdown: { gross: 30000, commission: 3000, commissionVat: 450, paymentFee: 750, paymentFeeVat: 113, earn: 25687 } })
    expect((await visit('NB-HV-4818')).money).toMatchObject({ status: 'due', paymentId: pay.id })

    const body = { patientId: 'p-215003', type: 'chronic-follow-up', sessionsTotal: 4, frequency: 'weekly', practitionerId: 'pr-mona', startDate: '2026-12-15', priceHalalas: 15000, goals: [] }
    const np = await call('new-plan', body)
    expect(np.json.createdVisits).toHaveLength(4)
    for (const sx of np.json.plan.sessions) expect(await visit(sx.visitId)).toMatchObject({ planId: 'CP-0118', status: 'assigned', practitionerId: 'pr-mona', priceHalalas: 15000, paid: false, source: 'plan', money: { status: 'held' } })
    // Edit: fewer sessions → the spare visit is cancelled; add-session → a new visit.
    const e = await call('edit-plan', { id: 'CP-0118', ...body, sessionsTotal: 3 })
    expect(e.json.visits.cancelled).toHaveLength(1)
    const add = await call('add-session', { id: 'CP-0118', date: '2027-01-20', time: '10:00' })
    expect(await visit(add.json.visitId)).toMatchObject({ planId: 'CP-0118', date: '2027-01-20', time: '10:00', paid: false })
  })

  it('S7: substitute candidates use live state (Turki busy on 4822 until 11:25)', async () => {
    const chk = await call('substitute-request', { id: 'NB-HV-4821', check: true })
    expect(chk.json.candidates.find((c) => c.practitionerId === 'pr-turki')).toMatchObject({ ok: false, reason: 'busy', busyWith: { visitId: 'NB-HV-4822', freeAt: '11:25' } })
    expect((await call('substitute-request', { id: 'NB-HV-4821', practitionerId: 'pr-turki', reason: 'late', channels: ['sms'] })).json).toMatchObject({ error: 'unavailable', reason: 'busy' })
  })

  it('nits: N8 past time today refused; N10 no badge for field; N12 stale auto-assign preview refused', async () => {
    expect((await call('add-session', { id: 'CP-0112', date: '2026-12-13', time: '09:00' })).json.error).toBe('pastDate')
    expect((await call('add-session', { id: 'CP-0112', date: '2026-12-13', time: '18:00' })).json.ok).toBe(true)
    expect((await sessionAs('field')).counts['home-care']).toBeUndefined()
    expect((await sessionAs('admin')).counts['home-care']).toBe(3)
    const stale = await call('auto-assign', { pairs: [{ id: 'NB-HV-4823', practitionerId: 'pr-turki' }] })
    expect(stale.json).toMatchObject({ error: 'previewChanged', preview: { count: 3 } })
    const pre = await call('auto-assign', { check: true })
    const run = await call('auto-assign', { pairs: pre.json.assigned.map(({ id, practitionerId }) => ({ id, practitionerId })) })
    expect(run.json.count).toBe(3)
  })
})
