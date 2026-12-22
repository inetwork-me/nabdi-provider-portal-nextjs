import 'server-only'
import { readCollection } from './store'
import { nowFor } from './clock'
import { bookingsFor, canReadBookings, requestStats, requestsFor, scopeIds, todayFor } from './bookings'
import { homeCareTabsFor, homeCareToday } from './homecare'
import { financeSummary } from './finance'
import { reviewSummary } from './reviews'
import { branchDays, canReadSchedule, readScheduleSets } from './schedule'
import { access, can, canWrite } from '@/lib/domain/roles'
import { shiftConflicts } from '@/lib/domain/availability'
import { requestOverdue } from '@/lib/domain/finance'
import { weekStart } from '@/lib/domain/settlement'
import { serviceBranchIds } from '@/lib/domain/services'
import {
  ALERT_KINDS, TODAY_ROWS, chartFrom, greetingKey, lastDays, openToday, setupState, shortName, sortAlerts, topPractitioners,
} from '@/lib/domain/dashboard'

/**
 * Dashboard «الرئيسية» read (Wave 7 map §1.3, §2, §6.1; WAVE7_PLUMBING D2–D7). Pass `await getSession()`.
 *
 * NEVER redirects (map §0.2 #1): the module reads that guard with refuseTo('/') are only called after their own
 * non-redirecting check (canReadBookings, access(...) !== 'none', hidden modules); homeCareToday / financeSummary /
 * reviewSummary return null by themselves. A section whose read throws comes back as { error: true } and the page
 * still renders (map §2.7 card error); only a failure of the whole read fails the page (error.jsx).
 *
 * dashboardRedirect(s) → '/home-care/visits' for a field user (Q6: no Dashboard of their own; only when that tab opens
 *   for them, so `/` ↔ Visits can never loop) | null.
 *
 * dashboardFor(s, { forceEmpty }) → {
 *   now, date (Riyadh day), greeting: 'morning'|'evening' (Q27), layout: 'full' (bookings visible) | 'home-care' (coordinator, Q6) |
 *     'minimal' (nothing but alerts),
 *   rights: { newBooking, checkIn, reports, dispatch, reply (accept / decline requests), settlement } (booleans:
 *     buttons the role may press; the card itself shows by section presence),
 *   setup: setupState (Q16: { steps[5] { key, href, required, done }, done, total, complete, next }), empty (Show Empty:
 *     setup not complete, or dev `?state=empty` → forceEmpty), manager: { name{ar,en}, initials, … } | null (Q29),
 *   kpis: { today?: { count, nabdi, online, walkin }, awaiting?: { count, nearestMin }, acceptance?: { pct, avgReplyMin, noData } (pct / avgReplyMin null = «—»; m2),
 *     settlement?: { kind 'paying-today' | 'collecting', net, sentAt, payday }, homeCare?: { visitsToday, done, awaiting,
 *     late } (coordinator's KPI row, Q6) } — a missing key = hidden for the role,
 *   awaiting?: { total, nearestSec, rows: requestsFor rows (3 nearest; the Bookings request-card shape) },
 *   chart?: { days: [{ date, weekday, today, closed, nabdi, online, walkin, total }] (oldest → today), total,
 *     shares { nabdi, online, walkin } (%), todayCount, closedNote: { branch{ar,en}, weekdays: [0–6] } | null },
 *   today?: { count, rows: todayFor rows (6 not-finished, by time; patient, doctor, service, channel, status) },
 *   homeCare?: { minis: { visitsToday, done, awaiting, late }, late: { visitId, practitioner, lateMin, trackingSent } | null,
 *     practitioners: pracCard + today { done, total, limit } (3), canAutoAssign },
 *   alerts: [{ kind (conflict|paused|refund|reviews|service), tone, icon, data, href|null }] (max 5, danger → warning →
 *     success; data per kind below), sees (bool: the role can see at least one alert kind; false → no Alerts card),
 *   reviews?: reviewSummary(s) (+ nearestReplyHours), money?: financeSummary(s)
 * }
 * Alert data: conflict { staff{ar,en}, date, otherBranch{ar,en}, week } · paused { branch{ar,en}, resumeAt|null, until } ·
 *   refund { id, patient{ar,en} («منيرة غ.»), amountHalalas, service{ar,en}|null, dueAt } · reviews { count,
 *   nearestHours } · service { id, service{ar,en}, priceHalalas, kind 'price'|'new', at }.
 */
export function dashboardRedirect(s) {
  if (!s?.role || canReadBookings(s) || can(s.role, 'dispatch')) return null
  return access(s.role, 'track-visit') === 'own' && homeCareTabsFor(s).includes('visits') ? '/home-care/visits' : null
}

async function section(fn) {
  try {
    return await fn()
  } catch (e) {
    if (process.env.NODE_ENV !== 'production') console.error('[dashboard] section failed', e)
    return { error: true }
  }
}
const ok = (x) => x && !x.error

