import 'server-only'
import { readCollection, updateCollection } from './store'
import { check } from './booking-actions'
import { activity, allowedChannels } from '@/lib/domain/bookings'
import { isHHMM, shiftsOverlap, toMin } from '@/lib/domain/availability'
import { nextSeqId } from '@/lib/domain/services'
import { addDays, fromHijri, hijriMonthLength, parseISO, toHijri } from '@/lib/dates'

/**
 * Shared plumbing of POST /api/actions/schedule/<name> (Wave 3). Validation helpers, branch checks and the three
 * things a leave / holiday / conflict does to bookings: move them to a cover doctor, ask the patient to pick a new
 * time, or cancel them with an automatic provider-caused refund. Call inside the action handler (under the store lock).
 * Patient messages are mocked: one `outbox` row per patient + the channels on the booking activity (never contacts).
 */
export const isDate = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(parseISO(v).getTime()) && parseISO(v).toISOString().slice(0, 10) === v
export const isTime = isHHMM
/** A text that may be a string or { ar, en } (seeded rows are bilingual; typed ones are strings). */
export const isText = (v, { min = 0, max = 500, required = false } = {}) => {
  if (v == null || v === '') return !required
  if (typeof v === 'string') return v.trim().length >= min && v.length <= max
  return typeof v === 'object' && ['ar', 'en'].every((k) => typeof v[k] === 'string' && v[k].length <= max) && (v.ar.trim().length >= min || v.en.trim().length >= min)
}
export const cleanText = (v) => (v == null || v === '' ? null : typeof v === 'string' ? v.trim() : { ar: v.ar.trim(), en: v.en.trim() })

/** The branch an action works on: body.branchId when the user can open it (403 otherwise), else the working branch. */
export function branchOf(s, branchId) {
  if (branchId == null) return s.branch?.id
  check(typeof branchId === 'string' && s.branches.some((b) => b.id === branchId), 'forbidden', 403)
  return branchId
}

/** The user (staff) `id` working at `branchId`, active; throws notFound. */
export async function staffAt(id, branchId) {
  check(typeof id === 'string' && id.length < 40, 'invalidBody')
  const users = await readCollection('users')
  const u = users.find((x) => x.id === id)
  check(u && u.status === 'active' && (u.branchIds === 'all' || u.branchIds.includes(branchId)), 'notFound')
  return u
}

/** from < to on the 5-min grid, both 'HH:MM'. */
export const validRange = (from, to) => isTime(from) && isTime(to) && toMin(from) < toMin(to)

/** Next id of a collection ('SF-0356', 'LV-6', 'HD-4', 'SH-2', 'OB-0010'). */
export async function nextId(collection, prefix, width = 0) {
  return nextSeqId(prefix, await readCollection(collection), width)
}

/** Append mock outbox rows (patients / staff told). */
export async function outbox(rows) {
  if (!rows.length) return []
  const all = await readCollection('outbox')
  let n = Number(nextSeqId('OB', all, 4).slice(3))
  const stamped = rows.map((r) => ({ id: `OB-${String(n++).padStart(4, '0')}`, ...r }))
  await updateCollection('outbox', (xs) => [...xs, ...stamped])
  return stamped
}

const NOTIFY = ['sms', 'whatsapp', 'app']
async function patientChannels() {
  const patients = await readCollection('patients')
  const m = new Map(patients.map((p) => [p.id, p.channels ?? {}]))
  return (patientId) => allowedChannels(NOTIFY, m.get(patientId))
}

/**
 * Move bookings / awaiting requests (ids) to the cover doctor: doctorId = cover, activity «انتقل من …» (type 'moved',
 * { from, to, channels, leaveId }), the patient told on their channels (mock outbox). → [{ id, channels }]
 */
export async function moveTo(ids, coverId, { now, by, leaveId = null, reason = 'leave' }) {
  if (!ids.length) return []
  const want = new Set(ids)
  const channelsOf = await patientChannels()
  const moved = []
  for (const coll of ['bookings', 'requests']) {
    await updateCollection(coll, (rows) =>
      rows.map((r) => {
        if (!want.has(r.id)) return r
        const channels = channelsOf(r.patientId)
        moved.push({ id: r.id, patientId: r.patientId, from: r.doctorId, channels })
        return { ...r, doctorId: coverId, activity: [...(r.activity ?? []), activity('moved', now, by, { from: r.doctorId, to: coverId, channels, leaveId, reason })] }
      }),
    )
  }
  await outbox(moved.map((m) => ({ at: now, kind: 'booking-moved', ref: m.id, leaveId, to: { patientId: m.patientId }, channels: m.channels })))
  return moved.map(({ id, channels }) => ({ id, channels }))
}

