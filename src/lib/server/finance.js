import 'server-only'
import { readCollection } from './store'
import { nowFor } from './clock'
import { refuseTo, refuseToDashboard, scopeIds } from './bookings'
import { access, can } from '@/lib/domain/roles'
import { addDays } from '@/lib/dates'
import { RATES } from '@/lib/domain/commission'
import { settlementWeek, weekStart, riyadhDate } from '@/lib/domain/settlement'
import {
  ALL_WEEKS_PER_PAGE, INVOICES_PER_PAGE, LIST_RANGES, PAYMENTS_PER_PAGE, RANGE_DAYS, SETTLEMENT_LINES_PER_PAGE, STATEMENT_TYPES,
  WEEKS_SHOWN, etaKeyOf, heldTotal, inDates, invoiceStatus, isPaid, lineState, nabdiInvoiceSchedule, previousHijriMonth,
  refundWeek, refundable, requestDisplay, requestOverdue, revenueFor, settlementLines, statementRange, transferSteps,
  weekLines, weekStatus, weekTotals, weeksBack,
} from '@/lib/domain/finance'

/**
 * Server reads of Finance & settlements (Wave 5, docs/WAVE5_MAP.md; contracts in docs/WAVE5_PLUMBING.md §3).
 * Server pages pass the getSession() result. Every exported page read calls requireFinanceTab(s, tab) first: module
 * hidden → Dashboard; tab refused for the role → the role's first tab (receptionist → Invoices).
 * financeSummary(s) (Dashboard, Wave 7) never redirects: null when the role has no settlement flow.
 *
 * Scope (lead): settlements are ORG-WIDE (one transfer a week): week totals / KPIs count every branch; the lines of a
 * settlement are listed for the user's branches in scope (branch filter). Invoices, payments, refunds and requests are
 * filtered by the session scope (scopeIds). Money is halalas; every number is computed (D2–D7), never stored.
 * Privacy (brief §7.10): patients carry id, name, initials, file no and channel AVAILABILITY (true/false) only —
 * never a phone, e-mail or address.
 */
export const FINANCE_TABS = ['settlements', 'invoices', 'payments', 'statements']
export const FINANCE_TAB_HREF = { settlements: '/finance', invoices: '/finance/invoices', payments: '/finance/payments', statements: '/finance/statements' }
const TAB_FLOW = { settlements: 'settlement', invoices: 'invoices', payments: 'refund', statements: 'reports' }

export const canReadFinance = (s) => Boolean(s && s.role && !(s.hiddenModules ?? []).includes('finance'))
export function financeTabsFor(s) {
  if (!canReadFinance(s)) return []
  return FINANCE_TABS.filter((t) => can(s.role, TAB_FLOW[t]))
}
export async function requireFinance(s) {
  if (!canReadFinance(s) || !financeTabsFor(s).length) await refuseToDashboard()
}
/** Guard of a tab read (settlement detail = 'settlements', invoice detail = 'invoices'). */
export async function requireFinanceTab(s, tab) {
  await requireFinance(s)
  const tabs = financeTabsFor(s)
  if (!tabs.includes(tab)) await (tabs.length ? refuseTo(FINANCE_TAB_HREF[tabs[0]]) : refuseToDashboard())
}
/** What the session may do on the Finance pages (buttons hidden / disabled with a tooltip by the builders). */
export const financeRights = (s) => ({
  settlement: can(s.role, 'settlement'), invoices: can(s.role, 'invoices'), refund: can(s.role, 'refund'), reports: can(s.role, 'reports'),
  // Report an issue / transfer steps (dev) need the settlement flow; the Statement dialog needs reports.
})

// ── Store + joins ─────────────────────────────────────────────────────────────────────────────────────────────────
const COLL = ['payments', 'invoices', 'creditNotes', 'refunds', 'refundRequests', 'transfers', 'nabdiInvoices', 'settlementIssues', 'patients', 'services', 'users', 'practitioners', 'branches', 'org']
export async function readFinance() {
  const rows = await Promise.all(COLL.map((c) => readCollection(c)))
  return Object.fromEntries(COLL.map((c, i) => [c, rows[i]]))
}
const SEND = ['sms', 'whatsapp', 'email', 'app']
/** Patient without contacts: channel availability only (+ print always). */
export const patientPub = (p) =>
  p ? { id: p.id, name: p.name, initials: p.initials, fileNo: p.fileNo ?? null, channels: { ...Object.fromEntries(SEND.map((k) => [k, Boolean(p.channels?.[k])])), print: true } } : null
