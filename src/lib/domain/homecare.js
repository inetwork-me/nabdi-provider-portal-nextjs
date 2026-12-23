import { addDays, parseISO } from '@/lib/dates'
import { DEFAULT_RATES, breakdown } from './commission'
import { weekStart } from './settlement'
import { withVisitHolds } from './offer-holds'

/**
 * Home care (Wave 4, docs/WAVE4_MAP.md §5, §7; lead decisions in docs/WAVE4_PLUMBING.md). Pure: the server
 * (src/lib/server/homecare.js, homecare-actions.js) reads the store once and passes rows in.
 *
 *   visit        NB-HV-####: awaiting-assignment → assigned → on-the-way → in-session → done
 *                (or cancelled / not-home). `field` is the mocked practitioner-app snapshot (D4): lateness is
 *                field.lateMin, never derived from the demo clock.
 *   practitioner pr-*: separate from portal users (userId optional, D1). Eligibility = branch · licence verified ·
 *                not paused · not on leave · offers the service · under the daily limit · no overlapping visit.
 *                Areas are a soft rule (in-area candidates rank first), so a nurse from another area can still cover.
 *   plan         CP-####: sessions with their own date / time / practitioner / per-session price (D6).
 *   money        a visit's amount is HELD until the practitioner checks out after the patient's 6-digit code; then it
 *                is DUE in the settlement week of the confirmation (Sun–Sat). Pay-at-home visits go to the monthly
 *                Nabdi invoice instead (splitForSettlement in commission.js).
 */

// ── Constants ──────────────────────────────────────────────────────────────────────────────────────────────────
export const VISIT_STATUSES = ['awaiting-assignment', 'assigned', 'on-the-way', 'in-session', 'done', 'cancelled', 'not-home', 'awaiting-patient']
/** A practitioner is committed to these (load, overlap). */
export const ACTIVE_VISIT = ['assigned', 'on-the-way', 'in-session']
export const CLOSED_VISIT = ['done', 'cancelled', 'not-home']
/** Display keys (messages homeCare.status.<key>). */
export const VISIT_DISPLAY = ['awaiting', 'patient-reply', 'upcoming', 'on-the-way', 'late', 'in-session', 'done', 'cancelled', 'not-home']
const soft = (variant) => ({ variant, tone: 'soft' })
export const VISIT_BADGE = {
  awaiting: soft('warning'), upcoming: soft('secondary'), 'on-the-way': soft('primary'), late: soft('destructive'),
  'in-session': soft('info'), done: soft('success'), cancelled: soft('secondary'), 'not-home': soft('destructive'),
  'patient-reply': { variant: 'info', tone: 'soft', icon: 'timer-1' }, // v1.3 «بانتظار رد المريض»
}
/** Visits tab status filter (values = display keys; 'all' first). */
export const VISIT_FILTER_STATUSES = ['all', ...VISIT_DISPLAY]
/** Visits tab date filter (D16): default 'today-yesterday'. */
export const VISIT_RANGES = ['today-yesterday', 'today', '7d', '30d', 'all']

export const PROFESSIONS = ['nurse', 'physio', 'phlebotomist']
/** Home-care catalog rows → short keys (messages homeCare.services.<key> / homeCare.servicesOffered.<key>). */
export const SERVICE_KEY = { 'svc-hhc-nursing': 'nursing', 'svc-hhc-wound': 'wound', 'svc-hhc-sample': 'sample', 'svc-hhc-physio': 'physio', 'svc-hhc-iv': 'iv' }
/** Practitioner form checkboxes, in drawn order + the 4th option (D6). */
export const PRAC_SERVICES = ['svc-hhc-nursing', 'svc-hhc-wound', 'svc-hhc-sample', 'svc-hhc-physio', 'svc-hhc-iv']

export const PRAC_STATUSES = ['on-leave', 'paused', 'licence-pending', 'licence-rejected', 'late', 'on-the-way', 'on-visit', 'available']
export const PRAC_BADGE = {
  available: soft('success'), 'on-visit': soft('info'), 'on-the-way': soft('primary'), late: soft('destructive'),
  'on-leave': soft('secondary'), paused: soft('secondary'), 'licence-pending': soft('warning'), 'licence-rejected': soft('destructive'),
}
export const PLAN_STATUSES = ['active', 'paused', 'done']
export const PLAN_BADGE = { active: soft('success'), paused: soft('warning'), done: soft('secondary') }
/** Care plans filter (D11): default 'all'. */
export const PLAN_FILTERS = ['all', ...PLAN_STATUSES]
export const SESSION_STATUSES = ['done', 'in-session', 'scheduled', 'on-hold', 'missed', 'cancelled']
export const SESSION_BADGE = {
  done: soft('success'), 'in-session': soft('info'), scheduled: soft('secondary'), 'on-hold': soft('warning'), missed: soft('destructive'), cancelled: soft('secondary'),
}
/** Num circle tone of a session row (done success-soft · current primary-soft · others muted). */
export const SESSION_TONE = { done: 'success', 'in-session': 'primary', scheduled: 'muted', 'on-hold': 'warning', missed: 'destructive', cancelled: 'muted' }

