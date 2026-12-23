import 'server-only'
import { readCollection, updateCollection } from './store'
import { nowFor } from './clock'
import { outbox } from './schedule-actions'
import { weekSummary } from './finance'
import { access } from '@/lib/domain/roles'
import { isOwnReview, replyHoursLeft, reviewerName } from '@/lib/domain/reviews'
import { replySecondsLeft } from '@/lib/domain/timers'
import { settlementWeek } from '@/lib/domain/settlement'
import { closingModulesOf, deliveryFor, inviteDaysLeft, prefsFor, userStatus } from '@/lib/domain/settings'
import { KINDS, groupByDay, hrefOf, isRead, timeLine, visibleTo } from '@/lib/domain/notifications'
import { nextSeqNo } from '@/lib/domain/ids'
import { daysLeft } from '@/lib/domain/coverage'
import { ActionError } from './http'

const check = (cond, code = 'invalidBody', status = 400) => {
  if (!cond) throw new ActionError(code, code === 'notFound' ? 404 : status)
}

/**
 * Notifications reads + writes (Wave 6 map §6.7, §7.6, Q15–Q17, Q40–Q42). Pages pass `await getSession()`.
 *
 * notificationsPage(s, { tab = 'all' }) → {
 *   tab, now, unread (count for this user), total (visible rows), empty (tab has no rows),
 *   groups: [{ key: 'today'|'yesterday'|'earlier', date (Riyadh day, null for earlier), rows: ClientNotification[] }]
 * }
 * ClientNotification = { id, kind, icon, tone, at, read, href (row click / action target, null for news),
 *   action: null | { key: 'reply'|'track'|'view'|'review'|'resolve'|'notMe'|'resend'|'viewAccount', href|null,
 *     run: null | 'notifications/not-me' | 'settings/resend-invite', disabled (Not me after «اقفل الجلسة») },
 *   source: { key (homeCare|reviews|finance|schedule|services|security|users|nabdi|branch), branch: {ar,en}|null },
 *   time: { kind: 'minutes'|'hours'|'clock'|'date', n?, at? }, group, data: { …per kind, below } }
 * data per kind (built from the referenced item at read time, Q15):
 *   booking-request   { patient{ar,en}, service{ar,en}, startsAt, minutesLeft, status }
 *   visit-late        { practitioner{ar,en}, practitionerSex, patient{ar,en}, lateMin, status, visitId }
 *   review-new        { reviewer{ar,en}|null (masked «فهد س.»), rating, service{ar,en}, hoursLeft, replied }
 *   settlement-sent   { week, to (Sat), amountHalalas (net, Wave 5 D3), bank{ar,en}|null, last4 }
 *   refund-request    { patient{ar,en}, amountHalalas, dueAt, status }
 *   schedule-conflict { doctor{ar,en}, date, branches[{ar,en}], week }
 *   service-decision  { service{ar,en}, priceHalalas, outcome 'approved'|'rejected', kind 'price'|'new' }
 *   sign-in-new-device{ user{ar,en}, device{ar,en}, place{ar,en}, ended (bool), endedAt }
 *   invite-pending    { user{ar,en}, sex, daysLeft, expired, userId }
 *   news              { key: ref }
 *   bank-change       { outcome 'verified'|'rejected', last4, fromWeek }
 */

/**
 * The visibility predicate for a user (Q40): role flows, branches, hidden modules, own reviews for 'own', own visits for
 * a field user's late-visit rows and org-wide money for whole-hospital users only (Wave 6 review M4).
 */
export async function visibilityFor({ role, user, branches }) {
  const ownNeeded = access(role, 'reply-review') === 'own'
  const ownVisits = access(role, 'track-visit') === 'own'
  const [reviews, practitioners, visits] = await Promise.all([
    ownNeeded ? readCollection('reviews') : [],
    ownNeeded || ownVisits ? readCollection('practitioners') : [],
    ownVisits ? readCollection('visits') : [],
  ])
  const byId = new Map(reviews.map((r) => [r.id, r]))
  const isOwn = (n) => {
    const r = byId.get(n.ref)
    return Boolean(r && isOwnReview(r, user, practitioners))
  }
  const me = ownVisits ? practitioners.find((p) => p.userId && p.userId === user?.id) : null
  const isOwnVisit = (n) => {
    const v = visits.find((x) => x.id === n.ref)
    return Boolean(me && v && v.practitionerId === me.id)
  }
  return visibleTo({ role, user, branches, isOwn, isOwnVisit })
}

