import 'server-only'
import { readCollection } from './store'
import { nowFor } from './clock'
import { refuseTo, refuseToDashboard, scopeIds } from './bookings'
import { access, can } from '@/lib/domain/roles'
import { addDays } from '@/lib/dates'
import { DEFAULT_RATES, breakdown, commissionRate, ratesOf } from '@/lib/domain/commission'
import { settlementWeek, weekStart, riyadhDate } from '@/lib/domain/settlement'
import { payoutBankFor, payoutNote } from '@/lib/domain/settings'
import {
  ALL_WEEKS_PER_PAGE, INVOICES_PER_PAGE, LIST_RANGES, PAYMENTS_PER_PAGE, RANGE_DAYS, SETTLEMENT_LINES_PER_PAGE, STATEMENT_TYPES,
  WEEKS_SHOWN, etaKeyOf, heldSplit, inDates, invoiceStatus, isPaid, lineState, nabdiInvoiceSchedule, nabdiInvoicesFor, periodTotals,
  previousHijriMonth, refundWeek, refundable, requestDisplay, requestOverdue, revenueFor, settlementLines, statementRange,
  transferSteps, weekLines, weekStatus, weekTotals, weeksBack,
} from '@/lib/domain/finance'

/**
 * Server reads of Finance & settlements (Wave 5, docs/WAVE5_MAP.md; contracts in docs/WAVE5_PLUMBING.md §3).
 * Server pages pass the getSession() result. Every exported page read calls requireFinanceTab(s, tab) first: module
 * hidden → Dashboard; tab refused for the role → the role's first tab (receptionist → Invoices).
 * financeSummary(s) (Dashboard, Wave 7) never redirects: null when the role has no settlement flow.
 *
 * Scope (lead, review S6 / Q4): settlements are one transfer a week for the whole hospital. Full admins (every branch)
 * and accountants see the whole-hospital money, the transfer amount and the bank (`orgView`); a branch-scoped admin sees
 * only their branches' lines, refunds and totals (week rows computed for those branches, `scope: 'branches'`), never the
 * whole-hospital transfer amount or the bank. Invoices, payments, refunds and requests are filtered by the session scope
 * (scopeIds). Money is halalas; every number is computed (D2–D7), never stored; rates = the org contract (review S8).
 * Monthly Nabdi invoices are generated on read for every completed month (review Q5, nabdiInvoicesFor).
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
/**
 * The finance collections + `rates` (the org contract, review S8) + `nabdiInvoices` = every monthly Nabdi invoice issued
 * by `now` (stored rows kept, the rest generated, review Q5). Pass `now` (nowFor(s.settings)).
 */
export async function readFinance(now = null) {
  const rows = await Promise.all(COLL.map((c) => readCollection(c)))
  const d = Object.fromEntries(COLL.map((c, i) => [c, rows[i]]))
  d.rates = ratesOf(d.org?.commission)
  if (now) d.nabdiInvoices = nabdiInvoicesFor({ payments: d.payments, refunds: d.refunds, stored: d.nabdiInvoices, now, rates: d.rates })
  return d
}
/**
 * Review S6 / Q4: who sees the whole-hospital money (transfer amount, bank, org totals): accountants and admins on every
 * branch. Everyone else with the settlement flow sees their branches' share only.
 */
export const orgView = (s) => Boolean(s?.user) && s.user.branchIds === 'all' && ['admin', 'accountant'].includes(s.role)
/** Branch ids the money is limited to: null = the whole hospital (orgView), else the user's branches. */
const moneyBranches = (s) => (orgView(s) ? null : (s.branches ?? []).map((b) => b.id))
const inScope = (ids, branchId) => !ids || ids.includes(branchId)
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
/**
 * The table cells of a week (v1.1 §6a.1, lead decision 3): raw commission / fee, their VAT, and the amount incl. VAT that
 * the WeekTable shows in its commission / fee columns («(شامل الضريبة)»).
 */