export const FREQUENCIES = ['daily', 'every-other-day', 'three-week', 'twice-week', 'weekly']
/** Plan types → the catalog service and the profession that delivers it. */
export const PLAN_TYPES = [
  { id: 'post-surgery-physio', serviceId: 'svc-hhc-physio', profession: 'physio' },
  { id: 'back-physio', serviceId: 'svc-hhc-physio', profession: 'physio' },
  { id: 'stroke-rehab', serviceId: 'svc-hhc-physio', profession: 'physio' },
  { id: 'wound-care', serviceId: 'svc-hhc-wound', profession: 'nurse' },
  { id: 'chronic-follow-up', serviceId: 'svc-hhc-nursing', profession: 'nurse' },
  { id: 'iv-therapy', serviceId: 'svc-hhc-nursing', profession: 'nurse' },
]
export const PLAN_TYPE_BY_ID = Object.fromEntries(PLAN_TYPES.map((p) => [p.id, p]))
export const SUBSTITUTE_REASONS = ['late', 'emergency', 'load']
export const FIELD_EVENTS = ['left', 'late', 'arrived', 'confirm', 'done', 'not-home']
/** Eligibility refusal reasons, in check order (messages homeCare.reason.<key>, ICU on sex). */
export const INELIGIBLE = ['branch', 'licence', 'paused', 'leave', 'service', 'limit', 'busy']

export const DAILY_LIMITS = Array.from({ length: 10 }, (_, i) => i + 1)
export const SESSIONS_RANGE = { min: 1, max: 60 }
export const VISITS_PER_PAGE = 10
/** Travel time between two visits (free-from = previous end + this). */
export const TRAVEL_MIN = 30
/** City speed for computed ETAs (km/h). */
export const SPEED_KMH = 30
/** D5: suggest a substitute (note only) when the proposed practitioner runs this late on an active visit. */
export const LATE_SUBSTITUTE_MIN = 10
/** SCFHS registration number, e.g. 12-RN-45821. */
export const SCFHS_RE = /^\d{2}-[A-Z]{2}-\d{5}$/
/** Saudi mobile, stored as +966 5X XXX XXXX. */
export const MOBILE_RE = /^\+966 5\d \d{3} \d{4}$/

// ── Small helpers ──────────────────────────────────────────────────────────────────────────────────────────────
export const toMin = (hhmm) => Number(String(hhmm).slice(0, 2)) * 60 + Number(String(hhmm).slice(3, 5))
export const fromMin = (n) => `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`
export const at = (date, hhmm) => `${date}T${hhmm}:00+03:00`
/** The Riyadh HH:MM of an ISO +03:00 stamp. */
export const hhmmOf = (iso) => (iso ? String(iso).slice(11, 16) : null)
const minutesBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 60000)

/** Straight-line km on the district grid, 1 decimal. a/b: { x, y } km. */
export function kmBetween(a, b) {
  if (!a || !b) return null
  return Math.round(Math.hypot(a.x - b.x, a.y - b.y) * 10) / 10
}
/** Minutes to drive `km` at SPEED_KMH (at least 1). */
export const etaMinutes = (km) => (km == null ? null : Math.max(1, Math.ceil((km / SPEED_KMH) * 60)))

/** Initials: first letter of the first word + first letter of the last word («منى القحطاني» → «مق», "Mona Al-Qahtani" → "MQ"). */
export function initialsOf(name) {
  const w = String(name ?? '').trim().split(/\s+/).filter(Boolean)
  if (!w.length) return ''
  const last = w[w.length - 1].replace(/^ال/, '').replace(/^Al-/i, '')
  return (w[0][0] + (w.length > 1 ? last[0] : '')).toUpperCase()
}
/** "+966 50 238 6614" → "+966 5• ••• 6614". */
export function maskMobile(mobile) {
  const d = String(mobile ?? '').replace(/\D/g, '')
  if (d.length < 8) return ''
  const local = d.startsWith('966') ? d.slice(3) : d.replace(/^0/, '')
  return `+966 ${local[0]}• ••• ${local.slice(-4)}`
}
/** Normalise a mobile to "+966 5X XXX XXXX" (accepts 05…, 5…, 9665…, +9665…); null when invalid. */
export function normalizeMobile(v) {
  const d = String(v ?? '').replace(/\D/g, '')
  const local = d.startsWith('966') ? d.slice(3) : d.startsWith('0') ? d.slice(1) : d
  if (!/^5\d{8}$/.test(local)) return null
  return `+966 ${local.slice(0, 2)} ${local.slice(2, 5)} ${local.slice(5)}`
}