/** Unread rows for this user (the sidebar / tab badge, Q41). Used by session.js through counts.js. */
export async function unreadFilter({ role, user, branches }) {
  const visible = await visibilityFor({ role, user, branches })
  return (n) => visible(n) && !isRead(n, user?.id)
}

const nameOf = (x) => x?.name ?? null
async function lookups() {
  const names = ['requests', 'bookings', 'payments', 'visits', 'reviews', 'refundRequests', 'serviceLog', 'services', 'patients', 'practitioners', 'users', 'branches', 'securityEvents', 'transfers', 'kits']
  const [rows, vehicles] = await Promise.all([Promise.all(names.map((c) => readCollection(c))), readCollection('vehicles')])
  // v1.2: vehicles are keyed by their code (HC-01).
  return { ...Object.fromEntries(names.map((c, i) => [c, new Map((rows[i] ?? []).map((r) => [r.id ?? r.weekStart, r]))])), vehicles: new Map(vehicles.map((v) => [v.code, v])) }
}

/** The `data` of one row from its item (Q15). Missing item → {} (the row still shows its kind). */
async function dataOf(n, L, now) {
  const patient = (id) => nameOf(L.patients.get(id))
  switch (n.kind) {
    case 'booking-request': {
      const r = L.requests.get(n.ref)
      if (!r) return {}
      return { patient: patient(r.patientId), service: r.service ?? nameOf(L.services.get(r.serviceId)), startsAt: r.startsAt, minutesLeft: Math.ceil(replySecondsLeft(r.createdAt, now) / 60), status: r.status }
    }
    case 'visit-late': {
      const v = L.visits.get(n.ref)
      if (!v) return {}
      const p = L.practitioners.get(v.practitionerId)
      return { practitioner: nameOf(p), practitionerSex: p?.sex ?? null, patient: patient(v.patientId), lateMin: v.field?.lateMin ?? null, status: v.status, visitId: v.id }
    }
    case 'review-new': {
      const r = L.reviews.get(n.ref)
      if (!r) return {}
      const pn = patient(r.patientId)
      return { reviewer: pn ? { ar: reviewerName(pn.ar), en: reviewerName(pn.en) } : null, rating: r.rating, service: nameOf(L.services.get(r.serviceId)) ?? r.serviceLabel ?? null, hoursLeft: replyHoursLeft(r, now), replied: Boolean(r.reply) }
    }
    case 'settlement-sent': {
      const w = await weekSummary(n.ref, now)
      const t = L.transfers.get(n.ref)
      return { week: n.ref, to: settlementWeek(n.ref).end, amountHalalas: w.net, bank: t?.bank?.name ?? null, last4: t?.bank?.last4 ?? null }
    }
    // v1.3 (Figma C 2026:5575): what the patient did with a suggestion. Name + sex only, never a contact.
    case 'offer-accepted': case 'offer-declined': case 'offer-expired':
    case 'visit-offer-accepted': case 'visit-offer-declined': case 'visit-offer-expired': {
      const visit = n.kind.startsWith('visit-')
      const item = visit ? L.visits.get(n.ref) : L.bookings.get(n.ref)
      const d = n.data ?? {}
      const p = L.patients.get(item?.patientId ?? d.patientId)
      const pay = [...L.payments.values()].find((x) => (visit ? x.visitId : x.bookingId) === n.ref)
      const startsAt = item ? (item.startsAt ?? (item.date && item.time ? `${item.date}T${item.time}:00+03:00` : null)) : null
      return {
        patient: nameOf(p), sex: p?.sex === 'f' ? 'f' : 'm', service: nameOf(L.services.get(item?.serviceId)) ?? item?.service ?? null, startsAt,
        index: d.index ?? null, amountHalalas: d.amountHalalas ?? 0, destination: d.destination ?? null, etaKey: d.etaKey ?? null, method: d.method ?? pay?.method ?? null,
      }
    }
    case 'refund-request': {
      const q = L.refundRequests.get(n.ref)
      if (!q) return {}
      return { patient: patient(q.patientId), amountHalalas: q.amountHalalas, dueAt: q.dueAt, status: q.status }
    }
    case 'schedule-conflict': {
      const d = n.data ?? {}
      return { doctor: nameOf(L.users.get(d.staffId)), date: d.date, branches: (d.branchIds ?? []).map((b) => L.branches.get(b)?.short ?? nameOf(L.branches.get(b))), week: d.week }
    }
    case 'service-decision': {
      const l = L.serviceLog.get(n.ref)
      if (!l) return {}
      return { service: l.serviceName, priceHalalas: l.to, outcome: n.data?.outcome ?? l.result, kind: l.kind }
    }
    case 'sign-in-new-device': {
      const e = L.securityEvents.get(n.ref)
      return { user: nameOf(L.users.get(e?.userId ?? n.userId)), device: e?.device ?? null, place: e?.place ?? null, ended: Boolean(e?.endedAt), endedAt: e?.endedAt ?? null }
    }
    case 'invite-pending': {
      const u = L.users.get(n.ref)
      if (!u) return {}
      const st = userStatus(u, now)
      return { user: u.name, sex: u.sex ?? null, daysLeft: inviteDaysLeft(u, now), expired: st === 'expired', accepted: st === 'active', userId: u.id }
    }
    case 'news':
      return { key: n.ref }
    case 'bank-change':
      return { outcome: n.data?.outcome ?? null, last4: n.data?.last4 ?? null, fromWeek: n.data?.fromWeek ?? null }
    // v1.2 vehicles (brief §7.10): never patient contacts, the name only.
    case 'vehicle-kit-missing': {
      const v = L.visits.get(n.ref)
      const d = n.data ?? {}
      const k = L.kits.get(d.kitId)
      return { patient: v ? patient(v.patientId) : null, visitTime: d.visitTime ?? v?.time ?? null, vehicleCode: d.vehicleCode ?? v?.vehicleCode ?? null, kit: k?.short ?? k?.name ?? null, visitId: v?.id ?? n.ref }
    }
    case 'vehicle-out-of-service': {
      const d = n.data ?? {}
      const v = L.vehicles.get(d.vehicleCode ?? n.ref)
      return { vehicleCode: v?.code ?? d.vehicleCode ?? n.ref, type: v?.type ?? null, until: d.until ?? v?.outOfService?.until ?? null, visitDate: d.visitDate ?? null, visitService: d.visitService ?? null }
    }
    case 'vehicle-doc-due': {
      const d = n.data ?? {}
      const v = L.vehicles.get(d.vehicleCode ?? n.ref)
      const date = d.date ?? v?.docs?.[d.doc] ?? null
      return { vehicleCode: v?.code ?? d.vehicleCode ?? n.ref, doc: d.doc ?? null, date, days: date ? daysLeft(date, now.slice(0, 10)) : (d.days ?? null) }
    }
    default:
      return {}
  }
}

