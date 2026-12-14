// Bookings pause (Shell pause dialog A 11:2781). The server owns the resume time; the client only picks `until`.
// Times are Riyadh (+03:00, no DST). «لبكرة» resumes at 8:00 AM until branch opening hours exist (Schedule wave).

export const PAUSE_UNTIL = ['resume', 'hour', 'day']
const RIYADH_MS = 3 * 60 * 60 * 1000
export const NEXT_DAY_OPENS = '08:00'

/** Riyadh ISO (`2026-12-13T11:40:00+03:00`) for an epoch ms. */
export function riyadhIso(ms) {
  return new Date(ms + RIYADH_MS).toISOString().slice(0, 19) + '+03:00'
}

/** When a pause chosen at `now` ends: 'hour' → +1 h, 'day' → tomorrow 8:00 AM, 'resume' → null (manual). */
export function pauseResumeAt(until, now) {
  const t = Date.parse(now)
  if (until === 'hour') return riyadhIso(t + 60 * 60 * 1000)
  if (until === 'day') {
    const tomorrow = riyadhIso(t + 24 * 60 * 60 * 1000).slice(0, 10)
    return `${tomorrow}T${NEXT_DAY_OPENS}:00+03:00`
  }
  return null
}

/** The status in force at `now`: a timed pause whose resumeAt has passed is accepting again (no job needed). */
export function effectiveStatus(bookingsStatus, now) {
  const s = bookingsStatus ?? { status: 'accepting' }
  if (s.status === 'paused' && s.resumeAt && Date.parse(s.resumeAt) <= Date.parse(now)) return { status: 'accepting' }
  return s
}

/**
 * «كل الفروع»: paused only when every branch is paused (then the earliest resume wins); otherwise accepting,
 * with `pausedBranchIds` so the UI can still say which ones are off.
 */
export function combinedStatus(branches, now) {
  const statuses = branches.map((b) => ({ id: b.id, ...effectiveStatus(b.bookingsStatus, now) }))
  const paused = statuses.filter((s) => s.status === 'paused')
  if (paused.length && paused.length === statuses.length) {
    const timed = paused.filter((s) => s.resumeAt).sort((a, b) => Date.parse(a.resumeAt) - Date.parse(b.resumeAt))
    const first = timed[0] ?? paused[0]
    return { status: 'paused', until: first.until, resumeAt: timed.length === paused.length ? first.resumeAt : null, pausedBranchIds: paused.map((s) => s.id) }
  }
  return { status: 'accepting', pausedBranchIds: paused.map((s) => s.id) }
}