// ── Visits ────────────────────────────────────────────────────────────────────────────────────────────────────
/** Late minutes shown for a visit: only while assigned / on the way (D4: from the field snapshot). */
export function lateMinOf(v) {
  if (!v || !['assigned', 'on-the-way'].includes(v.status)) return 0
  return Math.max(0, Number(v.field?.lateMin) || 0)
}
export const isLate = (v) => lateMinOf(v) > 0

/** Display key of a visit: awaiting · upcoming · on-the-way · late · in-session · done · cancelled · not-home. */
export function visitDisplayStatus(v) {
  if (!v) return null
  if (v.status === 'awaiting-assignment') return 'awaiting'
  if (v.status === 'awaiting-patient') return 'patient-reply' // v1.3
  if (isLate(v)) return 'late'
  if (v.status === 'assigned') return 'upcoming'
  return v.status
}

/** End minute of a visit (time + duration). */
export const visitEndMin = (v) => toMin(v.time) + (v.durationMin ?? 60)
/** Two visits' time windows overlap (same date; no travel buffer — free-from adds TRAVEL_MIN). */
export const visitsOverlap = (a, b) => a.date === b.date && toMin(a.time) < visitEndMin(b) && toMin(b.time) < visitEndMin(a)

/** Practitioner on leave on `date` (app-only practitioners keep their leave on the row). */
export const onLeave = (prac, date) => Boolean(prac?.leave && prac.leave.from <= date && date <= prac.leave.to)

/** Today's committed visits of a practitioner (any status except awaiting / cancelled). */
export const pracVisitsOn = (visits, pracId, date) =>
  visits.filter((v) => v.practitionerId === pracId && v.date === date && v.status !== 'cancelled' && v.status !== 'awaiting-assignment')

/** { count, limit, ratio } of `date` (Load bar «2 من 5 زيارات»; amber ≥ 0.75 in LoadBar). */
export function pracLoad(prac, visits, date) {
  const count = pracVisitsOn(visits, prac.id, date).length
  const limit = prac.dailyLimit || 1
  return { count, limit, ratio: Math.round((count / limit) * 1000) / 1000 }
}

/**
 * Live status of a practitioner on `date` (badge), first match wins:
 * on-leave (+ until) · paused · licence-pending · licence-rejected · late (+ lateMin, visitId) · on-the-way · on-visit · available.
 */
export function pracLiveStatus(prac, visits, date) {
  if (onLeave(prac, date)) return { key: 'on-leave', until: prac.leave.to }
  if (prac.paused) return { key: 'paused' }
  if (prac.licence?.status === 'pending') return { key: 'licence-pending', dueBy: prac.licence.dueBy ?? null }
  if (prac.licence?.status === 'rejected') return { key: 'licence-rejected' }
  const mine = pracVisitsOn(visits, prac.id, date)
  const late = mine.filter(isLate).sort((a, b) => lateMinOf(b) - lateMinOf(a))[0]
  if (late) return { key: 'late', lateMin: lateMinOf(late), visitId: late.id }
  const way = mine.find((v) => v.status === 'on-the-way')
  if (way) return { key: 'on-the-way', visitId: way.id, etaMin: way.field?.etaMin ?? null }
  const inSession = mine.find((v) => v.status === 'in-session')
  if (inSession) return { key: 'on-visit', visitId: inSession.id }
  return { key: 'available' }
}

/** Can take new visits at all (shift-wise): verified, not paused, not on leave. */
export const canReceive = (prac, date) => prac.licence?.status === 'verified' && !prac.paused && !onLeave(prac, date)
/** On shift today (Dispatch «{n} ممارسين شغالين»): in the branch scope and able to receive. */
export const onShift = (prac, date, branchIds) => (!branchIds || branchIds.includes(prac.branchId)) && canReceive(prac, date)

/** «فاضية من» for `visit`: end of the practitioner's previous visit that day + TRAVEL_MIN, else the shift start. HH:MM. */
export function freeFrom(prac, visits, visit) {
  const before = pracVisitsOn(visits, prac.id, visit.date).filter((v) => v.id !== visit.id && visitEndMin(v) <= toMin(visit.time))
  if (!before.length) return prac.shiftStart ?? '07:00'
  return fromMin(Math.max(...before.map((v) => visitEndMin(v))) + TRAVEL_MIN)
}

