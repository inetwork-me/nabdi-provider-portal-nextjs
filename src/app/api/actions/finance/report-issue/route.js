import { actionRoute } from '@/lib/server/actions'
import { check, insertRow } from '@/lib/server/booking-actions'
import { readCollection } from '@/lib/server/store'
import { outbox } from '@/lib/server/schedule-actions'
import { addWorkingDays } from '@/lib/domain/availability'
import { ISSUE_TYPES, weekStatus } from '@/lib/domain/finance'
import { weekStart } from '@/lib/domain/settlement'
import { nextSeqNo } from '@/lib/domain/ids'

/**
 * POST { week, type, details } (flow settlement) — Issue dialog «بلّغ عن مشكلة» (map §7.1). `week` = the settlement's
 * Sunday (ISO); a week still collecting is refused (409 weekOpen). type ∈ missing-session · wrong-amount · refund · other;
 * details 1–500 (422 detailsRequired). Never holds the transfer; Nabdi replies within 1 working day (replyDueBy).
 * Outbox settlement-issue (to Nabdi, no patient data). → { issue }
 */
export const POST = actionRoute('settlement', async ({ body, now, user }) => {
  check(typeof body.week === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.week) && weekStart(body.week) === body.week && ISSUE_TYPES.includes(body.type))
  check(typeof body.details === 'string' && body.details.trim().length > 0, 'detailsRequired')
  check(body.details.length <= 500, 'invalidBody')
  const transfers = await readCollection('transfers')
  const status = weekStatus(body.week, transfers.find((t) => t.weekStart === body.week), now)
  check(status !== 'collecting', 'weekOpen')
  check(transfers.some((t) => t.weekStart === body.week), 'notFound')
  const issues = await readCollection('settlementIssues')
  const issue = {
    id: nextSeqNo(issues, 'SI'), week: body.week, type: body.type, details: body.details.trim(), by: user.id, at: now,
    replyDueBy: addWorkingDays(now.slice(0, 10), 1), status: 'open', answer: null,
  }
  await insertRow('settlementIssues', issue)
  await outbox([{ at: now, kind: 'settlement-issue', ref: issue.id, to: { nabdi: true }, week: issue.week, type: issue.type }])
  return { issue }
}, { module: 'finance' })
