import { readCollection } from '@/lib/server/store'
import { bookingRoute, check, insertRow, patchRow, bookingRow, clientRow, newCode, isIsoDateTime, shortText } from '@/lib/server/booking-actions'
import { closedReason, offeredSlot } from '@/lib/server/bookings'
import { ctxFor, readScheduleSets } from '@/lib/server/schedule'
import { activity, dayOf, slotTaken } from '@/lib/domain/bookings'
import { isBookable, serviceBranchIds } from '@/lib/domain/services'
import { CHANNELS } from '@/lib/domain/commission'
import { nextBookingNo } from '@/lib/domain/ids'

/**
 * POST { patientId, serviceId, doctorId, startsAt, channel = 'walkin', payment?, note?, caseId? } → a new booking made at the
 * front desk (flow new-booking; New booking step 5 «أكّد الحجز»). Price = the service's approved price; the number is
 * nextBookingNo over requests + bookings. Refuses a past slot (slotPast), a closed day (closedDay, with `reason`:
 * 'closed' | 'holiday' | 'leave') or a taken slot (slotTaken). payment defaults to 'clinic' for walk-in, 'online' otherwise.
 * → { booking }
 * Wave 3: the time must be a slot the SCHEDULE grid offers for that doctor / day / service duration (shift ∩ working
 * hours − break, step = clinic override or slot + buffer, capacity per hour), else 422 slotUnavailable. Pending /
 * declined / deleted services are refused (notFound); hidden ones are still booked at the front desk. Review: a
 * service of another clinic than the doctor's → 422 serviceClinicMismatch (S11); a channel switched off for the
 * booking's branch → 422 channelOff { channel } (S10). The booking's
 * branch = the session branch when the service and doctor are there, else the service's first branch in scope.
 */
export const POST = bookingRoute('new-booking', async ({ body, s, now, branchIds, user }) => {
  const channel = body.channel ?? 'walkin'
  const payment = body.payment ?? (channel === 'walkin' ? 'clinic' : 'online')
  check(CHANNELS.includes(channel) && ['online', 'clinic'].includes(payment) && isIsoDateTime(body.startsAt) && shortText(body.note, 1000))
  const [patients, services, users, bookings, requests] = await Promise.all(
    ['patients', 'services', 'users', 'bookings', 'requests'].map((c) => readCollection(c)),
  )
  const patient = patients.find((p) => p.id === body.patientId)
  const service = services.find((x) => x.id === body.serviceId && isBookable(x) && serviceBranchIds(x).some((b) => branchIds.includes(b)))
  const doctor = users.find((u) => u.id === body.doctorId && u.role === 'doctor' && u.status === 'active')
  check(patient && service && doctor, 'notFound')
  // Review S11: the service must belong to the doctor's clinic (clinic-less services, e.g. lab tests, are exempt).
  check(!service.clinicId || service.clinicId === doctor.clinicId, 'serviceClinicMismatch', 422)
  const works = (b) => doctor.branchIds === 'all' || doctor.branchIds.includes(b)
  const candidates = serviceBranchIds(service).filter((b) => branchIds.includes(b) && works(b))
  check(candidates.length > 0, 'invalidBody')
  const branchId = candidates.includes(s.branch?.id) ? s.branch.id : candidates[0]
  check(Date.parse(body.startsAt) > Date.parse(now), 'slotPast')
  const ctx = ctxFor(await readScheduleSets(), branchId)
  // Review S10: a channel switched off for the branch (Booking rules / Settings › Booking channels, D11) takes no NEW
  // bookings; existing bookings are untouched.
  check(!ctx.channelsOff.includes(channel), 'channelOff', 422, { channel })
  const closed = closedReason(ctx, { date: dayOf(body.startsAt), doctorId: doctor.id, clinicId: doctor.clinicId ?? null })
  check(!['closed', 'holiday', 'leave'].includes(closed), 'closedDay', 422, { reason: closed })
  const slot = offeredSlot([...bookings, ...requests], now, { doctorId: doctor.id, startsAt: body.startsAt, durationMin: service.durationMin, channel, clinicId: doctor.clinicId ?? null }, ctx)
  check(slot, 'slotUnavailable')
  check(!slotTaken([...bookings, ...requests], { doctorId: doctor.id, startsAt: body.startsAt, durationMin: service.durationMin }), 'slotTaken')
  check(!slot.disabled, 'slotUnavailable')
  // Review S1: a session of a paid case plan (optional `caseId`: the patient's paid case in scope) — checking it in
  // confirms that case session's held money (money.confirmCaseSession).
  let caseId = null
  if (body.caseId != null) {
    const c = (await readCollection('cases')).find((x) => x.id === body.caseId && x.patientId === patient.id && branchIds.includes(x.branchId))
    check(c && c.status === 'paid', 'notFound')
    caseId = c.id
  }
  const booking = await insertRow('bookings', bookingRow({
    id: nextBookingNo([...requests, ...bookings]),
    branchId,
    patientId: patient.id, doctorId: doctor.id, clinicId: service.clinicId, serviceId: service.id,
    service: service.name, durationMin: service.durationMin, startsAt: body.startsAt, priceHalalas: service.priceHalalas,
    channel, payment, status: 'confirmed', checkInCode: newCode([...bookings, ...requests]),
    note: { doctor: body.note?.trim() || null },
    createdAt: now,
    activity: [activity('created', now, user.id)],
  }))
  const row = caseId ? await patchRow('bookings', booking.id, (x) => ({ ...x, caseId })) : booking
  return { booking: clientRow(row) }
})
