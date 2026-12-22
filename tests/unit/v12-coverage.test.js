import { describe, it, expect } from 'vitest'
import { PLATE_LATIN, latinOf, normalizeLetters, normalizePlateNumber, isPlate, plateSearchText, samePlate } from '@/lib/domain/plate'
import {
  coverageOf, coverageForDate, docsDue, etaChanges, kitStates, nextVehicleCode, outOfServiceOn, routeEtas, routeSummary,
  validReorder, vehicleCandidates, vehicleOfPractitioner, vehicleStatus, crewFor,
} from '@/lib/domain/coverage'

describe('plate', () => {
  it('derives the Latin letters from the KSA map', () => {
    expect(latinOf('ر س ع')).toBe('R S E')
    expect(latinOf('ك ل م')).toBe('K L Z')
    expect(latinOf('ح ط ص')).toBe('J T X')
    expect(latinOf('ب ن د')).toBe('B N D')
    expect(latinOf('أ ه و')).toBe('A H U')
    expect(latinOf('صعد')).toBe('X E D')
    expect(Object.keys(PLATE_LATIN)).toHaveLength(17)
  })
  it('normalises letters and numbers, rejects the rest', () => {
    expect(normalizeLetters('رسع')).toBe('ر س ع')
    expect(normalizeLetters('ا ي ة')).toBe('أ ى ه')
    expect(normalizeLetters('ر س ع ب')).toBeNull()
    expect(normalizeLetters('ر ج')).toBeNull()
    expect(normalizeLetters('')).toBeNull()
    expect(normalizePlateNumber('٢٣٠٧')).toBe('2307')
    expect(normalizePlateNumber('12345')).toBeNull()
    expect(isPlate({ letters: 'ر س ع', number: '2307' })).toBe(true)
    expect(isPlate({ letters: 'ر س ع', number: '' })).toBe(false)
    expect(samePlate({ letters: 'رسع', number: '2307' }, { letters: 'ر س ع', number: '2307' })).toBe(true)
    expect(plateSearchText({ letters: 'ر س ع', number: '2307' })).toContain('rse')
  })
})

const D = '2026-12-13'
const NOW = `${D}T10:40:00+03:00`
const districts = [
  { id: 'aziziyah', grid: { x: 0, y: 0 } },
  { id: 'rawdah', grid: { x: 3, y: 4 } }, // 5 km → 10 min at 30 km/h
]
const svcIv = { id: 'svc-hhc-iv', kitIds: ['iv-kit'] }
const svcNursing = { id: 'svc-hhc-nursing', kitIds: ['nursing-bag'] }
const mona = { id: 'pr-mona', serviceIds: ['svc-hhc-nursing', 'svc-hhc-iv'], location: { grid: { x: 0, y: 0 } } }
const turki = { id: 'pr-turki', serviceIds: ['svc-hhc-nursing', 'svc-hhc-iv'], location: { grid: { x: 0, y: 0 } } }
const driver = { id: 'dr-1', type: 'driver', serviceIds: ['svc-hhc-iv'] }
const hc01 = { code: 'HC-01', branchId: 'aziziyah', serviceIds: ['svc-hhc-nursing', 'svc-hhc-iv'], kitIds: ['nursing-bag', 'iv-kit'], defaultCrew: ['pr-mona'], visitsPerDay: 6 }
const hc04 = { code: 'HC-04', branchId: 'aziziyah', serviceIds: ['svc-hhc-nursing', 'svc-hhc-iv'], kitIds: ['nursing-bag', 'iv-kit'], defaultCrew: ['pr-turki'], visitsPerDay: 6 }
const checks = [
  { vehicleCode: 'HC-01', date: D, at: `${D}T07:10:00+03:00`, items: { 'nursing-bag': 'ok', 'iv-kit': 'ok' } },
  { vehicleCode: 'HC-04', date: D, at: `${D}T06:50:00+03:00`, items: { 'nursing-bag': 'ok', 'iv-kit': 'ok' } },
  { vehicleCode: 'HC-04', date: D, at: `${D}T07:05:00+03:00`, items: { 'nursing-bag': 'ok', 'iv-kit': 'missing' } },
  { vehicleCode: 'HC-01', date: '2026-12-12', at: '2026-12-12T07:00:00+03:00', items: { 'nursing-bag': 'ok', 'iv-kit': 'ok' } },
]
const visit = (id, extra) => ({ id, branchId: 'aziziyah', date: D, time: '14:30', durationMin: 45, serviceId: 'svc-hhc-iv', districtId: 'rawdah', status: 'assigned', ...extra })