const deductionsOf = (w) => ({
  commission: w.commission, commissionVat: w.commissionVat, commissionWithVat: w.commissionWithVat,
  paymentFee: w.paymentFee, paymentFeeVat: w.paymentFeeVat, paymentFeeWithVat: w.paymentFeeWithVat,
  refunds: w.refunds, nabdiInvoice: w.nabdiInvoice,
})

/**
 * v1.1 §6a.2: when the session of a settlement line takes place (ISO datetime, Riyadh) — the booking's startsAt or the
 * home visit's date + time; null for case-plan sessions and rows without a booking / visit (they count as prepaid).
 */
async function sessionTimes() {
  const [bookings, visits] = await Promise.all([readCollection('bookings'), readCollection('visits')])
  const b = new Map(bookings.map((x) => [x.id, x.startsAt ?? null]))
  const v = new Map(visits.map((x) => [x.id, x.date ? `${x.date}T${x.time ?? '00:00'}:00+03:00` : null]))
  return (l) => {
    const p = l.payment
    if (!p || (Array.isArray(p.lines) && p.lines.length)) return null
    if (p.bookingId) return b.get(p.bookingId) ?? null
    if (p.visitId) return v.get(p.visitId) ?? null
    return null
  }
}
/** { held, prepaid } of the lines in scope (v1.1 §6a.2, lead decision 4). */
async function heldOf(lines, ids, now) {
  const sessionAt = await sessionTimes()
  return heldSplit(lines.filter((l) => inScope(ids, l.payment.branchId)), { now, sessionAt })
}

/**
 * WeekRow. `branchIds` null → whole hospital; else those branches' money only (S6). The Nabdi invoice deducted this week
 * is its own column (`nabdiInvoice`, review S7): gross − commission − commissionVat − paymentFee − paymentFeeVat − refunds −
 * nabdiInvoice = net (v1.1). `deductions` = deductionsOf (raw, VAT and incl.-VAT amounts for the table cells). Transfer bank only on the whole-hospital view.
 */
function weekRow(week, d, lines, now, branchIds = null) {
  const transfer = d.transfers.find((t) => t.weekStart === week) ?? null
  const totals = weekTotals({ lines, refunds: d.refunds, nabdiInvoices: d.nabdiInvoices, payments: d.payments, week, rates: d.rates, branchIds })
  const { closesAt, payday } = settlementWeek(week)
  return {
    ...totals, payday, closesAt, status: weekStatus(week, transfer, now), scope: branchIds ? 'branches' : 'org',
    deductions: deductionsOf(totals),
    transfer: transfer ? { ref: transfer.ref, closedAt: transfer.closedAt, checkedAt: transfer.checkedAt, sentAt: transfer.sentAt, reachedAt: transfer.reachedAt, bank: branchIds ? null : transfer.bank } : null,
  }
}

/**
 * Wave 6 (notifications «انصرفت تسوية {amount}»): the whole-hospital WeekRow of `week` (net, gross, transfer bank).
 * Not role-gated: the caller (notifications) only builds it for rows the user may see (flow settlement).
 */
export async function weekSummary(week, now) {
  const d = await readFinance(now)
  const lines = settlementLines(d.payments, d.rates)
  return weekRow(week, d, lines, now)
}

/**
 * settlementsTab(s, { page = 1 }) → {
 *   now, today,
 *   kpis: { payingToday: weekRow|null (the week whose transfer is sent today, «تنصرف اليوم»),
 *           collecting: weekRow (this week, status collecting; net after the monthly Nabdi invoice when it falls here),
 *           held: { amount, count } (v1.1 §6a.2: paid online, not code-confirmed, session time ≤ now — «محجوز لزيارات خلصت»),
 *           prepaid: { amount, count } (paid online, not confirmed, session still ahead / unscheduled — «مدفوع مقدّم لمواعيد جاية»),
 *           refunds30: { amount (Σ providerCost of refunds sent in the last 30 days, D4), count, awaitingRequests } },
 *   bank (the account this week pays to, payoutBankFor; null for a branch-scoped user, S6), bankNote (payoutNote | null),
 *   commission: org.commission rates, weeks: [weekRow] (WEEKS_SHOWN, newest first),
 *   allWeeks: { rows, page, pages, total },
 *   orgWide: bool (whole-hospital money: full admin / accountant), scopedUser: bool (= !orgWide: every number is the
 *   user's branches' share; UI note «أرقام فروعك فقط»)
 * }
 */
