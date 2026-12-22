/**
 * Saudi number plates (v1.2 vehicles; DS Plate 151:725). A plate = 3 Arabic letters + up to 4 Latin digits. The Latin
 * letters are DERIVED from the Arabic ones (never stored), with the official KSA map below. A plate is a physical
 * object: the number is on the left and the letters on the right in both languages (the Plate component never mirrors).
 */
export const PLATE_LATIN = {
  'أ': 'A', 'ب': 'B', 'ح': 'J', 'د': 'D', 'ر': 'R', 'س': 'S', 'ص': 'X', 'ط': 'T', 'ع': 'E',
  'ق': 'G', 'ك': 'K', 'ل': 'L', 'م': 'Z', 'ن': 'N', 'ه': 'H', 'و': 'U', 'ى': 'V',
}
/** Forms people type for the same plate letter → the plate letter (ا/إ/آ → أ, ي → ى, ة → ه). */
const ALIASES = { 'ا': 'أ', 'إ': 'أ', 'آ': 'أ', 'ي': 'ى', 'ة': 'ه' }
export const PLATE_LETTERS = Object.keys(PLATE_LATIN)

/** «رسع» / «ر س ع» / «ر-س-ع» → ['ر','س','ع'] (aliases folded); null when any letter isn't a plate letter or not 1–3. */
export function plateLetters(input) {
  const chars = [...String(input ?? '').replace(/[\s\-_.·]/g, '')].map((c) => ALIASES[c] ?? c)
  if (chars.length < 1 || chars.length > 3 || chars.some((c) => !PLATE_LATIN[c])) return null
  return chars
}
/** Stored form: letters spaced «ر س ع». null when invalid. */
export function normalizeLetters(input) {
  const l = plateLetters(input)
  return l ? l.join(' ') : null
}
/** «ر س ع» → "R S E" (spaced, same order: the plate reads the letters right to left in Arabic, left to right in Latin). */
export function latinOf(letters) {
  const l = plateLetters(letters)
  return l ? l.map((c) => PLATE_LATIN[c]).join(' ') : ''
}
/** Plate number: 1–4 Latin digits (Arabic-Indic digits are converted). null when invalid. */
export function normalizePlateNumber(input) {
  const d = String(input ?? '').trim().replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 0x0660))
  return /^\d{1,4}$/.test(d) ? d : null
}
/** { letters, number } valid? */
export const isPlate = (p) => Boolean(p && normalizeLetters(p.letters) && normalizePlateNumber(p.number))
/** Same plate (search, duplicates): letters and number compared normalised. */
export const samePlate = (a, b) => isPlate(a) && isPlate(b) && normalizeLetters(a.letters) === normalizeLetters(b.letters) && normalizePlateNumber(a.number) === normalizePlateNumber(b.number)
/** Text a plate search matches: the number, the Arabic letters (with and without spaces) and the Latin letters. */
export function plateSearchText(p) {
  if (!p) return ''
  const ar = normalizeLetters(p.letters) ?? ''
  const en = latinOf(p.letters)
  return [p.number, ar, ar.replace(/ /g, ''), en, en.replace(/ /g, '')].join(' ').toLowerCase()
}