describe('coverageOf: the four checks and the result order', () => {
  const ok = { vehicle: hc01, kitsOk: new Set(['nursing-bag', 'iv-kit']), crew: [mona], service: svcIv, eta: { etaMin: 14 * 60 + 25, lateMin: 0 } }
  it('covered when all four pass', () => {
    const c = coverageOf(visit('a'), ok)
    expect(c).toMatchObject({ state: 'covered', missing: null, eta: '14:25', checks: { service: true, kit: true, crew: true, time: true } })
  })
  it('no vehicle → none; out of service → none', () => {
    expect(coverageOf(visit('a'), {}).state).toBe('none')
    expect(coverageOf(visit('a'), { ...ok, vehicle: { ...hc01, outOfService: { until: '2026-12-17' } } }).state).toBe('none')
  })
  it('missing: service before kit before crew; then late', () => {
    expect(coverageOf(visit('a'), { ...ok, vehicle: { ...hc01, serviceIds: ['svc-hhc-nursing'] }, kitsOk: new Set() })).toMatchObject({ state: 'missing', missing: 'service', what: 'svc-hhc-iv' })
    expect(coverageOf(visit('a'), { ...ok, kitsOk: new Set(['nursing-bag']), crew: [] })).toMatchObject({ state: 'missing', missing: 'kit', what: 'iv-kit' })
    expect(coverageOf(visit('a'), { ...ok, crew: [driver] })).toMatchObject({ state: 'missing', missing: 'crew' })
    expect(coverageOf(visit('a'), { ...ok, eta: { etaMin: 14 * 60 + 42, lateMin: 11.6 } })).toMatchObject({ state: 'late', lateMin: 12, eta: '14:42' })
  })
  it('a missing kit wins over being late; done visits stay covered (D2); cancelled / not-home get nothing', () => {
    expect(coverageOf(visit('a'), { ...ok, kitsOk: new Set(), eta: { etaMin: 900, lateMin: 30 } }).state).toBe('missing')
    expect(coverageOf(visit('a', { status: 'done' }), ok)).toMatchObject({ state: 'covered', closed: true })
    expect(coverageOf(visit('a', { status: 'not-home' }), ok)).toBeNull()
    expect(coverageOf(visit('a', { status: 'cancelled' }), ok)).toBeNull()
  })
})

describe('kit check: today only, latest wins', () => {
  it('reads the latest check of the day', () => {
    expect(kitStates(hc04, checks, D)).toEqual({ 'nursing-bag': 'ok', 'iv-kit': 'missing' })
    expect(kitStates(hc01, checks, D)).toEqual({ 'nursing-bag': 'ok', 'iv-kit': 'ok' })
  })
  it("yesterday's check doesn't count", () => {
    expect(kitStates(hc01, checks, '2026-12-14')).toEqual({ 'nursing-bag': 'unchecked', 'iv-kit': 'unchecked' })
  })
})

describe('route ETAs', () => {
  it('closed / live stops from the field snapshot, later stops drive on', () => {
    const route = [
      visit('v1', { time: '08:00', status: 'done', doneAt: `${D}T08:50:00+03:00`, districtId: 'aziziyah' }),
      visit('v2', { time: '10:00', status: 'on-the-way', field: { etaAt: `${D}T10:12:00+03:00`, lateMin: 12 }, districtId: 'aziziyah', durationMin: 30 }),
      visit('v3', { time: '10:45', districtId: 'rawdah', durationMin: 30 }),
    ]
    const etas = routeEtas(route, { districts, now: NOW, date: D })
    expect(etas.get('v1')).toMatchObject({ locked: true, etaMin: null })
    expect(etas.get('v2')).toMatchObject({ etaMin: 10 * 60 + 12, lateMin: 12, locked: true })
    // v2 ends 10:42 → 10 min to Al Rawdah → 10:52, due 10:45 → 7 min late (planned 10:40 can't be met)
    expect(etas.get('v3')).toMatchObject({ etaMin: 10 * 60 + 52, lateMin: 7, locked: false })
  })
  it('another day: planned 5 min early', () => {
    const etas = routeEtas([visit('v1', { date: '2026-12-14' })], { districts, now: NOW, date: '2026-12-14' })
    expect(etas.get('v1')).toMatchObject({ etaMin: 14 * 60 + 25, lateMin: 0 })
  })
})

