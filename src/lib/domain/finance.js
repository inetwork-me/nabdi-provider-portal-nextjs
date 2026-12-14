import { addDays, fromHijri, hijriMonthLength, toHijri } from '@/lib/dates'
import { vatFromGross } from '@/lib/money'
import { breakdown, RATES } from './commission'
import { riyadhDate, settlementNet, settlementWeek, weekStart } from './settlement'

/**
 * Finance & settlements (Wave 5, docs/WAVE5_MAP.md §5–§7, decisions in docs/WAVE5_PLUMBING.md). Pure, halalas only.
 *
 * One money shape (D1): a `payments` row is written when the money is TAKEN (prepaid online at booking / visit / plan,
 * cash or card at the clinic, the case plan paid through the QR code). A row settles session by session:
 *   - single-session row: the row itself is the line (`confirmedAt`, `settleWeek`, `refundedHalalas`);
 *   - multi-session row (a case plan paid once): `lines[]`, each with its own `confirmedAt` / `settleWeek` / `refundedHalalas`.
 * Line state: held (paid online, not confirmed with the patient's code) → due in the week of the confirmation
 * (`settleWeek` = that week's Sunday, Riyadh) → paid when that week's transfer reaches the bank.
 * Only `status 'paid'` + `payment 'online'` lines touch the settlement; clinic-paid money never does (the clinic holds
 * it); a Nabdi booking paid at the clinic owes 10% on the monthly Nabdi invoice (D5), deducted from one settlement.
 * Commission / fee per line from the channel rules (D3, commission.breakdown) — never 10% of a total.
 */

// ── Vocabularies (keys; copy in messages finance.json) ─────────────────────────────────────────────────────────────
export const METHODS = ['mada', 'card', 'applePay', 'tamara', 'cash']
/** Wave 2 wrote 'applepay'; one key from now on. */
export const normalizeMethod = (m) => (m === 'applepay' ? 'applePay' : m)
export const GATEWAYS = ['myfatoorah', 'tamara', 'clinic']
export const gatewayOf = (method, payment = 'online') => (payment === 'clinic' || method === 'cash' ? 'clinic' : method === 'tamara' ? 'tamara' : 'myfatoorah')
/** Refund arrival copy key (finance.eta.*): Tamara adjusts instalments in 3 working days; cards / mada / Apple Pay 5–10. */
export const etaKeyOf = (method) => (method === 'tamara' ? 'tamara' : method === 'cash' ? 'cash' : 'card')

/** Week row status (Settlements table, detail badge). */
export const WEEK_STATUSES = ['collecting', 'closed', 'paying-today', 'paid']
export const WEEK_BADGE = {
  collecting: { variant: 'info', tone: 'soft' },
  closed: { variant: 'secondary', tone: 'soft' },
  'paying-today': { variant: 'primary', tone: 'soft' },
  paid: { variant: 'success', tone: 'soft' },
}
/** Transfer card badge: «قيد التحويل» until the money reaches the bank, then «وصلت». */
export const TRANSFER_BADGE = { transferring: { variant: 'info', tone: 'soft' }, reached: { variant: 'success', tone: 'soft' } }
/** Settlement line status (detail table): «مؤكدة بالرمز» · «استرداد جزئي» · «مستردة»; held lines never sit in a week. */
export const LINE_STATUSES = ['held', 'confirmed', 'partly-refunded', 'refunded']
export const LINE_BADGE = {
  held: { variant: 'secondary', tone: 'soft' },
  confirmed: { variant: 'success', tone: 'soft' },
  'partly-refunded': { variant: 'warning', tone: 'soft' },
  refunded: { variant: 'secondary', tone: 'soft' },
}
export const INVOICE_STATUSES = ['paid', 'partly-refunded', 'refunded']
export const INVOICE_BADGE = {
  paid: { variant: 'success', tone: 'soft' },
  'partly-refunded': { variant: 'warning', tone: 'soft' },
  refunded: { variant: 'secondary', tone: 'soft' },
}
/** Payments table rows: a payment in (successful online / recorded at the clinic / failed try) or a refund out. */
export const TXN_STATUSES = ['success', 'recorded', 'refund', 'failed']
export const TXN_BADGE = {
  success: { variant: 'success', tone: 'soft' },
  recorded: { variant: 'secondary', tone: 'soft' },
  refund: { variant: 'warning', tone: 'soft' },
  failed: { variant: 'destructive', tone: 'soft' },
}
/** Refund request card badge (Payments tab). awaiting / refunding / refunded drawn; declined / with-nabdi builder copy. */
export const REQUEST_DISPLAY = ['awaiting', 'refunding', 'refunded', 'declined', 'with-nabdi']
export const REQUEST_BADGE = {
  awaiting: { variant: 'warning', tone: 'soft' },
  refunding: { variant: 'info', tone: 'soft' },
  refunded: { variant: 'success', tone: 'soft' },
  declined: { variant: 'secondary', tone: 'soft' },
  'with-nabdi': { variant: 'info', tone: 'soft' },
}
/** Refund dialog reasons (only «جلسة ما انعملت» is drawn; the rest builder copy, map §12.3). */
export const REFUND_REASONS = ['not-done', 'cancelled-by-us', 'partly-delivered', 'other']
/** Decline dialog reasons («الخدمة انقدمت كاملة» drawn). */
export const DECLINE_REASONS = ['fully-delivered', 'after-deadline', 'other']
/** Issue dialog types («جلسة ناقصة من التسوية» drawn). */
export const ISSUE_TYPES = ['missing-session', 'wrong-amount', 'refund', 'other']
/** Revenue-by-service groups (Statements chart rows, drawn order). */
export const REVENUE_GROUPS = ['physio', 'homeNursing', 'clinic', 'lab', 'imaging']
/** Revenue-by-channel rows (chart-1/2/3). */
export const REVENUE_CHANNELS = ['nabdi', 'online', 'walkin']