export async function settlementsTab(s, { page = 1 } = {}) {
  await requireFinanceTab(s, 'settlements')
  const now = nowFor(s.settings)
  const today = riyadhDate(now)
  const d = await readFinance(now)
  const ids = moneyBranches(s)
  const lines = settlementLines(d.payments, d.rates)
  const current = weekStart(today)
  const first = d.transfers.map((t) => t.weekStart).sort()[0] ?? current
  const all = []
  for (let w = current; w >= first; w = addDays(w, -7)) all.push(w)
  const rows = all.map((w) => weekRow(w, d, lines, now, ids))
  const payingToday = rows.find((r) => r.status === 'paying-today') ?? null
  const collecting = rows[0]
  const from30 = addDays(today, -30)
  const recent = d.refunds.filter((r) => refundWeek(r) && inDates(r.sentAt, from30, today) && inScope(ids, r.branchId))
  const scope = scopeIds(s)
  const awaiting = d.refundRequests.filter((rq) => scope.includes(rq.branchId) && rq.status === 'awaiting' && !requestOverdue(rq, now)).length
  const pages = Math.max(1, Math.ceil(rows.length / ALL_WEEKS_PER_PAGE))
  const p = Math.min(Math.max(1, Number(page) || 1), pages)
  const { held, prepaid } = await heldOf(lines, ids, now)
  return {
    now, today,
    kpis: { payingToday, collecting, held, prepaid, refunds30: { amount: recent.reduce((n, r) => n + r.effect.providerCost, 0), count: recent.length, awaitingRequests: awaiting } },
    // Wave 6 connect (Q29): the account this week's settlement pays to (the old one until a verified change starts), plus
    // the change note (pending / starts with a later payday) → «شوف الحساب» /settings/bank.
    bank: ids ? null : bankOf({ bank: payoutBankFor(d.org, current) }), bankNote: ids ? null : payoutNote(d.org, current), commission: d.org.commission ?? null,
    weeks: rows.slice(0, WEEKS_SHOWN),
    allWeeks: { rows: rows.slice((p - 1) * ALL_WEEKS_PER_PAGE, p * ALL_WEEKS_PER_PAGE), page: p, pages, total: rows.length },
    orgWide: !ids, scopedUser: Boolean(ids),
  }
}

/**
 * settlementDetail(s, week, { page = 1, branch = 'all' }) → null (unknown week → page notFound) | {
 *   week: weekRow (+ status), steps: transferSteps (closed → checked → sent (ref) → reached),
 *   lines: { rows: [{ paymentId, no, patient, service, worker, confirmedAt, amountHalalas (what the line settles on =
 *            paidHalalas − heldRefundedHalalas, review B1), paidHalalas, heldRefundedHalalas, refundedHalalas, commission,
 *            commissionVat, commissionWithVat, paymentFee, paymentFeeVat, paymentFeeWithVat, earn (all on amountHalalas;
 *            earn = amount − commission − its VAT − fee − its VAT, v1.1), state (held|confirmed|partly-refunded|refunded), method, invoiceId,
 *            branchId }], page, pages, total, perPage },
 *   refunds: [{ id, patient, amountHalalas, providerCost, commissionReturned, commissionVatReturned, sentAt, invoiceId }]
 *            (sent this week, the user's branches, S6),
 *   nabdiInvoice: { id, amountHalalas (commission + VAT), commissionHalalas, vatHalalas, month } | null (D5: deducted this
 *   week) · cashCommission + cashCommissionVat (billed monthly note),
 *   issues: settlementIssues of the week, bank, branches: [{ id, name }] (line filter), branch
 * }
 * `week` = the Sunday ISO date ('2026-12-06'), the route id.
 */