export async function dashboardFor(s, { forceEmpty = false } = {}) {
  const now = nowFor(s.settings)
  const today = now.slice(0, 10)
  const role = s.role
  const hidden = s.hiddenModules ?? []
  const bookingsOn = canReadBookings(s)
  const replyOn = bookingsOn && access(role, 'reply-request') !== 'none'
  const [org, services, schedules, users] = await Promise.all(['org', 'services', 'schedules', 'users'].map((c) => readCollection(c)))
  const setup = setupState({ org, services, schedules, users })

  const [requests, todayData, chart, hc, reviews, money, alerts] = await Promise.all([
    replyOn ? section(async () => ({ rows: await requestsFor(s), stats: await requestStats(s) })) : null,
    bookingsOn ? section(() => todayFor(s)) : null,
    bookingsOn ? section(() => chartFor(s, today)) : null,
    section(() => homeCareToday(s)),
    section(() => reviewSummary(s)),
    section(() => financeSummary(s)),
    section(() => alertsFor(s, { now, today })),
  ])

  const kpis = {}
  const out = {
    now, date: today, greeting: greetingKey(now),
    layout: bookingsOn ? 'full' : ok(hc) ? 'home-care' : 'minimal',
    rights: {
      newBooking: bookingsOn && can(role, 'new-booking'), checkIn: bookingsOn && can(role, 'check-in'), reports: can(role, 'reports') && !hidden.includes('finance'),
      dispatch: can(role, 'dispatch') && !hidden.includes('home-care'), reply: replyOn && can(role, 'reply-request'), settlement: can(role, 'settlement') && !hidden.includes('finance'),
    },
    setup, empty: forceEmpty || !setup.complete, manager: org?.contract?.accountManager ?? null,
    kpis,
  }
  if (requests) {
    if (ok(requests)) {
      const { rows, stats } = requests
      out.awaiting = { total: rows.length, nearestSec: rows[0]?.secondsLeft ?? null, rows: rows.slice(0, 3) }
      // Rounded up like the card's CountdownChip, so KPI and chip agree (Wave 7 review m1; requestStats floors for Bookings).
      kpis.awaiting = { count: rows.length, nearestMin: rows.length ? Math.ceil(rows[0].secondsLeft / 60) : null }
      kpis.acceptance = { pct: stats.acceptancePct, avgReplyMin: stats.avgReplyMin, noData: stats.noData }
    } else out.awaiting = kpis.awaiting = kpis.acceptance = { error: true }
  }
  if (todayData) {
    if (ok(todayData)) {
      const counted = todayData.bookings.filter((b) => b.status !== 'cancelled')
      const by = (c) => counted.filter((b) => b.channel === c).length
      kpis.today = { count: counted.length, nabdi: by('nabdi'), online: by('online'), walkin: by('walkin') }
      out.today = { count: counted.length, rows: openToday(todayData.bookings).slice(0, TODAY_ROWS) }
    } else out.today = kpis.today = { error: true }
  }
  if (chart) out.chart = chart
  if (hc) {
    if (!ok(hc)) out.homeCare = { error: true }
    else {
      const k = hc.kpis
      const minis = { visitsToday: k.visitsToday, done: k.done, awaiting: k.awaiting, late: k.late }
      const lateVisit = k.lateTop ? hc.assigned.find((v) => v.id === k.lateTop.visitId) : null
      out.homeCare = {
        minis,
        late: k.lateTop ? { ...k.lateTop, trackingSent: Boolean(lateVisit?.trackingSentAt) } : null,
        practitioners: topPractitioners(hc.practitioners, hc.assigned),
        canAutoAssign: hc.canAutoAssign && k.awaiting > 0,
        // v1.2 (brief §7.10): «4 من 5 مركبات طالعة» · «3 زيارات ناقصها تغطية» (roles with the Vehicles tab only).
        vehicles: k.vehiclesTotal != null && homeCareTabsFor(s).includes('vehicles') ? { out: k.vehiclesOut ?? 0, total: k.vehiclesTotal, gaps: k.gaps?.total ?? 0 } : null,
      }
      if (!bookingsOn) kpis.homeCare = minis
    }
  }
  if (reviews) out.reviews = reviews
  if (money) {
    out.money = money
    if (ok(money)) {
      kpis.settlement = money.payingToday
        ? { kind: 'paying-today', net: money.payingToday.net, sentAt: money.payingToday.sentAt, payday: today }
        : { kind: 'collecting', net: money.collecting.net, sentAt: null, payday: money.collecting.payday }
    } else kpis.settlement = { error: true }
  }
  out.alerts = ok(alerts) ? alerts.rows : []
  out.alertsError = alerts?.error === true
  out.sees = ok(alerts) ? alerts.sees : true
  return out
}