/**
 * Statement types (Statements cards + Statement dialog Select, drawn order). formats: what the type can be downloaded
 * as (D16: PDF = the print view, Excel = CSV); calendar: how the default period is chosen.
 */
export const STATEMENT_TYPES = [
  { key: 'weekly', icon: 'document-text', formats: ['pdf'], calendar: 'week' },
  { key: 'monthly', icon: 'receipt-2', formats: ['pdf', 'excel'], calendar: 'hijri-month' },
  { key: 'nabdi-invoice', icon: 'wallet-money', formats: ['pdf'], calendar: 'hijri-month' },
  { key: 'vat', icon: 'percentage-square', formats: ['excel'], calendar: 'quarter' },
  { key: 'annual', icon: 'chart', formats: ['pdf', 'excel'], calendar: 'year' },
  { key: 'refunds', icon: 'refresh', formats: ['excel'], calendar: 'last-3-months' },
]
export const STATEMENT_TYPE = Object.fromEntries(STATEMENT_TYPES.map((t) => [t.key, t]))
export const MAX_RANGE_DAYS = 366

export const SETTLEMENT_LINES_PER_PAGE = 8
export const INVOICES_PER_PAGE = 10
export const PAYMENTS_PER_PAGE = 10
export const WEEKS_SHOWN = 6
export const ALL_WEEKS_PER_PAGE = 6
/** Invoice / payments list range Select. */
export const LIST_RANGES = ['7d', '30d', '90d', 'all']
export const RANGE_DAYS = { '7d': 7, '30d': 30, '90d': 90 }
/** Unanswered refund request → Nabdi decides (lead: never auto-approved). */
export const REQUEST_REPLY_HOURS = 48

// ── Time helpers ───────────────────────────────────────────────────────────────────────────────────────────────────
const ms = (t) => (typeof t === 'number' ? t : Date.parse(t))
/** Is the ISO datetime / date `t` inside [from, to] (dates YYYY-MM-DD, Riyadh calendar)? */
export const inDates = (t, from, to) => {
  if (!t) return false
  const d = riyadhDate(t)
  return (!from || d >= from) && (!to || d <= to)
}
export const addHours = (iso, h) => new Date(ms(iso) + h * 3600000).toISOString()

// ── Lines ──────────────────────────────────────────────────────────────────────────────────────────────────────────
/** Payment counts in the money (paid; a failed try / void / pending code never does). */
export const isPaid = (p) => p?.status === 'paid'
/** Through the weekly settlement (online, paid). Clinic-paid money never touches it. */
export const settles = (p) => isPaid(p) && p.payment !== 'clinic'

/**
 * The session lines of a payment: [{ paymentId, no, amountHalalas, confirmedAt, settleWeek, refundedHalalas, label?,
 * serviceId, breakdown }]. Single-session rows give one line from the row itself.
 */
