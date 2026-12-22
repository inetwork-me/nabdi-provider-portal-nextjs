// Latin codes inside Arabic copy (map §5.1): every HC-0x / NB-HV-… in a string is isolated in <bdi dir="ltr">, so a
// line that starts with a code («HC-04 ناقصها…») or ends with one («انقلها لـ HC-01») still reads RTL. Server and
// client safe.
import { Fragment } from 'react'

const CODE = /(HC-\d{2,3}|NB-HV-\d+)/g

/** text: a translated string. Returns text with each code wrapped (plain text when there is none). */
export function LtrCodes({ text }) {
  const s = String(text ?? '')
  const parts = s.split(CODE)
  if (parts.length === 1) return s
  return parts.map((p, i) =>
    i % 2 === 1 ? (
      <bdi key={i} dir="ltr">
        {p}
      </bdi>
    ) : (
      <Fragment key={i}>{p}</Fragment>
    ),
  )
}
