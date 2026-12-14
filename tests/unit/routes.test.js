// Route-level tests of the Wave 2 actions and read helpers (review: B1, B2, S1, S2, S3, nit 1, nit 7).
// The store runs in a scratch folder (PP_DATA_DIR) so the dev server's data/db is never touched; Next / next-intl
// request APIs are mocked: the role comes from the mocked `pp_as` cookie, a redirect throws REDIRECT.
import { describe, it, expect, beforeEach, afterAll, vi } from 'vitest'
import { mkdtempSync, rmSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const env = vi.hoisted(() => {
  const state = { role: 'admin' }
  return state
})
process.env.PP_DATA_DIR = mkdtempSync(path.join(os.tmpdir(), 'pp-routes-'))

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
const B = await import('@/lib/server/bookings')
const { nowFor } = await import('@/lib/server/clock')
const { ATTEMPT_LIMIT } = await import('@/lib/server/booking-actions')

const routes = {}
for (const name of ['accept', 'create', 'reschedule', 'check-in', 'case-open', 'case-save', 'case-send', 'case-edit', 'pay-code-new', 'pay-simulate', 'pay-cash']) {
  routes[name] = (await import(`@/app/api/actions/bookings/${name}/route.js`)).POST
}

const HOST = 'localhost:3400'
async function call(name, body, { role = 'admin', headers = {}, raw } = {}) {
  env.role = role
  const req = new Request(`http://${HOST}/api/actions/bookings/${name}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', host: HOST, ...headers },
    body: raw ?? JSON.stringify(body),
  })
  const res = await routes[name](req)
  return { status: res.status, json: await res.json() }
}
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

describe('roles (403)', () => {
  it('field and coordinator are refused every bookings action', async () => {
    for (const role of ['field', 'coordinator']) {
      expect((await call('accept', { id: 'NB-B-4821' }, { role })).status).toBe(403)
      expect((await call('check-in', { code: '123456' }, { role })).status).toBe(403)
      expect((await call('case-open', { bookingId: 'NB-B-4790' }, { role })).status).toBe(403)
      expect((await call('pay-code-new', { caseId: 'NB-C-2207' }, { role })).status).toBe(403)
    }
  })
  it('receptionist opens a case but cannot edit the plan; accountant only pays', async () => {
    expect((await call('case-open', { bookingId: 'NB-B-4790' }, { role: 'receptionist' })).status).toBe(200)
    const save = await call('case-save', { id: 'NB-C-2207', notes: { complaint: 'x' } }, { role: 'receptionist' })
    expect(save).toEqual({ status: 403, json: { ok: false, error: 'forbidden' } })
    expect((await call('check-in', { code: '123456' }, { role: 'accountant' })).status).toBe(403)
    expect((await call('pay-code-new', { caseId: 'NB-C-2207' }, { role: 'accountant' })).status).toBe(200)
  })
})

describe('CSRF guard', () => {
  it('text/plain → 415, foreign Origin → 403', async () => {
    const plain = await call('accept', null, { headers: { 'content-type': 'text/plain' }, raw: '{"id":"NB-B-4821"}' })
    expect(plain.status).toBe(415)
    const foreign = await call('accept', { id: 'NB-B-4821' }, { headers: { origin: 'https://evil.example' } })
    expect(foreign.status).toBe(403)
    const same = await call('accept', { id: 'NB-B-4821' }, { headers: { origin: `http://${HOST}` } })
    expect(same.status).toBe(200)
  })
})