const personOf = (u) => (u ? { id: u.id, name: u.name, initials: u.initials ?? null } : null)
function joins(d) {
  const byId = (rows) => new Map((rows ?? []).map((r) => [r.id, r]))
  return { patients: byId(d.patients), services: byId(d.services), users: byId(d.users), practitioners: byId(d.practitioners), invoices: byId(d.invoices), payments: byId(d.payments), refunds: byId(d.refunds), branches: byId(d.branches) }
}
/** Service label of a payment / line: the catalogue name, else the stored label ({ar,en}). */
const labelOf = (j, serviceId, label) => j.services.get(serviceId)?.name ?? label ?? null
/** Who did the work: doctor (user) or home-care practitioner. */
const workerOf = (j, p) => (p.doctorId ? personOf(j.users.get(p.doctorId)) : p.practitionerId ? personOf(j.practitioners.get(p.practitionerId)) : null)

/** Bank card (read-only, masked; D8 holder = the Settings bank holder). */
export const bankOf = (org) => (org?.bank ? { name: org.bank.name, holder: org.bank.holder, ibanMasked: org.bank.ibanMasked, last4: org.bank.last4, verified: Boolean(org.bank.verified) } : null)
/** Seller block of an invoice (D8): the org's legal identity. */
export const sellerOf = (org) => ({ name: org.name, holder: org.bank?.holder ?? org.name, vat: org.vat, cr: org.cr, address: org.address })

// ── Weeks ─────────────────────────────────────────────────────────────────────────────────────────────────────────
function weekRow(week, d, lines, now) {
  const transfer = d.transfers.find((t) => t.weekStart === week) ?? null
  const totals = weekTotals({ lines, refunds: d.refunds, nabdiInvoices: d.nabdiInvoices, payments: d.payments, week })
  const { closesAt, payday } = settlementWeek(week)
  return {
    ...totals, payday, closesAt, status: weekStatus(week, transfer, now),
    transfer: transfer ? { ref: transfer.ref, closedAt: transfer.closedAt, checkedAt: transfer.checkedAt, sentAt: transfer.sentAt, reachedAt: transfer.reachedAt, bank: transfer.bank } : null,
  }
}

/**
 * settlementsTab(s, { page = 1 }) → {
 *   now, today,
 *   kpis: { payingToday: weekRow|null (the week whose transfer is sent today, «تنصرف اليوم»),
 *           collecting: weekRow (this week, status collecting; net after the monthly Nabdi invoice when it falls here),
 *           held: { amount, count } (paid online, not confirmed yet, D7),
 *           refunds30: { amount (Σ providerCost of refunds sent in the last 30 days, D4), count, awaitingRequests } },
 *   bank, commission: org.commission rates, weeks: [weekRow] (WEEKS_SHOWN, newest first), allWeeks: { rows, page, pages, total },
 *   orgWide: true, scopedUser: bool (user limited to some branches: builder note «تسوية كل المستشفى»)
 * }
 */