export function paymentLines(p) {
  const opts = { channel: p.channel ?? 'nabdi', payment: p.payment === 'clinic' ? 'clinic' : 'online' }
  if (Array.isArray(p.lines) && p.lines.length) {
    return p.lines.map((l) => ({
      paymentId: p.id, no: l.no, amountHalalas: l.amountHalalas, confirmedAt: l.confirmedAt ?? null, settleWeek: l.settleWeek ?? (l.confirmedAt ? weekStart(l.confirmedAt) : null),
      refundedHalalas: l.refundedHalalas ?? 0, label: l.label ?? null, serviceId: l.serviceId ?? p.serviceId ?? null, breakdown: breakdown(l.amountHalalas, opts),
    }))
  }
  return [{
    paymentId: p.id, no: 1, amountHalalas: p.amountHalalas, confirmedAt: p.confirmedAt ?? null, settleWeek: p.settleWeek ?? (p.confirmedAt ? weekStart(p.confirmedAt) : null),
    refundedHalalas: p.refundedHalalas ?? 0, label: p.label ?? null, serviceId: p.serviceId ?? null, breakdown: p.breakdown ?? breakdown(p.amountHalalas, opts),
  }]
}

/** held | confirmed | partly-refunded | refunded. A held line refunded in full is 'refunded' (it never settles). */
export function lineState(line) {
  const refunded = line.refundedHalalas ?? 0
  if (refunded >= line.amountHalalas) return 'refunded'
  if (!line.confirmedAt) return 'held'
  return refunded > 0 ? 'partly-refunded' : 'confirmed'
}

/** Every settlement line of the payments (online, paid), flattened, with the payment fields the reads need. */
export function settlementLines(payments) {
  const out = []
  for (const p of payments) if (settles(p)) for (const l of paymentLines(p)) out.push({ ...l, payment: p, state: lineState(l) })
  return out
}

/** Lines due in the week starting `week` (Sunday ISO): confirmed in that week, newest first. */
export const weekLines = (lines, week) =>
  lines.filter((l) => l.confirmedAt && l.settleWeek === week).sort((a, b) => ms(b.confirmedAt) - ms(a.confirmedAt))

/** Held money = Σ unconfirmed, not-refunded part of paid online lines (D7). → { amount, count } */
export function heldTotal(lines) {
  let amount = 0
  let count = 0
  for (const l of lines) {
    if (l.confirmedAt) continue
    const rest = l.amountHalalas - (l.refundedHalalas ?? 0)
    if (rest > 0) { amount += rest; count++ }
  }
  return { amount, count }
}

// ── Refunds ────────────────────────────────────────────────────────────────────────────────────────────────────────
/** Refundable rest of a payment (gross − already refunded). 0 for unpaid rows. */
export const refundable = (p) => (isPaid(p) ? Math.max(0, p.amountHalalas - (p.refundedHalalas ?? 0)) : 0)

/**
 * How a refund of `amount` out of payment `p` is applied and what it costs the provider (D4 + lead):
 *   - money still HELD (lines not confirmed yet) is taken first, from the last line back: it was never paid out, so it
 *     costs the provider nothing (Nabdi takes no commission on it; it simply leaves the held pool);
 *   - the rest comes out of CONFIRMED lines (settled or due): the Nabdi commission on that part is returned pro rata,
 *     the payment fee is not (brief §6b) → providerCost = settled part − commission returned. It comes off the
 *     settlement of the week the refund is sent (`sentAt`), D4.
 *   - clinic-paid money: handed back at the clinic; no settlement effect (a Nabdi booking's commission adjustment goes on
 *     the monthly Nabdi invoice, not built) → providerCost = amount (the clinic hands back the cash it holds), settles: false.
 * → { amount, heldPart, settledPart, commissionReturned, feeKept, providerCost, settles, lines: [{ no, refundedHalalas }] }
 */
