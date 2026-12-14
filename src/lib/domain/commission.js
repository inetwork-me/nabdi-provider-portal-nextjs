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

export const RATES = {
  commission: { nabdi: 0.1, online: 0, walkin: 0 },
  paymentFee: 0.025, // online payments only
}

/** Round half up to the halala, symmetric for negatives (refunds mirror sales). */
const pct = (halalas, rate) => Math.sign(halalas) * Math.round(Math.abs(halalas) * rate)

/**
 * The money of one paid amount.
 * - commission: Nabdi % of gross for the channel. A Nabdi booking paid at the clinic still owes 10%,
 *   billed on the monthly Nabdi invoice (`billedMonthly: true`) instead of coming off the settlement.
 * - paymentFee: 2.5% of gross when paid online; 0 at the clinic.
 * - earn: gross − commission − paymentFee («اللي يوصلك»).
 */
export function breakdown(grossHalalas, { channel = 'nabdi', payment = 'online' } = {}) {
  if (!CHANNELS.includes(channel)) throw new Error(`unknown channel ${channel}`)
  const commission = pct(grossHalalas, RATES.commission[channel])
  const paymentFee = payment === 'online' ? pct(grossHalalas, RATES.paymentFee) : 0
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
export function sumBreakdowns(lines) {
  return lines.map((l) => breakdown(l.gross, l)).reduce(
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
export function splitForSettlement(lines) {
  const online = lines.filter((l) => (l.payment ?? 'online') !== 'clinic')
  const clinic = lines.filter((l) => l.payment === 'clinic')
  return { settlement: sumBreakdowns(online), monthlyInvoice: sumBreakdowns(clinic).commission }
}