/** 7-day chart (Q2): computed from bookings in scope; closed = closed in every branch in scope (working days). */
async function chartFor(s, today) {
  const days = lastDays(today)
  const [rows, sets] = await Promise.all([bookingsFor(s, { from: days[0], to: today, includeCancelled: false }), readScheduleSets()])
  const ids = scopeIds(s)
  const per = ids.map((id) => branchDays(sets, { branchId: id, from: days[0], to: today }))
  const closed = new Set(days.filter((d) => per.length && per.every((m) => m[d] && !m[d].open)))
  const c = chartFrom(rows, days, closed)
  const closedDays = c.days.filter((d) => d.closed).map((d) => d.weekday)
  const one = !s.allBranches && s.branch
  return { ...c, closedNote: closedDays.length && one ? { branch: s.branch.short ?? s.branch.name, weekdays: [...new Set(closedDays)] } : null }
}

/**
 * «يحتاج انتباهك» rows (Q12, Q13). A row shows when the role can READ its target:
 *   conflict → schedule-conflict full (schedule visible) · paused → bookings readable; link only with pause-bookings /
 *   facility · refund → refund full (finance visible) · reviews → reply-review any (reviews visible; doctors: own) ·
 *   service → edit-service any (services visible).
 */
async function alertsFor(s, { now, today }) {
  const role = s.role
  const hidden = s.hiddenModules ?? []
  const ids = new Set(scopeIds(s))
  const rows = []
  const gate = {
    conflict: canReadSchedule(s) && can(role, 'schedule-conflict'),
    paused: canReadBookings(s),
    refund: !hidden.includes('finance') && can(role, 'refund'),
    reviews: !hidden.includes('reviews') && access(role, 'reply-review') !== 'none',
    service: !hidden.includes('services') && access(role, 'edit-service') !== 'none',
  }
  const push = (kind, data, href) => rows.push({ kind, ...ALERT_KINDS[kind], data, href })

  if (gate.conflict) {
    const [shifts, users, branches] = await Promise.all(['shifts', 'users', 'branches'].map((c) => readCollection(c)))
    const pairs = shiftConflicts(shifts.filter((x) => x.date >= today))
      .filter(({ a, b }) => ids.has(a.branchId) || ids.has(b.branchId))
      .sort((p, q) => p.a.date.localeCompare(q.a.date) || p.a.from.localeCompare(q.a.from))
    if (pairs.length) {
      const { a, b } = pairs[0]
      const other = ids.has(a.branchId) && !ids.has(b.branchId) ? b : ids.has(b.branchId) && !ids.has(a.branchId) ? a : b
      const u = users.find((x) => x.id === a.staffId)
      const ob = branches.find((x) => x.id === other.branchId)
      const week = weekStart(`${a.date}T12:00:00+03:00`)
      push('conflict', { staff: u?.name ?? null, date: a.date, otherBranch: ob ? (ob.short ?? ob.name) : null, week, count: pairs.length }, `/schedule/staff?week=${week}`)
    }
  }
  if (gate.paused) {
    const link = can(role, 'pause-bookings') || can(role, 'facility')
    for (const b of s.branches) {
      const st = b.bookingsStatus ?? {}
      if (st.status !== 'paused') continue
      push('paused', { branch: b.short ?? b.name, branchId: b.id, resumeAt: st.resumeAt ?? null, until: st.until ?? null }, link ? '/settings/branches' : null)
    }
  }
  if (gate.refund) {
    const [reqs, patients, payments, services] = await Promise.all(['refundRequests', 'patients', 'payments', 'services'].map((c) => readCollection(c)))
    const open = reqs.filter((q) => ids.has(q.branchId) && q.status === 'awaiting' && !requestOverdue(q, now)).sort((a, b) => a.dueAt.localeCompare(b.dueAt))
    if (open.length) {
      const q = open[0]
      const pay = payments.find((p) => p.id === q.paymentId)
      const svc = pay ? services.find((x) => x.id === pay.serviceId) : null
      const pt = patients.find((p) => p.id === q.patientId)
      push('refund', { id: q.id, patient: shortName(pt?.name), amountHalalas: q.amountHalalas, service: svc?.name ?? pay?.label ?? null, dueAt: q.dueAt, count: open.length }, `/finance/payments?request=${q.id}`)
    }
  }
  if (gate.reviews) {
    const sum = await reviewSummary(s)
    if (sum && sum.awaiting > 0) push('reviews', { count: sum.awaiting, nearestHours: sum.nearestReplyHours }, '/reviews?tab=awaiting')
  }
  if (gate.service) {
    const [log, services] = await Promise.all([readCollection('serviceLog'), readCollection('services')])
    const inScope = new Set(services.filter((x) => serviceBranchIds(x).some((b) => ids.has(b))).map((x) => x.id))
    const last = log.filter((r) => r.result === 'approved' && inScope.has(r.serviceId)).sort((a, b) => b.at.localeCompare(a.at) || (b.seq ?? 0) - (a.seq ?? 0))[0]
    if (last) push('service', { id: last.id, service: last.serviceName, priceHalalas: last.to, kind: last.kind, at: last.at }, '/services/log')
  }
  return { rows: sortAlerts(rows), sees: Object.values(gate).some(Boolean) }
}
