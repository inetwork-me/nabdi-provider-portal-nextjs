'use server'

// Read-only Server Function for the Reschedule dialog: the doctor's open slots for `days` days from `from`, via the
// shared slotsFor helper (booked = an active booking or awaiting request overlaps; past + Fridays disabled).
// Scoped like every read helper: the booking must be in the session's branches.
import { getSession } from '@/lib/server/session'
import { bookingById, slotsFor } from '@/lib/server/bookings'
import { addDays } from '@/lib/dates'

/** → { [date]: { closed, morning: [{ time, booked }], evening: [...] } } or null for an unknown booking. */
export async function rescheduleSlots({ bookingId, from, days = 35 }) {
  if (typeof bookingId !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(from ?? '')) return null
  const n = Math.min(Math.max(1, Number(days) || 35), 63)
  const s = await getSession()
  const b = await bookingById(s, bookingId)
  if (!b) return null
  const out = {}
  for (let i = 0; i < n; i++) {
    const date = addDays(from, i)
    const r = await slotsFor(s, { doctorId: b.doctorId, date, durationMin: b.durationMin ?? 30, ignoreId: b.id })
    const map = (x) => ({ time: x.time, booked: x.disabled, reason: x.reason })
    out[date] = { closed: r.closed, morning: r.morning.map(map), evening: r.evening.map(map) }
  }
  return out
}