export async function settlementDetail(s, week, { page = 1, branch = 'all' } = {}) {
  await requireFinanceTab(s, 'settlements')
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(week)) || weekStart(week) !== week) return null
  const now = nowFor(s.settings)
  const d = await readFinance(now)
  const j = joins(d)
  const lines = settlementLines(d.payments, d.rates)
  const first = d.transfers.map((t) => t.weekStart).sort()[0]
  if (!first || week < first || week > weekStart(riyadhDate(now))) return null
  const ids = moneyBranches(s)
  const row = weekRow(week, d, lines, now, ids)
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
        confirmedAt: l.confirmedAt, amountHalalas: l.amountHalalas, paidHalalas: l.paidHalalas, heldRefundedHalalas: l.heldRefundedHalalas, refundedHalalas: l.refundedHalalas,
        commission: l.breakdown.commission, commissionVat: l.breakdown.commissionVat, commissionWithVat: l.breakdown.commissionWithVat,
        paymentFee: l.breakdown.paymentFee, paymentFeeVat: l.breakdown.paymentFeeVat, paymentFeeWithVat: l.breakdown.paymentFeeWithVat,
        earn: l.breakdown.earn, state: lineState(l), method: l.payment.method, channel: l.payment.channel, invoiceId: l.payment.invoiceId, branchId: l.payment.branchId,
        sessionNo: l.payment.lines?.length ? l.no : (l.payment.sessionNo ?? null), sessions: l.payment.lines?.length ?? null,
      })),
      page: p, pages, total: due.length, perPage: SETTLEMENT_LINES_PER_PAGE,
    },
    refunds: d.refunds.filter((r) => refundWeek(r) === week && want.includes(r.branchId)).map((r) => ({
      id: r.id, patient: patientPub(j.patients.get(r.patientId)), amountHalalas: r.amountHalalas, providerCost: r.effect.providerCost, commissionReturned: r.effect.commissionReturned, commissionVatReturned: r.effect.commissionVatReturned ?? 0, sentAt: r.sentAt, invoiceId: r.invoiceId,
    })),
    nabdiInvoice: inv && row.nabdiInvoice > 0 ? { id: inv.id, amountHalalas: row.nabdiInvoice, ...invoiceParts(inv, row.nabdiInvoice), month: inv.month, issuedAt: inv.issuedAt, payday: inv.payday, status: inv.status } : null,
    cashCommission: row.cashCommission, cashCommissionVat: row.cashCommissionVat,
    issues: d.settlementIssues.filter((x) => x.week === week),
    bank: ids ? null : bankOf({ bank: payoutBankFor(d.org, week) }), orgWide: !ids,
    branches: (s.branches ?? []).map((b) => ({ id: b.id, name: b.name })), branch: want.length === 1 && branch !== 'all' ? branch : 'all',
  }
}

/**
 * Commission / VAT parts of a monthly Nabdi invoice amount (whole invoice or a branch share): exact for the whole
 * invoice, pro rata for a share (lead decision 2: «amount + VAT» shown).
 */
