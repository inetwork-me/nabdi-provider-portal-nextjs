// Wave 3 review — server fixes (B1, S1–S12, S14, nits). Same harness as wave3-routes.test.js: scratch store
// (PP_DATA_DIR), mocked Next request APIs, role from the mocked `pp_as` cookie (null = settings.currentUserId).
import { describe, it, expect, beforeEach, afterAll, vi } from 'vitest'
import { mkdtempSync, rmSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const env = vi.hoisted(() => ({ role: 'admin' }))
process.env.PP_DATA_DIR = mkdtempSync(path.join(os.tmpdir(), 'pp-w3r-'))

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
const SCH = await import('@/lib/server/schedule')
const SVC = await import('@/lib/server/services')
const { csvCell, csvDocument } = await import('@/lib/csv')
const AV = await import('@/lib/domain/availability')
const { priceDecisionFor, logNewestFirst } = await import('@/lib/domain/services')

const NAMES = {
  schedule: ['approve-leave', 'add-leave', 'add-holiday', 'update-holiday', 'delete-holiday', 'resolve-conflict', 'delete-shift', 'save-rules', 'leave-impact'],
  services: ['add', 'edit-price', 'edit-pending', 'hide', 'show', 'resend', 'nabdi-decide'],
  bookings: ['create'],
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
/** Sign in as a specific seeded user (no `?as=` cookie: settings.currentUserId). */
async function signInAs(userId) {
  await updateCollection('settings', (x) => ({ ...x, currentUserId: userId }))
}
const redirectOf = async (p) => {
  try {
    await p
    return null
  } catch (e) {
    if (e.message !== 'REDIRECT') throw e
    return e.href
  }
}
const RULES = { slotMin: 20, bufferMin: 5, windowDays: 30, minNoticeMin: 120, sameDay: true, waitlist: true, noShowAfterMin: 15, autoRelease: true, blockAfterNoShows: { on: false, count: 3 }, freeCancelHours: 6, lateFeeHalalas: 5000, policy: 'x', confirm: 'auto' }

beforeEach(async () => {
  await resetStore()
})
afterAll(async () => {
  await resetStore()
  rmSync(process.env.PP_DATA_DIR, { recursive: true, force: true })
})

describe('B1 · CSV formula injection', () => {
  it('prefixes formula starters and quotes', () => {
    expect(csvCell('=HYPERLINK("http://x","a")')).toBe(`"'=HYPERLINK(""http://x"",""a"")"`)
    for (const v of ['+1', '-2+3', '@SUM(A1)', '\tx', '\rx']) expect(csvCell(v).startsWith(`"'`) || csvCell(v).startsWith(`'`)).toBe(true)
    expect(csvCell('كشف جلدية')).toBe('كشف جلدية')
    expect(csvCell('a,b')).toBe('"a,b"')
    expect(csvCell(-12)).toBe('-12')
    expect(csvCell(null)).toBe('')
    expect(csvDocument([['a', '=1']])).toBe(`﻿a,"'=1"`)
  })
})

describe('S1 · schedule visibility per role', () => {
  it('tabs per role', async () => {
    expect(SCH.scheduleTabsFor(await sessionAs('admin'))).toEqual(['workingDays', 'staff', 'rules', 'leave'])
    expect(SCH.scheduleTabsFor(await sessionAs('doctor'))).toEqual(['workingDays', 'rules', 'leave'])
    for (const role of ['receptionist', 'coordinator', 'field', 'accountant']) expect(SCH.scheduleTabsFor(await sessionAs(role))).toEqual(['leave'])
  })

  it('field: working days / staff grid / rules redirect to Leave; only their own staff page and themselves as options', async () => {
    const s = await sessionAs('field')
    expect(await redirectOf(SCH.workingDaysFor(s))).toBe('/schedule/leave')
    expect(await redirectOf(SCH.staffWeekFor(s, { weekStart: '2026-12-13' }))).toBe('/schedule/leave')
    expect(await redirectOf(SCH.rulesFor(s))).toBe('/schedule/leave')
    expect(await SCH.staffDetail(s, 'u-rim')).toBeNull()
    expect(await SCH.staffDetail(s, s.user.id)).not.toBeNull()
    expect((await SCH.staffOptionsFor(s)).map((p) => p.id)).toEqual([s.user.id])
    const lv = await SCH.leavesFor(s)
    expect(lv.rows.every((r) => r.staffId === s.user.id)).toBe(true)
  })

  it('doctor: working days + rules read only, no staff grid, no cover names', async () => {
    const s = await sessionAs('doctor')
    expect((await SCH.workingDaysFor(s)).canEdit).toBe(false)
    expect((await SCH.rulesFor(s)).canEdit).toBe(false)
    expect(await redirectOf(SCH.staffWeekFor(s))).toBe('/schedule/leave')
    expect(await SCH.staffDetail(s, 'u-nouf')).toBeNull()
    const own = await call('schedule/leave-impact', { staffId: s.user.id, from: '2026-12-14', to: '2026-12-16' }, { role: 'doctor' })
    expect(own.json.covers).toEqual([])
  })
})

describe('S2 · actions take the page branch', () => {
  it('an all-branch admin at Aziziyah resolves / deletes a Naseem shift', async () => {
    const shifts = await readCollection('shifts')
    const az = shifts.find((x) => x.staffId === 'u-khalid' && x.date === '2026-12-15' && x.branchId === 'aziziyah')
    const na = shifts.find((x) => x.staffId === 'u-khalid' && x.date === '2026-12-15' && x.branchId === 'naseem')
    const res = await call('schedule/resolve-conflict', { shiftId: na.id, otherId: az.id, option: 'cancel-other', check: true })
    expect(res.status).toBe(200)
    expect((await call('schedule/resolve-conflict', { shiftId: na.id, otherId: az.id, option: 'cancel-other', check: true, branchId: 'naseem' })).status).toBe(200)
    expect((await call('schedule/resolve-conflict', { shiftId: na.id, otherId: az.id, option: 'cancel-other', check: true, branchId: 'aziziyah' })).json.error).toBe('notFound')
    expect((await call('schedule/delete-shift', { id: na.id, branchId: 'bogus' })).status).toBe(403)
    expect((await call('schedule/delete-shift', { id: na.id, branchId: 'naseem' })).json.id).toBe(na.id)
  })
})

describe('S3 / S4 · holidays', () => {
  it('update in place: name only tells no one; new dates clear old notices and tell the new ones; delete clears', async () => {
    const add = await call('schedule/add-holiday', { name: 'Test', from: '2026-12-23', branchIds: 'all', mode: 'closed' })
    const id = add.json.holiday.id
    const first = add.json.told.map((x) => x.id)
    expect(first.length).toBeGreaterThan(0)
    const rename = await call('schedule/update-holiday', { id, name: 'Test 2', from: '2026-12-23', branchIds: 'all', mode: 'closed' })
    expect(rename.json).toMatchObject({ holiday: { id, name: 'Test 2' }, told: [], cleared: [], changed: false })
    expect((await readCollection('holidays')).filter((h) => h.id === id)).toHaveLength(1)
    const move = await call('schedule/update-holiday', { id, name: 'Test 2', from: '2026-12-24', branchIds: 'all', mode: 'closed' })
    expect(move.json.changed).toBe(true)
    expect(move.json.cleared.sort()).toEqual([...first].sort())
    expect(move.json.told.length).toBeGreaterThan(0)
    const rows = await readCollection('bookings')
    expect(rows.filter((b) => first.includes(b.id)).every((b) => !b.notice && b.activity.at(-1).type === 'notice-cleared')).toBe(true)
    const del = await call('schedule/delete-holiday', { id })
    expect(del.json.cleared.sort()).toEqual(move.json.told.map((x) => x.id).sort())
    expect((await readCollection('bookings')).some((b) => b.notice?.ref === id)).toBe(false)
  })

  it("a branch-scoped admin's 'all' is their own branches; they cannot delete an all-branch holiday", async () => {
    await signInAs('u-turki')
    const res = await call('schedule/add-holiday', { name: 'Local', from: '2026-12-23', branchIds: 'all', mode: 'closed' }, { role: null })
    expect(res.json.holiday.branchIds).toEqual(['naseem'])
    expect((await call('schedule/delete-holiday', { id: 'HD-1' }, { role: null })).status).toBe(403)
    expect((await call('schedule/add-holiday', { name: 'X', from: '2026-12-23', branchIds: ['aziziyah'], mode: 'closed' }, { role: null })).status).toBe(400)
  })
})

describe('S5 · the 15% rule measures from the last approved price', () => {
  it('cannot be chained; approval resets the baseline', async () => {
    expect((await call('services/edit-price', { id: 'svc-derm-consult', priceHalalas: 28750 })).json.decision).toBe('apply')
    const chained = await call('services/edit-price', { id: 'svc-derm-consult', priceHalalas: 29000, check: true })
    expect(chained.json).toMatchObject({ decision: 'review', baseline: 25000, range: { min: 21250, max: 28750 } })
    expect((await call('services/edit-price', { id: 'svc-derm-consult', priceHalalas: 25000 })).json.decision).toBe('apply')
    const rev = await call('services/edit-price', { id: 'svc-derm-consult', priceHalalas: 30000, reason: 'تكلفة الأجهزة' })
    await call('services/nabdi-decide', { requestId: rev.json.request.id, decision: 'approve' })
    const svc = (await readCollection('services')).find((x) => x.id === 'svc-derm-consult')
    expect(svc).toMatchObject({ priceHalalas: 30000, approvedPriceHalalas: 30000 })
    expect(priceDecisionFor(svc, 34500).decision).toBe('apply')
    const d = await SVC.serviceDetail(await sessionAs('admin'), 'svc-derm-consult')
    expect(d.range).toEqual({ min: 25500, max: 34500 })
  })
})

describe('S6 / S10 / S11 · booking create', () => {
  const patient = async () => (await readCollection('patients'))[0].id
  it('a slot overlapping a taken booking comes back disabled (taken)', async () => {
    const s = await sessionAs('admin')
    const grid = await B.slotsFor(s, { doctorId: 'u-ahmed', date: '2026-12-15', durationMin: 45 })
    const free = [...grid.morning, ...grid.evening].filter((x) => !x.disabled)
    const [a, next] = [free[0], [...grid.morning, ...grid.evening].find((x) => Date.parse(x.startsAt) > Date.parse(free[0].startsAt))]
    const res = await call('bookings/create', { patientId: await patient(), serviceId: 'svc-dent-filling', doctorId: 'u-ahmed', startsAt: a.startsAt })
    expect(res.status).toBe(200)
    const after = await B.slotsFor(await sessionAs('admin'), { doctorId: 'u-ahmed', date: '2026-12-15', durationMin: 45 })
    const slot = [...after.morning, ...after.evening].find((x) => x.startsAt === next.startsAt)
    expect(slot).toMatchObject({ disabled: true, reason: 'taken' })
  })

  it('refuses a service of another clinic', async () => {
    const res = await call('bookings/create', { patientId: await patient(), serviceId: 'svc-int-visit', doctorId: 'u-ahmed', startsAt: '2026-12-15T13:30:00+03:00' })
    expect(res).toMatchObject({ status: 422, json: { error: 'serviceClinicMismatch' } })
  })

  it('a channel switched off takes no new bookings; the online grid closes; reschedule grids are untouched', async () => {
    await call('schedule/save-rules', { rules: RULES, channels: { nabdi: true, online: false, walkin: false } })
    const s = await sessionAs('admin')
    const grid = await B.slotsFor(s, { doctorId: 'u-ahmed', date: '2026-12-15', durationMin: 45 })
    expect(grid).toMatchObject({ closed: true, reason: 'channelOff' })
    expect((await B.slotsFor(s, { doctorId: 'u-ahmed', date: '2026-12-15', durationMin: 45, ignoreId: 'NB-B-0000' })).reason).not.toBe('channelOff')
    const res = await call('bookings/create', { patientId: await patient(), serviceId: 'svc-dent-filling', doctorId: 'u-ahmed', startsAt: '2026-12-15T08:00:00+03:00', channel: 'walkin' })
    expect(res).toMatchObject({ status: 422, json: { error: 'channelOff', channel: 'walkin' } })
    expect((await call('bookings/create', { patientId: await patient(), serviceId: 'svc-dent-filling', doctorId: 'u-ahmed', startsAt: '2026-12-15T08:00:00+03:00', channel: 'online' })).json.error).toBe('channelOff')
  })
})

describe('S7 / N1 / N2 · leave', () => {
  it('a leave counts and handles the person’s bookings at every branch', async () => {
    const all = await readCollection('bookings')
    const tpl = all.find((b) => b.doctorId === 'u-khalid' && b.status === 'confirmed')
    await updateCollection('bookings', (rows) => [...rows, { ...tpl, id: 'NB-B-9001', branchId: 'naseem', startsAt: '2027-01-05T10:00:00+03:00', activity: [], notice: undefined, checkedInAt: null }])
    const add = await call('schedule/add-leave', { staffId: 'u-khalid', type: 'annual', from: '2027-01-05', to: '2027-01-05' })
    expect(add.json.affectedCount).toBeGreaterThanOrEqual(1)
    expect(add.json.leave.status).toBe('pending')
    const ok = await call('schedule/approve-leave', { id: add.json.leave.id, handling: 'patient-picks' })
    expect(ok.json.moved.map((x) => x.id)).toContain('NB-B-9001')
    expect((await readCollection('bookings')).find((b) => b.id === 'NB-B-9001').notice).toMatchObject({ kind: 'pick-new-time' })
  })

  it('a leave that ended before today is refused', async () => {
    const res = await call('schedule/add-leave', { staffId: 'u-khalid', type: 'annual', from: '2026-11-01', to: '2026-11-02' })
    expect(res).toMatchObject({ status: 422, json: { error: 'pastDate' } })
  })

  it('rows that already started are not affected', () => {
    const rows = [{ id: 'a', doctorId: 'd', status: 'confirmed', startsAt: '2026-12-13T09:00:00+03:00', branchId: 'x' }, { id: 'b', doctorId: 'd', status: 'confirmed', startsAt: '2026-12-13T12:00:00+03:00', branchId: 'x' }]
    expect(AV.affectedBookings(rows, { staffId: 'd', from: '2026-12-13', to: '2026-12-13', after: '2026-12-13T10:40:00+03:00' }).map((r) => r.id)).toEqual(['b'])
  })
})

describe('S8 / S9 / N3 · availability engine', () => {
  const day = (weekday, open, from, to, cap = 3) => ({ weekday, open, from, to, breakAt: null, breakMin: 30, capacityPerHour: cap })
  const schedule = { days: [0, 1, 2, 3, 4].map((w) => day(w, true, '08:00', '16:00')).concat([{ weekday: 5, open: false }, day(6, true, '16:00', '22:00')]) }
  const shift = (staffId, date, from, to) => ({ id: `${staffId}-${date}`, staffId, date, from, to, branchId: 'az', kind: 'custom' })
  const ctx = (over = {}) => ({ branchId: 'az', schedule, specials: [], holidays: [], leaves: [], shifts: [], rules: { slotMin: 20, bufferMin: 5 }, ...over })

  it('fromTime applies to the first day only', () => {
    const leaves = [{ id: 'LV', staffId: 'd', from: '2026-12-20', to: '2026-12-21', fromTime: '12:00', status: 'approved' }]
    const shifts = [shift('d', '2026-12-20', '08:00', '16:00'), shift('d', '2026-12-21', '08:00', '16:00')]
    const p1 = AV.dayPlan(ctx({ leaves, shifts }), { date: '2026-12-20', doctorId: 'd' })
    expect(p1.windows.map((w) => [w.from, w.to])).toEqual([['08:00', '12:00']])
    expect(AV.dayPlan(ctx({ leaves, shifts }), { date: '2026-12-21', doctorId: 'd' })).toMatchObject({ closed: true, reason: 'leave' })
  })

  it('a special period never opens a closed weekday, and a short holiday inside it wins', () => {
    const specials = [{ id: 'SH', branchId: 'az', from: '2027-02-08', to: '2027-03-09', opens: '20:00', closes: '02:00', overnight: true, capacityPerHour: 2 }]
    expect(AV.branchDay(ctx({ specials }), '2027-02-12')).toMatchObject({ open: false, reason: 'closed' }) // Friday
    expect(AV.branchDay(ctx({ specials }), '2027-02-14')).toMatchObject({ open: true, from: 1200 })
    const holidays = [{ id: 'HD', from: '2027-02-14', to: '2027-02-14', branchIds: 'all', mode: 'short', shortHours: { from: '09:00', to: '12:00' } }]
    expect(AV.branchDay(ctx({ specials, holidays }), '2027-02-14')).toMatchObject({ open: true, from: 540, to: 720, special: null })
  })

  it('a cover above the capacity per hour is not offered', () => {
    const shifts = [shift('c', '2026-12-20', '08:00', '16:00')]
    const c = ctx({ shifts, schedule: { days: [day(0, true, '08:00', '16:00', 1)] } })
    const planFor = (id, date) => AV.dayPlan(c, { date, doctorId: id })
    const rows = [{ id: 'x', doctorId: 'c', status: 'confirmed', startsAt: '2026-12-20T09:00:00+03:00', durationMin: 20 }]
    const items = [{ id: 'i', doctorId: 'd', status: 'confirmed', startsAt: '2026-12-20T09:30:00+03:00', durationMin: 20 }]
    expect(AV.coverDoctors([{ id: 'c' }], items, { planFor, rows })).toEqual([])
    expect(AV.coverDoctors([{ id: 'c' }], items, { planFor, rows: [] })).toHaveLength(1)
  })
})

describe('S12 · coordinator hides home services only', () => {
  it('clinic rows 403, home rows ok; rights follow', async () => {
    expect((await call('services/hide', { id: 'svc-card-consult' }, { role: 'coordinator' })).status).toBe(403)
    expect((await call('services/hide', { id: 'svc-hhc-physio' }, { role: 'coordinator' })).status).toBe(200)
    expect((await call('services/show', { id: 'svc-hhc-physio' }, { role: 'coordinator' })).status).toBe(200)
    const page = await SVC.catalogPage(await sessionAs('coordinator'), { perPage: 100 })
    expect(page.rows.filter((r) => r.rights.toggle).every((r) => r.visitType === 'home')).toBe(true)
    expect(SVC.canHideService('admin', { visitType: 'clinic' })).toBe(true)
  })
})

describe('services · edit a pending new service, resend, log order', () => {
  it('edit-pending keeps the service and request ids', async () => {
    const svc = (await readCollection('services')).find((x) => x.id === 'svc-hhc-iv')
    const body = { id: svc.id, name: svc.name, category: svc.category, nabdiSpecialty: svc.nabdiSpecialty, visitType: 'home', clinicId: svc.clinicId, durationMin: svc.durationMin, branchIds: svc.branchIds, description: svc.description }
    expect((await call('services/edit-pending', { ...body, priceHalalas: svc.priceHalalas })).json.error).toBe('noChange')
    const res = await call('services/edit-pending', { ...body, priceHalalas: 24000 })
    expect(res.json).toMatchObject({ service: { id: 'svc-hhc-iv', priceHalalas: 24000, status: 'pending' }, request: { id: 'SR-1', toHalalas: 24000 } })
    expect((await readCollection('serviceRequests')).filter((r) => r.serviceId === 'svc-hhc-iv')).toHaveLength(1)
    expect((await call('services/edit-pending', { ...body, id: 'svc-derm-consult', priceHalalas: 24000 })).json.error).toBe('wrongStatus')
  })

  it('resend retires the declined request (one card left, pending)', async () => {
    const svc = (await readCollection('services')).find((x) => x.id === 'svc-dent-fluoride')
    await call('services/resend', { id: svc.id, name: svc.name, category: svc.category, visitType: 'clinic', clinicId: svc.clinicId, durationMin: svc.durationMin, priceHalalas: 9000, branchIds: svc.branchIds })
    const p = await SVC.pendingFor(await sessionAs('admin'))
    const cards = p.cards.filter((c) => c.service.id === 'svc-dent-fluoride')
    expect(cards.map((c) => c.type)).toEqual(['new'])
    expect(p.counts.declined).toBe(0)
  })

  it('rows written in one action keep their order (seq)', async () => {
    await call('services/edit-price', { id: 'svc-dent-clean', priceHalalas: 46000, reason: 'مواد جديدة' })
    const log = await readCollection('serviceLog')
    const mine = log.filter((r) => r.serviceId === 'svc-dent-clean').sort(logNewestFirst)
    expect(mine.slice(0, 2).map((r) => r.result)).toEqual(['waiting', 'withdrawn'])
    expect(mine[0].seq).toBeGreaterThan(mine[1].seq)
    const d = await SVC.serviceDetail(await sessionAs('admin'), 'svc-dent-clean')
    expect(d.recent.slice(0, 2).map((r) => r.result)).toEqual(['waiting', 'withdrawn'])
  })
})

describe('users carry sex', () => {
  it('session user and person() expose it', async () => {
    const s = await sessionAs('admin')
    expect(s.user.sex).toBe('f')
    const users = await readCollection('users')
    expect(users.every((u) => u.sex === 'm' || u.sex === 'f')).toBe(true)
    expect(users.find((u) => u.id === 'u-khalid').sex).toBe('m')
    const P = await SCH.readPeople()
    expect(SCH.person(P.byId.get('u-nouf'), P.clinics).sex).toBe('f')
  })
})
