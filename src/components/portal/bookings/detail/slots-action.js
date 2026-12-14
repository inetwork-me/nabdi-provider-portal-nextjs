'use server'

// Read-only Server Function for the Reschedule dialog: the doctor's open slots for `days` days from `from`, via the
// shared slot grid (slotsForDays: one store read for every day) (taken = an active booking or awaiting request overlaps;
// Wave 3: days / hours / steps come from the schedule at the booking's branch).
// Scoped like every read helper: the booking must be in the session's branches, and only roles that may reschedule ask.
import { getSession } from '@/lib/server/session'
import { bookingById, slotsForDays } from '@/lib/server/bookings'
import { can } from '@/lib/domain/roles'
import { addDays } from '@/lib/dates'

/** → { [date]: { closed, morning: [{ time, booked }], evening: [...] } } or null for an unknown booking. */
export async function rescheduleSlots({ bookingId, from, days = 35 }) {
  if (typeof bookingId !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(from ?? '')) return null
  const n = Math.min(Math.max(1, Number(days) || 35), 63)
  const s = await getSession()
  if (!can(s.role, 'reschedule-cancel')) return null
  const b = await bookingById(s, bookingId)
  if (!b) return null
  const dates = Array.from({ length: n }, (_, i) => addDays(from, i))
  const grids = await slotsForDays(s, { doctorId: b.doctorId, dates, durationMin: b.durationMin ?? 30, ignoreId: b.id, branchId: b.branchId })
  const map = (x) => ({ time: x.time, booked: x.disabled, reason: x.reason })
  return Object.fromEntries(dates.map((date) => [date, { closed: grids[date].closed, morning: grids[date].morning.map(map), evening: grids[date].evening.map(map) }]))
}
