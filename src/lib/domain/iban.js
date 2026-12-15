/**
 * Saudi IBANs (Wave 6 Q31): «SA» + 22 digits (2 check digits + 2-digit bank code + 18-digit account), ISO 13616 mod-97 = 1.
 * The bank comes from digits 5–6. Pure; used by the Change bank dialog (live «البنك: …») and settings/bank-change.
 */
export const SAUDI_BANKS = {
  10: { ar: 'البنك الأهلي السعودي', en: 'Saudi National Bank' },
  80: { ar: 'مصرف الراجحي', en: 'Al Rajhi Bank' },
  20: { ar: 'بنك الرياض', en: 'Riyad Bank' },
  45: { ar: 'البنك السعودي الأول', en: 'Saudi Awwal Bank (SAB)' },
  '05': { ar: 'مصرف الإنماء', en: 'Alinma Bank' },
  15: { ar: 'بنك البلاد', en: 'Bank Albilad' },
  55: { ar: 'البنك السعودي الفرنسي', en: 'Banque Saudi Fransi' },
  30: { ar: 'البنك العربي الوطني', en: 'Arab National Bank' },
  60: { ar: 'بنك الجزيرة', en: 'Bank AlJazira' },
  65: { ar: 'البنك السعودي للاستثمار', en: 'Saudi Investment Bank' },
}

/** Spaces / dashes out, upper case, Arabic-Indic digits → Latin. */
export function normalizeIban(text) {
  return String(text ?? '')
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x6f0))
    .replace(/[\s‎‏‪-‮⁦-⁩-]/g, '')
    .toUpperCase()
}

/** ISO 13616 remainder of an IBAN (letters → 10…35, first 4 chars moved to the end). */
export function ibanMod97(iban) {
  const s = iban.slice(4) + iban.slice(0, 4)
  let rem = 0
  for (const ch of s) {
    const v = /[A-Z]/.test(ch) ? String(ch.charCodeAt(0) - 55) : ch
    for (const d of v) rem = (rem * 10 + Number(d)) % 97
  }
  return rem
}

/** Check digits for «SA??» + bban (20 digits). */
export function ibanCheckDigits(bban, country = 'SA') {
  const rem = ibanMod97(`${country}00${bban}`)
  return String(98 - rem).padStart(2, '0')
}

/**
 * validateIban(text) → { ok: true, iban, bankCode, bank } | { ok: false, error: 'ibanInvalid' | 'notSaudi' }.
 * A non-SA country prefix → notSaudi; wrong length / characters / mod-97 → ibanInvalid; an unknown bank code → ibanInvalid.
 */
export function validateIban(text) {
  const iban = normalizeIban(text)
  if (/^[A-Z]{2}/.test(iban) && !iban.startsWith('SA')) return { ok: false, error: 'notSaudi' }
  if (!/^SA\d{22}$/.test(iban)) return { ok: false, error: 'ibanInvalid' }
  if (ibanMod97(iban) !== 1) return { ok: false, error: 'ibanInvalid' }
  const bankCode = iban.slice(4, 6)
  const bank = SAUDI_BANKS[bankCode] ?? null
  if (!bank) return { ok: false, error: 'ibanInvalid' }
  return { ok: true, iban, bankCode, bank }
}

/** «SA35 1000 0000 1234 5678 9012» (groups of 4). */
export const formatIban = (iban) => normalizeIban(iban).replace(/(.{4})/g, '$1 ').trim()
/** «SA•• •••• •••• •••• 4417» (as Finance and Settings draw it). */
export const maskIban = (iban) => `SA•• •••• •••• •••• ${normalizeIban(iban).slice(-4)}`
export const last4Of = (iban) => normalizeIban(iban).slice(-4)