function invoiceParts(inv, amount) {
  const total = inv.amountHalalas || 0
  const vat = amount === total ? (inv.vatHalalas ?? 0) : total ? Math.round(((inv.vatHalalas ?? 0) * amount) / total) : 0
  return { commissionHalalas: amount - vat, vatHalalas: vat }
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
      // v1.1 §6a.1: recomputed at read time from the contract (commission + its VAT, fee + its VAT), never the stored copy.
      breakdown: isPaid(p) ? breakdown(p.amountHalalas, { channel: p.channel ?? 'nabdi', payment: p.payment === 'clinic' ? 'clinic' : 'online', rates: d.rates }) : null, refundable: rest, etaKey: etaKeyOf(p.method), caseId: p.caseId ?? null, bookingId: p.bookingId ?? null, visitId: p.visitId ?? null,
      // Review S8: the contract rates for the labels («رسوم نبضي 10%», «رسوم الدفع 2.5%»), never a hard-coded copy.
      rates: { commission: commissionRate(p.channel ?? 'nabdi', p.payment === 'clinic' ? 'clinic' : 'online', d.rates), paymentFee: p.payment === 'clinic' ? 0 : d.rates.paymentFee },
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
        refund: refund ? { id: refund.id, status: refund.status, etaKey: refund.etaKey, gatewayRef: refund.gatewayRef, doneAt: refund.doneAt, method: refund.method, destination: refund.destination === 'wallet' ? 'wallet' : 'original' } : null,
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
    txns.push({ kind: 'refund', id: x.id, ref: x.gatewayRef, patient: patientPub(j.patients.get(x.patientId)), invoiceId: x.invoiceId, amountHalalas: -x.amountHalalas, method: x.method, gateway: x.gateway, status: 'refund', at: x.createdAt, destination: x.destination === 'wallet' ? 'wallet' : 'original' })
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
  const d = await readFinance(now)
  const scope = scopeIds(s)
  const pm = previousHijriMonth(today)
  const inv = d.nabdiInvoices.find((n) => n.month?.y === pm.y && n.month?.m === pm.m) ?? null
  const types = STATEMENT_TYPES.map((t) => ({
    ...t, range: statementRange(t.key, today),
    ...(t.key === 'nabdi-invoice' ? { nabdiInvoice: inv ? { id: inv.id, amountHalalas: inv.amountHalalas, payday: inv.payday ?? nabdiInvoiceSchedule(pm).payday, status: inv.status } : null } : {}),
  }))
  const def = statementRange('monthly', today)
  const range = { from: from ?? def.from, to: to ?? def.to }
  const payments = d.payments.filter((p) => scope.includes(p.branchId))
  return { types, revenue: { ...revenueFor(payments, d.services, range), ...range }, branches: (s.branches ?? []).map((b) => ({ id: b.id, name: b.name })), today }
}

// ── Dashboard (Wave 7) ────────────────────────────────────────────────────────────────────────────────────────────
/**
 * financeSummary(s) → null (no settlement flow / module hidden) | {
 *   scope 'org'|'branches' (S6: a branch-scoped admin gets their branches' share; no transfer ref / bank),
 *   payingToday: { week, net, ref, sentAt } | null, collecting: { week, net, payday },
 *   held: { amount, count } («محجوز لزيارات خلصت»: session done, not code-confirmed) + prepaid: { amount, count }
 *   («مدفوع مقدّم لمواعيد جاية»: session ahead), v1.1 §6a.2,
 *   refunds30: { amount, count } (Σ provider cost of refunds sent in the last 30 days, D4), awaitingRequests (= open refund
 *   requests still with the provider), nabdiInvoice: { id, amountHalalas (commission + VAT), commissionHalalas, vatHalalas,
 *   deductWeek, payday, status due|paid } | null
 *   (the latest issued monthly invoice; 'due' until the settlement it comes off is paid, review S9)
 * }. Never redirects. (Wave 7 Dashboard Money card.)
 */
