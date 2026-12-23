// v1.3 Cancel with options: route-level tests (brief §14.5). Same harness as wave4-routes.test.js.
import { describe, it, expect, beforeEach, afterAll, vi } from 'vitest'
import { mkdtempSync, rmSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const env = vi.hoisted(() => ({ role: 'admin' }))
process.env.PP_DATA_DIR = mkdtempSync(path.join(os.tmpdir(), 'pp-v13-'))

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
const { slotsForDays } = await import('@/lib/server/bookings')
const { expireStaleOffers } = await import('@/lib/server/time-offer-actions')
const { offerEarliestMs } = await import('@/lib/domain/time-offer')
const { eligibility } = await import('@/lib/domain/homecare')
const { slotTaken } = await import('@/lib/domain/bookings')

const R = {
  'bookings/offer-times': (await import('@/app/api/actions/bookings/offer-times/route.js')).POST,
  'bookings/withdraw-offer': (await import('@/app/api/actions/bookings/withdraw-offer/route.js')).POST,
  'bookings/cancel': (await import('@/app/api/actions/bookings/cancel/route.js')).POST,
  'home-care/offer-times': (await import('@/app/api/actions/home-care/offer-times/route.js')).POST,
  'home-care/withdraw-offer': (await import('@/app/api/actions/home-care/withdraw-offer/route.js')).POST,
  'home-care/cancel-visit': (await import('@/app/api/actions/home-care/cancel-visit/route.js')).POST,
  'patient/answer-offer': (await import('@/app/api/actions/patient/answer-offer/route.js')).POST,
}
const HOST = 'localhost:3400'
async function call(name, body, { role = 'admin' } = {}) {
  env.role = role
  const req = new Request(`http://${HOST}/api/actions/${name}`, { method: 'POST', headers: { 'content-type': 'application/json', host: HOST }, body: JSON.stringify(body) })
  const res = await R[name](req)
  return { status: res.status, json: await res.json() }
}
const row = async (c, id) => (await readCollection(c)).find((x) => x.id === id)
const NOW = '2026-12-13T10:40:00+03:00'

beforeEach(async () => {
  await resetStore()
})
afterAll(async () => {
  await resetStore()
  rmSync(process.env.PP_DATA_DIR, { recursive: true, force: true })
})

/** Free slots of the booking's doctor, at or after the earliest suggestable start (now + 2 h and the reply deadline). */
async function freeTimes(id, n = 2) {
  env.role = 'admin'
  const s = await getSession()
  const b = await row('bookings', id)
  const dates = ['2026-12-14', '2026-12-15']
  const g = await slotsForDays(s, { doctorId: b.doctorId, dates, durationMin: b.durationMin ?? 30, ignoreId: b.id, branchId: b.branchId })
  const earliest = offerEarliestMs(b.startsAt, NOW)
  const all = dates.flatMap((d) => [...g[d].morning, ...g[d].evening]).filter((x) => !x.disabled && Date.parse(x.startsAt) >= earliest)
  // spaced 2 h apart so two picks never overlap (grid step can be shorter than the service)
  const out = []
  for (const x of all) if (out.length < n && out.every((y) => Math.abs(Date.parse(y) - Date.parse(x.startsAt)) >= 2 * 3600e3)) out.push(x.startsAt)
  return out
}
/** Is `startsAt` taken for a NEW booking with that booking's doctor (holds included)? → { disabled, reason }. */
async function slotState(doctorBookingId, startsAt) {
  const b = await row('bookings', doctorBookingId)
  const rows = [...(await readCollection('bookings')), ...(await readCollection('requests'))]
  const taken = slotTaken(rows, { doctorId: b.doctorId, startsAt, durationMin: b.durationMin ?? 30 })
  return { disabled: taken, reason: taken ? 'taken' : null }
}

describe('bookings', () => {
  it('(a) suggest 2 times on NB-B-4813 → held for others → patient picks the 2nd → moved, holds released', async () => {
    const times = await freeTimes('NB-B-4813')
    expect(times).toHaveLength(2)
    const chk = await call('bookings/offer-times', { id: 'NB-B-4813', check: true })
    expect(chk.json).toMatchObject({ ok: true, block: null, money: { paidOnline: true, amountHalalas: 25000, method: 'mada' }, deadline: '2026-12-14T10:40:00+03:00' })
    const r = await call('bookings/offer-times', { id: 'NB-B-4813', times: times.map((startsAt) => ({ startsAt })), note: 'نعتذر منك', reason: 'doctor-away', refundDestination: 'wallet' })
    expect(r.json).toMatchObject({ ok: true, toast: 'sent', booking: { status: 'awaiting-patient', timeOffer: { status: 'open', refundDestination: 'wallet' } } })
    expect(r.json.booking.timeOffer.link).toMatch(/^nabdi\.sa\/r\/[A-Z2-9]{4}$/)
    // Held: the doctor's grid shows the suggested times (and the original 13:00) as taken for any other booking.
    expect((await slotState('NB-B-4813', times[0])).reason).toBe('taken')
    expect((await slotState('NB-B-4813', '2026-12-14T13:00:00+03:00')).reason).toBe('taken')
    const ob = (await readCollection('outbox')).filter((o) => o.ref === 'NB-B-4813' && o.kind === 'time-offer-sent')
    expect(ob).toHaveLength(1)
    expect(ob[0].channels.some((c) => c !== 'app')).toBe(true)
    const a = await call('patient/answer-offer', { offerId: r.json.booking.timeOffer.id, answer: 1 })
    expect(a.json).toMatchObject({ ok: true, kind: 'booking', toast: 'accepted', booking: { status: 'rescheduled', startsAt: times[1], rescheduledFrom: '2026-12-14T13:00:00+03:00' } })
    expect((await slotState('NB-B-4813', times[0])).disabled).toBe(false)
    expect((await readCollection('notifications')).some((n) => n.kind === 'offer-accepted' && n.ref === 'NB-B-4813')).toBe(true)
    expect((await call('patient/answer-offer', { offerId: r.json.booking.timeOffer.id, answer: 0 })).json.error).toBe('offerClosed')
  })

  it('(b) Rayan declines → cancelled, refund row to the wallet + credit note, provider told', async () => {
    const a = await call('patient/answer-offer', { offerId: 'TO-0001', answer: 'decline' })
    expect(a.json).toMatchObject({ ok: true, toast: 'declined', booking: { status: 'cancelled', timeOffer: { status: 'declined' } } })
    const rf = (await readCollection('refunds')).find((x) => x.id === a.json.refund.id)
    expect(rf).toMatchObject({ destination: 'wallet', etaKey: 'wallet', status: 'done', auto: true, causedBy: 'provider', amountHalalas: 15000 })
    expect((await readCollection('creditNotes')).some((c) => c.refundId === rf.id)).toBe(true)
    expect((await readCollection('notifications')).find((n) => n.kind === 'offer-declined' && n.ref === 'NB-B-4810').data).toMatchObject({ amountHalalas: 15000, destination: 'wallet' })
    const b = await row('bookings', 'NB-B-4810')
    expect(b.activity.map((x) => x.type).slice(-2)).toEqual(['offer-declined', 'cancelled'])
    // The held slots are free again.
    expect((await slotState('NB-B-4810', '2026-12-14T16:30:00+03:00')).disabled).toBe(false)
  })

  it('(b2) the expiry job: Rayan past Mon 8:00 AM → cancelled at the deadline, money to the wallet', async () => {
    expect(await expireStaleOffers(NOW)).toBe(0)
    expect(await expireStaleOffers('2026-12-14T08:00:00+03:00')).toBe(2) // Rayan + Saud (12:30 yesterday)
    const b = await row('bookings', 'NB-B-4810')
    expect(b).toMatchObject({ status: 'cancelled', cancelledAt: '2026-12-14T08:00:00+03:00', timeOffer: { status: 'expired' } })
    expect((await readCollection('notifications')).some((n) => n.kind === 'offer-expired' && n.ref === 'NB-B-4810')).toBe(true)
  })

  it('(d) withdraw → back as it was; cancel now from waiting; direct cancel card + nothing paid', async () => {
    const w = await call('bookings/withdraw-offer', { id: 'NB-B-4810' })
    expect(w.json).toMatchObject({ ok: true, toast: 'withdrawn', booking: { status: 'confirmed', startsAt: '2026-12-14T10:00:00+03:00', timeOffer: { status: 'withdrawn' } } })
    expect((await slotState('NB-B-4810', '2026-12-14T16:30:00+03:00')).disabled).toBe(false)
    // Card destination: refund on its way (5 to 14 working days), toast cancelled.card.
    const c = await call('bookings/cancel', { id: 'NB-B-4810', reason: 'doctor-away', refundDestination: 'original' })
    expect(c.json).toMatchObject({ ok: true, toast: 'cancelled.card', refund: { destination: 'original', etaKey: 'card', status: 'refunding', auto: false } })
    // Omar pays at the clinic: no refund, cancelled.none.
    expect((await call('bookings/cancel', { id: 'NB-B-4818', reason: 'clinic-closed' })).json).toMatchObject({ ok: true, toast: 'cancelled.none', refund: null })
  })

  it('(e) too late: Ghada (today 11:00) can\'t get a suggestion; a taken time is refused per index', async () => {
    const ghada = (await readCollection('bookings')).find((b) => b.startsAt === '2026-12-13T11:00:00+03:00' && b.doctorId === 'u-rim')
    expect((await call('bookings/offer-times', { id: ghada.id, check: true })).json.block).toBe('soon')
    expect((await call('bookings/offer-times', { id: ghada.id, times: [{ startsAt: '2026-12-14T16:00:00+03:00' }], refundDestination: 'wallet' })).json.error).toBe('tooLate')
    const [free] = await freeTimes('NB-B-4813', 1)
    // Rayan's held 4:30 PM belongs to Dr. Reem, not Dr. Nouf → use Rayan's own doctor: NB-B-4818 (Omar, Dr. Reem).
    const r = await call('bookings/offer-times', { id: 'NB-B-4818', times: [{ startsAt: '2026-12-14T16:30:00+03:00' }, { startsAt: free }] })
    expect(r.json).toMatchObject({ ok: false, error: 'slotTaken', taken: [0] })
  })
})

describe('home care visits', () => {
  it('(c) Saud lets it expire (demo: stamped now, never in the future) → cancelled, 150.00 to his wallet', async () => {
    const a = await call('patient/answer-offer', { offerId: 'TO-0002', answer: 'expire' })
    expect(a.json).toMatchObject({ ok: true, kind: 'visit', toast: 'expired', visit: { status: 'cancelled', cancelledAt: NOW, timeOffer: { status: 'expired' } } })
    expect(a.json.money).toMatchObject({ amountHalalas: 15000, destination: 'wallet', etaKey: 'wallet' })
    expect((await readCollection('notifications')).some((n) => n.kind === 'visit-offer-expired' && n.ref === 'NB-HV-4814')).toBe(true)
  })

  it('(d) withdraw → assigned 2:30 PM with Nawaf again, holds released; Saud picks a time otherwise', async () => {
    const vs = await readCollection('visits')
    const nawaf = (await readCollection('practitioners')).find((p) => p.id === 'pr-nawaf')
    const districts = await readCollection('districts')
    const other = { ...(await row('visits', 'NB-HV-4814')), id: 'X', timeOffer: null, status: 'awaiting-assignment', practitionerId: null, time: '16:30' }
    expect(eligibility(nawaf, other, { visits: vs, districts }).reason).toBe('busy') // held for Saud
    const w = await call('home-care/withdraw-offer', { id: 'NB-HV-4814' })
    expect(w.json).toMatchObject({ ok: true, toast: 'withdrawn', visit: { status: 'assigned', time: '14:30', practitionerId: 'pr-nawaf', timeOffer: { status: 'withdrawn' } } })
    expect(eligibility(nawaf, other, { visits: await readCollection('visits'), districts }).reason).not.toBe('busy')
  })

  it('accept: Saud picks Mon 11:00 AM → Turki on HC-04', async () => {
    const a = await call('patient/answer-offer', { offerId: 'TO-0002', answer: 2 })
    expect(a.json).toMatchObject({ ok: true, toast: 'accepted', visit: { status: 'assigned', date: '2026-12-14', time: '11:00', practitionerId: 'pr-turki', vehicleCode: 'HC-04' } })
  })

  it('suggest on a prepaid visit: options covered/late; send; too late for Noura (on the way)', async () => {
    expect((await call('home-care/offer-times', { id: 'NB-HV-4828', check: true })).json.block).toBe('plan') // care-plan session
    const chk = await call('home-care/offer-times', { id: 'NB-HV-4862', check: true })
    expect(chk.json.ok).toBe(true)
    expect(chk.json.options.length).toBeGreaterThan(0)
    const picks = chk.json.options.filter((_, i) => chk.json.checked[i])
    const r = await call('home-care/offer-times', { id: 'NB-HV-4862', times: picks, reason: 'practitioner-away' })
    expect(r.json).toMatchObject({ ok: true, toast: 'sent', visit: { status: 'awaiting-patient' } })
    expect(r.json.visit.timeOffer.times.every((t) => t.eta)).toBe(true)
    expect((await call('home-care/offer-times', { id: 'NB-HV-4821', check: true })).json.block).toBe('live')
    expect((await call('home-care/offer-times', { id: 'NB-HV-4821', times: picks })).json.error).toBe('tooLate')
    // Cancel now on the waiting visit (paid at home: nothing to refund).
    const c = await call('home-care/cancel-visit', { id: 'NB-HV-4862', reason: 'emergency' })
    expect(c.json).toMatchObject({ ok: true, toast: 'cancelled.none', visit: { status: 'cancelled', timeOffer: { status: 'cancelled' } } })
  })
})

describe('(f) roles', () => {
  it('receptionist: bookings yes, visits no · coordinator: visits yes, bookings no · accountant / doctor / field: neither', async () => {
    expect((await call('home-care/offer-times', { id: 'NB-HV-4814', check: true }, { role: 'receptionist' })).status).toBe(403)
    expect((await call('home-care/cancel-visit', { id: 'NB-HV-4814' }, { role: 'receptionist' })).status).toBe(403)
    expect((await call('bookings/offer-times', { id: 'NB-B-4813', check: true }, { role: 'coordinator' })).status).toBe(403)
    expect((await call('bookings/withdraw-offer', { id: 'NB-B-4810' }, { role: 'coordinator' })).status).toBe(403)
    expect((await call('bookings/offer-times', { id: 'NB-B-4813', check: true }, { role: 'receptionist' })).json.ok).toBe(true)
    expect((await call('home-care/withdraw-offer', { id: 'NB-HV-4814' }, { role: 'coordinator' })).json.ok).toBe(true)
    for (const role of ['accountant', 'doctor', 'field']) {
      expect((await call('bookings/offer-times', { id: 'NB-B-4813', check: true }, { role })).status).toBe(403)
      expect((await call('home-care/offer-times', { id: 'NB-HV-4862', check: true }, { role })).status).toBe(403)
    }
  })
})