export function refundPlan(p, amount) {
  if (!(amount > 0) || amount > refundable(p)) throw new Error('refund out of range')
  const lines = paymentLines(p).map((l) => ({ ...l }))
  const b = breakdown(p.amountHalalas, { channel: p.channel ?? 'nabdi', payment: p.payment === 'clinic' ? 'clinic' : 'online' })
  if (p.payment === 'clinic') {
    let left = amount
    for (const l of [...lines].reverse()) { const t = Math.min(left, l.amountHalalas - l.refundedHalalas); l.refundedHalalas += t; left -= t }
    return { amount, heldPart: 0, settledPart: amount, commissionReturned: 0, feeKept: 0, providerCost: amount, settles: false, lines: lines.map(({ no, refundedHalalas }) => ({ no, refundedHalalas })) }
  }
  let left = amount
  let heldPart = 0
  for (const l of [...lines].reverse()) {
    if (l.confirmedAt || left <= 0) continue
    const t = Math.min(left, l.amountHalalas - l.refundedHalalas)
    l.refundedHalalas += t; left -= t; heldPart += t
  }
  let settledPart = 0
  for (const l of [...lines].reverse()) {
    if (!l.confirmedAt || left <= 0) continue
    const t = Math.min(left, l.amountHalalas - l.refundedHalalas)
    l.refundedHalalas += t; left -= t; settledPart += t
  }
  const commissionReturned = settledPart ? Math.round((b.commission * settledPart) / b.gross) : 0
  const feeKept = Math.round((b.paymentFee * amount) / b.gross)
  return {
    amount, heldPart, settledPart, commissionReturned, feeKept, providerCost: settledPart - commissionReturned, settles: true,
    lines: lines.map(({ no, refundedHalalas }) => ({ no, refundedHalalas })),
  }
}

/** The week a refund comes off (D4): the week it was sent (left the provider's money), Riyadh. null when it costs nothing. */
export const refundWeek = (r) => (r?.effect?.settles !== false && (r?.effect?.providerCost ?? 0) > 0 && ['refunding', 'done'].includes(r.status) ? weekStart(r.sentAt ?? r.createdAt) : null)

/** Invoice status from the refunded amount of its payment. */
export const invoiceStatus = (totalHalalas, refundedHalalas = 0) => (refundedHalalas <= 0 ? 'paid' : refundedHalalas >= totalHalalas ? 'refunded' : 'partly-refunded')

/** Refund request card display state from the request + its refund. */
export function requestDisplay(rq, refund) {
  if (rq.status === 'awaiting') return 'awaiting'
  if (rq.status === 'declined') return 'declined'
  if (rq.status === 'with-nabdi' || rq.status === 'disputed') return 'with-nabdi'
  if (rq.status === 'nabdi-declined') return 'declined'
  return refund?.status === 'done' ? 'refunded' : 'refunding'
}
/** A request left unanswered past its 48 h goes to Nabdi (lead: never auto-approved). Lazy, read-time. */
export const requestOverdue = (rq, now) => rq.status === 'awaiting' && ms(now) >= ms(rq.dueAt)

// ── Weeks ──────────────────────────────────────────────────────────────────────────────────────────────────────────
/**
 * Totals of the settlement week starting `week` (Sunday ISO) (map §7.1, D3–D5):
 *   sessions = due lines · gross = Σ their value · commission / paymentFee = Σ per-line breakdown (D3) ·
 *   refunds = Σ providerCost of refunds SENT in the week (D4), refundCount ·
 *   nabdiInvoice = the monthly Nabdi invoice deducted this week (D5) · cashCommission = Nabdi commission on Nabdi
 *   bookings paid at the clinic in the week (billed monthly, NOT deducted here: the detail note) ·
 *   netBeforeInvoice = gross − commission − fee − refunds · net = netBeforeInvoice − nabdiInvoice.
 */
export function weekTotals({ lines, refunds = [], nabdiInvoices = [], payments = [], week }) {
  const due = weekLines(lines, week)
  const gross = due.reduce((s, l) => s + l.amountHalalas, 0)
  const commission = due.reduce((s, l) => s + l.breakdown.commission, 0)
  const paymentFee = due.reduce((s, l) => s + l.breakdown.paymentFee, 0)
  const wr = refunds.filter((r) => refundWeek(r) === week)
  const refundTotal = wr.reduce((s, r) => s + r.effect.providerCost, 0)
  const inv = nabdiInvoices.filter((n) => n.deductWeek === week)
  const nabdiInvoice = inv.reduce((s, n) => s + n.amountHalalas, 0)
  const end = addDays(week, 6)
  const cashCommission = payments
    .filter((p) => isPaid(p) && p.payment === 'clinic' && p.channel === 'nabdi' && inDates(p.paidAt, week, end))
    .reduce((s, p) => s + Math.round(p.amountHalalas * RATES.commission.nabdi), 0)
  const base = settlementNet({ gross, commission, paymentFee, refunds: refundTotal })
  return {
    week, end, sessions: due.length, gross, commission, paymentFee, refunds: refundTotal, refundCount: wr.length,
    nabdiInvoice, nabdiInvoiceIds: inv.map((n) => n.id), cashCommission, netBeforeInvoice: base.net, net: base.net - nabdiInvoice,
  }
}