/** A visit the practitioner is on right now (live, S7): on the way, in session, or assigned and running late. */
export const isLiveVisit = (v) => v.status === 'on-the-way' || v.status === 'in-session' || (v.status === 'assigned' && lateMinOf(v) > 0)
/**
 * Expected end (minute of the day) of a live visit at `nowMin`: in session → arrival + duration (never before now);
 * on the way → max(now, ETA) + duration; assigned and late → max(now, time + lateMin) + duration.
 */
export function liveEndMin(v, nowMin) {
  const dur = v.durationMin ?? 60
  if (v.status === 'in-session') return Math.max(nowMin, (v.field?.arrivedAt ? toMin(hhmmOf(v.field.arrivedAt)) : toMin(v.time)) + dur)
  if (v.status === 'on-the-way') {
    const eta = v.field?.etaAt ? toMin(hhmmOf(v.field.etaAt)) : nowMin + (v.field?.etaMin ?? 0)
    return Math.max(nowMin, eta) + dur
  }
  return Math.max(nowMin, toMin(v.time) + lateMinOf(v)) + dur
}
/**
 * Live busy check (S7): on `now`'s date, a practitioner whose live visit (isLiveVisit) ends after the moment this visit
 * needs them (max(now, visit time)) is busy now, whatever the drawn slots say. → { visitId, freeAt (HH:MM) } | null.
 * Other dates (or no `now`) → null.
 */
export function liveBusy(prac, visits, visit, now) {
  if (!now || visit.date !== String(now).slice(0, 10)) return null
  const nowMin = toMin(hhmmOf(now))
  const needed = Math.max(nowMin, toMin(visit.time))
  const live = visits
    .filter((v) => v.id !== visit.id && v.practitionerId === prac.id && v.date === visit.date && isLiveVisit(v))
    .map((v) => ({ visitId: v.id, end: liveEndMin(v, nowMin) }))
    .filter((x) => x.end > needed)
    .sort((a, b) => b.end - a.end)[0]
  return live ? { visitId: live.visitId, freeAt: fromMin(live.end) } : null
}

/**
 * One practitioner against one visit → { practitionerId, ok, reason (INELIGIBLE key | null), km, inArea, load, freeFrom,
 * busyWith? { visitId, freeAt } }. ctx: { visits, districts (array or map by id), now? }. With `now` (server reads and
 * actions) a practitioner on a live visit that runs past the needed time is `busy` (S7, liveBusy).
 */
export function eligibility(prac, visit, ctx) {
  const visits = withVisitHolds(ctx.visits ?? []).filter((v) => v.holdOf !== visit.id) // v1.3: open offer holds are busy
  const districtOf = (id) => (Array.isArray(ctx.districts) ? ctx.districts.find((d) => d.id === id) : ctx.districts?.[id])
  const others = visits.filter((v) => v.id !== visit.id)
  // Holds block the time (busy) but don't count as visits against the daily limit (review S8).
  const load = pracLoad(prac, others.filter((v) => !v.hold), visit.date)
  const km = kmBetween(prac.location?.grid, districtOf(visit.districtId)?.grid)
  const base = { practitionerId: prac.id, km, inArea: (prac.areas ?? []).includes(visit.districtId), load, freeFrom: freeFrom(prac, others, visit) }
  let reason = null
  if (prac.branchId !== visit.branchId) reason = 'branch'
  else if (prac.licence?.status !== 'verified') reason = 'licence'
  else if (prac.paused) reason = 'paused'
  else if (onLeave(prac, visit.date)) reason = 'leave'
  else if (!(prac.serviceIds ?? []).includes(visit.serviceId)) reason = 'service'
  else if (load.count >= (prac.dailyLimit || 1)) reason = 'limit'
  else if (pracVisitsOn(others, prac.id, visit.date).some((v) => v.status !== 'done' && v.status !== 'not-home' && visitsOverlap(v, visit))) reason = 'busy'
  const busyWith = ctx.now ? liveBusy(prac, others, visit, ctx.now) : null
  if (!reason && busyWith) reason = 'busy'
  return { ...base, ok: !reason, reason, ...(busyWith ? { busyWith } : {}) }
}

/** Rank: eligible first → in-area first → nearest → lighter load → id (deterministic). */
export function rankCandidates(rows) {
  return [...rows].sort(
    (a, b) =>
      Number(b.ok) - Number(a.ok) ||
      Number(b.inArea) - Number(a.inArea) ||
      (a.km ?? 1e9) - (b.km ?? 1e9) ||
      a.load.ratio - b.load.ratio ||
      a.practitionerId.localeCompare(b.practitionerId),
  )
}