export async function settlementsTab(s, { page = 1 } = {}) {
  await requireFinanceTab(s, 'settlements')
  const now = nowFor(s.settings)
  const today = riyadhDate(now)
  const d = await readFinance()
  const lines = settlementLines(d.payments)
  const current = weekStart(today)
  const first = d.transfers.map((t) => t.weekStart).sort()[0] ?? current
  const all = []
  for (let w = current; w >= first; w = addDays(w, -7)) all.push(w)
  const rows = all.map((w) => weekRow(w, d, lines, now))
  const payingToday = rows.find((r) => r.status === 'paying-today') ?? null
  const collecting = rows[0]
  const from30 = addDays(today, -30)
  const recent = d.refunds.filter((r) => refundWeek(r) && inDates(r.sentAt, from30, today))
  const scope = scopeIds(s)
  const awaiting = d.refundRequests.filter((rq) => scope.includes(rq.branchId) && rq.status === 'awaiting' && !requestOverdue(rq, now)).length
  const pages = Math.max(1, Math.ceil(rows.length / ALL_WEEKS_PER_PAGE))
  const p = Math.min(Math.max(1, Number(page) || 1), pages)
  return {
    now, today,
    kpis: { payingToday, collecting, held: heldTotal(lines), refunds30: { amount: recent.reduce((n, r) => n + r.effect.providerCost, 0), count: recent.length, awaitingRequests: awaiting } },
    bank: bankOf(d.org), commission: d.org.commission ?? null,
    weeks: rows.slice(0, WEEKS_SHOWN),
    allWeeks: { rows: rows.slice((p - 1) * ALL_WEEKS_PER_PAGE, p * ALL_WEEKS_PER_PAGE), page: p, pages, total: rows.length },
    orgWide: true, scopedUser: s.user?.branchIds !== 'all',
  }
}

/**
 * settlementDetail(s, week, { page = 1, branch = 'all' }) → null (unknown week → page notFound) | {
 *   week: weekRow (+ status), steps: transferSteps (closed → checked → sent (ref) → reached),
 *   lines: { rows: [{ paymentId, no, patient, service, worker, confirmedAt, amountHalalas, commission, paymentFee, earn,
 *            state (held|confirmed|partly-refunded|refunded), method, invoiceId, branchId }], page, pages, total, perPage },
 *   refunds: [{ id, patient, amountHalalas, providerCost, sentAt, invoiceId }] (sent this week),
 *   nabdiInvoice: { id, amountHalalas, month } | null (D5: deducted this week) · cashCommission (billed monthly note),
 *   issues: settlementIssues of the week, bank, branches: [{ id, name }] (line filter), branch
 * }
 * `week` = the Sunday ISO date ('2026-12-06'), the route id.
 */
export async function settlementDetail(s, week, { page = 1, branch = 'all' } = {}) {
  await requireFinanceTab(s, 'settlements')
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(week)) || weekStart(week) !== week) return null
  const now = nowFor(s.settings)
  const d = await readFinance()
  const j = joins(d)
  const lines = settlementLines(d.payments)
  const first = d.transfers.map((t) => t.weekStart).sort()[0]
  if (!first || week < first || week > weekStart(riyadhDate(now))) return null
  const row = weekRow(week, d, lines, now)
  const mine = (s.branches ?? []).map((b) => b.id)
  const want = branch !== 'all' && mine.includes(branch) ? [branch] : mine
  const due = weekLines(lines, week).filter((l) => want.includes(l.payment.branchId))
  const pages = Math.max(1, Math.ceil(due.length / SETTLEMENT_LINES_PER_PAGE))
  const p = Math.min(Math.max(1, Number(page) || 1), pages)
  const slice = due.slice((p - 1) * SETTLEMENT_LINES_PER_PAGE, p * SETTLEMENT_LINES_PER_PAGE)
  const transfer = d.transfers.find((t) => t.weekStart === week) ?? null
  const inv = d.nabdiInvoices.find((n) => n.deductWeek === week) ?? null
  return {
    week: row, steps: transferSteps(week, transfer, now),
    lines: {
      rows: slice.map((l) => ({
        paymentId: l.paymentId, no: l.no, patient: patientPub(j.patients.get(l.payment.patientId)), service: labelOf(j, l.serviceId, l.label), worker: workerOf(j, l.payment),
        confirmedAt: l.confirmedAt, amountHalalas: l.amountHalalas, refundedHalalas: l.refundedHalalas, commission: l.breakdown.commission, paymentFee: l.breakdown.paymentFee,
        earn: l.breakdown.earn, state: lineState(l), method: l.payment.method, channel: l.payment.channel, invoiceId: l.payment.invoiceId, branchId: l.payment.branchId,
        sessionNo: l.payment.lines?.length ? l.no : (l.payment.sessionNo ?? null), sessions: l.payment.lines?.length ?? null,
      })),
      page: p, pages, total: due.length, perPage: SETTLEMENT_LINES_PER_PAGE,
    },
    refunds: d.refunds.filter((r) => refundWeek(r) === week).map((r) => ({
      id: r.id, patient: patientPub(j.patients.get(r.patientId)), amountHalalas: r.amountHalalas, providerCost: r.effect.providerCost, commissionReturned: r.effect.commissionReturned, sentAt: r.sentAt, invoiceId: r.invoiceId,
    })),
    nabdiInvoice: inv ? { id: inv.id, amountHalalas: inv.amountHalalas, month: inv.month, issuedAt: inv.issuedAt } : null,
    cashCommission: row.cashCommission,
    issues: d.settlementIssues.filter((x) => x.week === week),
    bank: bankOf(d.org),
    branches: (s.branches ?? []).map((b) => ({ id: b.id, name: b.name })), branch: want.length === 1 && branch !== 'all' ? branch : 'all',
  }
}