describe('coverageForDate + candidates (the NB-HV-4826 story)', () => {
  const visits = [
    visit('NB-HV-4826', { vehicleCode: 'HC-04', practitionerId: 'pr-turki' }),
    visit('NB-HV-4818', { vehicleCode: 'HC-01', practitionerId: 'pr-mona', serviceId: 'svc-hhc-nursing', time: '12:30', districtId: 'aziziyah' }),
    visit('NB-HV-4823', { status: 'awaiting-assignment', vehicleCode: null, serviceId: 'svc-hhc-nursing', time: '11:00' }),
  ]
  const ctx = { vehicles: [hc01, hc04], days: [], kitChecks: checks, practitioners: [mona, turki], services: [svcIv, svcNursing], visits, districts, now: NOW, date: D }
  it('4826 on HC-04 = missing IV kit; unassigned = none; HC-01 stop covered', () => {
    const { byVisit, byVehicle } = coverageForDate(ctx)
    expect(byVisit.get('NB-HV-4826')).toMatchObject({ state: 'missing', missing: 'kit', what: 'iv-kit' })
    expect(byVisit.get('NB-HV-4823').state).toBe('none')
    expect(byVisit.get('NB-HV-4818').state).toBe('covered')
    expect(byVehicle.get('HC-04').summary).toMatchObject({ state: 'missing', count: 1 })
    expect(byVehicle.get('HC-01').load).toEqual({ count: 1, of: 6 })
  })
  it('Change vehicle: HC-01 can cover it, HC-04 is current', () => {
    const rows = vehicleCandidates(visits[0], ctx)
    expect(rows[0]).toMatchObject({ code: 'HC-01', ok: true, reason: null })
    expect(rows[0].coverage.state).toBe('covered')
    expect(rows.find((r) => r.code === 'HC-04')).toMatchObject({ ok: false, reason: 'current' })
    expect(crewFor(visits[0], rows[0].crew)).toBe('pr-mona')
  })
  it('a vehicle in maintenance is blocked', () => {
    const rows = vehicleCandidates({ ...visits[0], vehicleCode: null }, { ...ctx, vehicles: [{ ...hc01, outOfService: { until: '2026-12-21' } }, hc04] })
    expect(rows.find((r) => r.code === 'HC-01')).toMatchObject({ ok: false, reason: 'maintenance' })
    expect(rows.find((r) => r.code === 'HC-04')).toMatchObject({ ok: false, reason: 'kit' })
  })
  it("the practitioner's vehicle today", () => {
    expect(vehicleOfPractitioner('pr-turki', { vehicles: [hc01, hc04], days: [], date: D })?.code).toBe('HC-04')
    expect(vehicleOfPractitioner('pr-mona', { vehicles: [hc01, hc04], days: [{ vehicleCode: 'HC-04', date: D, crew: ['pr-mona'] }], date: D })?.code).toBe('HC-04')
  })
})

