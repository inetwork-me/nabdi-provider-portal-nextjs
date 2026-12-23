// v1.3 Cancel with options: pure rules (src/lib/domain/time-offer.js + offer-holds.js).
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import {
  offerEarliestMs,
  offerDeadline, suggestBlock, refundEtaKey, offerLive, offerDue, offerLeft, newOffer, acceptBooking, acceptVisit, withdrawOffer,
  endOffer, visitOptions, defaultChecked, validTimes, linkCode, nextOfferId, holdIds, withBookingHolds, withVisitHolds,
} from '@/lib/domain/time-offer'
import { slotTaken, listBadgeStatus, calendarStatus } from '@/lib/domain/bookings'
import { gridFor } from '@/lib/domain/availability'
import { eligibility, visitDisplayStatus } from '@/lib/domain/homecare'

const seed = (n) => JSON.parse(readFileSync(path.join(process.cwd(), 'data/seed', `${n}.json`), 'utf8'))
const NOW = '2026-12-13T10:40:00+03:00'

describe('deadline + too-late rule', () => {
  it('deadline = min(created + 24 h, start − 2 h)', () => {
    expect(offerDeadline('2026-12-14T10:00:00+03:00', NOW)).toBe('2026-12-14T08:00:00+03:00') // Rayan
    expect(offerDeadline('2026-12-13T14:30:00+03:00', NOW)).toBe('2026-12-13T12:30:00+03:00') // Saud
    expect(offerDeadline('2026-12-20T10:00:00+03:00', NOW)).toBe('2026-12-14T10:40:00+03:00') // far away → 24 h
  })
  it('Suggest blocked: under 2 h (Ghada), live visit (Noura), already sent', () => {
    expect(suggestBlock({ startsAt: '2026-12-13T11:00:00+03:00', status: 'confirmed' }, NOW)).toBe('soon')
    expect(suggestBlock({ date: '2026-12-13', time: '10:00', status: 'on-the-way' }, NOW)).toBe('live')
    expect(suggestBlock({ startsAt: '2026-12-14T10:00:00+03:00', status: 'awaiting-patient', timeOffer: { status: 'open' } }, NOW)).toBe('sent')
    expect(suggestBlock({ startsAt: '2026-12-14T13:00:00+03:00', status: 'confirmed' }, NOW)).toBeNull()
    expect(suggestBlock({ date: '2026-12-13', time: '12:40', status: 'assigned' }, NOW)).toBeNull() // exactly 2 h
  })
  it('refund destination → eta key', () => {
    expect(refundEtaKey('wallet', 'mada')).toBe('wallet')
    expect(refundEtaKey('original', 'mada')).toBe('card')
    expect(refundEtaKey('original', 'card')).toBe('card')
    expect(refundEtaKey('original', 'tamara')).toBe('tamara')
  })
  it('live / due / time left', () => {
    const o = { status: 'open', deadline: '2026-12-14T08:00:00+03:00' }
    expect(offerLive(o, NOW)).toBe(true)
    expect(offerDue(o, '2026-12-14T08:00:00+03:00')).toBe(true)
    expect(offerLeft(o, NOW)).toMatchObject({ hours: 21, under2h: false })
    expect(offerLeft({ deadline: '2026-12-13T12:30:00+03:00' }, NOW)).toMatchObject({ hours: 1, under2h: true })
    expect(offerLive({ ...o, status: 'withdrawn' }, NOW)).toBe(false)
  })
})