const ACTION_RUN = { notMe: 'notifications/not-me', resend: 'settings/resend-invite' }
async function clientRow(n, { L, now, userId, can }) {
  const k = KINDS[n.kind]
  const data = await dataOf(n, L, now)
  const href = hrefOf(n)
  let action = null
  if (k.action) {
    const run = ACTION_RUN[k.action] ?? null
    action = { key: k.action, href: run ? null : href, run, disabled: (k.action === 'notMe' && data.ended) || (k.action === 'resend' && (!can.resend || data.accepted)) }
  }
  const branch = n.branchId ? (L.branches.get(n.branchId)?.short ?? nameOf(L.branches.get(n.branchId))) : null
  return {
    id: n.id, kind: n.kind, icon: k.icon, tone: k.tone, at: n.at, read: isRead(n, userId), href, action,
    source: { key: k.source === 'branch' ? 'branch' : k.source, branch }, time: timeLine(n.at, now), data,
  }
}

export async function notificationsPage(s, { tab = 'all' } = {}) {
  const now = nowFor(s.settings)
  const t = tab === 'unread' ? 'unread' : 'all'
  const [rows, visible, L] = await Promise.all([readCollection('notifications'), visibilityFor(s), lookups()])
  const mine = rows.filter(visible)
  const unread = mine.filter((n) => !isRead(n, s.user?.id))
  const shown = t === 'unread' ? unread : mine
  const can = { resend: access(s.role, 'users-permissions') === 'full' }
  const groups = []
  for (const g of groupByDay(shown, now)) groups.push({ ...g, rows: await Promise.all(g.rows.map((n) => clientRow(n, { L, now, userId: s.user?.id, can }))) })
  return { tab: t, now, unread: unread.length, total: mine.length, empty: shown.length === 0, groups }
}

