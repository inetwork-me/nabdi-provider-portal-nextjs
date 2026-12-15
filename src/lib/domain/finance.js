import { addDays, fromHijri, hijriMonthLength, toHijri } from '@/lib/dates'
import { vatFromGross } from '@/lib/money'
import { DEFAULT_RATES, breakdown, commissionRate, feeVat } from './commission'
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
 * Commission / fee per line from the channel rules (D3, commission.breakdown) — never 10% of a total. v1.1 §6a.1: 15% VAT
 * on the commission and on the fee, per line (breakdown.commissionVat / paymentFeeVat), summed per week.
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

const payOpts = (p, rates) => ({ channel: p.channel ?? 'nabdi', payment: p.payment === 'clinic' ? 'clinic' : 'online', rates })
/**
 * The session lines of a payment: [{ paymentId, no, amountHalalas (what the line SETTLES on), paidHalalas (the line as
 * paid), heldRefundedHalalas, refundedHalalas, confirmedAt, settleWeek, label?, serviceId, breakdown }]. Single-session
 * rows give one line from the row itself.
 * Review B1: money refunded while the line was still HELD never reaches the provider: the line settles on
 * paid − heldRefunded only, and commission / fee / earn are recomputed on that remainder (§6b, contract `rates`).
 */
export function paymentLines(p, rates = DEFAULT_RATES) {
  const opts = payOpts(p, rates)
  const one = (l, no, serviceId) => {
    const paid = l.amountHalalas
    const heldRefunded = Math.min(paid, l.heldRefundedHalalas ?? 0)
    const settle = paid - heldRefunded
    return {
      paymentId: p.id, no, amountHalalas: settle, paidHalalas: paid, heldRefundedHalalas: heldRefunded, confirmedAt: l.confirmedAt ?? null,
      settleWeek: l.settleWeek ?? (l.confirmedAt ? weekStart(l.confirmedAt) : null), refundedHalalas: l.refundedHalalas ?? 0, label: l.label ?? null,
      serviceId, breakdown: breakdown(settle, opts),
    }
  }
  if (Array.isArray(p.lines) && p.lines.length) return p.lines.map((l) => one(l, l.no, l.serviceId ?? p.serviceId ?? null))
  return [one(p, 1, p.serviceId ?? null)]
}

/** A line refunded in full (held or after confirmation) never settles and can't be confirmed. */
export const lineFullyRefunded = (l) => (l.refundedHalalas ?? 0) >= (l.paidHalalas ?? l.amountHalalas)

/** held | confirmed | partly-refunded | refunded. A held line refunded in full is 'refunded' (it never settles). */
export function lineState(line) {
  const refunded = line.refundedHalalas ?? 0
  if (refunded >= (line.paidHalalas ?? line.amountHalalas)) return 'refunded'
  if (!line.confirmedAt) return 'held'
  return refunded > 0 ? 'partly-refunded' : 'confirmed'
}

/** Every settlement line of the payments (online, paid), flattened, with the payment fields the reads need. */
export function settlementLines(payments, rates = DEFAULT_RATES) {
  const out = []
  for (const p of payments) if (settles(p)) for (const l of paymentLines(p, rates)) out.push({ ...l, payment: p, state: lineState(l) })
  return out
}

/** Lines due in the week starting `week` (Sunday ISO): confirmed in that week with something left to settle, newest first. */
export const weekLines = (lines, week) =>
  lines.filter((l) => l.confirmedAt && l.settleWeek === week && l.amountHalalas > 0).sort((a, b) => ms(b.confirmedAt) - ms(a.confirmedAt))

/** Held money = Σ unconfirmed, not-refunded part of paid online lines (D7). → { amount, count } (held + prepaid together) */
export function heldTotal(lines) {
  const { held, prepaid } = heldSplit(lines)
  return { amount: held.amount + prepaid.amount, count: held.count + prepaid.count }
}

/**
 * v1.1 §6a.2 (lead decision 4): the money paid online and not code-confirmed yet, split by the session time.
 *   held    «محجوز لزيارات خلصت»: the session time is ≤ now (the visit / appointment is done, the patient hasn't
 *           confirmed with the code yet);
 *   prepaid «مدفوع مقدّم لمواعيد جاية»: the session is still ahead — or has no scheduled time (case-plan sessions,
 *           rows without a booking / visit).
 * `sessionAt(line)` → ISO datetime | null (the server resolves it from bookings / visits); `now` ISO. Refunded parts
 * never count. Lines are settlementLines (online, paid). → { held: { amount, count }, prepaid: { amount, count } }
 */