/**
 * Every practitioner for `visit`, ranked (Assign / Substitute lists). excludeId: the current practitioner (Substitute).
 * A seeded `suggest` row (drawn km / free-from) wins for that practitioner, so the dialog and the suggestion agree.
 */
export function candidatesFor(visit, { practitioners, visits, districts, excludeId = null, now = null }) {
  return rankCandidates(
    practitioners.filter((p) => p.id !== excludeId).map((p) => {
      const e = eligibility(p, visit, { visits, districts, now })
      const seeded = visit.suggest?.find((x) => x.practitionerId === p.id)
      return seeded ? { ...e, km: seeded.km ?? e.km, freeFrom: seeded.freeFrom ?? e.freeFrom } : e
    }),
  )
}

/**
 * The suggestion of an awaiting visit: the best eligible candidate. When the visit carries a seeded `suggest` for that
 * same practitioner, its drawn km / free-from win (Figma values). → { practitionerId, km, freeFrom, inArea, load } | null
 */
export function suggestFor(visit, ctx) {
  const best = candidatesFor(visit, ctx).find((c) => c.ok)
  if (!best) return null
  const seeded = visit.suggest?.find((x) => x.practitionerId === best.practitionerId)
  return { ...best, km: seeded?.km ?? best.km, freeFrom: seeded?.freeFrom ?? best.freeFrom, seeded: Boolean(seeded) }
}

/**
 * Auto-assign preview (map §7.2): greedy over the awaiting visits by time; each pick updates the loads before the next.
 * → { assigned[{ id, practitionerId, km }], unplaced[{ id, reason }], lateNotes[{ practitionerId, lateMin, visitId }] }
 */
/** v1.2: `skip(visit, prac)` → true leaves a practitioner out for that visit (their vehicle misses the service's kit). */
export function autoAssignPlan(awaiting, { practitioners, visits, districts, now = null, skip = null }) {
  const work = visits.map((v) => ({ ...v }))
  const assigned = []
  const unplaced = []
  for (const visit of [...awaiting].sort((a, b) => toMin(a.time) - toMin(b.time) || a.id.localeCompare(b.id))) {
    const ranked = candidatesFor(visit, { practitioners, visits: work, districts, now })
    const left = (c) => skip && skip(visit, practitioners.find((p) => p.id === c.practitionerId))
    const best = ranked.find((c) => c.ok && !left(c))
    if (!best) {
      unplaced.push({ id: visit.id, reason: ranked.some((c) => c.ok) ? 'kit' : ranked[0]?.reason ?? 'none' })
      continue
    }
    const seeded = visit.suggest?.find((x) => x.practitionerId === best.practitionerId)
    assigned.push({ id: visit.id, practitionerId: best.practitionerId, km: seeded?.km ?? best.km })
    const row = work.find((v) => v.id === visit.id)
    if (row) Object.assign(row, { status: 'assigned', practitionerId: best.practitionerId })
  }
  return { assigned, unplaced, lateNotes: lateNotesFor(assigned.map((a) => a.practitionerId), visits) }
}

/** D5: practitioners (of `ids`) running ≥ LATE_SUBSTITUTE_MIN late on an active visit → [{ practitionerId, lateMin, visitId }]. */
export function lateNotesFor(ids, visits) {
  const out = []
  for (const id of [...new Set(ids)]) {
    const late = visits.filter((v) => v.practitionerId === id && lateMinOf(v) >= LATE_SUBSTITUTE_MIN).sort((a, b) => lateMinOf(b) - lateMinOf(a))[0]
    if (late) out.push({ practitionerId: id, lateMin: lateMinOf(late), visitId: late.id })
  }
  return out
}

/**
 * The 7 timeline steps of a visit (map §7.6) → [{ key, state: 'done'|'current'|'upcoming'|'destructive', at, … }].
 * keys: booked · assigned · left · on-the-way · arrived · confirmed · done, then 'cancelled' / 'not-home' as a
 * destructive last step. `booked.source` 'nabdi' | 'portal' | 'plan'; `assigned.auto`, `assigned.practitionerId`;
 * `on-the-way.etaAt`; `arrived.checkInBy`. Copy: homeCare.timeline.<key>.
 */
