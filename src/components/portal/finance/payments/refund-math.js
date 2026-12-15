// Client preview of a refund's effect, read from the server's plan: the `finance/refund` check answers
// { refundable, gross, commission, feeRate, gateway, etaKey, method, preview } where `preview` = refundPlan(payment, the
// whole refundable rest) (D4 + review B1). Held money is taken first and costs 0; the settled part costs its amount minus
// the commission (and its 15% VAT, v1.1) returned pro rata; the payment fee (and its VAT) is kept on the SETTLED part
// only. A partial amount scales the
// server's settled figures (same lines, same order). Clinic payments: no gateway, the whole amount is the cost.
export function refundEffect(check, amount) {
  if (!check || !(amount > 0)) return null
  const pv = check.preview
  if (!pv) return null
  if (check.gateway === 'clinic' || pv.settles === false) return { amount, heldPart: 0, settledPart: amount, commissionReturned: 0, commissionVatReturned: 0, feeKept: 0, feeVatKept: 0, providerCost: amount }
  if (amount >= pv.amount) {
    return {
      amount: pv.amount, heldPart: pv.heldPart, settledPart: pv.settledPart, commissionReturned: pv.commissionReturned, commissionVatReturned: pv.commissionVatReturned ?? 0,
      feeKept: pv.feeKept, feeVatKept: pv.feeVatKept ?? 0, providerCost: pv.providerCost,
    }
  }
  const heldPart = Math.min(amount, pv.heldPart ?? 0)
  const settledPart = amount - heldPart
  const share = (v) => (pv.settledPart ? Math.round(((v ?? 0) * settledPart) / pv.settledPart) : 0)
  const commissionReturned = share(pv.commissionReturned)
  const commissionVatReturned = share(pv.commissionVatReturned)
  return { amount, heldPart, settledPart, commissionReturned, commissionVatReturned, feeKept: share(pv.feeKept), feeVatKept: share(pv.feeVatKept), providerCost: settledPart - commissionReturned - commissionVatReturned }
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
