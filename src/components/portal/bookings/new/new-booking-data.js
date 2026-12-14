import 'server-only'
import { doctorsFor, nowOf, patientsById, servicesFor, slotsFor, weekOf } from '@/lib/server/bookings'
import { dayOf } from '@/lib/domain/bookings'
import { addDays, parseISO } from '@/lib/dates'

/**
 * New booking data (map §2.6), read on the server through the Wave 2 helpers.
 * The client keeps the wizard state; the URL carries what the server must compute for:
 *   ?service= → the next free slot of each doctor of that service's clinic (step 3)
 *   ?doctor=  → the doctor's slots for the step-4 picker (this week + 8 weeks, with the service's duration)
 *   ?date= / ?patient= → prefill only (e.g. a link from the calendar).
 * Patients carry no contacts (patientsById strips them): only the channel mask for Send to patient.
 */
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/
export const SLOT_WEEKS = 9
const NEXT_FREE_DAYS = 14

const free = (slots) => [...slots.morning, ...slots.evening].find((x) => !x.disabled) ?? null
const pickSlot = (x) => ({ time: x.time, booked: x.disabled })

export async function newBookingData(s, sp = {}) {
  const now = nowOf(s)
  const today = dayOf(now)
  const [patientMap, services, doctors] = await Promise.all([patientsById(), servicesFor(s), doctorsFor(s)])

  const patients = [...patientMap.values()].map((p) => ({
    id: p.id, fileNo: p.fileNo, name: p.name, initials: p.initials, age: p.age ?? null, channels: p.channels ?? {},
  }))
  const docs = doctors.map((d) => ({ id: d.id, name: d.name, initials: d.initials, clinicId: d.clinicId, room: d.room, clinicName: d.clinic?.name ?? null }))
  const clinicsWithDoctors = new Set(docs.map((d) => d.clinicId))
  const svc = services
    .filter((x) => clinicsWithDoctors.has(x.clinicId))
    .map((x) => ({ id: x.id, clinicId: x.clinicId, name: x.name, group: x.group ?? null, durationMin: x.durationMin, priceHalalas: x.priceHalalas }))

  const service = svc.find((x) => x.id === sp.service) ?? null
  const doctor = docs.find((d) => d.id === sp.doctor) ?? null
  const prefill = {
    patient: patients.some((p) => p.id === sp.patient) ? sp.patient : null,
    service: service?.id ?? null,
    doctor: doctor?.id ?? null,
    date: ISO_DAY.test(sp.date ?? '') && !Number.isNaN(parseISO(sp.date).getTime()) && sp.date >= today ? sp.date : null,
  }

  // Step 3: next free slot per doctor of the service's clinic (first open slot within two weeks).
  let nextFree = null
  if (service) {
    nextFree = {}
    for (const d of docs.filter((x) => x.clinicId === service.clinicId)) {
      nextFree[d.id] = null
      for (let i = 0; i < NEXT_FREE_DAYS; i++) {
        const date = addDays(today, i)
        const f = free(await slotsFor(s, { doctorId: d.id, date, durationMin: service.durationMin }))
        if (f) {
          nextFree[d.id] = { date, time: f.time }
          break
        }
      }
    }
  }

  // Step 4: the picker's slots, from this week's Sunday for SLOT_WEEKS weeks.
  let slots = null
  if (service && doctor && doctor.clinicId === service.clinicId) {
    const first = weekOf(today)[0]
    const days = Array.from({ length: SLOT_WEEKS * 7 }, (_, i) => addDays(first, i))
    const rows = await Promise.all(days.map((date) => slotsFor(s, { doctorId: doctor.id, date, durationMin: service.durationMin })))
    slots = Object.fromEntries(rows.map((r) => [r.date, { closed: r.closed, morning: r.morning.map(pickSlot), evening: r.evening.map(pickSlot) }]))
  }

  return {
    now,
    today,
    patients,
    services: svc,
    doctors: docs,
    prefill,
    serviceId: service?.id ?? null,
    nextFree,
    slotsKey: slots ? `${doctor.id}|${service.id}` : null,
    slots,
    windowEnd: addDays(weekOf(today)[0], SLOT_WEEKS * 7 - 1),
  }
}
