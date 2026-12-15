import { VAT_RATE, netFromGross, vatFromGross } from '@/lib/money'

/**
 * Nabdi commission and payment fees (brief §6b, Settings › Contract 2024:3482). Pure, halalas only.
 * Prices INCLUDE VAT 15%. Commission and fees are taken on the VAT-inclusive (gross) amount, as Figma shows:
 * 250.00 = 217.39 + VAT 32.61 → Nabdi 10% 25.00 + its VAT 15% 3.75 · payment 2.5% 6.25 + its VAT 15% 0.94 (0.9375 rounds
 * half up) → you earn 214.06 (v1.1 §6a.1: Nabdi charges 15% VAT on its commission AND on the payment fee, per line).
 *
 * Channels (one key everywhere: lists, filters, chips, reports, chart-1/2/3):
 *   nabdi   «احجز عن طريق نبضي» / Book through Nabdi
 *   online  own-website online booking
 *   walkin  walk-in / phone at the front desk
 * Payment: 'online' (MyFatoorah / Tamara through Nabdi) or 'clinic' (pay at clinic: QR code or cash).
 */
export const CHANNELS = ['nabdi', 'online', 'walkin']

/**
 * Review S8: the ONE source of the rates is the org contract in data (`org.commission`, Settings › Contract edits it in
 * Wave 6): server code reads it with `contractRates()` (src/lib/server/contract.js) and passes `rates` to every money
 * function here. DEFAULT_RATES is only the fallback of pure calls without a contract (unit tests, client previews).
 */
export const DEFAULT_RATES = {
  commission: { nabdi: 0.1, online: 0, walkin: 0 },
  nabdiPayAtClinic: 0.1, // Nabdi booking paid at the clinic → the monthly Nabdi invoice
  paymentFee: 0.025, // online payments only
}
/** @deprecated client previews only; server money reads the org contract (ratesOf). */
export const RATES = DEFAULT_RATES

/** The contract `org.commission` ({ nabdi, nabdiPayAtClinic, online, walkin, paymentFee }) → the rates shape. */
export function ratesOf(contract) {
  if (!contract || typeof contract !== 'object') return DEFAULT_RATES
  const num = (v, d) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 && v < 1 ? v : d)
  const c = DEFAULT_RATES.commission
  return {
    commission: { nabdi: num(contract.nabdi, c.nabdi), online: num(contract.online, c.online), walkin: num(contract.walkin, c.walkin) },
    nabdiPayAtClinic: num(contract.nabdiPayAtClinic, num(contract.nabdi, DEFAULT_RATES.nabdiPayAtClinic)),
    paymentFee: num(contract.paymentFee, DEFAULT_RATES.paymentFee),
  }
}
/** Commission rate of a channel + way of paying (a Nabdi booking paid at the clinic uses nabdiPayAtClinic). */
export const commissionRate = (channel, payment = 'online', rates = DEFAULT_RATES) =>
  channel === 'nabdi' && payment === 'clinic' ? (rates.nabdiPayAtClinic ?? rates.commission.nabdi) : (rates.commission[channel] ?? 0)

/** Round half up to the halala, symmetric for negatives (refunds mirror sales). */
const pct = (halalas, rate) => Math.sign(halalas) * Math.round(Math.abs(halalas) * rate)

/** 15% VAT Nabdi charges on a commission / fee amount (halalas, round half up, symmetric). */
export const feeVat = (halalas) => pct(halalas, VAT_RATE)

/**
 * The money of one paid amount (v1.1 §6a.1, per line, halalas, round half up).
 * - commission: Nabdi % of gross for the channel. A Nabdi booking paid at the clinic still owes 10%,
 *   billed on the monthly Nabdi invoice (`billedMonthly: true`) instead of coming off the settlement.
 * - commissionVat: 15% VAT on the commission (Nabdi's tax invoice; own settlement row).
 * - paymentFee: 2.5% of gross when paid online; 0 at the clinic. paymentFeeVat: 15% VAT on the fee.
 * - commissionWithVat / paymentFeeWithVat: the amount + its VAT (WeekTable columns «شامل الضريبة»).
 * - earn: gross − commission − commissionVat − paymentFee − paymentFeeVat («اللي يوصلك»). For a clinic-paid line the
 *   commission + its VAT go on the monthly Nabdi invoice; earn still shows what the provider keeps of the line.
 */