export function timelineSteps(v) {
  const act = (type) => [...(v.activity ?? [])].reverse().find((a) => a.type === type)
  const assignedAct = act('assigned')
  const f = v.field ?? {}
  const reached = {
    booked: true,
    assigned: Boolean(v.practitionerId && v.status !== 'awaiting-assignment'),
    left: Boolean(f.leftAt),
    'on-the-way': Boolean(f.arrivedAt) || ['in-session', 'done'].includes(v.status),
    arrived: Boolean(f.arrivedAt),
    confirmed: Boolean(v.confirmedAt),
    done: v.status === 'done',
  }
  const order = ['booked', 'assigned', 'left', 'on-the-way', 'arrived', 'confirmed', 'done']
  // The current step: the first one not reached (on-the-way is current while the practitioner drives).
  let current = order.find((k) => !reached[k]) ?? null
  if (v.status === 'on-the-way') current = 'on-the-way'
  const closed = v.status === 'cancelled' || v.status === 'not-home'
  const steps = order.map((key) => {
    const state = reached[key] && key !== current ? 'done' : key === current && !closed ? 'current' : 'upcoming'
    const s = { key, state }
    if (key === 'booked') Object.assign(s, { at: v.createdAt, source: v.source ?? 'nabdi' })
    if (key === 'assigned') Object.assign(s, { at: assignedAct?.at ?? null, auto: Boolean(assignedAct?.auto), practitionerId: v.practitionerId })
    if (key === 'left') Object.assign(s, { at: f.leftAt ?? null })
    if (key === 'on-the-way') Object.assign(s, { at: f.leftAt ?? null, etaAt: f.etaAt ?? null, etaMin: f.etaMin ?? null, lateMin: lateMinOf(v) })
    if (key === 'arrived') Object.assign(s, { at: f.arrivedAt ?? null, checkInBy: f.checkInBy ?? 'location' })
    if (key === 'confirmed') Object.assign(s, { at: v.confirmedAt ?? null })
    if (key === 'done') Object.assign(s, { at: v.doneAt ?? null })
    return s
  })
  if (closed) {
    // Steps after the last reached one are dropped; the terminal step closes the list.
    const lastReached = order.reduce((i, k, idx) => (reached[k] ? idx : i), 0)
    const kept = steps.slice(0, lastReached + 1).map((s) => ({ ...s, state: 'done' }))
    kept.push({ key: v.status, state: 'destructive', at: v.status === 'cancelled' ? v.cancelledAt : (f.notHomeAt ?? null), by: v.cancelledBy ?? null, timeLoggedMin: f.timeLoggedMin ?? null })
    return kept
  }
  return steps
}

// ── Money ─────────────────────────────────────────────────────────────────────────────────────────────────────
/** The visit's breakdown (commission.js): its channel, online or pay-at-home ('clinic'). */
export const visitBreakdown = (v, rates = DEFAULT_RATES) => breakdown(v.priceHalalas, { channel: v.channel ?? 'nabdi', payment: v.payment === 'clinic' ? 'clinic' : 'online', rates })
/** Where the amount goes: online → weekly settlement; pay at home → the monthly Nabdi invoice (commission only). */
export const moneyVia = (v) => (v.payment === 'clinic' ? 'monthly-invoice' : 'settlement')
/** Money while the visit is open: held. */
export const moneyHeld = (v, rates = DEFAULT_RATES) => ({ status: 'held', breakdown: visitBreakdown(v, rates), weekStart: null, via: moneyVia(v) })
/** Money at check-out (done after the code): due in the settlement week of the confirmation (brief §6b). */
export const moneyDue = (v, confirmedAt, rates = DEFAULT_RATES) => ({ status: 'due', breakdown: visitBreakdown(v, rates), weekStart: weekStart(confirmedAt), via: moneyVia(v) })
/** Cancelled / not home: refunded when prepaid online, nothing otherwise. */
export const moneyClosed = (v, rates = DEFAULT_RATES) => ({ status: v.paid && v.payment !== 'clinic' ? 'refunded' : 'none', breakdown: visitBreakdown(v, rates), weekStart: null, via: moneyVia(v) })
/**
 * The `payments` row of a done visit (S6 / lead Q2: one money shape for Wave 5 Finance). Same collection and fields as
 * Wave 2 (id NB-P-####, branchId, caseId null, patientId, amountHalalas, channel, payment online|clinic, method, code null,
 * status, receivedBy, paidAt, invoiceId, breakdown{ gross, net, vat, commission, paymentFee, billedMonthly, earn }) plus
 * the home-care refs: source 'home-care', visitId, planId, sessionNo, weekStart (settlement week of the code
 * confirmation, Sun–Sat), via (settlement | monthly-invoice) and prepaidByPlan (the plan's prepayment, split per session).
 * status: 'paid' when prepaid online or collected at home (cash, receivedBy = the practitioner); 'pending' for an unpaid
 * online amount (an extra session billed by payment-request) — Wave 5 settles 'paid' rows only.
 */
