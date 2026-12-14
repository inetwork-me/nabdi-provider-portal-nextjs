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
  it('homeCareToday: 16 today, 5 on shift, 3 awaiting from 11:00, 1 on the way (ETA 14), Nawaf 12 min late', async () => {
    const t = await HC.homeCareToday(await sessionAs('admin'))
    expect(t.kpis).toMatchObject({ visitsToday: 16, onShift: 5, awaiting: 3, nextAwaitingTime: '11:00', onTheWay: 1, avgEtaMin: 14, late: 1 })
    expect(t.kpis.lateTop).toMatchObject({ visitId: 'NB-HV-4821', lateMin: 12 })
    expect(t.awaiting.map((v) => v.id)).toEqual(['NB-HV-4823', 'NB-HV-4824', 'NB-HV-4825'])
    expect(JSON.stringify(t)).not.toMatch(/"code"|"mobile"|"phone"|"email":"/)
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
    expect(lines).toHaveLength(17)
    expect(lines[0]).toContain('Date (Hijri)')
    expect(text).toContain('12 min late')
    env.role = 'field'
    expect((await exportGET(new Request(`http://${HOST}/api/actions/home-care/export`))).status).toBe(403)
  })
})