// ── Invoices ──────────────────────────────────────────────────────────────────────────────────────────────────────
export const INVOICE_FILTER_STATUSES = ['all', 'paid', 'partly-refunded', 'refunded']
export const INVOICE_FILTER_METHODS = ['all', 'mada', 'card', 'applePay', 'tamara', 'cash']
const rangeFrom = (range, today) => (RANGE_DAYS[range] ? addDays(today, -(RANGE_DAYS[range] - 1)) : null)
function invoiceRow(i, j) {
  const p = j.payments.get(i.paymentId)
  return {
    id: i.id, issuedAt: i.issuedAt, patient: patientPub(j.patients.get(i.patientId)), service: i.lines?.length === 1 ? i.lines[0].label : null, lineCount: i.lines?.length ?? 0,
    totalHalalas: i.totalHalalas, vatHalalas: i.vatHalalas, refundedHalalas: i.refundedHalalas ?? 0, status: i.status ?? invoiceStatus(i.totalHalalas, i.refundedHalalas),
    method: p?.method ?? null, channel: p?.channel ?? null, payment: p?.payment ?? null, sends: i.sends ?? [], sent: (i.sends ?? []).length > 0, branchId: i.branchId,
  }
}
/**
 * invoicesPage(s, { q, range = '30d', status = 'all', method = 'all', page = 1 }) → { rows: [invoiceRow], page, pages, total,
 * perPage, filters: { ranges, statuses, methods } }. Newest first (by number = issue order, D10). q matches the invoice
 * number, patient name (ar/en) or file no.
 */
export async function invoicesPage(s, { q = '', range = '30d', status = 'all', method = 'all', page = 1 } = {}) {
  await requireFinanceTab(s, 'invoices')
  const now = nowFor(s.settings)
  const today = riyadhDate(now)
  const d = await readFinance()
  const j = joins(d)
  const scope = scopeIds(s)
  const from = rangeFrom(LIST_RANGES.includes(range) ? range : '30d', today)
  const needle = String(q ?? '').trim().toLowerCase()
  let rows = d.invoices.filter((i) => scope.includes(i.branchId) && (!from || inDates(i.issuedAt, from, today)))
  if (status !== 'all') rows = rows.filter((i) => i.status === status)
  if (method !== 'all') rows = rows.filter((i) => j.payments.get(i.paymentId)?.method === method)
  if (needle) {
    rows = rows.filter((i) => {
      const pt = j.patients.get(i.patientId)
      return [i.id, pt?.name?.ar, pt?.name?.en, pt?.fileNo].filter(Boolean).join(' ').toLowerCase().includes(needle)
    })
  }
  rows.sort((a, b) => b.id.localeCompare(a.id))
  const pages = Math.max(1, Math.ceil(rows.length / INVOICES_PER_PAGE))
  const p = Math.min(Math.max(1, Number(page) || 1), pages)
  return {
    rows: rows.slice((p - 1) * INVOICES_PER_PAGE, p * INVOICES_PER_PAGE).map((i) => invoiceRow(i, j)), page: p, pages, total: rows.length, perPage: INVOICES_PER_PAGE,
    filters: { ranges: LIST_RANGES, statuses: INVOICE_FILTER_STATUSES, methods: INVOICE_FILTER_METHODS }, range, status, method, q,
  }
}

