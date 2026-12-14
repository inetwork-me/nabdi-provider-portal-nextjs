import { readCollection } from '@/lib/server/store'
import { bookingRoute, check, insertRow, bookingRow, clientRow, newCode, isIsoDateTime, shortText } from '@/lib/server/booking-actions'
import { isClosedDay, offeredSlot } from '@/lib/server/bookings'
import { activity, dayOf, slotTaken } from '@/lib/domain/bookings'
import { CHANNELS } from '@/lib/domain/commission'
import { nextBookingNo } from '@/lib/domain/ids'

/**
 * POST { patientId, serviceId, doctorId, startsAt, channel = 'walkin', payment?, note? } → a new booking made at the
 * front desk (flow new-booking; New booking step 5 «أكّد الحجز»). Price = the service's approved price; the number is
 * nextBookingNo over requests + bookings. Refuses a past slot (slotPast), a Friday (closedDay) or a taken slot
 * (slotTaken). payment defaults to 'clinic' for walk-in, 'online' otherwise. → { booking }
 * Review S1: the time must be a slot the grid offers for that doctor / day / service duration (slotsFor: 9:00–11:30
 * and 16:00–18:30, 30-min steps), else 422 slotUnavailable.
 */
export const POST = bookingRoute('new-booking', async ({ body, now, branchIds, user }) => {
  const channel = body.channel ?? 'walkin'
  const payment = body.payment ?? (channel === 'walkin' ? 'clinic' : 'online')
  check(CHANNELS.includes(channel) && ['online', 'clinic'].includes(payment) && isIsoDateTime(body.startsAt) && shortText(body.note, 1000))
  const [patients, services, users, bookings, requests] = await Promise.all(
    ['patients', 'services', 'users', 'bookings', 'requests'].map((c) => readCollection(c)),
  )
  const patient = patients.find((p) => p.id === body.patientId)
  const service = services.find((x) => x.id === body.serviceId && branchIds.includes(x.branchId))
  const doctor = users.find((u) => u.id === body.doctorId && u.role === 'doctor' && u.status === 'active')
  check(patient && service && doctor, 'notFound')
  check(doctor.branchIds === 'all' || doctor.branchIds.includes(service.branchId), 'invalidBody')
  check(Date.parse(body.startsAt) > Date.parse(now), 'slotPast')
  check(!isClosedDay(dayOf(body.startsAt)), 'closedDay')
  const slot = offeredSlot([...bookings, ...requests], now, { doctorId: doctor.id, startsAt: body.startsAt, durationMin: service.durationMin })
  check(slot, 'slotUnavailable')
  check(!slotTaken([...bookings, ...requests], { doctorId: doctor.id, startsAt: body.startsAt, durationMin: service.durationMin }), 'slotTaken')
  check(!slot.disabled, 'slotUnavailable')
  const booking = await insertRow('bookings', bookingRow({
    id: nextBookingNo([...requests, ...bookings]),
    branchId: service.branchId,
    patientId: patient.id, doctorId: doctor.id, clinicId: service.clinicId, serviceId: service.id,
    service: service.name, durationMin: service.durationMin, startsAt: body.startsAt, priceHalalas: service.priceHalalas,
    channel, payment, status: 'confirmed', checkInCode: newCode([...bookings, ...requests]),
    note: { doctor: body.note?.trim() || null },
    createdAt: now,
    activity: [activity('created', now, user.id)],
  }))
  return { booking: clientRow(booking) }
})
