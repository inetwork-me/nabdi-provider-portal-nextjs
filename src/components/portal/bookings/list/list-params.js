// List tab URL state (review S5: the server filters and pages, the client gets one page of rows).
//   ?q=        search (booking id, patient AR / EN name, file no.)
//   ?clinic=   a clinic id (default all)
//   ?range=    today | week (default) | nextWeek | all — Sunday-first weeks of the demo "now"
//   ?status=   a list badge status (default all)
//   ?ch=       selected channel chips, comma list in chip order; absent = all three; 'none' = every chip removed
//   ?page=     1-based
// Shared by the server page (to call bookingsPage) and the client view (to write the URL back).
import { addDays } from '@/lib/dates'
import { dayOf } from '@/lib/domain/bookings'
import { weekStart } from '@/lib/domain/settlement'

// Chip order as drawn (18:5994): حضوري · أونلاين · نبضي (walk-in at the start).
export const LIST_CHANNELS = ['walkin', 'online', 'nabdi']
export const LIST_RANGES = ['today', 'week', 'nextWeek', 'all']
export const LIST_STATUSES = ['confirmed', 'checked-in', 'waiting', 'patient-reply', 'no-show', 'cancelled', 'rescheduled']

const one = (v) => (Array.isArray(v) ? v[0] : v)

/** searchParams → normalised filters { q, clinic, range, status, channels[], page }. */
export function parseListParams(sp = {}) {
  const q = String(one(sp.q) ?? '').slice(0, 100)
  const clinic = String(one(sp.clinic) ?? 'all') || 'all'
  const range = LIST_RANGES.includes(one(sp.range)) ? one(sp.range) : 'week'
  const status = LIST_STATUSES.includes(one(sp.status)) ? one(sp.status) : 'all'
  const ch = one(sp.ch)
  const channels = ch == null ? LIST_CHANNELS : ch === 'none' ? [] : LIST_CHANNELS.filter((c) => String(ch).split(',').includes(c))
  const page = Math.max(1, Math.trunc(Number(one(sp.page))) || 1)
  return { q, clinic, range, status, channels, page }
}

/** filters → query string (defaults left out). */
export function listQuery(f) {
  const p = new URLSearchParams()
  if (f.q?.trim()) p.set('q', f.q.trim())
  if (f.clinic && f.clinic !== 'all') p.set('clinic', f.clinic)
  if (f.range && f.range !== 'week') p.set('range', f.range)
  if (f.status && f.status !== 'all') p.set('status', f.status)
  if (f.channels.length === 0) p.set('ch', 'none')
  else if (f.channels.length !== LIST_CHANNELS.length) p.set('ch', LIST_CHANNELS.filter((c) => f.channels.includes(c)).join(','))
  if (f.page > 1) p.set('page', String(f.page))
  return p.toString()
}

/** { today, week, nextWeek, all } → { from, to } (ISO days, null = open) for the demo "now". */
export function listRanges(nowIso) {
  const today = dayOf(nowIso)
  const w = weekStart(today)
  return {
    today: { from: today, to: today },
    week: { from: w, to: addDays(w, 6) },
    nextWeek: { from: addDays(w, 7), to: addDays(w, 13) },
    all: { from: null, to: null },
  }
}