/**
 * invoiceDetail(s, id) → null (not found / out of scope) | {
 *   invoice: invoiceRow + { lines, vatHalalas, netHalalas, qrPlaceholder, creditNotes: [{ id, amountHalalas, vatHalalas, issuedAt, refundId }] },
 *   payment: { id, method, instalments, gateway, gatewayRef, paidAt, channel, payment, breakdown, refundable, etaKey, case/booking/visit ids },
 *   refunds: [{ id, amountHalalas, status, reason, auto, by, createdAt, doneAt, gatewayRef, effect }],
 *   seller: { name, holder, vat, cr, address } (D8), patient (no contacts; channel availability),
 *   sends: [{ at, channels, by }], sentChannels: { sms: at|null, … } (Send dialog: already-sent channels start unchecked),
 *   rights: { refund, send }, canRefund (rights + refundable > 0 + paid)
 * }
 */
export async function invoiceDetail(s, id) {
  await requireFinanceTab(s, 'invoices')
  const d = await readFinance()
  const j = joins(d)
  const i = j.invoices.get(String(id))
  if (!i || !scopeIds(s).includes(i.branchId)) return null
  const p = j.payments.get(i.paymentId)
  const sentChannels = {}
  for (const snd of i.sends ?? []) for (const c of snd.channels) sentChannels[c] = snd.at
  const rights = { refund: can(s.role, 'refund'), send: can(s.role, 'invoices') }
  const rest = p ? refundable(p) : 0
  return {
    invoice: {
      ...invoiceRow(i, j), lines: i.lines, netHalalas: i.totalHalalas - i.vatHalalas, qrPlaceholder: Boolean(i.qrPlaceholder),
      creditNotes: d.creditNotes.filter((c) => (i.creditNoteIds ?? []).includes(c.id)).map(({ id: cid, amountHalalas, vatHalalas, issuedAt, refundId }) => ({ id: cid, amountHalalas, vatHalalas, issuedAt, refundId })),
    },
    payment: p ? {
      id: p.id, method: p.method, instalments: p.instalments ?? null, gateway: p.gateway, gatewayRef: p.gatewayRef, paidAt: p.paidAt, channel: p.channel, payment: p.payment,
      breakdown: p.breakdown, refundable: rest, etaKey: etaKeyOf(p.method), caseId: p.caseId ?? null, bookingId: p.bookingId ?? null, visitId: p.visitId ?? null,
      receivedBy: personOf(j.users.get(p.receivedBy)) ?? personOf(j.practitioners.get(p.receivedBy)),
    } : null,
    refunds: d.refunds.filter((r) => r.paymentId === i.paymentId).map((r) => ({
      id: r.id, amountHalalas: r.amountHalalas, status: r.status, reason: r.reason, auto: r.auto, by: r.by === 'auto' ? 'auto' : personOf(j.users.get(r.by)),
      createdAt: r.createdAt, doneAt: r.doneAt, gatewayRef: r.gatewayRef, effect: r.effect, creditNoteId: r.creditNoteId, etaKey: r.etaKey,
    })),
    seller: sellerOf(d.org), patient: patientPub(j.patients.get(i.patientId)),
    sends: i.sends ?? [], sentChannels, rights, canRefund: rights.refund && Boolean(p) && isPaid(p) && rest > 0,
  }
}

// ── Payments & refunds ────────────────────────────────────────────────────────────────────────────────────────────
/**
 * paymentsTab(s, { range = '7d', page = 1 }) → {
 *   requests: [{ id, patient, service, invoiceId, amountHalalas, reasonText, requestedAt, dueAt, hoursLeft, display
 *               (awaiting|refunding|refunded|declined|with-nabdi; an awaiting request past 48 h reads 'with-nabdi'),
 *               auto, decidedAt, decidedBy, refund: { id, status, etaKey, gatewayRef, doneAt } | null, declineReason, declineMessage }],
 *   transactions: { rows: [{ kind: 'payment'|'refund', id (NB-P / RF), ref (gateway ref), patient, invoiceId, amountHalalas
 *                   (refunds negative), method, gateway, status (success|recorded|refund|failed), at }], page, pages, total, perPage },
 *   range, ranges
 * }
 * Requests newest first except awaiting first (as drawn: Munira · Fahd · Reem).
 */
