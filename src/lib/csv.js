/**
 * CSV for the mock exports (Services «صدّر القائمة», «صدّر السجل», Finance statements). Wave 3 review B1 (formula
 * injection): a cell whose text starts with = + - @ (or a tab / CR) is prefixed with ' so Excel / Sheets read it as
 * text, never a formula ("-2+3+cmd|…" included); every cell holding a quote, comma, CR / LF (or the prefix) is
 * quoted with inner quotes doubled. Numbers are written as they are, and a text that is a plain negative number
 * ("-500.00") stays a number (Wave 5 review S4): Excel can sum it.
 */
const FORMULA = /^[=+\-@\t\r]/
const PLAIN_NUMBER = /^-?\d+(?:\.\d+)?$/
export function csvCell(v) {
  if (v == null) return ''
  if (typeof v === 'number') return Number.isFinite(v) ? String(v) : ''
  let t = String(v)
  if (!PLAIN_NUMBER.test(t) && FORMULA.test(t)) t = `'${t}`
  return /[",\r\n']/.test(t) ? `"${t.replace(/"/g, '""')}"` : t
}
/** Rows → the CSV text: UTF-8 BOM (Excel reads Arabic) + CRLF lines. */
export const csvDocument = (rows) => '﻿' + rows.map((r) => r.map(csvCell).join(',')).join('\r\n')
/** The download Response of a CSV text. */
export const csvResponse = (csv, filename) =>
  new Response(csv, { headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': `attachment; filename="${filename}"`, 'cache-control': 'no-store' } })