/**
 * Ask the patients to pick a new time (leave «نخلي المريض يختار موعد ثاني», holidays): the booking keeps its slot and
 * gets `notice: { kind: 'pick-new-time', at, channels, reason }` + an activity row 'notice'. → [{ id, channels }]
 */
export async function askToPick(ids, { now, by, reason, ref = null }) {
  if (!ids.length) return []
  const want = new Set(ids)
  const channelsOf = await patientChannels()
  const told = []
  for (const coll of ['bookings', 'requests']) {
    await updateCollection(coll, (rows) =>
      rows.map((r) => {
        if (!want.has(r.id)) return r
        const channels = channelsOf(r.patientId)
        told.push({ id: r.id, patientId: r.patientId, channels })
        const notice = { kind: 'pick-new-time', at: now, channels, reason, ref }
        return { ...r, notice, activity: [...(r.activity ?? []), activity('notice', now, by, { kind: 'pick-new-time', channels, reason, ref })] }
      }),
    )
  }
  await outbox(told.map((m) => ({ at: now, kind: 'pick-new-time', ref: m.id, reason, source: ref, to: { patientId: m.patientId }, channels: m.channels })))
  return told.map(({ id, channels }) => ({ id, channels }))
}

/**
 * Cancel bookings with an automatic provider-caused refund (leave «نلغيها ونرجّع المبلغ»): status 'cancelled',
 * cancelReason 'doctor-leave', refund { auto, reason: 'provider-caused', amountHalalas = stored price, status 'done' }
 * (brief §6b; Finance Wave 5 reads it) when it was paid online. Awaiting requests are declined with reason 'doctor-leave'. → [{ id, channels }]
 */
export async function cancelWithRefund(ids, { now, by, leaveId = null }) {
  if (!ids.length) return []
  const want = new Set(ids)
  const channelsOf = await patientChannels()
  const done = []
  await updateCollection('bookings', (rows) =>
    rows.map((r) => {
      if (!want.has(r.id)) return r
      const channels = channelsOf(r.patientId)
      done.push({ id: r.id, patientId: r.patientId, channels })
      const paidOnline = r.payment === 'online'
      return {
        ...r, status: 'cancelled', cancelledAt: now, cancelReason: 'doctor-leave',
        // Paid online → refunded in full at once; pay-at-clinic bookings were never charged → no refund row.
        refund: paidOnline ? { auto: true, reason: 'provider-caused', amountHalalas: r.priceHalalas, status: 'done', at: now, leaveId } : null,
        activity: [...(r.activity ?? []), activity('cancelled', now, by, { reason: 'doctor-leave', refund: paidOnline, channels })],
      }
    }),
  )
  await updateCollection('requests', (rows) =>
    rows.map((r) => {
      if (!want.has(r.id) || r.status !== 'awaiting-reply') return r
      const channels = channelsOf(r.patientId)
      done.push({ id: r.id, patientId: r.patientId, channels })
      return { ...r, status: 'declined', decline: { reason: 'doctor-leave', note: null }, repliedBy: by, repliedAt: now }
    }),
  )
  await outbox(done.map((m) => ({ at: now, kind: 'booking-cancelled', ref: m.id, leaveId, to: { patientId: m.patientId }, channels: m.channels })))
  return done.map(({ id, channels }) => ({ id, channels }))
}

/** Last day (ISO) of the Hijri month holding `date` (Add shift «كرره كل أسبوع لين آخر رجب»). */
export function hijriMonthEnd(date) {
  const h = toHijri(date)
  return addDays(fromHijri(h.year, h.month, 1), hijriMonthLength(h.year, h.month) - 1)
}

/** Admins who manage a branch (named in its branchIds; falls back to the 'all' admins) → user ids. */
export async function branchAdmins(branchId) {
  const users = await readCollection('users')
  const admins = users.filter((u) => u.role === 'admin' && u.status === 'active')
  const named = admins.filter((u) => Array.isArray(u.branchIds) && u.branchIds.includes(branchId))
  return (named.length ? named : admins.filter((u) => u.branchIds === 'all')).map((u) => u.id)
}

/** Shifts that clash across branches with `shift` (same staff, same date, overlapping) → [{ id, branchId, from, to }]. */
export const clashesOf = (shift, shifts) =>
  shifts.filter((x) => x.id !== shift.id && x.branchId !== shift.branchId && shiftsOverlap(x, shift)).map((x) => ({ id: x.id, branchId: x.branchId, date: x.date, from: x.from, to: x.to }))