export async function paymentsTab(s, { range = '7d', page = 1 } = {}) {
  await requireFinanceTab(s, 'payments')
  const now = nowFor(s.settings)
  const today = riyadhDate(now)
  const d = await readFinance()
  const j = joins(d)
  const scope = scopeIds(s)
  const requests = d.refundRequests
    .filter((rq) => scope.includes(rq.branchId))
    .map((rq) => {
      const refund = rq.refundId ? j.refunds.get(rq.refundId) : null
      const pay = j.payments.get(rq.paymentId)
      const overdue = requestOverdue(rq, now)
      const display = overdue ? 'with-nabdi' : requestDisplay(rq, refund)
      return {
        id: rq.id, patient: patientPub(j.patients.get(rq.patientId)), service: pay ? labelOf(j, pay.serviceId, pay.label) : null, invoiceId: rq.invoiceId,
        amountHalalas: rq.amountHalalas, reasonText: rq.reasonText, requestedAt: rq.requestedAt, dueAt: rq.dueAt,
        hoursLeft: rq.status === 'awaiting' && !overdue ? Math.max(0, Math.floor((Date.parse(rq.dueAt) - Date.parse(now)) / 3600000)) : null,
        display, auto: rq.status === 'auto', decidedAt: rq.decidedAt, decidedBy: rq.decidedBy === 'auto' ? 'auto' : personOf(j.users.get(rq.decidedBy)),
        refund: refund ? { id: refund.id, status: refund.status, etaKey: refund.etaKey, gatewayRef: refund.gatewayRef, doneAt: refund.doneAt, method: refund.method } : null,
        declineReason: rq.declineReason, declineMessage: rq.declineMessage, dispute: rq.dispute ?? null,
      }
    })
    .sort((a, b) => (a.display === 'awaiting' ? 0 : 1) - (b.display === 'awaiting' ? 0 : 1) || Date.parse(b.requestedAt) - Date.parse(a.requestedAt))
  const r = LIST_RANGES.includes(range) ? range : '7d'
  const from = rangeFrom(r, today)
  const txns = []
  for (const p of d.payments) {
    if (!scope.includes(p.branchId) || p.status === 'pending' || p.status === 'void') continue
    const at = p.paidAt ?? p.failedAt
    if (!at || (from && !inDates(at, from, today))) continue
    txns.push({
      kind: 'payment', id: p.id, ref: p.gatewayRef, patient: patientPub(j.patients.get(p.patientId)), invoiceId: p.invoiceId, amountHalalas: p.amountHalalas,
      method: p.method, gateway: p.gateway, status: p.status === 'failed' ? 'failed' : p.payment === 'clinic' ? 'recorded' : 'success', at,
    })
  }
  for (const x of d.refunds) {
    if (!scope.includes(x.branchId) || (from && !inDates(x.createdAt, from, today))) continue
    txns.push({ kind: 'refund', id: x.id, ref: x.gatewayRef, patient: patientPub(j.patients.get(x.patientId)), invoiceId: x.invoiceId, amountHalalas: -x.amountHalalas, method: x.method, gateway: x.gateway, status: 'refund', at: x.createdAt })
  }
  txns.sort((a, b) => Date.parse(b.at) - Date.parse(a.at) || b.id.localeCompare(a.id))
  const pages = Math.max(1, Math.ceil(txns.length / PAYMENTS_PER_PAGE))
  const pg = Math.min(Math.max(1, Number(page) || 1), pages)
  return { requests, transactions: { rows: txns.slice((pg - 1) * PAYMENTS_PER_PAGE, pg * PAYMENTS_PER_PAGE), page: pg, pages, total: txns.length, perPage: PAYMENTS_PER_PAGE }, range: r, ranges: LIST_RANGES }
}

// ── Statements & reports ──────────────────────────────────────────────────────────────────────────────────────────
/**
 * statementsTab(s, { from?, to? }) → {
 *   types: [{ key, icon, formats, range: { from, to, period } (default period), badge? }] (6 cards; the Nabdi invoice card
 *          carries { nabdiInvoice: { id, amountHalalas, payday } } for «تنخصم من تسوية 11 رجب»),
 *   revenue: { byService: [{ key, amount, ratio, share }], byChannel: [...], total, from, to } (default: last closed Hijri month),
 *   branches: [{ id, name }] (Statement dialog Branch select; «كل الفروع» first when the user has more than one), today
 * }
 */
