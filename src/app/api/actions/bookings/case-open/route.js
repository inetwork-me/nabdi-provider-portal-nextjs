import { readCollection } from '@/lib/server/store'
import { assertNotLocked, bookingRoute, check, checkCode, findScoped, patchRow, insertRow, isCode6 } from '@/lib/server/booking-actions'
import { dayOf } from '@/lib/domain/bookings'
import { nextCaseNo } from '@/lib/domain/ids'

/**
 * POST { code } | { bookingId } → open a case (flow case-plan, partial `open-case-only` allowed: the receptionist can
 * open, only admin / doctor edit; Open-case dialog 38:19609). `code` = the patient's 6-digit Nabdi code: it finds
 * that patient's booking today in the branch (in session first, then waiting). A booking that already has a case
 * returns it (created: false). → { case, created }
 * Review S2: wrong patient codes are throttled per user (5 wrong in 10 min → 429 tooManyAttempts for 10 min).
 */
export const POST = bookingRoute('case-plan', async ({ body, now, branchIds, user }) => {
  let b
  if (body.bookingId) b = await findScoped('bookings', body.bookingId, branchIds)
  else {
    check(isCode6(body.code))
    await assertNotLocked('case-open', user?.id)
    const [patients, bookings] = await Promise.all([readCollection('patients'), readCollection('bookings')])
    const p = patients.find((x) => x.nabdiCode === body.code)
    const today = p ? bookings.filter((x) => x.patientId === p.id && branchIds.includes(x.branchId) && dayOf(x.startsAt) === dayOf(now)) : []
    b = today.find((x) => x.status === 'in-session') ?? today.find((x) => x.status === 'waiting')
    // Unknown code and "no booking in session / waiting today" answer the same, and both count as a wrong attempt.
    await checkCode(Boolean(b), 'case-open', user?.id)
  }
  check(['waiting', 'in-session', 'done'].includes(b.status), 'wrongStatus')
  const cases = await readCollection('cases')
  if (b.caseId) return { case: cases.find((c) => c.id === b.caseId) ?? null, created: false }
  const patients = await readCollection('patients')
  const mask = patients.find((p) => p.id === b.patientId)?.channels ?? {}
  const row = await insertRow('cases', {
    id: nextCaseNo(cases), branchId: b.branchId, bookingId: b.id, patientId: b.patientId, doctorId: b.doctorId, clinicId: b.clinicId,
    openedAt: now, openedBy: user.id, consultationPaidVia: b.channel === 'nabdi' && b.payment === 'online' ? 'nabdi' : null,
    status: 'draft', version: 1, notes: { complaint: '', diagnosis: '' }, lines: [],
    channels: { app: Boolean(mask.app), sms: Boolean(mask.sms), whatsapp: Boolean(mask.whatsapp), email: Boolean(mask.email) },
    timeline: [], sentAt: null, paidAt: null, paymentId: null, updatedAt: now, updatedBy: user.id,
  })
  await patchRow('bookings', b.id, (x) => ({ ...x, caseId: row.id }))
  return { case: row, created: true }
}, { need: 'any' })