/** Mark read (Q41): `ids` (visible ones only) or every visible row (`all`). → { marked, unread } */
export async function markRead(s, { ids = null, all = false } = {}) {
  const visible = await visibilityFor(s)
  const uid = s.user?.id
  let marked = 0
  let unread = 0
  await updateCollection('notifications', (rows) =>
    rows.map((n) => {
      const want = visible(n) && (all || (ids ?? []).includes(n.id))
      if (want && !isRead(n, uid)) {
        marked++
        return { ...n, readBy: [...(n.readBy ?? []), uid] }
      }
      if (visible(n) && !isRead(n, uid)) unread++
      return n
    }),
  )
  return { marked, unread }
}

/**
 * Write a notification row (Q16) and deliver it (§7.5, the only place prefs are read): every active user who may see it
 * gets an outbox row on the channels their preferences allow (quiet hours, Q43). Portal is the row itself.
 * `row` = { kind, ref, flow?, branchId?, userId?, data? }. → the stored row.
 */
export async function addNotification(row, { now }) {
  const [rows, users, raw, org, visits, plans] = await Promise.all(['notifications', 'users', 'branches', 'org', 'visits', 'carePlans'].map((c) => readCollection(c)))
  // Same branch view as the session (M3 «closing down» modules), so delivery follows what each user can see (M4).
  const branches = raw.map((b) => ({ ...b, closingModules: closingModulesOf(b, visits, plans) }))
  const n = { id: nextSeqNo(rows, 'NT'), kind: row.kind, ref: row.ref, flow: row.flow ?? KINDS[row.kind]?.flow ?? null, branchId: row.branchId ?? null, userId: row.userId ?? null, at: now, readBy: [], data: row.data ?? {} }
  await updateCollection('notifications', (xs) => [...xs, n])
  const event = KINDS[n.kind]?.event ?? null
  const sends = []
  for (const u of users) {
    if ((u.status ?? 'active') !== 'active') continue
    const mine = branches.filter((b) => u.branchIds === 'all' || (Array.isArray(u.branchIds) && u.branchIds.includes(b.id)))
    const visible = await visibilityFor({ role: u.role, user: u, branches: mine })
    if (!visible(n)) continue
    const channels = deliveryFor(prefsFor(u, org), event, now).filter((c) => c !== 'portal')
    if (channels.length) sends.push({ at: now, kind: 'notification', ref: n.id, notificationKind: n.kind, to: { userId: u.id }, channels })
  }
  await outbox(sends)
  return n
}

/**
 * notifications/not-me { id } (Q17): the user's own new-device row → its securityEvents row is ended (mock session, no
 * real sign-out) and every active org admin gets an outbox «تنبيه أمني». 404 notFound (not visible), 403 notYours (a
 * security row of another user), 409 alreadyEnded. → { event: { id, endedAt }, notified }
 */
export async function notMe(s, { id, now }) {
  check(typeof id === 'string' && id.length < 40, 'invalidBody')
  const rows = await readCollection('notifications')
  const n = rows.find((x) => x.id === id)
  check(n && n.kind === 'sign-in-new-device', 'notFound')
  check(n.userId === s.user?.id, 'notYours', 403)
  const events = await readCollection('securityEvents')
  const e = events.find((x) => x.id === n.ref)
  check(e, 'notFound')
  check(!e.endedAt, 'alreadyEnded', 409)
  await updateCollection('securityEvents', (xs) => xs.map((x) => (x.id === e.id ? { ...x, endedAt: now, endedBy: s.user.id } : x)))
  // The device leaves the user's list (its session ended).
  await updateCollection('users', (us) => us.map((u) => (u.id === s.user.id ? { ...u, devices: (u.devices ?? []).filter((d) => d.id !== e.deviceId) } : u)))
  const users = await readCollection('users')
  const admins = users.filter((u) => u.role === 'admin' && u.branchIds === 'all' && (u.status ?? 'active') === 'active')
  const sent = await outbox(admins.map((u) => ({ at: now, kind: 'security-alert', ref: e.id, to: { userId: u.id }, channels: ['sms', 'email'] })))
  // Mark the row read too (the action was taken).
  await updateCollection('notifications', (xs) => xs.map((x) => (x.id === n.id && !isRead(x, s.user.id) ? { ...x, readBy: [...(x.readBy ?? []), s.user.id] } : x)))
  return { event: { id: e.id, endedAt: now }, notified: sent.length }
}