describe('stale payment code (B2)', () => {
  it('case-save with changed lines voids the pending code; the new code is at the new total', async () => {
    const c0 = (await readCollection('cases')).find((c) => c.id === 'NB-C-2207')
    expect(c0.paymentId).toBe('NB-P-5531')
    const first = await call('pay-code-new', { caseId: 'NB-C-2207' })
    expect(first.json.payment.amountHalalas).toBe(259000)
    const keep = c0.lines.slice(0, 1).map(({ id, serviceId, qty, priceHalalas }) => ({ id, serviceId, qty, priceHalalas }))
    const save = await call('case-save', { id: 'NB-C-2207', lines: keep })
    expect(save.status).toBe(200)
    expect(save.json.voidedPaymentId).toBe('NB-P-5531')
    expect(save.json.case.paymentId).toBeNull()
    const gross = save.json.totals.gross
    expect(gross).toBe(keep[0].qty * keep[0].priceHalalas)
    const voided = (await readCollection('payments')).find((p) => p.id === 'NB-P-5531')
    expect(voided).toMatchObject({ status: 'void', code: null })
    // The old code can't be paid any more.
    expect((await call('pay-simulate', { caseId: 'NB-C-2207' })).json.error).toBe('wrongStatus')
    const fresh = await call('pay-code-new', { caseId: 'NB-C-2207' })
    expect(fresh.json.payment.id).not.toBe('NB-P-5531')
    expect(fresh.json.payment.amountHalalas).toBe(gross)
    const paid = await call('pay-simulate', { caseId: 'NB-C-2207' })
    expect(paid.status).toBe(200)
    expect(paid.json.payment.amountHalalas).toBe(gross)
  })

  it('saving notes only keeps the pending code', async () => {
    const save = await call('case-save', { id: 'NB-C-2207', notes: { complaint: 'a' } })
    expect(save.json.voidedPaymentId).toBeNull()
    expect(save.json.case.paymentId).toBe('NB-P-5531')
  })

  it('pay-simulate refuses a code whose amount is not the plan total', async () => {
    await updateCollection('payments', (rows) => rows.map((p) => (p.id === 'NB-P-5531' ? { ...p, amountHalalas: 1 } : p)))
    const res = await call('pay-simulate', { caseId: 'NB-C-2207' })
    expect(res).toEqual({ status: 422, json: { ok: false, error: 'amountMismatch' } })
  })

  it('pay-cash refuses an amount that is not the current total', async () => {
    const res = await call('pay-cash', { caseId: 'NB-C-2207', amountHalalas: 1, receivedBy: 'u-sarah' })
    expect(res.json.error).toBe('amountMismatch')
  })

  it('case-edit (sent → draft) voids the pending code', async () => {
    await updateCollection('cases', (rows) =>
      rows.map((c) => (c.id === 'NB-C-2207' ? { ...c, channels: { ...c.channels, app: true } } : c)),
    )
    expect((await call('case-send', { id: 'NB-C-2207' })).status).toBe(200)
    const edit = await call('case-edit', { id: 'NB-C-2207' })
    expect(edit.status).toBe(200)
    expect(edit.json.voidedPaymentId).toBe('NB-P-5531')
    expect(edit.json.case).toMatchObject({ status: 'draft', paymentId: null })
  })
})

describe('case-save notes merge (nit 1) and real-channel totals (nit 2)', () => {
  it('a note not sent is kept', async () => {
    await call('case-save', { id: 'NB-C-2207', notes: { complaint: 'c1', diagnosis: 'd1' } })
    const res = await call('case-save', { id: 'NB-C-2207', notes: { complaint: 'c2' } })
    expect(res.json.case.notes).toEqual({ complaint: 'c2', diagnosis: 'd1' })
  })
  it('totals carry online + clinic and the booking channel', async () => {
    const res = await call('case-save', { id: 'NB-C-2207', notes: { complaint: 'x' } })
    expect(res.json.totals.online.gross).toBe(259000)
    expect(res.json.totals.clinic.paymentFee).toBe(0)
  })
})

