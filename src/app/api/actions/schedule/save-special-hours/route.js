import { actionRoute } from '@/lib/server/actions'
import { check, patchRow, insertRow } from '@/lib/server/booking-actions'
import { branchOf, isDate, isText, isTime, cleanText, nextId } from '@/lib/server/schedule-actions'
import { readCollection } from '@/lib/server/store'
import { CAPACITY_RANGE, toMin } from '@/lib/domain/availability'

/**
 * POST { id?, branchId?, name?: string|{ar,en}, from, to (ISO dates), opens, closes ('HH:MM'; closes ≤ opens = next
 * day), capacityPerHour, sameEveryDay = true } → add / edit a special-hours period (Special hours 3.6, flow
 * working-days). No name → { ar: 'ساعات خاصة', en: 'Special hours' } (map §5.1). During the period its hours replace
 * the weekday rows for anyone with a shift. → { period } (toast T1). Errors: invalidBody · invalidTime · overlap 409
 * (another period of the branch on those days) · notFound.
 */
export const POST = actionRoute('working-days', async ({ body, s, now, user }) => {
  const branchId = branchOf(s, body.branchId)
  check(isDate(body.from) && isDate(body.to) && body.from <= body.to)
  check(isTime(body.opens) && isTime(body.closes) && body.opens !== body.closes, 'invalidTime')
  const cap = Number(body.capacityPerHour)
  check(Number.isInteger(cap) && cap >= CAPACITY_RANGE.min && cap <= CAPACITY_RANGE.max)
  check(isText(body.name, { max: 60 }))
  const rows = await readCollection('specialHours')
  const clash = rows.find((p) => p.branchId === branchId && p.id !== body.id && p.from <= body.to && p.to >= body.from)
  check(!clash, 'overlap', 409, { periodId: clash?.id })
  const fields = {
    from: body.from, to: body.to, opens: body.opens, closes: body.closes, overnight: toMin(body.closes) <= toMin(body.opens),
    capacityPerHour: cap, sameEveryDay: body.sameEveryDay !== false, updatedAt: now, updatedBy: user.id,
  }
  if (body.id) {
    const old = rows.find((p) => p.id === body.id && p.branchId === branchId)
    check(old, 'notFound')
    const period = await patchRow('specialHours', old.id, (x) => ({ ...x, ...fields, name: cleanText(body.name) ?? x.name }))
    return { period }
  }
  const period = await insertRow('specialHours', {
    id: await nextId('specialHours', 'SH'), branchId, name: cleanText(body.name) ?? { ar: 'ساعات خاصة', en: 'Special hours' }, ...fields, createdBy: user.id, createdAt: now,
  })
  return { period }
}, { module: 'schedule' })