/**
 * Week status (map §5.3): not closed yet → collecting; closed with no transfer sent → closed; sent, not reached →
 * paying-today («تنصرف اليوم»); reached → paid («انصرفت»).
 */
export function weekStatus(week, transfer, now) {
  const { closesAt } = settlementWeek(week)
  if (ms(now) <= ms(closesAt)) return 'collecting'
  if (transfer?.reachedAt && ms(transfer.reachedAt) <= ms(now)) return 'paid'
  if (transfer?.sentAt && ms(transfer.sentAt) <= ms(now)) return 'paying-today'
  return 'closed'
}

/** The 4 transfer steps (closed → checked by Nabdi → sent to the bank (TRF ref) → reaches your account) with states. */
export function transferSteps(week, transfer, now) {
  const { closesAt } = settlementWeek(week)
  const at = [
    ms(now) > ms(closesAt) ? (transfer?.closedAt ?? closesAt) : null,
    transfer?.checkedAt ?? null,
    transfer?.sentAt ?? null,
    transfer?.reachedAt ?? null,
  ].map((t) => (t && ms(t) <= ms(now) ? t : null))
  const keys = ['closed', 'checked', 'sent', 'reached']
  const current = at.findIndex((t) => !t)
  return keys.map((key, i) => ({
    key, at: at[i], ref: key === 'sent' ? (transfer?.ref ?? null) : null,
    state: at[i] ? 'done' : i === current ? 'current' : 'upcoming',
  }))
}

/** TRF-<Hijri year>-<MMDD of the Hijri payday>-<seq4>: TRF-1448-0704-7731 for the week paid Sun 4 Rajab 1448. */
export function transferRef(week, seq) {
  const h = toHijri(settlementWeek(week).payday)
  return `TRF-${h.year}-${String(h.month).padStart(2, '0')}${String(h.day).padStart(2, '0')}-${String(seq).padStart(4, '0')}`
}

/** Sundays from `from` back `n` weeks: weeksBack('2026-12-13', 3) → ['2026-12-13', '2026-12-06', '2026-11-29']. */
export const weeksBack = (from, n) => Array.from({ length: n }, (_, i) => addDays(weekStart(from), -7 * i))

// ── Monthly Nabdi invoice (D5) ─────────────────────────────────────────────────────────────────────────────────────
/** [from, to] ISO dates of Hijri month m of year y. */
export function hijriMonthRange(y, m) {
  const from = fromHijri(y, m, 1)
  return { from, to: addDays(from, hijriMonthLength(y, m) - 1) }
}
/** The Hijri month before the one `iso` is in → { y, m }. */
export function previousHijriMonth(iso) {
  const h = toHijri(riyadhDate(iso))
  return h.month === 1 ? { y: h.year - 1, m: 12 } : { y: h.year, m: h.month - 1 }
}
/** 10% of every Nabdi booking paid at the clinic (cash or card) in the Hijri month (map §5.5). */
export function nabdiInvoiceAmount(payments, { y, m }) {
  const { from, to } = hijriMonthRange(y, m)
  return payments
    .filter((p) => isPaid(p) && p.payment === 'clinic' && p.channel === 'nabdi' && inDates(p.paidAt, from, to))
    .reduce((s, p) => s + Math.round(p.amountHalalas * RATES.commission.nabdi) - Math.round((p.refundedHalalas ?? 0) * RATES.commission.nabdi), 0)
}
/** NB-INV-1448-06 for Jumada II 1448. */
export const nabdiInvoiceId = ({ y, m }) => `NB-INV-${y}-${String(m).padStart(2, '0')}`
/**
 * Nabdi issues the month's invoice on the first Sunday after the month closes (with the weekly check), so it comes
 * off the settlement of the week it is issued in (paid the Sunday after): Jumada II 1448 → issued Sun 4 Rajab →
 * deducted from the 11 Rajab settlement (Statements badge «تنخصم من تسوية 11 رجب»).
 */
export function nabdiInvoiceSchedule({ y, m }) {
  const { to } = hijriMonthRange(y, m)
  const next = addDays(to, 1)
  const issuedOn = weekStart(next) === next ? next : addDays(weekStart(next), 7)
  return { issuedOn, deductWeek: issuedOn, payday: addDays(issuedOn, 7) }
}

