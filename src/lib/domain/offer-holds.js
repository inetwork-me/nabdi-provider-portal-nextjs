/**
 * v1.3 holds of an open time offer (see time-offer.js). Pseudo rows: the slot search, booking checks and visit
 * eligibility treat them as taken. Idempotent: rows already expanded are not expanded twice.
 */
/** Pseudo bookings for every open offer time (same doctor, duration, the offer row's id). */
export function bookingHoldRows(rows = []) {
  const out = []
  for (const b of rows) {
    if (b?.timeOffer?.status !== 'open') continue
    for (const t of b.timeOffer.times ?? []) {
      out.push({ id: b.id, hold: true, offerId: b.timeOffer.id, branchId: b.branchId, doctorId: b.doctorId, clinicId: b.clinicId ?? null, startsAt: t.startsAt, durationMin: b.durationMin ?? 30, status: 'confirmed', patientId: b.patientId })
    }
  }
  return out
}
/** rows + their open-offer holds (bookings / requests mixed in is fine: requests never carry an offer). */
export const withBookingHolds = (rows = []) => {
  const base = rows.some((r) => r?.hold) ? rows.filter((r) => !r.hold) : rows
  const h = bookingHoldRows(base)
  return h.length ? [...base, ...h] : base
}

/** Pseudo visits for every open offer time: the option's practitioner + vehicle are busy at that time. */
export function visitHoldRows(visits = []) {
  const out = []
  for (const v of visits) {
    if (v?.timeOffer?.status !== 'open') continue
    for (const [i, t] of (v.timeOffer.times ?? []).entries()) {
      out.push({ ...v, id: `${v.id}~h${i}`, holdOf: v.id, hold: true, timeOffer: null, date: t.date, time: t.time, practitionerId: t.practitionerId, vehicleCode: t.vehicleCode, status: 'assigned', field: null })
    }
  }
  return out
}
export const withVisitHolds = (visits = []) => {
  const base = visits.some((v) => v?.hold) ? visits.filter((v) => !v.hold) : visits
  const h = visitHoldRows(base)
  return h.length ? [...base, ...h] : base
}

