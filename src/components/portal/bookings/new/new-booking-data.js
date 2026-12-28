import 'server-only'
import { doctorsFor, nowOf, patientsById, servicesFor, slotsForDays, weekOf } from '@/lib/server/bookings'
import { dayOf } from '@/lib/domain/bookings'
import { addDays, parseISO } from '@/lib/dates'
import { CHANNELS } from '@/lib/domain/commission'

/**
 * New booking data (map §2.6), read on the server through the Wave 2 helpers.
 * The client keeps the wizard state; the URL carries what the server must compute for:
 *   ?service= → the next free slot of each doctor of that service's clinic (step 3)
 *   ?doctor=  → the doctor's slots for the step-4 picker (this week + 8 weeks, with the service's duration)
 *   ?channel= → the booking channel the slots are for (default walkin): online / Nabdi slots keep the branch's minimum
 *              notice and same-day rule and close when the channel is off, as the create route checks.
 *   ?date= / ?patient= → prefill only (e.g. a link from the calendar).
 * Patients carry no contacts (patientsById strips them): only the channel mask for Send to patient.
 */
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/
export const SLOT_WEEKS = 9
const NEXT_FREE_DAYS = 14

const free = (slots) => [...slots.morning, ...slots.evening].find((x) => !x.disabled) ?? null
const pickSlot = (x) => ({ time: x.time, booked: x.disabled, past: x.reason === 'past' })
const channelOf = (v) => (CHANNELS.includes(v) ? v : 'walkin')

export async function newBookingData(s, sp = {}) {
  const now = nowOf(s)
  const today = dayOf(now)
  const channel = channelOf(sp.channel)
  const [patientMap, services, doctors] = await Promise.all([patientsById(undefined, s), servicesFor(s), doctorsFor(s)])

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
    const dates = Array.from({ length: NEXT_FREE_DAYS }, (_, i) => addDays(today, i))
    const clinicDocs = docs.filter((x) => x.clinicId === service.clinicId)
    const grids = await Promise.all(clinicDocs.map((d) => slotsForDays(s, { doctorId: d.id, dates, durationMin: service.durationMin, channel })))
    clinicDocs.forEach((d, k) => {
      nextFree[d.id] = null
      for (const date of dates) {
        const f = free(grids[k][date])
        if (f) {
          nextFree[d.id] = { date, time: f.time }
          break
        }
      }
    })
  }

  // Step 4: the picker's slots, from this week's Sunday for SLOT_WEEKS weeks.
  let slots = null
  if (service && doctor && doctor.clinicId === service.clinicId) {
    const first = weekOf(today)[0]
    const days = Array.from({ length: SLOT_WEEKS * 7 }, (_, i) => addDays(first, i))
    const grids = await slotsForDays(s, { doctorId: doctor.id, dates: days, durationMin: service.durationMin, channel })
    slots = Object.fromEntries(days.map((date) => [date, { closed: grids[date].closed, reason: grids[date].reason ?? null, morning: grids[date].morning.map(pickSlot), evening: grids[date].evening.map(pickSlot) }]))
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
    channel,
    slotsKey: slots ? `${doctor.id}|${service.id}` : null,
    slots,
    windowEnd: addDays(weekOf(today)[0], SLOT_WEEKS * 7 - 1),
  }
}