describe('vehicle status, summaries, documents, codes', () => {
  it('status from the day', () => {
    expect(vehicleStatus({ outOfService: { until: '2026-12-21' } }, { crew: [mona], route: [], date: D })).toBe('maintenance')
    expect(vehicleStatus({}, { crew: [], route: [], date: D })).toBe('off')
    expect(vehicleStatus({}, { crew: [mona], route: [{ status: 'in-session' }], date: D })).toBe('visit')
    expect(vehicleStatus({}, { day: { startedAt: 'x' }, crew: [mona], route: [{ status: 'assigned' }], date: D })).toBe('route')
    expect(vehicleStatus({}, { crew: [mona], route: [{ status: 'assigned' }], date: D })).toBe('base')
  })
  it('route summary: missing beats late, empty when nothing', () => {
    expect(routeSummary([])).toMatchObject({ state: 'empty' })
    expect(routeSummary([{ state: 'late', lateMin: 12 }, { state: 'covered' }])).toMatchObject({ state: 'late', lateMin: 12 })
    expect(routeSummary([{ state: 'late', lateMin: 12 }, { state: 'missing' }])).toMatchObject({ state: 'missing', count: 1 })
  })
  it('documents due within 30 days, nearest first', () => {
    const docs = docsDue({ docs: { registration: '2027-10-01', insurance: '2027-01-06', inspection: '2026-12-29' } }, D)
    expect(docs.map((d) => d.key)).toEqual(['inspection', 'insurance'])
    expect(docs[1].days).toBe(24)
    expect(outOfServiceOn({ outOfService: { until: D } }, D)).toBe(true)
    expect(outOfServiceOn({ outOfService: { until: D } }, '2026-12-14')).toBe(false)
  })
  it('next code', () => {
    expect(nextVehicleCode([{ code: 'HC-01' }, { code: 'HC-05' }])).toBe('HC-06')
  })
})

describe('reorder', () => {
  it('only patients whose arrival changes, locked stops stay', () => {
    const route = [
      visit('a', { time: '08:00', status: 'done', districtId: 'aziziyah' }),
      visit('b', { time: '15:00', districtId: 'rawdah', durationMin: 60 }),
      visit('c', { time: '15:30', districtId: 'aziziyah', durationMin: 30 }),
      visit('d', { time: '18:00', districtId: 'aziziyah', durationMin: 30 }),
    ]
    const before = routeEtas(route, { districts, now: NOW, date: D })
    const after = routeEtas([route[0], route[2], route[1], route[3]], { districts, now: NOW, date: D })
    const changes = etaChanges(before, after)
    // c was 16:10 (after b), now planned 15:25; b moves from 14:55 to 16:10; d (18:00, planned 17:55) doesn't change.
    expect(changes).toEqual([{ visitId: 'c', from: '16:10', to: '15:25' }, { visitId: 'b', from: '14:55', to: '16:10' }])
    expect(validReorder(route, before, ['a', 'c', 'b', 'd'])).toBe(true)
    expect(validReorder(route, before, ['c', 'a', 'b', 'd'])).toBe(false)
    expect(validReorder(route, before, ['a', 'c', 'b'])).toBe(false)
  })
})

describe('kit rows (D6)', () => {
  it('merges the sample kit and cooler into one row when both are there', async () => {
    const { kitRows, kitRowState, kitShortId } = await import('@/lib/domain/coverage')
    expect(kitRows(['nursing-bag', 'sample-kit', 'sample-cooler', 'iv-kit']).map((r) => r.id)).toEqual(['nursing-bag', 'sample-pair', 'iv-kit'])
    expect(kitRows(['sample-kit']).map((r) => r.id)).toEqual(['sample-kit'])
    expect(kitRowState({ ids: ['sample-kit', 'sample-cooler'] }, { 'sample-kit': 'ok', 'sample-cooler': 'missing' })).toBe('missing')
    expect(kitShortId('sample-cooler', ['sample-kit', 'sample-cooler'])).toBe('sample-pair')
    expect(kitShortId('iv-kit', ['iv-kit'])).toBe('iv-kit')
  })
})

describe('kit check ties (demo clock stands still)', () => {
  it('two checks at the same minute: the one written last wins', async () => {
    const { latestKitCheck } = await import('@/lib/domain/coverage')
    const at = '2026-12-13T10:40:00+03:00'
    const rows = [{ vehicleCode: 'HC-04', date: '2026-12-13', at, items: { 'iv-kit': 'ok' } }, { vehicleCode: 'HC-04', date: '2026-12-13', at, items: { 'iv-kit': 'missing' } }]
    expect(latestKitCheck(rows, 'HC-04', '2026-12-13').items['iv-kit']).toBe('missing')
  })
})
