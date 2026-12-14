import { readCollection } from '@/lib/server/store'
import { bookingRoute, check, findScoped, patchRow, clientRow, isIsoDateTime } from '@/lib/server/booking-actions'
import { closedReason, offeredSlot } from '@/lib/server/bookings'
import { ctxFor, readScheduleSets } from '@/lib/server/schedule'
import { activity, allowedChannels, dayOf, slotTaken } from '@/lib/domain/bookings'

/**
 * POST { id, startsAt, notify = true } → move a booking (flow reschedule-cancel; Reschedule dialog 31:10635).
 * Status becomes 'rescheduled', rescheduledFrom = the old time; with notify the new time goes out on the patient's
 * channels (activity row lists them). Refuses past slots, closed days (closedDay + `reason`) and taken slots.
 * → { booking, channels }
 * Wave 3: the new time must be a slot the schedule grid offers for that doctor / day / the booking's duration at the
 * booking's branch (slotsFor), else 422 slotUnavailable.
 */
export const POST = bookingRoute('reschedule-cancel', async ({ body, now, branchIds, user }) => {
  check(isIsoDateTime(body.startsAt) && (body.notify == null || typeof body.notify === 'boolean'))
  const b = await findScoped('bookings', body.id, branchIds)
  check(['confirmed', 'rescheduled'].includes(b.status) && !b.checkedInAt, 'wrongStatus')
  check(Date.parse(body.startsAt) > Date.parse(now), 'slotPast')
  const ctx = ctxFor(await readScheduleSets(), b.branchId)
  const closed = closedReason(ctx, { date: dayOf(body.startsAt), doctorId: b.doctorId, clinicId: b.clinicId ?? null })
  check(!['closed', 'holiday', 'leave'].includes(closed), 'closedDay', 422, { reason: closed })
  const [bookings, requests, patients] = await Promise.all([readCollection('bookings'), readCollection('requests'), readCollection('patients')])
  const want = { doctorId: b.doctorId, startsAt: body.startsAt, durationMin: b.durationMin ?? 30, ignoreId: b.id }
  const slot = offeredSlot([...bookings, ...requests], now, { ...want, clinicId: b.clinicId ?? null }, ctx)
  check(slot, 'slotUnavailable')
  check(!slotTaken([...bookings, ...requests], want), 'slotTaken')
  check(!slot.disabled, 'slotUnavailable')
  const channels = body.notify === false ? [] : allowedChannels(['sms', 'whatsapp', 'email', 'app'], patients.find((p) => p.id === b.patientId)?.channels)
  const booking = await patchRow('bookings', b.id, (x) => ({
    ...x, status: 'rescheduled', rescheduledFrom: x.startsAt, startsAt: body.startsAt,
    activity: [...x.activity, activity('rescheduled', now, user.id, { from: x.startsAt, to: body.startsAt, channels })],
  }))
  return { booking: clientRow(booking), channels }
})