describe('working hours (S1; Wave 3: the grid comes from the schedule)', () => {
  const base = { patientId: 'p-208114', serviceId: 'svc-int-follow', doctorId: 'u-rim' }
  it('create refuses times off the slot grid', async () => {
    // Dr. Reem, Mon 14 Dec: morning shift 8:00–16:00, 25-min step (20 + 5 buffer) → 8:00, 8:25, 8:50, 9:15 …;
    // 9:10 is off the step, 13:00 is inside the 13:00–13:30 break, 3:00 and 17:00 are outside her shift.
    for (const startsAt of ['2026-12-14T03:00:00+03:00', '2026-12-14T09:10:00+03:00', '2026-12-14T13:00:00+03:00', '2026-12-14T17:00:00+03:00']) {
      expect(await call('create', { ...base, startsAt })).toEqual({ status: 422, json: { ok: false, error: 'slotUnavailable' } })
    }
  })
  it('create accepts a slot the grid offers', async () => {
    const s = await sessionAs('admin')
    const grid = await B.slotsFor(s, { doctorId: 'u-rim', date: '2026-12-14', durationMin: 30 })
    const free = [...grid.morning, ...grid.evening].find((x) => !x.disabled)
    const res = await call('create', { ...base, startsAt: free.startsAt })
    expect(res.status).toBe(200)
    expect(res.json.booking.startsAt).toBe(free.startsAt)
  })
  it('reschedule refuses 23:30 and accepts an offered slot', async () => {
    const bad = await call('reschedule', { id: 'NB-B-4818', startsAt: '2026-12-15T23:30:00+03:00' })
    expect(bad).toEqual({ status: 422, json: { ok: false, error: 'slotUnavailable' } })
    const s = await sessionAs('admin')
    const days = await B.slotsForDays(s, { doctorId: 'u-rim', dates: ['2026-12-15'], durationMin: 30, ignoreId: 'NB-B-4818' })
    const free = [...days['2026-12-15'].morning, ...days['2026-12-15'].evening].find((x) => !x.disabled)
    expect((await call('reschedule', { id: 'NB-B-4818', startsAt: free.startsAt })).status).toBe(200)
  })
  it('a taken grid slot is still slotTaken (409)', async () => {
    const s = await sessionAs('admin')
    const grid = await B.slotsFor(s, { doctorId: 'u-rim', date: '2026-12-14', durationMin: 30 })
    const taken = [...grid.morning, ...grid.evening].find((x) => x.reason === 'taken')
    if (taken) expect((await call('create', { ...base, startsAt: taken.startsAt })).json.error).toBe('slotTaken')
  })
})

describe('code attempts (S2)', () => {
  it(`${ATTEMPT_LIMIT} wrong check-in codes lock the user (429), other users are not affected`, async () => {
    for (let i = 1; i < ATTEMPT_LIMIT; i++) expect((await call('check-in', { code: '000001' })).json.error).toBe('wrongCode')
    expect(await call('check-in', { code: '000001' })).toEqual({ status: 429, json: { ok: false, error: 'tooManyAttempts' } })
    // Even the right code is refused while locked.
    expect((await call('check-in', { code: '450717' })).status).toBe(429)
    // Another user (the receptionist) still checks in.
    expect((await call('check-in', { code: '450717' }, { role: 'receptionist' })).status).toBe(200)
  })
  it('a right code clears the counter', async () => {
    for (let i = 1; i < ATTEMPT_LIMIT; i++) await call('check-in', { code: '000001' })
    expect((await call('check-in', { code: '450717' })).status).toBe(200)
    expect((await call('check-in', { code: '000001' })).json.error).toBe('wrongCode')
  })
  it('case-open patient codes are throttled too', async () => {
    for (let i = 1; i < ATTEMPT_LIMIT; i++) expect((await call('case-open', { code: '000001' })).json.error).toBe('wrongCode')
    expect((await call('case-open', { code: '000001' })).status).toBe(429)
    expect((await call('case-open', { code: '850529' })).status).toBe(429)
  })
})