export function visitPayment(v, { id, now, plan = null, rates = DEFAULT_RATES }) {
  const clinic = v.payment === 'clinic'
  const paid = clinic || Boolean(v.paid)
  return {
    id, branchId: v.branchId, caseId: null, patientId: v.patientId, amountHalalas: v.priceHalalas, channel: v.channel ?? 'nabdi',
    payment: clinic ? 'clinic' : 'online', method: clinic ? 'cash' : paid ? 'mada' : null, code: null, status: paid ? 'paid' : 'pending',
    receivedBy: clinic ? v.practitionerId : null, paidAt: paid ? (clinic ? (v.doneAt ?? now) : now) : null, // review S2: never back-dated
    invoiceId: null, breakdown: visitBreakdown(v, rates), createdAt: now,
    source: 'home-care', visitId: v.id, planId: v.planId ?? null, sessionNo: v.sessionNo ?? null,
    weekStart: weekStart(v.confirmedAt ?? now), via: moneyVia(v), prepaidByPlan: Boolean(v.planId && v.paid && plan?.payment?.paid),
  }
}
/** Full automatic refund of a prepaid visit (reason 'provider-caused' | 'patient-not-home' | 'patient-cancelled'), else null. */
export const refundFor = (v, reason, now) => (v.paid && v.payment !== 'clinic' ? { auto: true, reason, amountHalalas: v.priceHalalas, status: 'done', at: now } : null)

// ── Plans ─────────────────────────────────────────────────────────────────────────────────────────────────────
const LIVE_SESSIONS = (p) => (p.sessions ?? []).filter((s) => s.status !== 'cancelled')
/** «الجلسة {n} من {N}»: n = done + in-session (drawn 5 / 12 = 42% with 4 done + 1 in session). */
export function planProgress(plan) {
  const live = LIVE_SESSIONS(plan)
  const done = live.filter((s) => s.status === 'done').length
  const inSession = live.filter((s) => s.status === 'in-session').length
  const total = live.length
  const n = done + inSession
  const ratio = total ? n / total : 0
  return { n, total, done, inSession, ratio, pct: Math.round(ratio * 100) }
}
/** Attendance = done ÷ (done + missed) → { pct, missed } (100 with nothing missed). */
export function planAttendance(plan) {
  const s = plan.sessions ?? []
  const done = s.filter((x) => x.status === 'done').length
  const missed = s.filter((x) => x.status === 'missed').length
  return { pct: done + missed ? Math.round((done / (done + missed)) * 100) : 100, missed }
}
/** Plan total = Σ live sessions' per-session price (12 × 180.00 = 2,160.00); sessionsTotal × price when no sessions. */
export function planTotal(plan) {
  const live = LIVE_SESSIONS(plan)
  if (!live.length) return (plan.sessionsTotal ?? 0) * (plan.priceHalalas ?? 0)
  return live.reduce((s, x) => s + (x.priceHalalas ?? plan.priceHalalas), 0)
}
/** The next scheduled session (by date + time) or null. */
export const nextSession = (plan) =>
  [...(plan.sessions ?? [])].filter((s) => s.status === 'scheduled').sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))[0] ?? null
/** Sessions an edit can't touch (map §7.8): done, in session, missed. */
export const lockedSessions = (plan) => (plan.sessions ?? []).filter((s) => ['done', 'in-session', 'missed'].includes(s.status))

const weekdayOf = (iso) => parseISO(iso).getUTCDay()
/**
 * `n` session dates from `start` (inclusive) for a frequency: daily (+1), every-other-day (+2), three-week (start
 * weekday, +2, +4), twice-week (start weekday and +3), weekly (+7).
 */
export function sessionDates(start, frequency, n) {
  if (!n) return []
  if (frequency === 'daily' || frequency === 'every-other-day' || frequency === 'weekly') {
    const step = frequency === 'daily' ? 1 : frequency === 'every-other-day' ? 2 : 7
    return Array.from({ length: n }, (_, i) => addDays(start, i * step))
  }
  const w0 = weekdayOf(start)
  const days = frequency === 'three-week' ? [0, 2, 4] : [0, 3]
  const set = new Set(days.map((d) => (w0 + d) % 7))
  const out = []
  let d = start
  while (out.length < n) {
    if (set.has(weekdayOf(d))) out.push(d)
    d = addDays(d, 1)
  }
  return out
}