export async function financeSummary(s) {
  if (!canReadFinance(s) || access(s.role, 'settlement') !== 'full') return null
  const now = nowFor(s.settings)
  const today = riyadhDate(now)
  const d = await readFinance(now)
  const ids = moneyBranches(s)
  const lines = settlementLines(d.payments, d.rates)
  const weeks = weeksBack(today, 2).map((w) => weekRow(w, d, lines, now, ids))
  const paying = weeks.find((w) => w.status === 'paying-today') ?? null
  const scope = scopeIds(s)
  const from30 = addDays(today, -30)
  const recent = d.refunds.filter((r) => refundWeek(r) && inDates(r.sentAt, from30, today) && inScope(ids, r.branchId))
  const inv = [...d.nabdiInvoices].sort((a, b) => b.issuedAt.localeCompare(a.issuedAt))[0] ?? null
  const invAmount = inv ? (ids ? ids.reduce((n, b) => n + (inv.byBranch?.[b] ?? 0), 0) : inv.amountHalalas) : 0
  const { held, prepaid } = await heldOf(lines, ids, now)
  return {
    scope: ids ? 'branches' : 'org',
    payingToday: paying ? { week: paying.week, net: paying.net, ref: ids ? null : (paying.transfer?.ref ?? null), sentAt: paying.transfer?.sentAt ?? null } : null,
    collecting: { week: weeks[0].week, net: weeks[0].net, payday: weeks[0].payday },
    held, prepaid,
    refunds30: { amount: recent.reduce((n, r) => n + r.effect.providerCost, 0), count: recent.length },
    awaitingRequests: d.refundRequests.filter((rq) => scope.includes(rq.branchId) && rq.status === 'awaiting' && !requestOverdue(rq, now)).length,
    nabdiInvoice: inv && invAmount > 0 ? { id: inv.id, amountHalalas: invAmount, ...invoiceParts(inv, invAmount), deductWeek: inv.deductWeek, payday: inv.payday, status: inv.status } : null,
  }
}

/** The Nabdi pay-at-clinic commission rate of the org contract (settlement detail note; review S8). */
export async function nabdiClinicRate() {
  const org = await readCollection('org')
  return commissionRate('nabdi', 'clinic', ratesOf(org?.commission))
}

// ── Statement files (CSV route + print views, D16) ────────────────────────────────────────────────────────────────
/**
 * statementData(s, { type, from, to, branch = 'all' }) → { type, from, to, branch, seller, bank, ...content } or null
 * (no reports flow). No redirect (routes answer 403 themselves). Content per type:
 *   weekly        { weeks: [weekRow] } (every settlement week starting in [from, to], whole weeks) + lines of those weeks
 *   monthly       { weeks: [weekRow clipped to [from, to]: a cross-month week counts only its lines / refunds dated in the
 *                   month, `clipped: true`, review S11], totals, invoices: [invoiceRow] }
 *   nabdi-invoice { nabdiInvoices: [{ id, month, from, to, amountHalalas, paymentsCount, issuedAt, deductWeek, payday, status }] }
 *   vat           { invoices: [invoiceRow], creditNotes: [{ id, invoiceId, amountHalalas, vatHalalas, issuedAt }] (by the
 *                   credit note's OWN issue date in [from, to], review S10), totals: { sales, vat, credit, creditVat } }
 *   annual        { months: [{ month 'YYYY-MM', gross, commission, commissionVat, paymentFee, paymentFeeVat, refunds, nabdiInvoice, net }] (money dated in
 *                   each Gregorian month, review S11) }
 *   refunds       { refunds: [{ id, at, patient, invoiceId, amountHalalas, reason, auto, status, providerCost }] }
 * Money scope (S6): the whole hospital for a full admin / accountant with «كل الفروع»; `branch` (or a branch-scoped
 * user's branches) limits the money to those branches. Lists are always scoped to `branch` / the user's branches.
 */
