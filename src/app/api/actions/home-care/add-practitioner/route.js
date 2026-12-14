import { actionRoute } from '@/lib/server/actions'
import { check, insertRow } from '@/lib/server/booking-actions'
import { outbox } from '@/lib/server/schedule-actions'
import { clientPrac, pendingLicence, pracFields, readCtx } from '@/lib/server/homecare-actions'
import { nextPracId } from '@/lib/domain/homecare'

/**
 * POST { name{ar,en} | string, sex, profession, scfhs, mobile, branchId, dailyLimit, areas[], serviceIds[] } (flow
 * practitioners) — Sheet «أضف الممارس» (map §7.9, lead rule). No portal user is created (D1). Licence `pending` (SCFHS
 * check, due in 1 working day): no visits until verified (eligibility reason 'licence'). The app link goes to the
 * practitioner's mobile (outbox practitioner-app-link). Errors: 422 invalidLicence · 409 duplicateLicence ·
 * 422 invalidMobile · 403 forbidden (branch out of scope or home care off there). → { practitioner } (no raw mobile)
 */
export const POST = actionRoute('practitioners', async ({ body, s, now, branchIds, user }) => {
  const ctx = await readCtx()
  const f = pracFields(body, { s, branchIds, districts: ctx.districts })
  check(!ctx.practitioners.some((p) => p.scfhs === f.scfhs), 'duplicateLicence')
  const row = {
    id: nextPracId(ctx.practitioners, f.name.en), userId: null, ...f, licence: pendingLicence(now), shiftStart: '07:00',
    rating: null, paused: null, leave: null, location: { grid: null, pin: null, at: null },
    appLinkSentAt: now, createdAt: now, createdBy: user.id, order: ctx.practitioners.reduce((m, p) => Math.max(m, p.order ?? 0), 0) + 1,
  }
  await insertRow('practitioners', row)
  await outbox([{ at: now, kind: 'practitioner-app-link', ref: row.id, to: { practitionerId: row.id }, channels: ['sms'] }])
  return { practitioner: clientPrac(row) }
}, { module: 'home-care' })