describe('transitions', () => {
  const b = { id: 'NB-B-4813', status: 'confirmed', startsAt: '2026-12-14T13:00:00+03:00', doctorId: 'u-nouf', durationMin: 30 }
  const times = [{ startsAt: '2026-12-14T16:00:00+03:00' }, { startsAt: '2026-12-15T09:00:00+03:00' }]
  const offer = newOffer(b, { id: 'TO-0003', now: NOW, by: 'u-sarah', times, reason: 'doctor-away', refundDestination: 'wallet', link: 'nabdi.sa/r/ABCD' })
  const waiting = { ...b, status: 'awaiting-patient', timeOffer: offer }
  it('new offer: deadline, holds, prev status', () => {
    expect(offer).toMatchObject({ status: 'open', deadline: '2026-12-14T10:40:00+03:00', prevStatus: 'confirmed', holds: holdIds('TO-0003', 2) })
    expect(offer.holds).toEqual(['TO-0003:original', 'TO-0003:t0', 'TO-0003:t1'])
  })
  it('accept moves the booking; withdraw restores; decline / expire close', () => {
    expect(acceptBooking(waiting, 1, NOW)).toMatchObject({ status: 'rescheduled', startsAt: times[1].startsAt, rescheduledFrom: b.startsAt, timeOffer: { status: 'accepted', answer: { index: 1 } } })
    expect(withdrawOffer(waiting, NOW)).toMatchObject({ status: 'confirmed', startsAt: b.startsAt, timeOffer: { status: 'withdrawn' } })
    expect(endOffer(waiting, 'declined', NOW).timeOffer.status).toBe('declined')
    const v = { id: 'V', status: 'awaiting-patient', date: '2026-12-13', time: '14:30', practitionerId: 'pr-nawaf', vehicleCode: 'HC-02',
      timeOffer: { status: 'open', prevStatus: 'assigned', times: [{ date: '2026-12-14', time: '11:00', practitionerId: 'pr-turki', vehicleCode: 'HC-04', eta: '10:50' }] } }
    expect(acceptVisit(v, 0, NOW)).toMatchObject({ status: 'assigned', date: '2026-12-14', time: '11:00', practitionerId: 'pr-turki', vehicleCode: 'HC-04' })
    expect(withdrawOffer(v, NOW)).toMatchObject({ status: 'assigned', time: '14:30', practitionerId: 'pr-nawaf' })
  })
  it('holds: the offered slots are taken for everyone else, never for the offer itself; released once closed', () => {
    expect(slotTaken([waiting], { doctorId: 'u-nouf', startsAt: '2026-12-14T16:00:00+03:00' })).toBe(true)
    expect(slotTaken([waiting], { doctorId: 'u-nouf', startsAt: '2026-12-14T16:00:00+03:00', ignoreId: 'NB-B-4813' })).toBe(false)
    expect(slotTaken([waiting], { doctorId: 'u-nouf', startsAt: '2026-12-14T13:00:00+03:00' })).toBe(true) // the original
    expect(slotTaken([withdrawOffer(waiting, NOW)], { doctorId: 'u-nouf', startsAt: '2026-12-14T16:00:00+03:00' })).toBe(false)
    expect(withBookingHolds(withBookingHolds([waiting]))).toHaveLength(3) // idempotent
    const plan = { date: '2026-12-14', closed: false, reason: null, windows: [{ fromMin: 15 * 60, toMin: 17 * 60 }], stepMin: 30 }
    const grid = gridFor(plan, [waiting], { now: NOW, doctorId: 'u-nouf' })
    expect(grid.evening.find((x) => x.time === '16:00')).toMatchObject({ disabled: true, reason: 'taken' })
    expect(gridFor(plan, [waiting], { now: NOW, doctorId: 'u-nouf', ignoreId: 'NB-B-4813' }).evening.find((x) => x.time === '16:00').disabled).toBe(false)
  })
  it('badges + calendar', () => {
    expect(listBadgeStatus(waiting)).toBe('patient-reply')
    expect(calendarStatus(waiting)).toBe('patient-reply')
    expect(visitDisplayStatus({ status: 'awaiting-patient' })).toBe('patient-reply')
  })
  it('validTimes: 1–3, distinct, future', () => {
    expect(validTimes(times, NOW)).toBe(true)
    expect(validTimes([], NOW)).toBe(false)
    expect(validTimes([...times, ...times], NOW)).toBe(false)
    expect(validTimes([times[0], times[0]], NOW)).toBe(false)
    expect(validTimes([{ startsAt: '2026-12-13T09:00:00+03:00' }], NOW)).toBe(false)
  })
  it('link codes + ids', () => {
    const a = linkCode('TO-0003')
    expect(a).toMatch(/^[A-Z2-9]{4}$/)
    expect(linkCode('TO-0003', new Set([a]))).not.toBe(a)
    expect(nextOfferId(seed('bookings').concat(seed('visits')))).toBe('TO-0006') // seed TO-0001…0005
  })
})