export function heldSplit(lines, { now = null, sessionAt = () => null } = {}) {
  const held = { amount: 0, count: 0 }
  const prepaid = { amount: 0, count: 0 }
  for (const l of lines) {
    if (l.confirmedAt) continue
    const rest = (l.paidHalalas ?? l.amountHalalas) - (l.refundedHalalas ?? 0)
    if (rest <= 0) continue
    const at = sessionAt(l)
    const bucket = now && at && ms(at) <= ms(now) ? held : prepaid
    bucket.amount += rest
    bucket.count++
  }
  return { held, prepaid }
}

// ── Refunds ────────────────────────────────────────────────────────────────────────────────────────────────────────
/** Refundable rest of a payment (gross − already refunded). 0 for unpaid rows. */
export const refundable = (p) => (isPaid(p) ? Math.max(0, p.amountHalalas - (p.refundedHalalas ?? 0)) : 0)

/**
 * How a refund of `amount` out of payment `p` is applied and what it costs the provider (D4 + lead):
 *   - money still HELD (lines not confirmed yet) is taken first, from the last line back: it was never paid out, so it
 *     costs the provider nothing (Nabdi takes no commission on it; it simply leaves the held pool). It is recorded per
 *     line as `heldRefundedHalalas`: when the line is confirmed later it settles only on the remainder (review B1), and
 *     the payment fee is then taken on the remainder only (feeKept counts the settled part);
 *   - the rest comes out of CONFIRMED lines (settled or due): the Nabdi commission on that part is returned pro rata,
 *     the payment fee is not (brief §6b); v1.1: the VAT on the returned commission comes back with it (pro rata), the
 *     fee's VAT stays with the fee → providerCost = settled part − commission returned − its VAT. It comes off the
 *     settlement of the week the refund is sent (`sentAt`), D4.
 *   - clinic-paid money: handed back at the clinic; no settlement effect (a Nabdi booking's commission adjustment goes on
 *     the monthly Nabdi invoice, not built) → providerCost = amount (the clinic hands back the cash it holds), settles: false.
 * → { amount, heldPart, settledPart, commissionReturned, commissionVatReturned, feeKept, feeVatKept, providerCost, settles,
 *     lines: [{ no, refundedHalalas, heldRefundedHalalas }] }
 */
export function refundPlan(p, amount, rates = DEFAULT_RATES) {
  if (!(amount > 0) || amount > refundable(p)) throw new Error('refund out of range')
  const lines = paymentLines(p, rates).map((l) => ({ ...l }))
  const out = () => lines.map(({ no, refundedHalalas, heldRefundedHalalas }) => ({ no, refundedHalalas, heldRefundedHalalas }))
  const left0 = (l) => l.paidHalalas - l.refundedHalalas
  if (p.payment === 'clinic') {
    let left = amount
    for (const l of [...lines].reverse()) { const t = Math.min(left, left0(l)); l.refundedHalalas += t; left -= t }
    return { amount, heldPart: 0, settledPart: amount, commissionReturned: 0, commissionVatReturned: 0, feeKept: 0, feeVatKept: 0, providerCost: amount, settles: false, lines: out() }
  }
  let left = amount
  let heldPart = 0
  for (const l of [...lines].reverse()) {
    if (l.confirmedAt || left <= 0) continue
    const t = Math.min(left, left0(l))
    l.refundedHalalas += t; l.heldRefundedHalalas += t; left -= t; heldPart += t
  }
  let settledPart = 0
  let commissionReturned = 0
  let commissionVatReturned = 0
  let feeKept = 0
  let feeVatKept = 0
  const share = (v, t, g) => (g ? Math.round((v * t) / g) : 0)
  for (const l of [...lines].reverse()) {
    if (!l.confirmedAt || left <= 0) continue
    const t = Math.min(left, left0(l))
    if (t <= 0) continue
    // Pro rata of what the line settled on (its remainder after held refunds): commission + its VAT back, fee + its VAT kept.
    const b = l.breakdown
    commissionReturned += share(b.commission, t, b.gross)
    commissionVatReturned += share(b.commissionVat, t, b.gross)
    feeKept += share(b.paymentFee, t, b.gross)
    feeVatKept += share(b.paymentFeeVat, t, b.gross)
    l.refundedHalalas += t; left -= t; settledPart += t
  }
  return {
    amount, heldPart, settledPart, commissionReturned, commissionVatReturned, feeKept, feeVatKept,
    providerCost: settledPart - commissionReturned - commissionVatReturned, settles: true, lines: out(),
  }
}

/**
 * The line to confirm next on a multi-session row: `no` when given, else the first line not confirmed yet and not
 * refunded in full (review B1: a fully refunded session is never confirmed / settled). null when none.
 */
