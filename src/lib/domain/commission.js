import { netFromGross, vatFromGross } from '@/lib/money'

/**
 * Nabdi commission and payment fees (brief §6b, Settings › Contract 2024:3482). Pure, halalas only.
 * Prices INCLUDE VAT 15%. Commission and fees are taken on the VAT-inclusive (gross) amount, as Figma shows:
 * 250.00 = 217.39 + VAT 32.61 → Nabdi 10% 25.00 · payment 2.5% 6.25 → you earn 218.75.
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

/**
 * The money of one paid amount.
 * - commission: Nabdi % of gross for the channel. A Nabdi booking paid at the clinic still owes 10%,
 *   billed on the monthly Nabdi invoice (`billedMonthly: true`) instead of coming off the settlement.
 * - paymentFee: 2.5% of gross when paid online; 0 at the clinic.
 * - earn: gross − commission − paymentFee («اللي يوصلك»).
 */
export function breakdown(grossHalalas, { channel = 'nabdi', payment = 'online', rates = DEFAULT_RATES } = {}) {
  if (!CHANNELS.includes(channel)) throw new Error(`unknown channel ${channel}`)
  const commission = pct(grossHalalas, commissionRate(channel, payment, rates))
  const paymentFee = payment === 'online' ? pct(grossHalalas, rates.paymentFee) : 0
  return {
    gross: grossHalalas,
    net: netFromGross(grossHalalas),
    vat: vatFromGross(grossHalalas),
    commission,
    paymentFee,
    billedMonthly: payment === 'clinic' && commission !== 0,
    earn: grossHalalas - commission - paymentFee,
  }
}

/** Sum breakdowns of several lines ([{ gross, channel, payment }]). */
export function sumBreakdowns(lines, rates = DEFAULT_RATES) {
  return lines.map((l) => breakdown(l.gross, { rates, ...l })).reduce(
    (s, b) => ({
      gross: s.gross + b.gross,
      commission: s.commission + b.commission,
      paymentFee: s.paymentFee + b.paymentFee,
      earn: s.earn + b.earn,
    }),
    { gross: 0, commission: 0, paymentFee: 0, earn: 0 },
  )
}

/**
 * Refund of `amountHalalas` out of a payment whose breakdown is `original`.
 * The Nabdi commission is returned pro rata; payment fees are NOT returned (brief §6b).
 * Returns { amount, commissionReturned, feeKept, providerCost } — providerCost is what leaves the provider's
 * settlement: amount − commissionReturned.
 */
export function refundEffect(amountHalalas, original) {
  if (amountHalalas <= 0 || amountHalalas > original.gross) throw new Error('refund out of range')
  const commissionReturned = Math.round((original.commission * amountHalalas) / original.gross)
  return {
    amount: amountHalalas,
    commissionReturned,
    feeKept: Math.round((original.paymentFee * amountHalalas) / original.gross),
    providerCost: amountHalalas - commissionReturned,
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
  return { settlement: sumBreakdowns(online, rates), monthlyInvoice: sumBreakdowns(clinic, rates).commission }
}
