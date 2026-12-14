import { readCollection } from '@/lib/server/store'
import { bookingRoute, check, findScoped, patchRow, clientRow, isIsoDateTime } from '@/lib/server/booking-actions'
import { isClosedDay } from '@/lib/server/bookings'
import { activity, allowedChannels, dayOf, slotTaken } from '@/lib/domain/bookings'

/**
 * POST { id, startsAt, notify = true } → move a booking (flow reschedule-cancel; Reschedule dialog 31:10635).
 * Status becomes 'rescheduled', rescheduledFrom = the old time; with notify the new time goes out on the patient's
 * channels (activity row lists them). Refuses past slots, Fridays and taken slots. → { booking, channels }
 */
export const POST = bookingRoute('reschedule-cancel', async ({ body, now, branchIds, user }) => {
  check(isIsoDateTime(body.startsAt) && (body.notify == null || typeof body.notify === 'boolean'))
  const b = await findScoped('bookings', body.id, branchIds)
  check(['confirmed', 'rescheduled'].includes(b.status) && !b.checkedInAt, 'wrongStatus')
  check(Date.parse(body.startsAt) > Date.parse(now), 'slotPast')
  check(!isClosedDay(dayOf(body.startsAt)), 'closedDay')
  const [bookings, requests, patients] = await Promise.all([readCollection('bookings'), readCollection('requests'), readCollection('patients')])
  check(!slotTaken([...bookings, ...requests], { doctorId: b.doctorId, startsAt: body.startsAt, durationMin: b.durationMin, ignoreId: b.id }), 'slotTaken')
  const channels = body.notify === false ? [] : allowedChannels(['sms', 'whatsapp', 'email', 'app'], patients.find((p) => p.id === b.patientId)?.channels)
  const booking = await patchRow('bookings', b.id, (x) => ({
    ...x, status: 'rescheduled', rescheduledFrom: x.startsAt, startsAt: body.startsAt,
    activity: [...x.activity, activity('rescheduled', now, user.id, { from: x.startsAt, to: body.startsAt, channels })],
  }))
  return { booking: clientRow(booking), channels }
})
