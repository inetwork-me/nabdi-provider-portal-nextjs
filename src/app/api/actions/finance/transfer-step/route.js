import { actionRoute, devOnly } from '@/lib/server/actions'
import { check, insertRow, patchRow } from '@/lib/server/booking-actions'
import { readCollection } from '@/lib/server/store'
import { settlementWeek, weekStart } from '@/lib/domain/settlement'
import { transferRef } from '@/lib/domain/finance'

const STEPS = ['close', 'check', 'send', 'reach']
const FIELD = { close: 'closedAt', check: 'checkedAt', send: 'sentAt', reach: 'reachedAt' }

/**
 * DEV ONLY (403 devOnly in production). POST { week, step: close|check|send|reach } (flow settlement) — moves a week's
 * transfer one step on the demo clock (timeline «انقفلت → راجعتها نبضي → انرسلت للبنك → توصل حسابك»). Steps run in order
 * (409 wrongStatus); send gives the TRF ref. → { transfer }
 */
export const POST = actionRoute('settlement', async ({ body, now }) => {
  devOnly()
  check(typeof body.week === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.week) && weekStart(body.week) === body.week && STEPS.includes(body.step))
  const transfers = await readCollection('transfers')
  let t = transfers.find((x) => x.weekStart === body.week)
  const i = STEPS.indexOf(body.step)
  if (!t) {
    check(i === 0, 'wrongStatus')
    const org = await readCollection('org')
    t = await insertRow('transfers', { id: body.week, weekStart: body.week, closedAt: settlementWeek(body.week).closesAt, checkedAt: null, sentAt: null, ref: null, reachedAt: null, bank: { name: org.bank?.name ?? null, last4: org.bank?.last4 ?? null }, issues: [] })
    return { transfer: t }
  }
  check(!t[FIELD[body.step]] && STEPS.slice(0, i).every((k) => t[FIELD[k]]), 'wrongStatus')
  const seq = 7731 + transfers.filter((x) => x.ref).length
  const transfer = await patchRow('transfers', t.id, (x) => ({ ...x, [FIELD[body.step]]: now, ...(body.step === 'send' ? { ref: transferRef(body.week, seq) } : {}) }))
  return { transfer }
}, { module: 'finance' })