export function nextConfirmableLine(p, no = null) {
  const lines = paymentLines(p)
  const ok = (l) => !l.confirmedAt && !lineFullyRefunded(l)
  if (no != null) return lines.find((l) => l.no === no && ok(l)) ?? null
  return lines.find(ok) ?? null
}
/** A single-session row can be confirmed (paid, not yet confirmed, not refunded in full). */
export const rowConfirmable = (p) => isPaid(p) && !p.confirmedAt && (p.refundedHalalas ?? 0) < p.amountHalalas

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
 *   sessions = due lines · gross = Σ their value · commission / paymentFee = Σ per-line breakdown (D3) · commissionVat /
 *   paymentFeeVat = Σ per-line 15% VAT (v1.1 §6a.1) · commissionWithVat / paymentFeeWithVat = amount + its VAT (WeekTable) ·
 *   refunds = Σ providerCost of refunds SENT in the week (D4), refundCount ·
 *   nabdiInvoice = the monthly Nabdi invoice deducted this week, commission + its VAT (D5, lead decision 2) ·
 *   cashCommission (+ cashCommissionVat) = Nabdi commission on Nabdi bookings paid at the clinic in the week (billed
 *   monthly, NOT deducted here: the detail note) ·
 *   netBeforeInvoice = gross − commission − its VAT − fee − its VAT − refunds · net = netBeforeInvoice − nabdiInvoice.
 */
export function weekTotals({ lines, refunds = [], nabdiInvoices = [], payments = [], week, rates = DEFAULT_RATES, clip = null, branchIds = null }) {
  // clip { from, to }: only the money dated inside (monthly / annual statements split a cross-month week, review S11).
  // branchIds: a branch-scoped admin sees their branches' money only (review S6 / Q4); null = the whole hospital.
  const inClip = (t) => !clip || inDates(t, clip.from, clip.to)
  const inBranch = (b) => !branchIds || branchIds.includes(b)
  const due = weekLines(lines, week).filter((l) => inClip(l.confirmedAt) && inBranch(l.payment?.branchId))
  const gross = due.reduce((s, l) => s + l.amountHalalas, 0)
  const sum = (k) => due.reduce((s, l) => s + l.breakdown[k], 0)
  const commission = sum('commission')
  const commissionVat = sum('commissionVat')
  const paymentFee = sum('paymentFee')
  const paymentFeeVat = sum('paymentFeeVat')
  const wr = refunds.filter((r) => refundWeek(r) === week && inClip(r.sentAt ?? r.createdAt) && inBranch(r.branchId))
  const refundTotal = wr.reduce((s, r) => s + r.effect.providerCost, 0)
  const inv = nabdiInvoices.filter((n) => n.deductWeek === week && inClip(n.deductWeek))
  const nabdiInvoice = inv.reduce((s, n) => s + (branchIds ? branchIds.reduce((a, b) => a + (n.byBranch?.[b] ?? 0), 0) : n.amountHalalas), 0)
  const end = addDays(week, 6)
  const cash = payments
    .filter((p) => isPaid(p) && p.payment === 'clinic' && p.channel === 'nabdi' && inDates(p.paidAt, week, end) && inClip(p.paidAt) && inBranch(p.branchId))
    .map((p) => Math.round(p.amountHalalas * commissionRate('nabdi', 'clinic', rates)))
  const cashCommission = cash.reduce((s, v) => s + v, 0)
  const cashCommissionVat = cash.reduce((s, v) => s + feeVat(v), 0)
  const base = settlementNet({ gross, commission, commissionVat, paymentFee, paymentFeeVat, refunds: refundTotal })
  return {
    week, end, sessions: due.length, gross, commission, commissionVat, commissionWithVat: commission + commissionVat,
    paymentFee, paymentFeeVat, paymentFeeWithVat: paymentFee + paymentFeeVat, refunds: refundTotal, refundCount: wr.length,
    nabdiInvoice, nabdiInvoiceIds: inv.map((n) => n.id), cashCommission, cashCommissionVat, netBeforeInvoice: base.net, net: base.net - nabdiInvoice,
  }
}

/**
 * Clipped week rows of the period [from, to] (review S11): each settlement week overlapping the period counts only the
 * money dated inside it (lines by confirmation, refunds by sent date, the Nabdi invoice by its deduction week), so two
 * consecutive monthly statements never count a boundary week twice. → { weeks: [weekTotals + clipped], totals }
 */
