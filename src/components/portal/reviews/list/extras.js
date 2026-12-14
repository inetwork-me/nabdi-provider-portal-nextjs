import 'server-only'
import { readCollection } from '@/lib/server/store'

/**
 * What the review cards need beyond clientReview (read-only, for rows the session was already allowed to see):
 * - sex: the reviewer's sex for gendered Arabic («بلّغ المريضة») — never a name, id or contact.
 * - refund: the linked refund { amountHalalas, status } (Awaiting «مرتبط بطلب استرداد …»).
 * → { [reviewId]: { sex: 'm'|'f'|null, refund: { amountHalalas, status }|null } }
 */
export async function reviewExtras(rows = []) {
  if (!rows.length) return {}
  const [reviews, patients, refunds] = await Promise.all(['reviews', 'patients', 'refunds'].map((c) => readCollection(c)))
  const out = {}
  for (const row of rows) {
    const r = reviews.find((x) => x.id === row.id)
    const p = r?.patientId ? patients.find((x) => x.id === r.patientId) : null
    const f = row.linkedRefundId ? refunds.find((x) => x.id === row.linkedRefundId) : null
    out[row.id] = {
      sex: p?.sex ?? null,
      refund: f ? { amountHalalas: f.amountHalalas, status: f.status } : null,
    }
  }
  return out
}
