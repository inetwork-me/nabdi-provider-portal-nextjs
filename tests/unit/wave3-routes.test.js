// Route-level tests of the Wave 3 actions (Schedule & availability, Services & prices). Same harness as
// routes.test.js: scratch store (PP_DATA_DIR), mocked Next request APIs, role from the mocked `pp_as` cookie.
// Acceptance (map §7.2): leave approval moves the affected bookings; the 15% price rule works.
import { describe, it, expect, beforeEach, afterAll, vi } from 'vitest'
import { mkdtempSync, rmSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const env = vi.hoisted(() => ({ role: 'admin' }))
process.env.PP_DATA_DIR = mkdtempSync(path.join(os.tmpdir(), 'pp-w3-'))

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
const B = await import('@/lib/server/bookings')
const SCH = await import('@/lib/server/schedule')
const SVC = await import('@/lib/server/services')

const NAMES = {
  schedule: ['approve-leave', 'decline-leave', 'add-leave', 'add-holiday', 'save-shift', 'resolve-conflict', 'copy-week', 'save-rules', 'save-working-days', 'leave-impact'],
  services: ['add', 'edit-price', 'hide', 'show', 'withdraw', 'delete', 'nabdi-decide'],
}
const routes = {}
for (const [mod, names] of Object.entries(NAMES)) {
  for (const n of names) routes[`${mod}/${n}`] = (await import(`@/app/api/actions/${mod}/${n}/route.js`)).POST
}
const HOST = 'localhost:3400'
async function call(name, body, { role = 'admin' } = {}) {
  env.role = role
  const req = new Request(`http://${HOST}/api/actions/${name}`, { method: 'POST', headers: { 'content-type': 'application/json', host: HOST }, body: JSON.stringify(body) })
  const res = await routes[name](req)
  return { status: res.status, json: await res.json() }
}
async function sessionAs(role) {
  env.role = role
  return getSession()
}
const LV1_IDS = ['NB-B-4656', 'NB-B-4657', 'NB-B-4660', 'NB-B-4672', 'NB-B-4673', 'NB-B-4686']

beforeEach(async () => {
  await resetStore()
})
afterAll(async () => {
  await resetStore()
  rmSync(process.env.PP_DATA_DIR, { recursive: true, force: true })
})

describe('seed (Wave 3)', () => {
  it('leaves, schedules and catalog counts match the map', async () => {
    const s = await sessionAs('admin')
    const lv = await SCH.leavesFor(s)
    expect(lv.stats.waiting).toBe(2)
    expect(lv.rows.find((r) => r.id === 'LV-1').affectedCount).toBe(6)
    expect(lv.rows.find((r) => r.id === 'LV-3')).toMatchObject({ displayStatus: 'approved', affectedCount: 9 })
    expect(lv.rows.find((r) => r.id === 'LV-5').displayStatus).toBe('ended')
    const wd = await SCH.workingDaysFor(s)
    expect(wd.summary).toMatchObject({ openDays: 6, hours: 68, slots: 190 })
    expect(await SVC.serviceStats(s)).toMatchObject({ total: 33, categories: 6, visible: 28, hidden: 5, waiting: 2, declined: 1 })
    const week = await SCH.staffWeekFor(s, { weekStart: '2026-12-13' })
    expect(week.conflicts).toHaveLength(1)
    expect(week.conflicts[0]).toMatchObject({ date: '2026-12-15', otherBranch: { id: 'naseem' } })
  })
})

describe('leave approval (acceptance)', () => {
  it('move: 6 bookings go to the same-clinic cover, with activity; Nouf closes with reason leave', async () => {
    const res = await call('schedule/approve-leave', { id: 'LV-1', handling: 'move' })
    expect(res.status).toBe(200)
    expect(res.json).toMatchObject({ count: 6, cover: { id: 'u-ahmed' } })
    const rows = (await readCollection('bookings')).filter((b) => LV1_IDS.includes(b.id))
    expect(rows.every((b) => b.doctorId === 'u-ahmed' && b.activity.at(-1).type === 'moved' && b.activity.at(-1).from === 'u-nouf')).toBe(true)
    const lv = (await readCollection('leaves')).find((l) => l.id === 'LV-1')
    expect(lv).toMatchObject({ status: 'approved', handling: 'move', movedCount: 6, coverId: 'u-ahmed' })
    const s = await sessionAs('admin')
    const grid = await B.slotsFor(s, { doctorId: 'u-nouf', date: '2026-12-20' })
    expect(grid).toMatchObject({ closed: true, reason: 'leave' })
    // a second approval is refused
    expect((await call('schedule/approve-leave', { id: 'LV-1', handling: 'move' })).json.error).toBe('notPending')
  })

  it('cancel-refund: cancelled with an automatic refund when paid online', async () => {
    await call('schedule/approve-leave', { id: 'LV-1', handling: 'cancel-refund' })
    const rows = (await readCollection('bookings')).filter((b) => LV1_IDS.includes(b.id))
    expect(rows.every((b) => b.status === 'cancelled' && b.cancelReason === 'doctor-leave')).toBe(true)
    for (const b of rows) expect(b.refund ? b.refund.amountHalalas === b.priceHalalas && b.refund.reason === 'provider-caused' : b.payment !== 'online').toBe(true)
  })

  it('patient-picks keeps the slot and adds the notice; decline needs a reason', async () => {
    await call('schedule/approve-leave', { id: 'LV-1', handling: 'patient-picks' })
    const b = (await readCollection('bookings')).find((x) => x.id === 'NB-B-4657')
    expect(b).toMatchObject({ status: 'confirmed', doctorId: 'u-nouf', notice: { kind: 'pick-new-time' } })
    expect((await call('schedule/decline-leave', { id: 'LV-2', reason: 'x' })).json.error).toBe('reasonRequired')
    expect((await call('schedule/decline-leave', { id: 'LV-2', reason: 'ضغط مواعيد' })).json.leave.status).toBe('declined')
  })

  it('request-only roles add their own leave (pending) and cannot approve', async () => {
    expect((await call('schedule/add-leave', { staffId: 'u-mona', type: 'sick', from: '2026-12-24' }, { role: 'doctor' })).status).toBe(403)
    const mine = await call('schedule/add-leave', { type: 'sick', from: '2026-12-24' }, { role: 'doctor' })
    expect(mine.json.leave.status).toBe('pending')
    expect((await call('schedule/approve-leave', { id: 'LV-2' }, { role: 'doctor' })).status).toBe(403)
    // admin + 0 affected → approved at once
    const adm = await call('schedule/add-leave', { staffId: 'u-mona', type: 'annual', from: '2027-01-10', to: '2027-01-11' })
    expect(adm.json.leave.status).toBe('approved')
    expect((await call('schedule/add-leave', { staffId: 'u-mona', type: 'annual', from: '2027-01-11' })).json.error).toBe('overlap')
  })
})

describe('shifts and holidays', () => {
  it('a cross-branch overlap is a 409 conflict unless accepted; resolve trims or cancels', async () => {
    const shifts = await readCollection('shifts')
    const az = shifts.find((x) => x.staffId === 'u-khalid' && x.date === '2026-12-15' && x.branchId === 'aziziyah')
    const other = shifts.find((x) => x.staffId === 'u-khalid' && x.date === '2026-12-15' && x.branchId === 'naseem')
    const trim = await call('schedule/resolve-conflict', { shiftId: az.id, otherId: other.id, option: 'trim' })
    expect(trim.json).toMatchObject({ from: '14:00', to: '16:00' })
    // add one more overlapping shift → conflict
    const res = await call('schedule/save-shift', { staffId: 'u-khalid', date: '2026-12-15', kind: 'custom', from: '16:00', to: '20:00' })
    expect(res.status).toBe(409)
    expect(res.json.error).toBe('conflict')
    expect(res.json.conflicts[0].other.id).toBe(other.id)
    expect((await call('schedule/save-shift', { staffId: 'u-khalid', date: '2026-12-18', kind: 'morning' })).json).toMatchObject({ error: 'closedDay', reason: 'closed' })
  })

  it('copy week fills only empty staff-days; receptionist cannot', async () => {
    const res = await call('schedule/copy-week', { weekStart: '2027-01-17' })
    expect(res.json.added).toBeGreaterThan(0)
    expect((await call('schedule/copy-week', { weekStart: '2027-01-17' })).json.added).toBe(0)
    expect((await call('schedule/copy-week', { weekStart: '2027-01-17' }, { role: 'receptionist' })).status).toBe(403)
  })

  it('a closed holiday closes the day and asks the patients to pick again', async () => {
    const res = await call('schedule/add-holiday', { name: 'Test', from: '2026-12-23', to: '2026-12-23', branchIds: 'all', mode: 'closed' })
    expect(res.json.told.length).toBeGreaterThan(0)
    const s = await sessionAs('admin')
    expect((await B.slotsFor(s, { doctorId: 'u-majed', date: '2026-12-23' })).reason).toBe('holiday')
  })

  it('channels: at least one stays on; rules write branches.channelsOff', async () => {
    const rules = { slotMin: 30, bufferMin: 5, windowDays: 30, minNoticeMin: 120, sameDay: true, waitlist: true, noShowAfterMin: 15, autoRelease: true, blockAfterNoShows: { on: false, count: 3 }, freeCancelHours: 6, lateFeeHalalas: 5000, policy: 'x', confirm: 'auto' }
    expect((await call('schedule/save-rules', { rules, channels: { nabdi: false, online: false, walkin: false } })).json.error).toBe('noChannel')
    await call('schedule/save-rules', { rules, channels: { nabdi: true, online: false, walkin: true } })
    expect((await readCollection('branches')).find((b) => b.id === 'aziziyah').channelsOff).toEqual(['online'])
    expect((await call('schedule/save-rules', { rules, channels: { nabdi: true, online: true, walkin: true } }, { role: 'doctor' })).status).toBe(403)
  })
})

describe('services (15% rule)', () => {
  it('250 → 287.50 applies, 287.51 goes to review; bookings keep their price', async () => {
    const before = (await readCollection('bookings')).filter((b) => b.serviceId === 'svc-dent-clean').map((b) => b.priceHalalas)
    const ok = await call('services/edit-price', { id: 'svc-derm-consult', priceHalalas: 28750 })
    expect(ok.json).toMatchObject({ decision: 'apply', service: { priceHalalas: 28750, status: 'live' } })
    await resetStore()
    expect((await call('services/edit-price', { id: 'svc-derm-consult', priceHalalas: 28751 })).json.error).toBe('reasonRequired')
    const rev = await call('services/edit-price', { id: 'svc-derm-consult', priceHalalas: 30000, reason: 'تكلفة الأجهزة' })
    expect(rev.json).toMatchObject({ decision: 'review', service: { priceHalalas: 25000, status: 'price-review' }, request: { type: 'price', toHalalas: 30000 } })
    const dec = await call('services/nabdi-decide', { requestId: rev.json.request.id, decision: 'approve' })
    expect(dec.json.service).toMatchObject({ priceHalalas: 30000, status: 'live' })
    const log = await readCollection('serviceLog')
    expect(log.filter((r) => r.serviceId === 'svc-derm-consult').map((r) => r.result)).toEqual(expect.arrayContaining(['waiting', 'approved']))
    expect((await readCollection('bookings')).filter((b) => b.serviceId === 'svc-dent-clean').map((b) => b.priceHalalas)).toEqual(before)
  })

  it('new service → pending, hidden and not bookable; withdraw removes it; hide keeps it bookable', async () => {
    const add = await call('services/add', { name: { ar: 'جلسة تقشير', en: 'Peeling session' }, category: 'consult', visitType: 'clinic', clinicId: 'cl-az-derm', durationMin: 30, priceHalalas: 40000 })
    expect(add.json.service).toMatchObject({ status: 'pending', visible: false })
    const s = await sessionAs('admin')
    expect((await B.servicesFor(s)).some((x) => x.id === add.json.service.id)).toBe(false)
    expect((await call('services/hide', { id: add.json.service.id })).json.error).toBe('wrongStatus')
    expect((await call('services/withdraw', { id: add.json.service.id })).json.removed).toBe(true)
    await call('services/hide', { id: 'svc-derm-consult' })
    expect((await B.servicesFor(await sessionAs('admin'))).some((x) => x.id === 'svc-derm-consult')).toBe(true)
    expect((await call('services/delete', { id: 'svc-derm-consult' })).json.error).toBe('wrongStatus')
    expect((await call('services/delete', { id: 'svc-dent-fluoride' })).json.id).toBe('svc-dent-fluoride')
  })

  it('coordinator edits home services only; doctor / accountant read only', async () => {
    const home = { name: { ar: 'زيارة', en: 'Visit' }, category: 'home-care', visitType: 'home', durationMin: 60, priceHalalas: 30000 }
    expect((await call('services/add', home, { role: 'coordinator' })).status).toBe(200)
    expect((await call('services/add', { ...home, visitType: 'clinic' }, { role: 'coordinator' })).status).toBe(403)
    for (const role of ['doctor', 'accountant']) expect((await call('services/edit-price', { id: 'svc-derm-consult', priceHalalas: 26000 }, { role })).status).toBe(403)
    expect((await call('services/edit-price', { id: 'svc-derm-consult', priceHalalas: 26000 }, { role: 'receptionist' })).status).toBe(403)
  })
})