describe('visit options (Q6) on the seed', () => {
  const ctx = {
    vehicles: seed('vehicles'), days: seed('vehicleDays'), kitChecks: seed('kitChecks'), practitioners: seed('practitioners'),
    services: seed('services'), visits: seed('visits'), districts: seed('districts'), now: NOW, dates: ['2026-12-13', '2026-12-14', '2026-12-15'],
  }
  const saud = ctx.visits.find((v) => v.id === 'NB-HV-4814')
  it('seed: Saud waits, his offer holds Nawaf at 4:30 PM', () => {
    expect(saud).toMatchObject({ status: 'awaiting-patient', vehicleCode: 'HC-02', timeOffer: { status: 'open', deadline: '2026-12-13T12:30:00+03:00' } })
    const held = withVisitHolds(ctx.visits).filter((v) => v.holdOf === 'NB-HV-4814')
    expect(held.map((h) => `${h.date} ${h.time} ${h.practitionerId}`)).toEqual(['2026-12-13 16:30 pr-nawaf', '2026-12-14 09:00 pr-nawaf', '2026-12-14 11:00 pr-turki'])
    // Someone else's sample visit at 4:30 PM today can't take Nawaf (held for Saud)…
    const nawaf = ctx.practitioners.find((p) => p.id === 'pr-nawaf')
    const other = { ...saud, id: 'X', timeOffer: null, status: 'awaiting-assignment', time: '16:30', practitionerId: null }
    expect(eligibility(nawaf, other, { visits: ctx.visits, districts: ctx.districts })).toMatchObject({ ok: false, reason: 'busy' })
    // …but Saud's own visit never collides with its own holds.
    expect(eligibility(nawaf, { ...saud, time: '16:30' }, { visits: ctx.visits, districts: ctx.districts }).reason).not.toBe('busy')
  })
  it('options: covered or late, best first, practitioner can do the service, ≤ 4, ≥ 2 h ahead, spread', () => {
    const v = ctx.visits.find((x) => x.status === 'assigned' && x.date === '2026-12-14' && x.paid && x.payment === 'online') ?? saud
    const opts = visitOptions(v, ctx)
    expect(opts.length).toBeGreaterThan(0)
    expect(opts.length).toBeLessThanOrEqual(4)
    for (const o of opts) {
      expect(['covered', 'late']).toContain(o.coverage)
      expect(Date.parse(`${o.date}T${o.time}:00+03:00`)).toBeGreaterThanOrEqual(Date.parse(NOW) + 2 * 3600e3)
      const p = ctx.practitioners.find((x) => x.id === o.practitionerId)
      expect(p.serviceIds).toContain(v.serviceId)
    }
    const ranks = opts.map((o) => (o.coverage === 'covered' ? 0 : 1))
    expect([...ranks].sort()).toEqual(ranks)
    const checked = defaultChecked(opts)
    expect(checked.filter(Boolean).length).toBeLessThanOrEqual(3)
    opts.forEach((o, i) => o.coverage === 'late' && expect(checked[i]).toBe(false))
  })
})

describe('review B1: every suggested time is still ahead when the patient answers', () => {
  it('earliest = max(now + 2 h, reply deadline)', () => {
    const now = '2026-12-13T10:40:00+03:00'
    // Rayan (Mon 10:00): deadline Mon 8:00 AM → nothing before it.
    expect(offerEarliestMs('2026-12-14T10:00:00+03:00', now)).toBe(Date.parse('2026-12-14T08:00:00+03:00'))
    // Saud (today 2:30 PM): deadline 12:30 PM is before now + 2 h (12:40 PM) → now + 2 h.
    expect(offerEarliestMs('2026-12-13T14:30:00+03:00', now)).toBe(Date.parse('2026-12-13T12:40:00+03:00'))
    // A booking a week away: 24 h deadline → tomorrow 10:40 AM.
    expect(offerEarliestMs('2026-12-20T10:00:00+03:00', now)).toBe(Date.parse('2026-12-14T10:40:00+03:00'))
  })
})