// ── Statements (map §7.5) ──────────────────────────────────────────────────────────────────────────────────────────
/**
 * Default period of a statement type for `today` (Riyadh ISO date) → { from, to, label: { kind, … } }:
 *   weekly        last closed week (26 Jumada II → 3 Rajab)
 *   monthly / nabdi-invoice   last closed Hijri month (Jumada II 1448)
 *   vat           the Gregorian quarter of today (Q4 2026), up to today
 *   annual        the Gregorian year of today (2026), up to today
 *   refunds       last 3 months up to today
 */
export function statementRange(type, today) {
  const d = riyadhDate(today)
  if (type === 'weekly') {
    const start = addDays(weekStart(d), -7)
    return { from: start, to: addDays(start, 6), period: { kind: 'week', week: start } }
  }
  if (type === 'monthly' || type === 'nabdi-invoice') {
    const pm = previousHijriMonth(d)
    return { ...hijriMonthRange(pm.y, pm.m), period: { kind: 'hijri-month', ...pm } }
  }
  const [y, mo] = d.split('-').map(Number)
  if (type === 'vat') {
    const q = Math.floor((mo - 1) / 3) + 1
    const from = `${y}-${String((q - 1) * 3 + 1).padStart(2, '0')}-01`
    return { from, to: d, period: { kind: 'quarter', year: y, q } }
  }
  if (type === 'annual') return { from: `${y}-01-01`, to: d, period: { kind: 'year', year: y } }
  if (type === 'refunds') {
    const from = new Date(Date.UTC(y, mo - 4, Number(d.slice(8, 10)) + 1)).toISOString().slice(0, 10)
    return { from, to: d, period: { kind: 'last-3-months' } }
  }
  return null
}

/** Statement dialog validation → error key or null: required · invalidRange (from > to) · tooLong (> 366 days) · future. */
export function rangeError(from, to, today) {
  const re = /^\d{4}-\d{2}-\d{2}$/
  if (!re.test(from ?? '') || !re.test(to ?? '')) return 'rangeRequired'
  if (from > to) return 'invalidRange'
  if (to > riyadhDate(today)) return 'futureRange'
  if ((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86400000 + 1 > MAX_RANGE_DAYS) return 'tooLong'
  return null
}

// ── Revenue (Statements charts, D6) ────────────────────────────────────────────────────────────────────────────────
/** Chart group of a service (by id prefix / category): physio · homeNursing · clinic · lab · imaging. */
export function revenueGroup(service) {
  const id = service?.id ?? ''
  const cat = service?.category ?? ''
  if (id === 'svc-hhc-physio' || cat === 'physio') return 'physio'
  if (id === 'svc-hhc-sample' || cat === 'lab') return 'lab'
  if (cat === 'home-care') return 'homeNursing'
  if (cat === 'imaging') return 'imaging'
  return 'clinic'
}
/**
 * Revenue in [from, to] (service date = confirmation, else payment) from every paid payment (all channels and ways),
 * refunds subtracted (gross amounts) → { byService: [{ key, amount, share }], byChannel: [...], total }.
 * Bars: value / max (as drawn); share = of the total (map §2.3: percentages, if shown, are shares).
 */
export function revenueFor(payments, services, { from, to }) {
  const svc = new Map(services.map((s) => [s.id, s]))
  const byService = Object.fromEntries(REVENUE_GROUPS.map((k) => [k, 0]))
  const byChannel = Object.fromEntries(REVENUE_CHANNELS.map((k) => [k, 0]))
  for (const p of payments) {
    if (!isPaid(p)) continue
    for (const l of paymentLines(p)) {
      if (!inDates(l.confirmedAt ?? p.paidAt, from, to)) continue
      const amount = l.amountHalalas - (l.refundedHalalas ?? 0)
      if (amount <= 0) continue
      byService[revenueGroup(svc.get(l.serviceId ?? p.serviceId))] += amount
      byChannel[REVENUE_CHANNELS.includes(p.channel) ? p.channel : 'nabdi'] += amount
    }
  }
  const total = Object.values(byChannel).reduce((s, v) => s + v, 0)
  const rows = (obj, keys) => {
    const max = Math.max(1, ...keys.map((k) => obj[k]))
    return keys.map((k) => ({ key: k, amount: obj[k], ratio: obj[k] / max, share: total ? obj[k] / total : 0 }))
  }
  return { byService: rows(byService, REVENUE_GROUPS), byChannel: rows(byChannel, REVENUE_CHANNELS), total }
}

/** VAT inside a VAT-inclusive total (invoice «ضريبة القيمة المضافة 15%»). */
export const invoiceVat = (totalHalalas) => vatFromGross(totalHalalas)
