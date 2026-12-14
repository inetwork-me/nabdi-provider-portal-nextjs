import { connection } from 'next/server'
import { getSession } from '@/lib/server/session'
import { fail, ok } from '@/lib/server/http'
import { readCollection } from '@/lib/server/store'
import { nowFor } from '@/lib/server/clock'
import { homeCareTabsFor, visitDetail } from '@/lib/server/homecare'
import { substituteEta } from '@/lib/server/homecare-actions'
import { can } from '@/lib/domain/roles'

// GET /{locale}/home-care/visits/{id}/substitute → what the «بدّل الممارس» dialog needs (builder B, Wave 4):
// { candidates[{ practitionerId, ok, reason, km, inArea, load, freeFrom, busyWith?{ visitId, freeAt }, practitioner: pracSlim,
//   eta{ km, etaMin, etaAt } }],
//   reason: null | 'role' | 'status' | 'pending', reasons: SUBSTITUTE_REASONS }
// Names come with the rows (the substitute-request `check` returns ids only), so the dialog works from any page (the
// Visits row menu of builder A too). Same guards as visitDetail: module / tab / branch scope; field users own only.
export async function GET(request, { params }) {
  await connection()
  const s = await getSession()
  if (!homeCareTabsFor(s).includes('visits')) return fail('forbidden', 403)
  if (!can(s.role, 'substitute')) return fail('forbidden', 403)
  const { id } = await params
  const d = await visitDetail(s, decodeURIComponent(id))
  if (!d) return fail('notFound', 404)
  const [visits, practitioners, districts] = await Promise.all(['visits', 'practitioners', 'districts'].map((c) => readCollection(c)))
  const raw = visits.find((v) => v.id === d.visit.id)
  const now = nowFor(s.settings)
  const candidates = d.substituteCandidates.map((c) => {
    const p = practitioners.find((x) => x.id === c.practitionerId)
    return {
      ...c,
      // S7: live state — a busy candidate (on a live visit) carries busyWith{ visitId, freeAt } and an ETA from that end.
      eta: (c.ok || c.busyWith) && p && raw ? substituteEta(p, raw, districts, now, c.busyWith, visits) : null,
    }
  })
  return ok({
    candidates,
    reason: d.reasons.substitute,
    reasons: d.substituteReasons,
  })
}