/**
 * Rebuild a plan's sessions after New / Edit (map §7.8). Kept as they are: locked sessions (done, in session, missed),
 * cancelled ones (history) and a scheduled session that already became a visit (date ≤ today). The other upcoming
 * sessions (scheduled / on-hold) are re-made up to `sessionsTotal` live sessions:
 *   - same frequency and start date → their dates are kept (the extra ones continue the rhythm after the last date;
 *     fewer → dropped from the end); practitioner, time and price follow the edit;
 *   - otherwise → new dates from the start date (or the day after the last kept session, and never before today).
 * New sessions: { no, date, time, practitionerId, status: 'scheduled', confirmedAt: null, caption: null, visitId: null,
 * priceHalalas }. Sessions are renumbered 1…n by date.
 */
export function rebuildSessions(plan, { sessionsTotal, frequency, practitionerId, startDate, time, priceHalalas, today }) {
  const all = plan.sessions ?? []
  const isKept = (s) => ['done', 'in-session', 'missed', 'cancelled'].includes(s.status) || (s.status === 'scheduled' && s.visitId && today && s.date <= today)
  const kept = all.filter(isKept)
  const upcoming = all.filter((s) => !isKept(s)).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
  const liveKept = kept.filter((s) => s.status !== 'cancelled').length
  const need = Math.max(0, sessionsTotal - liveKept)
  const lastKept = kept.reduce((m, s) => (s.date > m ? s.date : m), '')
  let dates
  if (plan.frequency === frequency && plan.startDate === startDate && upcoming.length) {
    dates = upcoming.slice(0, need).map((s) => s.date)
    if (dates.length < need) {
      // Continue the plan's own rhythm (anchored on its start weekday), after the last upcoming date.
      const last = dates[dates.length - 1]
      const more = need - dates.length
      dates = [...dates, ...sessionDates(startDate, frequency, upcoming.length + liveKept + more + 400).filter((d) => d > last).slice(0, more)]
    }
  } else {
    let from = startDate
    if (lastKept && lastKept >= from) from = addDays(lastKept, 1)
    if (today && from < today) from = today
    dates = sessionDates(from, frequency, need)
  }
  const status = (i) => (upcoming[i]?.status === 'on-hold' ? 'on-hold' : 'scheduled')
  const fresh = dates.map((date, i) => ({ no: 0, date, time, practitionerId, status: status(i), confirmedAt: null, caption: null, visitId: null, priceHalalas }))
  return [...kept, ...fresh]
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time) || a.no - b.no)
    .map((s, i) => ({ ...s, no: i + 1 }))
}

// ── Lists ─────────────────────────────────────────────────────────────────────────────────────────────────────
/** Page math: { page (clamped 1…pages), pages (≥ 1), perPage, total, offset, from (1-based, 0 when empty), to }. */
export function pageOf(total, page = 1, perPage = VISITS_PER_PAGE) {
  const pages = Math.max(1, Math.ceil(total / perPage))
  const p = Math.min(Math.max(1, Number(page) || 1), pages)
  const offset = (p - 1) * perPage
  return { page: p, pages, perPage, total, offset, from: total ? offset + 1 : 0, to: Math.min(total, offset + perPage) }
}
/** Date window of a Visits range (D16) → { from, to } (inclusive ISO dates) | null for 'all'. */
export function rangeDates(range, today) {
  switch (range) {
    case 'today': return { from: today, to: today }
    case '7d': return { from: addDays(today, -6), to: today }
    case '30d': return { from: addDays(today, -29), to: today }
    case 'all': return null
    default: return { from: addDays(today, -1), to: today } // 'today-yesterday'
  }
}
/** Newest first: date + time descending, then id descending (D8). */
export const newestFirst = (a, b) => (b.date + b.time).localeCompare(a.date + a.time) || b.id.localeCompare(a.id)

/** Next NB-HV / CP number (highest existing + 1). */
export function nextVisitNo(rows = []) {
  const max = rows.reduce((m, r) => Math.max(m, Number(/^NB-HV-(\d+)$/.exec(String(r?.id ?? r))?.[1] ?? 0)), 0)
  return `NB-HV-${String(max + 1).padStart(4, '0')}`
}
export function nextPlanNo(rows = []) {
  const max = rows.reduce((m, r) => Math.max(m, Number(/^CP-(\d+)$/.exec(String(r?.id ?? r))?.[1] ?? 0)), 0)
  return `CP-${String(max + 1).padStart(4, '0')}`
}
export function nextPracId(rows = [], nameEn) {
  const base = `pr-${String(nameEn ?? '').trim().split(/\s+/)[0]?.toLowerCase().replace(/[^a-z]/g, '') || 'new'}`
  const ids = new Set(rows.map((r) => r.id))
  if (!ids.has(base)) return base
  let i = 2
  while (ids.has(`${base}-${i}`)) i++
  return `${base}-${i}`
}

/** Minutes between two ISO stamps (practitioner time logged on not-home). */
export const minutesFrom = minutesBetween