export function breakdown(grossHalalas, { channel = 'nabdi', payment = 'online', rates = DEFAULT_RATES } = {}) {
  if (!CHANNELS.includes(channel)) throw new Error(`unknown channel ${channel}`)
  const commission = pct(grossHalalas, commissionRate(channel, payment, rates))
  const commissionVat = feeVat(commission)
  const paymentFee = payment === 'online' ? pct(grossHalalas, rates.paymentFee) : 0
  const paymentFeeVat = feeVat(paymentFee)
  return {
    gross: grossHalalas,
    net: netFromGross(grossHalalas),
    vat: vatFromGross(grossHalalas),
    commission,
    commissionVat,
    commissionWithVat: commission + commissionVat,
    paymentFee,
    paymentFeeVat,
    paymentFeeWithVat: paymentFee + paymentFeeVat,
    billedMonthly: payment === 'clinic' && commission !== 0,
    earn: grossHalalas - commission - commissionVat - paymentFee - paymentFeeVat,
  }
}

const SUM_KEYS = ['gross', 'commission', 'commissionVat', 'commissionWithVat', 'paymentFee', 'paymentFeeVat', 'paymentFeeWithVat', 'earn']
/** Sum breakdowns of several lines ([{ gross, channel, payment }]): per-line rounding, then summed (lines are the unit). */
export function sumBreakdowns(lines, rates = DEFAULT_RATES) {
  const zero = Object.fromEntries(SUM_KEYS.map((k) => [k, 0]))
  return lines.map((l) => breakdown(l.gross, { rates, ...l })).reduce((s, b) => Object.fromEntries(SUM_KEYS.map((k) => [k, s[k] + b[k]])), zero)
}

/** Pro rata share of `part` for `amount` out of `gross` (half up). */
const share = (part, amount, gross) => (gross ? Math.round(((part ?? 0) * amount) / gross) : 0)

/**
 * Refund of `amountHalalas` out of a payment whose breakdown is `original`.
 * The Nabdi commission is returned pro rata and so is the VAT on it (v1.1 §6a.1); payment fees are NOT returned and
 * their VAT stays with the fee (brief §6b).
 * Returns { amount, commissionReturned, commissionVatReturned, feeKept, feeVatKept, providerCost } — providerCost is
 * what leaves the provider's settlement: amount − commissionReturned − commissionVatReturned.
 */
export function refundEffect(amountHalalas, original) {
  if (amountHalalas <= 0 || amountHalalas > original.gross) throw new Error('refund out of range')
  const commissionReturned = share(original.commission, amountHalalas, original.gross)
  const commissionVatReturned = share(original.commissionVat ?? feeVat(original.commission), amountHalalas, original.gross)
  return {
    amount: amountHalalas,
    commissionReturned,
    commissionVatReturned,
    feeKept: share(original.paymentFee, amountHalalas, original.gross),
    feeVatKept: share(original.paymentFeeVat ?? feeVat(original.paymentFee), amountHalalas, original.gross),
    providerCost: amountHalalas - commissionReturned - commissionVatReturned,
  }
}

/**
 * Where each line's money goes (brief §6b): online-paid lines flow through the weekly settlement (commission and fee
 * taken off); clinic-paid lines never touch it — the clinic already holds the cash, and a Nabdi booking's 10%
 * commission is added to the monthly Nabdi invoice instead.
 */
export function splitForSettlement(lines, rates = DEFAULT_RATES) {
  const online = lines.filter((l) => (l.payment ?? 'online') !== 'clinic')
  const clinic = lines.filter((l) => l.payment === 'clinic')
  const inv = sumBreakdowns(clinic, rates)
  return { settlement: sumBreakdowns(online, rates), monthlyInvoice: inv.commission, monthlyInvoiceVat: inv.commissionVat }
}
