// Client preview of a refund's effect (same rule as refundPlan in src/lib/domain/finance.js, D4), built from the
// `finance/refund` check answer { refundable, gross, commission, feeRate, gateway, etaKey, method, preview(full) }:
// held money is taken first and costs the provider 0; the confirmed part costs `settled − commission returned pro rata`;
// the payment fee is kept (not returned). Payments taken at the clinic: no gateway, the whole amount is the cost.
export function refundEffect(check, amount) {
  if (!check || !(amount > 0)) return null
  if (check.gateway === 'clinic') return { amount, heldPart: 0, settledPart: amount, commissionReturned: 0, feeKept: 0, providerCost: amount }
  const heldPart = Math.min(amount, check.preview?.heldPart ?? 0)
  const settledPart = amount - heldPart
  const commissionReturned = settledPart ? Math.round((check.commission * settledPart) / check.gross) : 0
  const fee = Math.round(check.gross * (check.feeRate ?? 0))
  const feeKept = Math.round((fee * amount) / check.gross)
  return { amount, heldPart, settledPart, commissionReturned, feeKept, providerCost: settledPart - commissionReturned }
}

/** «180.00» / «1,250» / «١٨٠» → halalas (NaN when not a number). */
export function parseAmount(text) {
  const s = String(text ?? '')
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[,\s٬]/g, '')
    .replace('٫', '.')
  if (!/^\d+(\.\d{0,2})?$/.test(s)) return NaN
  return Math.round(Number(s) * 100)
}
