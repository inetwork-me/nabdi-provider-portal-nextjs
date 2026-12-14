import { readCollection } from '@/lib/server/store'
import { bookingRoute, check, findScoped, patchRow, shortText } from '@/lib/server/booking-actions'
import { planTotals, withinLineRange, SEND_CHANNEL_KEYS } from '@/lib/domain/bookings'

/**
 * POST { id, notes?: { complaint, diagnosis }, lines?: [{ id?, serviceId, qty, priceHalalas }], channels?: { app, sms,
 * whatsapp, email } } → save the draft (flow case-plan; «احفظ مسودة», Add / Remove service, inline edits).
 * Only a draft can change (409 wrongStatus). Each line's name, sub-line and allowed range come from the approved
 * catalog (services.json), never from the client; a price outside min–max (or qty not 1–99) → 422 outOfRange.
 * A channel the patient has no contact for stays off. → { case, totals } (totals = planTotals online)
 */
export const POST = bookingRoute('case-plan', async ({ body, now, branchIds, user }) => {
  const c = await findScoped('cases', body.id, branchIds)
  check(c.status === 'draft', 'wrongStatus')
  if (body.notes != null) check(typeof body.notes === 'object' && shortText(body.notes.complaint, 2000) && shortText(body.notes.diagnosis, 2000))
  if (body.lines != null) check(Array.isArray(body.lines) && body.lines.length <= 30)
  if (body.channels != null) check(typeof body.channels === 'object')
  const [services, patients] = await Promise.all([readCollection('services'), readCollection('patients')])
  let lines = c.lines
  if (body.lines) {
    let seq = Math.max(0, ...c.lines.map((l) => Number(String(l.id).slice(1)) || 0))
    const seen = new Set()
    lines = body.lines.map((l) => {
      check(l && typeof l === 'object')
      const svc = services.find((x) => x.id === l.serviceId && x.branchId === c.branchId && x.approved !== false)
      check(svc, 'notFound')
      const id = typeof l.id === 'string' && /^l\d{1,3}$/.test(l.id) && !seen.has(l.id) ? l.id : `l${++seq}`
      seen.add(id)
      const line = { id, serviceId: svc.id, name: svc.name, sub: svc.sub ?? null, qty: l.qty, priceHalalas: l.priceHalalas, minHalalas: svc.minHalalas, maxHalalas: svc.maxHalalas }
      check(withinLineRange(line), 'outOfRange')
      return line
    })
  }
  const mask = patients.find((p) => p.id === c.patientId)?.channels ?? {}
  const channels = body.channels
    ? { ...Object.fromEntries(SEND_CHANNEL_KEYS.map((k) => [k, Boolean(body.channels[k] && mask[k])])), print: Boolean(body.channels.print) } // printed needs no contact
    : c.channels
  const notes = body.notes ? { complaint: body.notes.complaint ?? '', diagnosis: body.notes.diagnosis ?? '' } : c.notes
  const next = await patchRow('cases', c.id, (x) => ({ ...x, notes, lines, channels, updatedAt: now, updatedBy: user.id }))
  return { case: next, totals: planTotals(next.lines) }
})
