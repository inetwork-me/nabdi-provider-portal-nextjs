// v1.2 vehicles: small display helpers shared by the vehicle views and overlays (client and server safe, no hooks).
import { pick } from '@/lib/format'
import { formatHijri, weekdayName } from '@/lib/dates'
import { time12 } from '@/components/portal/home-care/shared/session-row'

export { time12 }

/** First name of a { ar, en } name («منى القحطاني» → «منى»). */
export const firstName = (name, locale) => pick(name, locale).split(/\s+/)[0] ?? ''

/** A note can be a plain string (kit-check action) or { ar, en } (seed). */
export const textOf = (v, locale) => (v == null ? '' : typeof v === 'string' ? v : pick(v, locale))

/** «8 رجب» / "8 Rajab" (no year). */
export const hijriShort = (iso, locale) => (iso ? formatHijri(iso, locale, { year: false }) : '')

/** «28 رجب 1448» / "28 Rajab 1448". */
export const hijriLong = (iso, locale) => (iso ? formatHijri(iso, locale) : '')

/** «الأحد 4 رجب» / "Sun 4 Rajab". */
export const hijriDay = (iso, locale) => (iso ? `${weekdayName(iso, locale, locale === 'ar' ? 'long' : 'short')} ${formatHijri(iso, locale, { year: false })}` : '')

/** Kit name / short of a kit view (`which` = 'name' | 'short'). */
export const kitText = (kit, locale, which = 'short') => (kit ? pick(kit[which] ?? kit.name, locale) : '')

/** The chip labels of a vehicle's services + extras («تمريض · جروح · محلول»): keys of homeCare.vehicle.serviceChips. */
const CHIP = { 'svc-hhc-nursing': 'nursing', 'svc-hhc-wound': 'wound', 'svc-hhc-iv': 'iv', 'svc-hhc-sample': 'sample', 'svc-hhc-physio': 'physio' }
export const chipKeys = (serviceIds = [], extras = []) => [...serviceIds.map((id) => CHIP[id]).filter(Boolean), ...extras]

/** Crew label: «منى القحطاني» · pair «ماجد وريما» (first names) · none → ''. `pair(a, b)` builds the pair text. */
export function crewLabel(crew = [], locale, pair) {
  const list = crew.filter(Boolean)
  if (!list.length) return ''
  if (list.length === 1) return pick(list[0].name, locale)
  return pair(firstName(list[0].name, locale), firstName(list[1].name, locale))
}

/** Normalised visit for the coverage UI: a visit row ({ id }) or a vehicle route row ({ visitId }). */
export const visitIdOf = (v) => v?.id ?? v?.visitId ?? null