export function periodTotals({ lines, refunds = [], nabdiInvoices = [], payments = [], from, to, rates = DEFAULT_RATES, branchIds = null }) {
  const weeks = []
  for (let w = weekStart(from); w <= to; w = addDays(w, 7)) {
    weeks.push({ ...weekTotals({ lines, refunds, nabdiInvoices, payments, week: w, rates, branchIds, clip: { from, to } }), clipped: w < from || addDays(w, 6) > to })
  }
  const keys = ['sessions', 'gross', 'commission', 'commissionVat', 'commissionWithVat', 'paymentFee', 'paymentFeeVat', 'paymentFeeWithVat', 'refunds', 'refundCount', 'nabdiInvoice', 'cashCommission', 'cashCommissionVat', 'netBeforeInvoice', 'net']
  const totals = Object.fromEntries(keys.map((k) => [k, weeks.reduce((n, x) => n + x[k], 0)]))
  return { weeks, totals }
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
/**
 * 10% (contract nabdiPayAtClinic) of every Nabdi booking paid at the clinic (cash or card) in the Hijri month (map §5.5),
 * less the commission on cash handed back BEFORE the invoice was issued (`issuedAt`; a later cash refund doesn't change an
 * issued invoice), plus 15% VAT on that commission (v1.1 lead decision 2; per payment, like settlement lines).
 * → { amount (commission + VAT = what comes off the settlement), commission, vat, count, byBranch (incl. VAT) }
 */
export function nabdiInvoiceTotals(payments, { y, m }, { rates = DEFAULT_RATES, refunds = [], issuedAt = null } = {}) {
  const { from, to } = hijriMonthRange(y, m)
  const rate = commissionRate('nabdi', 'clinic', rates)
  const before = (r) => !issuedAt || ms(r.createdAt) < ms(issuedAt)
  const byBranch = {}
  let commission = 0
  let vat = 0
  let count = 0
  for (const p of payments) {
    if (!(isPaid(p) && p.payment === 'clinic' && p.channel === 'nabdi' && inDates(p.paidAt, from, to))) continue
    const back = issuedAt ? refunds.filter((r) => r.paymentId === p.id && before(r)).reduce((s, r) => s + r.amountHalalas, 0) : (p.refundedHalalas ?? 0)
    const c = Math.round(p.amountHalalas * rate) - Math.round(back * rate)
    const v = feeVat(c)
    commission += c
    vat += v
    count++
    byBranch[p.branchId] = (byBranch[p.branchId] ?? 0) + c + v
  }
  return { amount: commission + vat, commission, vat, count, byBranch }
}
export const nabdiInvoiceAmount = (payments, month, o) => nabdiInvoiceTotals(payments, month, o).amount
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

/** Invoice state by its dates: 'due' until the settlement it comes off is paid (payday), then 'paid' (review S9). */
export const nabdiInvoiceStatus = (n, today) => (riyadhDate(today) >= n.payday ? 'paid' : 'due')

/**
 * Review Q5: the monthly Nabdi invoices, generated deterministically for EVERY completed Hijri month that has Nabdi
 * bookings paid at the clinic (issued on the first Sunday after the month, 06:00; deducted from that week's settlement,
 * D5). A stored row (data `nabdiInvoices`) keeps its issued amount; otherwise the amount is computed from the payments
 * (refunds after the issue don't change it). Only invoices already issued by `now` are returned, oldest first.
 * → [{ id, month, from, to, amountHalalas (commission + VAT, deducted), commissionHalalas, vatHalalas, paymentsCount, byBranch,
 *      issuedAt, deductWeek, payday, status due|paid }]
 */
export function nabdiInvoicesFor({ payments, refunds = [], stored = [], now, rates = DEFAULT_RATES }) {
  const today = riyadhDate(now)
  const months = new Set(stored.map((n) => `${n.month.y}-${n.month.m}`))
  for (const p of payments) {
    if (isPaid(p) && p.payment === 'clinic' && p.channel === 'nabdi' && p.paidAt) {
      const h = toHijri(riyadhDate(p.paidAt))
      months.add(`${h.year}-${h.month}`)
    }
  }
  const out = []
  for (const key of months) {
    const [y, m] = key.split('-').map(Number)
    const sched = nabdiInvoiceSchedule({ y, m })
    const issuedAt = `${sched.issuedOn}T06:00:00+03:00`
    if (ms(issuedAt) > ms(now)) continue
    const { from, to } = hijriMonthRange(y, m)
    const s = stored.find((n) => n.month?.y === y && n.month?.m === m)
    const calc = nabdiInvoiceTotals(payments, { y, m }, { rates, refunds, issuedAt: s?.issuedAt ?? issuedAt })
    if (!s && calc.amount <= 0) continue
    const row = {
      id: s?.id ?? nabdiInvoiceId({ y, m }), month: { y, m }, from, to, amountHalalas: s?.amountHalalas ?? calc.amount,
      commissionHalalas: s?.commissionHalalas ?? calc.commission, vatHalalas: s?.vatHalalas ?? calc.vat,
      paymentsCount: s?.paymentsCount ?? calc.count, byBranch: calc.byBranch, issuedAt: s?.issuedAt ?? issuedAt,
      deductWeek: s?.deductWeek ?? sched.deductWeek, payday: s?.payday ?? sched.payday,
    }
    out.push({ ...row, status: nabdiInvoiceStatus(row, today) })
  }
  return out.sort((a, b) => a.from.localeCompare(b.from))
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
      const amount = l.paidHalalas - (l.refundedHalalas ?? 0)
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