export async function statementData(s, { type, from, to, branch = 'all' }) {
  if (!canReadFinance(s) || !can(s.role, 'reports')) return null
  const now = nowFor(s.settings)
  const d = await readFinance(now)
  const j = joins(d)
  const mine = (s.branches ?? []).map((b) => b.id)
  const want = branch !== 'all' && mine.includes(branch) ? [branch] : mine
  const ids = orgView(s) && !(branch !== 'all' && mine.includes(branch)) ? null : want
  const lines = settlementLines(d.payments, d.rates)
  const base = { type, from, to, branch: want.length === 1 && branch !== 'all' ? branch : 'all', seller: sellerOf(d.org), bank: ids ? null : bankOf(d.org), orgWide: !ids, generatedAt: now }
  const weeksIn = () => {
    const out = []
    for (let w = weekStart(from); w <= to; w = addDays(w, 7)) out.push(weekRow(w, d, lines, now, ids))
    return out
  }
  const period = (a, b) => periodTotals({ lines, refunds: d.refunds, nabdiInvoices: d.nabdiInvoices, payments: d.payments, from: a, to: b, rates: d.rates, branchIds: ids })
  const invoicesIn = () => d.invoices.filter((i) => want.includes(i.branchId) && inDates(i.issuedAt, from, to)).sort((a, b) => a.id.localeCompare(b.id)).map((i) => invoiceRow(i, j))
  if (type === 'weekly') {
    const weeks = weeksIn()
    const due = weeks.flatMap((w) => weekLines(lines, w.week)).filter((l) => want.includes(l.payment.branchId))
    return {
      ...base, weeks,
      lines: due.map((l) => ({ paymentId: l.paymentId, no: l.no, week: l.settleWeek, confirmedAt: l.confirmedAt, patient: patientPub(j.patients.get(l.payment.patientId)), service: labelOf(j, l.serviceId, l.label), amountHalalas: l.amountHalalas, commission: l.breakdown.commission, commissionVat: l.breakdown.commissionVat, paymentFee: l.breakdown.paymentFee, paymentFeeVat: l.breakdown.paymentFeeVat, earn: l.breakdown.earn, state: lineState(l), invoiceId: l.payment.invoiceId })),
    }
  }
  if (type === 'monthly') {
    const p = period(from, to)
    const weeks = p.weeks.map((w) => {
      const r = weekRow(w.week, d, lines, now, ids)
      return { ...r, ...w, deductions: deductionsOf(w) }
    })
    return { ...base, weeks, totals: p.totals, invoices: invoicesIn() }
  }
  if (type === 'nabdi-invoice') {
    const share = (n) => (ids ? ids.reduce((a, b) => a + (n.byBranch?.[b] ?? 0), 0) : n.amountHalalas)
    return { ...base, nabdiInvoices: d.nabdiInvoices.filter((n) => n.from <= to && n.to >= from).map((n) => ({ ...n, amountHalalas: share(n) })) }
  }
  if (type === 'vat') {
    const invoices = invoicesIn()
    const creditNotes = d.creditNotes.filter((c) => inDates(c.issuedAt, from, to) && want.includes(j.invoices.get(c.invoiceId)?.branchId ?? j.payments.get(c.paymentId)?.branchId))
      .sort((a, b) => a.id.localeCompare(b.id))
      .map(({ id, invoiceId, amountHalalas, vatHalalas, issuedAt }) => ({ id, invoiceId, amountHalalas, vatHalalas, issuedAt }))
    const sum = (rows, k) => rows.reduce((n, r) => n + r[k], 0)
    return { ...base, invoices, creditNotes, totals: { sales: sum(invoices, 'totalHalalas'), vat: sum(invoices, 'vatHalalas'), credit: sum(creditNotes, 'amountHalalas'), creditVat: sum(creditNotes, 'vatHalalas') } }
  }
  if (type === 'annual') {
    const months = []
    for (let m = from.slice(0, 7); m <= to.slice(0, 7); ) {
      const a = `${m}-01` < from ? from : `${m}-01`
      const [y, mo] = m.split('-').map(Number)
      const last = new Date(Date.UTC(y, mo, 0)).toISOString().slice(0, 10)
      const t = period(a, last > to ? to : last).totals
      months.push({ month: m, sessions: t.sessions, gross: t.gross, commission: t.commission, commissionVat: t.commissionVat, paymentFee: t.paymentFee, paymentFeeVat: t.paymentFeeVat, refunds: t.refunds, nabdiInvoice: t.nabdiInvoice, net: t.net })
      m = mo === 12 ? `${y + 1}-01` : `${y}-${String(mo + 1).padStart(2, '0')}`
    }
    return { ...base, months: months.filter((x) => x.sessions || x.gross || x.refunds || x.nabdiInvoice) }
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