describe('read helpers: module guard (B1)', () => {
  const calls = (s) => ({
    requestsFor: () => B.requestsFor(s),
    requestStats: () => B.requestStats(s),
    bookingsFor: () => B.bookingsFor(s),
    bookingsPage: () => B.bookingsPage(s),
    todayFor: () => B.todayFor(s),
    bookingById: () => B.bookingById(s, 'NB-B-4818'),
    requestById: () => B.requestById(s, 'NB-B-4821'),
    breaksFor: () => B.breaksFor(s),
    doctorsFor: () => B.doctorsFor(s),
    servicesFor: () => B.servicesFor(s),
    slotsFor: () => B.slotsFor(s, { doctorId: 'u-rim', date: '2026-12-14' }),
    slotsForDays: () => B.slotsForDays(s, { doctorId: 'u-rim', dates: ['2026-12-14'] }),
    monthCounts: () => B.monthCounts(s, { from: '2026-12-01', to: '2026-12-31' }),
    caseById: () => B.caseById(s, 'NB-C-2207'),
    payFor: () => B.payFor(s, 'NB-C-2207'),
    cashReceiversFor: () => B.cashReceiversFor(s),
    patientsById: () => B.patientsById(undefined, s),
  })
  it('field and coordinator sessions are redirected to the Dashboard by every helper', async () => {
    for (const role of ['field', 'coordinator']) {
      const s = await sessionAs(role)
      expect(s.hiddenModules).toContain('bookings')
      for (const [name, fn] of Object.entries(calls(s))) {
        await expect(fn(), `${role} ${name}`).rejects.toMatchObject({ message: 'REDIRECT', href: '/', locale: 'en' })
      }
    }
  })
  it('admin reads them', async () => {
    const s = await sessionAs('admin')
    for (const fn of Object.values(calls(s))) await expect(fn()).resolves.toBeDefined()
  })
})

describe('payload helpers (S5)', () => {
  it('bookingsPage filters, pages and returns slim rows', async () => {
    const s = await sessionAs('admin')
    const all = await B.bookingsFor(s)
    const p1 = await B.bookingsPage(s)
    expect(p1.total).toBe(all.length)
    expect(p1.rows).toHaveLength(8)
    expect(p1.pages).toBe(Math.ceil(all.length / 8))
    expect(p1.facets.clinics.length).toBeGreaterThan(0)
    const row = p1.rows[0]
    expect(Object.keys(row.patient).sort()).toEqual(['channels', 'id', 'initials', 'name', 'sex'])
    expect(row).not.toHaveProperty('demoCode')
    expect(row).not.toHaveProperty('activity')
    const today = await B.bookingsPage(s, { from: '2026-12-13', to: '2026-12-13', perPage: 50 })
    expect(today.total).toBe(all.filter((b) => b.startsAt.startsWith('2026-12-13')).length)
    const omar = await B.bookingsPage(s, { q: 'omar baw' })
    expect(omar.rows.map((r) => r.id)).toContain('NB-B-4818')
    const walk = await B.bookingsPage(s, { channel: ['walkin'], perPage: 50 })
    expect(walk.rows.every((r) => r.channel === 'walkin')).toBe(true)
    const done = await B.bookingsPage(s, { status: 'checked-in', perPage: 50 })
    expect(done.rows.every((r) => ['in-session', 'done'].includes(r.status))).toBe(true)
    expect((await B.bookingsPage(s, { page: 999 })).page).toBe(p1.pages)
  })
  it('todayFor rows carry no full patient objects', async () => {
    const s = await sessionAs('admin')
    const t = await B.todayFor(s)
    expect(t.kpis.expected).toBe(24)
    for (const b of [...t.bookings, ...t.board.expected, ...t.board.waiting, ...t.board.inSession]) {
      expect(Object.keys(b.patient).sort()).toEqual(['channels', 'id', 'initials', 'name', 'sex'])
      expect(b).not.toHaveProperty('activity')
      expect(b).not.toHaveProperty('note')
    }
  })
})

describe('clock (S3)', () => {
  const settings = { clock: 'fixed', now: '2026-12-13T10:40:00+03:00' }
  it('fixed outside production, real time in production', () => {
    expect(nowFor(settings)).toBe(settings.now)
    vi.stubEnv('NODE_ENV', 'production')
    try {
      expect(nowFor(settings)).not.toBe(settings.now)
      expect(Math.abs(Date.parse(nowFor(settings)) - Date.now())).toBeLessThan(5000)
    } finally {
      vi.unstubAllEnvs()
    }
  })
})
