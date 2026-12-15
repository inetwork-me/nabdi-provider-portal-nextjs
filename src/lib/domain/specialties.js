/**
 * The portal's Nabdi specialty list (Wave 6 Q12, lead decision "Figma wins"): 33 specialties, matching Figma's
 * «قائمة تخصصات نبضي (33 تخصص)» and its drawn short labels («الباطنة», «جراحة العظام», «الأشعة» …).
 * Source: the Nabdi catalogue of the same owner (medical-system-web v15.2, 32 codes) with two portal additions that
 * Figma draws as specialties — Orthopedics (MED-ORTHO) and Radiology (MED-RAD) — and Nabdi's «الأوعية الدموية»
 * (MED-VASC) folded into «القلب والأوعية الدموية» (MED-CARD), so the count stays 33 (logged in WAVE6_PLUMBING.md).
 * Labels are the drawn short ones where Figma draws them, else Nabdi's names (EN cleaned up).
 *
 * A clinic stores `specialtyCode` (nullable: null = «مو موجود في نبضي», kept for clinics typed before the list).
 */
export const SPECIALTY_GROUPS = [
  { key: 'medicine', ar: 'طب', en: 'Medicine' },
  { key: 'dentistry', ar: 'طب الأسنان', en: 'Dentistry' },
  { key: 'dermatology', ar: 'الجلدية والتجميل', en: 'Dermatology & beauty' },
  { key: 'therapy', ar: 'العلاج والتأهيل', en: 'Therapy' },
]

const S = (code, group, ar, en) => ({ code, group, name: { ar, en } })
export const SPECIALTIES = [
  S('MED-INT', 'medicine', 'الباطنة', 'Internal Medicine'),
  S('MED-PEDS', 'medicine', 'طب الأطفال', 'Pediatrics'),
  S('MED-OBGYN', 'medicine', 'النساء والولادة', 'Obstetrics & Gynecology'),
  S('MED-ORTHO', 'medicine', 'جراحة العظام', 'Orthopedics'),
  S('MED-CARD', 'medicine', 'القلب والأوعية الدموية', 'Cardiology'),
  S('MED-FM', 'medicine', 'طب الأسرة', 'Family Medicine'),
  S('MED-ENT', 'medicine', 'الأنف والأذن والحنجرة', 'Ear, Nose & Throat'),
  S('MED-OPH', 'medicine', 'طب وجراحة العيون', 'Ophthalmology'),
  S('MED-RAD', 'medicine', 'الأشعة', 'Radiology'),
  S('MED-GI', 'medicine', 'الجهاز الهضمي والكبد والمناظير', 'Gastroenterology & endoscopy'),
  S('MED-NEURO', 'medicine', 'المخ والأعصاب', 'Neurology'),
  S('MED-NSURG', 'medicine', 'جراحة المخ والأعصاب والعمود الفقري', 'Neurosurgery & spine'),
  S('MED-CTS', 'medicine', 'جراحة القلب والصدر', 'Cardiothoracic surgery'),
  S('MED-ONC', 'medicine', 'أمراض الدم والأورام', 'Hematology & oncology'),
  S('MED-ID', 'medicine', 'الأمراض المعدية', 'Infectious diseases'),
  S('MED-NUT', 'medicine', 'التغذية العلاجية', 'Clinical nutrition'),
  S('MED-GS', 'medicine', 'الجراحة العامة', 'General surgery'),
  S('MED-RHEUM', 'medicine', 'الروماتيزم والمناعة', 'Rheumatology'),
  S('MED-CHEST', 'medicine', 'الصدر والجهاز التنفسي', 'Pulmonology'),
  S('MED-PAIN', 'medicine', 'طب الألم', 'Pain medicine'),
  S('MED-ER', 'medicine', 'طب الطوارئ والعناية المركزة', 'Emergency & intensive care'),
  S('MED-GER', 'medicine', 'طب كبار السن', 'Geriatrics'),
  S('MED-SPORT', 'medicine', 'الطب الرياضي', 'Sports medicine'),
  S('MED-URO', 'medicine', 'الكلى والمسالك البولية', 'Nephrology & urology'),
  S('MED-ENDO', 'medicine', 'الغدد الصماء والسكري', 'Endocrinology & diabetes'),
  S('DEN', 'dentistry', 'طب الأسنان', 'Dentistry'),
  S('DERM', 'dermatology', 'الجلدية', 'Dermatology'),
  S('PT', 'therapy', 'العلاج الطبيعي', 'Physiotherapy'),
  S('OT', 'therapy', 'العلاج الوظيفي', 'Occupational therapy'),
  S('SLP', 'therapy', 'علاج النطق واللغة والبلع', 'Speech & language therapy'),
  S('HHC', 'therapy', 'الرعاية الصحية المنزلية', 'Home healthcare'),
  S('PSY', 'therapy', 'الطب النفسي والصحة النفسية', 'Psychiatry & mental health'),
  S('ALT', 'therapy', 'الحجامة والطب البديل', 'Cupping & alternative medicine'),
]
export const SPECIALTY_COUNT = SPECIALTIES.length // 33 (clinics.note «33 تخصص»)
const BY_CODE = Object.fromEntries(SPECIALTIES.map((s) => [s.code, s]))
export const specialtyOf = (code) => (code ? BY_CODE[code] ?? null : null)
export const isSpecialtyCode = (code) => Boolean(BY_CODE[code])

/** Picker groups in order (Medicine · Dentistry · Dermatology · Therapy), each with its items. */
export const specialtyGroups = (list = SPECIALTIES) =>
  SPECIALTY_GROUPS.map((g) => ({ ...g, items: list.filter((s) => s.group === g.key) })).filter((g) => g.items.length)

/** Search key: lower case, no Arabic diacritics / tatweel, hamza forms → ا, ة → ه, ى → ي (Nabdi's foldSearch). */
export function foldSearch(text) {
  return String(text ?? '')
    .toLowerCase()
    .replace(/[ً-ٰـ]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/\s+/g, ' ')
    .trim()
}
/** Specialties whose AR or EN name contains the query. */
export function searchSpecialties(query, list = SPECIALTIES) {
  const q = foldSearch(query)
  if (!q) return list
  return list.filter((s) => foldSearch(s.name.ar).includes(q) || foldSearch(s.name.en).includes(q))
}