export async function statementsTab(s, { from = null, to = null } = {}) {
  await requireFinanceTab(s, 'statements')
  const now = nowFor(s.settings)
  const today = riyadhDate(now)
  const d = await readFinance()
  const scope = scopeIds(s)
  const pm = previousHijriMonth(today)
  const inv = d.nabdiInvoices.find((n) => n.month?.y === pm.y && n.month?.m === pm.m) ?? null
  const types = STATEMENT_TYPES.map((t) => ({
    ...t, range: statementRange(t.key, today),
    ...(t.key === 'nabdi-invoice' ? { nabdiInvoice: inv ? { id: inv.id, amountHalalas: inv.amountHalalas, payday: inv.payday ?? nabdiInvoiceSchedule(pm).payday } : null } : {}),
  }))
  const def = statementRange('monthly', today)
  const range = { from: from ?? def.from, to: to ?? def.to }
  const payments = d.payments.filter((p) => scope.includes(p.branchId))
  return { types, revenue: { ...revenueFor(payments, d.services, range), ...range }, branches: (s.branches ?? []).map((b) => ({ id: b.id, name: b.name })), today }
}

// ── Dashboard (Wave 7) ────────────────────────────────────────────────────────────────────────────────────────────
/**
 * financeSummary(s) → null (no settlement flow / module hidden) | { payingToday: { week, net, ref, sentAt } | null,
 * collecting: { week, net, payday }, held: { amount, count }, awaitingRequests, nabdiInvoice: { id, amountHalalas, deductWeek } | null }.
 * Never redirects.
 */
export async function financeSummary(s) {
  if (!canReadFinance(s) || access(s.role, 'settlement') !== 'full') return null
  const now = nowFor(s.settings)
  const today = riyadhDate(now)
  const d = await readFinance()
  const lines = settlementLines(d.payments)
  const weeks = weeksBack(today, 2).map((w) => weekRow(w, d, lines, now))
  const paying = weeks.find((w) => w.status === 'paying-today') ?? null
  const scope = scopeIds(s)
  const inv = d.nabdiInvoices.find((n) => n.status === 'open') ?? null
  return {
    payingToday: paying ? { week: paying.week, net: paying.net, ref: paying.transfer?.ref ?? null, sentAt: paying.transfer?.sentAt ?? null } : null,
    collecting: { week: weeks[0].week, net: weeks[0].net, payday: weeks[0].payday },
    held: heldTotal(lines),
    awaitingRequests: d.refundRequests.filter((rq) => scope.includes(rq.branchId) && rq.status === 'awaiting' && !requestOverdue(rq, now)).length,
    nabdiInvoice: inv ? { id: inv.id, amountHalalas: inv.amountHalalas, deductWeek: inv.deductWeek } : null,
  }
}

/** The Nabdi pay-at-clinic commission rate (for the settlement detail note). */
export const NABDI_CLINIC_RATE = RATES.commission.nabdi

// ── Statement files (CSV route + print views, D16) ────────────────────────────────────────────────────────────────
/**
 * statementData(s, { type, from, to, branch = 'all' }) → { type, from, to, branch, seller, bank, ...content } or null
 * (no reports flow). No redirect (routes answer 403 themselves). Content per type:
 *   weekly        { weeks: [weekRow] } (every settlement week starting in [from, to]) + lines of those weeks (scoped)
 *   monthly       { weeks: [weekRow], invoices: [invoiceRow] }
 *   nabdi-invoice { nabdiInvoices: [{ id, month, from, to, amountHalalas, paymentsCount, issuedAt, deductWeek, payday }] }
 *   vat           { invoices: [invoiceRow], creditNotes: [{ id, invoiceId, amountHalalas, vatHalalas, issuedAt }], totals: { sales, vat, credit, creditVat } }
 *   annual        { months: [{ month 'YYYY-MM', gross, commission, paymentFee, refunds, net }] }
 *   refunds       { refunds: [{ id, at, patient, invoiceId, amountHalalas, reason, auto, status, providerCost }] }
 * The money in weekly / monthly / annual is org-wide (settlements are one transfer, lead decision); the lists are scoped
 * to `branch` (one of the user's branches) or the user's branches.
 */
export async function statementData(s, { type, from, to, branch = 'all' }) {
  if (!canReadFinance(s) || !can(s.role, 'reports')) return null
  const now = nowFor(s.settings)
  const d = await readFinance()
  const j = joins(d)
  const mine = (s.branches ?? []).map((b) => b.id)
  const want = branch !== 'all' && mine.includes(branch) ? [branch] : mine
  const lines = settlementLines(d.payments)
  const base = { type, from, to, branch: want.length === 1 && branch !== 'all' ? branch : 'all', seller: sellerOf(d.org), bank: bankOf(d.org), generatedAt: now }
  const weeksIn = () => {
    const out = []
    for (let w = weekStart(from); w <= to; w = addDays(w, 7)) out.push(weekRow(w, d, lines, now))
    return out
  }
  const invoicesIn = () => d.invoices.filter((i) => want.includes(i.branchId) && inDates(i.issuedAt, from, to)).sort((a, b) => a.id.localeCompare(b.id)).map((i) => invoiceRow(i, j))
  if (type === 'weekly') {
    const weeks = weeksIn()
    const due = weeks.flatMap((w) => weekLines(lines, w.week)).filter((l) => want.includes(l.payment.branchId))
    return {
      ...base, weeks,
      lines: due.map((l) => ({ paymentId: l.paymentId, no: l.no, week: l.settleWeek, confirmedAt: l.confirmedAt, patient: patientPub(j.patients.get(l.payment.patientId)), service: labelOf(j, l.serviceId, l.label), amountHalalas: l.amountHalalas, commission: l.breakdown.commission, paymentFee: l.breakdown.paymentFee, earn: l.breakdown.earn, state: lineState(l), invoiceId: l.payment.invoiceId })),
    }
  }
  if (type === 'monthly') return { ...base, weeks: weeksIn(), invoices: invoicesIn() }
  if (type === 'nabdi-invoice') return { ...base, nabdiInvoices: d.nabdiInvoices.filter((n) => n.from <= to && n.to >= from) }
  if (type === 'vat') {
    const invoices = invoicesIn()
    const ids = new Set(invoices.map((i) => i.id))
    const creditNotes = d.creditNotes.filter((c) => ids.has(c.invoiceId) || (inDates(c.issuedAt, from, to) && want.includes(j.invoices.get(c.invoiceId)?.branchId)))
      .map(({ id, invoiceId, amountHalalas, vatHalalas, issuedAt }) => ({ id, invoiceId, amountHalalas, vatHalalas, issuedAt }))
    const sum = (rows, k) => rows.reduce((n, r) => n + r[k], 0)
    return { ...base, invoices, creditNotes, totals: { sales: sum(invoices, 'totalHalalas'), vat: sum(invoices, 'vatHalalas'), credit: sum(creditNotes, 'amountHalalas'), creditVat: sum(creditNotes, 'vatHalalas') } }
  }
  if (type === 'annual') {
    const months = new Map()
    for (const w of weeksIn()) {
      const m = w.week.slice(0, 7)
      const row = months.get(m) ?? { month: m, gross: 0, commission: 0, paymentFee: 0, refunds: 0, net: 0 }
      for (const k of ['gross', 'commission', 'paymentFee', 'refunds', 'net']) row[k] += w[k]
      months.set(m, row)
    }
    return { ...base, months: [...months.values()] }
  }
  if (type === 'refunds') {
    return {
      ...base,
      refunds: d.refunds.filter((r) => want.includes(r.branchId) && inDates(r.createdAt, from, to)).map((r) => ({
        id: r.id, at: r.createdAt, patient: patientPub(j.patients.get(r.patientId)), invoiceId: r.invoiceId, amountHalalas: r.amountHalalas, reason: r.reason, auto: r.auto, status: r.status, providerCost: r.effect?.providerCost ?? 0,
      })),
    }
  }
  return null
}
