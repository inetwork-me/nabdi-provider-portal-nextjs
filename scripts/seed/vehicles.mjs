// v1.2 seed: Home care vehicles + visit coverage (CODE_CHAT_PROVIDER_PORTAL_V1_2_VEHICLES.md §5; DESIGN_LOG «v1.2»).
// Run last (`npm run seed`): reads services, practitioners, visits, carePlans, permissions and notifications written by
// the earlier scripts and writes kits, vehicles, vehicleDays, kitChecks + the v1.2 fields on the existing rows.
// Idempotent: a re-run rewrites the same values. Today = Sun 4 Rajab 1448 (2026-12-13), Al Aziziyah.
import { writeFileSync, readFileSync } from 'node:fs'

const out = (name, data) => writeFileSync(`data/seed/${name}.json`, JSON.stringify(data, null, 2) + '\n')
const read = (name) => JSON.parse(readFileSync(`data/seed/${name}.json`, 'utf8'))
const t = (ar, en) => ({ ar, en })
const DAY = 86400000
const addDays = (iso, n) => new Date(Date.parse(`${iso}T12:00:00Z`) + n * DAY).toISOString().slice(0, 10)
const at = (date, hhmm) => `${date}T${hhmm}:00+03:00`
const hijriFmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { timeZone: 'UTC', year: 'numeric', month: 'numeric', day: 'numeric' })
const toHijri = (iso) => {
  const p = hijriFmt.formatToParts(new Date(`${iso}T12:00:00Z`))
  const g = (k) => Number(p.find((x) => x.type === k).value)
  return { year: g('year'), month: g('month'), day: g('day') }
}
/** Hijri → Gregorian ISO (stored dates are Gregorian; the UI shows them Hijri). */
const H = (year, month, day) => {
  for (let i = -800; i <= 800; i++) {
    const iso = addDays('2026-12-13', i)
    const h = toHijri(iso)
    if (h.year === year && h.month === month && h.day === day) return iso
  }
  throw new Error(`no date for ${year}-${month}-${day}`)
}
const TODAY = H(1448, 7, 4)
if (TODAY !== '2026-12-13') throw new Error(`4 Rajab 1448 should be 2026-12-13, got ${TODAY}`)
const BRANCH = 'aziziyah'

// ── Kit catalogue (names exactly as Figma; contents = the kit-check lines). The last three are ambulance kits (seed only).
const K = (id, ar, en, short = null, contents = null, ambulance = false) => ({ id, name: t(ar, en), short: short ?? t(ar, en), contents, ...(ambulance ? { ambulance } : {}) })
const kits = [
  K('nursing-bag', 'شنطة التمريض', 'Nursing bag', t('عدة التمريض', 'nursing bag'), t('جهاز ضغط · جهاز سكر · قفازات · كمامات', 'BP monitor · glucometer · gloves · masks')),
  K('wound-kit', 'عدة الجروح', 'Wound kit', t('عدة الجروح', 'wound kit'), t('شاش · ضمادات · محلول ملحي · مقص معقّم', 'Gauze · dressings · saline · sterile scissors')),
  K('iv-kit', 'عدة المحلول الوريدي وحامل المحلول', 'IV kit and drip stand', t('عدة المحلول', 'IV kit'), t('كانيولا · أنابيب · 4 محاليل 500 مل · حامل', 'Cannulas · lines · 4 × 500 ml bags · stand')),
  K('sample-kit', 'عدة سحب العينات', 'Sample kit', t('عدة العينات', 'sample kit'), t('أنابيب · إبر · ملصقات', 'Tubes · needles · labels')),
  K('sample-cooler', 'ثلاجة عينات 2–8 °م', 'Sample cooler 2–8 °C', t('ثلاجة العينات', 'sample cooler')),
  K('physio-kit', 'عدة العلاج الطبيعي المتنقلة', 'Portable physio kit', t('عدة العلاج الطبيعي', 'physio kit')),
  K('stretcher', 'نقالة', 'Stretcher', null, null, true),
  K('oxygen', 'أسطوانة أكسجين', 'Oxygen cylinder', null, null, true),
  K('aed', 'جهاز الصدمات AED', 'AED', null, null, true),
  // Display-only pair row (Figma D6): never on a vehicle or a service, only shown when both members are.
  { id: 'sample-pair', pair: ['sample-kit', 'sample-cooler'], name: t('عدة سحب العينات وثلاجة 2–8 °م', 'Sample kit and 2–8 °C cooler'), short: t('عدة العينات والمبرّد', 'sample kit and cooler'), contents: t('أنابيب · إبر · ملصقات · ثلاجة صغيرة', 'Tubes · needles · labels · small cooler') },
]
out('kits', kits)

// ── Services (Q5): the kit each home service needs.
const SERVICE_KITS = {
  'svc-hhc-nursing': ['nursing-bag'],
  'svc-hhc-wound': ['wound-kit'],
  'svc-hhc-iv': ['iv-kit'],
  'svc-hhc-sample': ['sample-kit', 'sample-cooler'],
  'svc-hhc-physio': ['physio-kit'],
}
const services = read('services').map((s) => (SERVICE_KITS[s.id] ? { ...s, kitIds: SERVICE_KITS[s.id] } : s.kitIds ? (({ kitIds, ...rest }) => rest)(s) : s))
out('services', services)

// Services log (Figma home service detail): «أضفنا العدة المطلوبة: شنطة التمريض» · 4 Rajab · Sarah Al-Otaibi.
const log = read('serviceLog').filter((r) => !(r.kind === 'kits' && r.serviceId === 'svc-hhc-nursing'))
const nursing = services.find((s) => s.id === 'svc-hhc-nursing')
const seq = log.reduce((m, r) => Math.max(m, r.seq ?? 0), 0) + 1
log.unshift({ id: `SL-${seq}`, at: at(TODAY, '10:20'), serviceId: nursing.id, serviceName: nursing.name, kind: 'kits', from: [], to: ['nursing-bag'], by: 'u-sarah', result: 'applied', requestId: null, seq })
out('serviceLog', log)

// ── Vehicles (log «Seed»). Plates: 3 Arabic letters + Latin digits; the Latin letters are derived, never stored.
// extras = what an ambulance offers beyond the bookable services (chips «أكسجين» · «نقل مريض», not services).
const V = (code, o) => ({
  code, branchId: BRANCH, type: o.type, model: o.model, plate: o.plate, serviceIds: o.serviceIds, extras: o.extras ?? [], kitIds: o.kitIds,
  defaultCrew: o.crew, visitsPerDay: o.visitsPerDay, driver: o.driver ?? null, docs: o.docs, outOfService: o.outOfService ?? null,
  createdAt: at('2026-09-01', '09:00'), createdBy: 'u-sarah', ...(o.filled ? { filled: o.filled } : {}),
})
const vehicles = [
  V('HC-01', { type: 'equipped', model: t('تويوتا هايس 2024', 'Toyota Hiace 2024'), plate: { letters: 'ر س ع', number: '2307' },
    serviceIds: ['svc-hhc-nursing', 'svc-hhc-wound', 'svc-hhc-iv'], kitIds: ['nursing-bag', 'wound-kit', 'iv-kit'], crew: ['pr-mona', 'pr-hind'], visitsPerDay: 6,
    docs: { registration: H(1448, 11, 15), insurance: H(1448, 7, 28), inspection: H(1449, 2, 3) } }),
  V('HC-02', { type: 'car', model: t('تويوتا كورولا 2023', 'Toyota Corolla 2023'), plate: { letters: 'ك ل م', number: '5190' },
    serviceIds: ['svc-hhc-sample'], kitIds: ['sample-kit', 'sample-cooler'], crew: ['pr-nawaf'], visitsPerDay: 8,
    docs: { registration: H(1449, 1, 10), insurance: H(1448, 12, 5), inspection: H(1448, 7, 20) }, filled: ['model', 'docs'] }),
  V('HC-03', { type: 'car', model: t('هيونداي أكسنت 2024', 'Hyundai Accent 2024'), plate: { letters: 'ح ط ص', number: '7742' },
    serviceIds: ['svc-hhc-physio'], kitIds: ['physio-kit'], crew: ['pr-majed', 'pr-rima'], visitsPerDay: 6,
    docs: { registration: H(1449, 3, 22), insurance: H(1448, 11, 2), inspection: H(1448, 10, 14) }, filled: ['model', 'docs'] }),
  V('HC-04', { type: 'equipped', model: t('هيونداي ستاريا 2025', 'Hyundai Staria 2025'), plate: { letters: 'ب ن د', number: '4821' },
    serviceIds: ['svc-hhc-nursing', 'svc-hhc-wound', 'svc-hhc-sample', 'svc-hhc-iv'], kitIds: ['nursing-bag', 'wound-kit', 'sample-kit', 'sample-cooler', 'iv-kit'], crew: ['pr-turki'], visitsPerDay: 6,
    docs: { registration: H(1449, 3, 9), insurance: H(1449, 1, 1), inspection: H(1448, 10, 20) } }),
  V('HC-05', { type: 'ambulance', model: t('فورد ترانزيت إسعاف 2022', 'Ford Transit ambulance 2022'), plate: { letters: 'أ ه و', number: '1180' },
    serviceIds: ['svc-hhc-nursing', 'svc-hhc-iv'], extras: ['oxygen', 'transfer'], kitIds: ['nursing-bag', 'iv-kit', 'stretcher', 'oxygen', 'aed'], crew: [], visitsPerDay: 4,
    driver: { name: t('سعد المطيري', 'Saad Al-Mutairi'), mobileMasked: '+966 5• ••• 7314' },
    docs: { registration: H(1449, 5, 18), insurance: H(1449, 2, 26), inspection: H(1448, 12, 12) },
    outOfService: { until: H(1448, 7, 8), reason: 'maintenance', todayVisits: 'keep', note: null, by: 'u-faisal-h', at: at(H(1448, 7, 2), '09:15') },
    filled: ['model', 'docs', 'driver'] }),
  // Demo spare (user ask 2026-12-22, not in Figma): a free equipped car with a free nurse, so Change vehicle can be
  // completed for nursing / wound / IV / sample visits (HC-01 ⇄ HC-06, HC-04 ⇄ HC-06 …).
  V('HC-06', { type: 'equipped', model: t('كيا كرنفال 2024', 'Kia Carnival 2024'), plate: { letters: 'ع ق ل', number: '6634' },
    serviceIds: ['svc-hhc-nursing', 'svc-hhc-wound', 'svc-hhc-sample', 'svc-hhc-iv'], kitIds: ['nursing-bag', 'wound-kit', 'sample-kit', 'sample-cooler', 'iv-kit'], crew: ['pr-yasser'], visitsPerDay: 6,
    docs: { registration: H(1449, 4, 2), insurance: H(1449, 2, 14), inspection: H(1449, 1, 25) }, filled: ['model', 'docs'] }),
]
out('vehicles', vehicles)

// ── Today's crews and routes. location = the crew member whose app gives the position (Q7).
const D = (vehicleCode, crew, startedAt) => ({ vehicleCode, date: TODAY, crew, startedAt: startedAt ? at(TODAY, startedAt) : null, routeOrder: null, location: crew[0] ? { source: 'practitioner-app', practitionerId: crew[0] } : null })
const vehicleDays = [
  D('HC-01', ['pr-mona', 'pr-hind'], '07:30'), // Hind is on leave until 6 Rajab: shown greyed, never counts
  D('HC-02', ['pr-nawaf'], '07:40'),
  D('HC-03', ['pr-majed', 'pr-rima'], '07:15'),
  D('HC-04', ['pr-turki'], '07:45'),
  D('HC-06', ['pr-yasser'], '08:00'),
]
out('vehicleDays', vehicleDays)

// ── Kit checks today. HC-04: all fine at 6:55, then Turki flagged the IV kit at 7:05 (the latest check wins).
const ok = (ids) => Object.fromEntries(ids.map((k) => [k, 'ok']))
const kitOf = (code) => vehicles.find((v) => v.code === code).kitIds
const kitChecks = [
  { vehicleCode: 'HC-01', date: TODAY, at: at(TODAY, '07:10'), by: 'pr-mona', items: ok(kitOf('HC-01')), note: null },
  { vehicleCode: 'HC-02', date: TODAY, at: at(TODAY, '07:05'), by: 'pr-nawaf', items: ok(kitOf('HC-02')), note: null },
  { vehicleCode: 'HC-03', date: TODAY, at: at(TODAY, '07:00'), by: 'pr-majed', items: ok(kitOf('HC-03')), note: null },
  { vehicleCode: 'HC-04', date: TODAY, at: at(TODAY, '06:55'), by: 'pr-turki', items: ok(kitOf('HC-04')), note: null },
  { vehicleCode: 'HC-04', date: TODAY, at: at(TODAY, '07:05'), by: 'pr-turki', items: { ...ok(kitOf('HC-04')), 'iv-kit': 'missing' },
    note: t('ما فيه حامل محلول، والمحاليل خلصت أمس.', 'No drip stand, and the bags ran out yesterday.') },
  { vehicleCode: 'HC-06', date: TODAY, at: at(TODAY, '07:50'), by: 'pr-yasser', items: ok(kitOf('HC-06')), note: null },
]
out('kitChecks', kitChecks)

// ── Visits: the vehicle each one rides = its practitioner's vehicle (default crew). Care plan CP-0112 sessions 7–12
// aren't planned on a vehicle yet (log: sessions 1–6 «· HC-03»); visits with no practitioner have none.
const VEHICLE_OF = Object.fromEntries(vehicles.flatMap((v) => v.defaultCrew.map((p) => [p, v.code])))
const visits = read('visits').map((v) => {
  const plain = { ...v }
  delete plain.vehicleCode
  const late112 = v.planId === 'CP-0112' && (v.sessionNo ?? 0) > 6
  const vehicleCode = v.practitionerId && !late112 ? (VEHICLE_OF[v.practitionerId] ?? null) : null
  return { ...plain, vehicleCode }
})
out('visits', visits)

// ── Practitioners: everyone is a practitioner (drivers are records on the ambulance, Q3).
// Yasser (demo spare, HC-06): a nurse with no visits today, in Al Rawdah. Same row shape as homecare.mjs PR().
const SETUP = at('2026-09-01', '09:00')
const yasser = {
  id: 'pr-yasser', userId: null, type: 'practitioner', branchId: BRANCH, name: t('ياسر المالكي', 'Yasser Al-Malki'), initials: t('يم', 'YM'), sex: 'm',
  profession: 'nurse', scfhs: '13-RN-70418', licence: { status: 'verified', sentAt: SETUP, dueBy: '2026-09-02', verifiedAt: at('2026-09-02', '11:00') },
  mobile: '+966 55 410 6628', mobileMasked: '+966 5• ••• 6628', areas: ['rawdah', 'naseem', 'manar'],
  serviceIds: ['svc-hhc-nursing', 'svc-hhc-wound', 'svc-hhc-sample', 'svc-hhc-iv'], dailyLimit: 5, shiftStart: '07:00',
  rating: { value: 4.7, count: 38 }, paused: null, leave: null, location: { grid: { x: 8, y: 9 }, pin: { x: 88, y: 40 }, at: at(TODAY, '10:30') },
  appLinkSentAt: SETUP, createdAt: SETUP, createdBy: 'u-sarah', order: 7, filled: ['scfhs', 'mobile', 'rating.count'],
}
out('practitioners', [...read('practitioners').filter((p) => p.id !== yasser.id), yasser].map((p) => ({ ...p, type: p.type ?? 'practitioner' })))

// ── Settings › Permissions rows (labels; values come from roles.js defaults).
const PERM = [
  { id: 'vehicles', group: 'services-home-care', key: 'vehicles', label: t('إدارة المركبات وتغيير مركبة الزيارة', 'Manage vehicles and change a visit’s vehicle'), flows: ['vehicle-add', 'vehicle-change'],
    values: { admin: 'can', receptionist: 'none', doctor: 'none', coordinator: 'can', field: 'none', accountant: 'none' } },
  { id: 'vehicle-kit-check', group: 'services-home-care', key: 'vehicle-kit-check', label: t('فحص عدة المركبة', 'Vehicle kit check'), flows: ['vehicle-kit-check'],
    values: { admin: 'can', receptionist: 'none', doctor: 'none', coordinator: 'can', field: 'view', accountant: 'none' } },
].map((r) => ({ ...r, defaults: r.values }))
const permissions = read('permissions').filter((r) => !PERM.some((p) => p.key === r.key))
const at5 = permissions.findIndex((r) => r.key === 'visit-status')
permissions.splice(at5 + 1, 0, ...PERM)
out('permissions', permissions)

// Seeded as read by every seed user (brief §7.10: the unread count stays 5).
const EVERYONE = read('users').map((u) => u.id)
const V13_KINDS = ['offer-accepted', 'offer-declined', 'offer-expired', 'visit-offer-accepted', 'visit-offer-declined', 'visit-offer-expired']
const notifications = read('notifications').filter((n) => !String(n.kind).startsWith('vehicle-') && !V13_KINDS.includes(n.kind))
const nextNo = notifications.reduce((m, n) => Math.max(m, Number(String(n.id).slice(3)) || 0), 0)
const N = (i, kind, ref, time, flow, data) => ({ id: `NT-${String(nextNo + i).padStart(4, '0')}`, kind, ref, flow, branchId: BRANCH, userId: null, at: time, readBy: EVERYONE, data })
notifications.push(
  N(1, 'vehicle-kit-missing', 'NB-HV-4826', at(TODAY, '07:06'), 'vehicle-change', { vehicleCode: 'HC-04', kitId: 'iv-kit', visitTime: '14:30' }),
  N(2, 'vehicle-out-of-service', 'HC-05', at(TODAY, '06:30'), 'dispatch', { vehicleCode: 'HC-05', until: H(1448, 7, 8), visitDate: H(1448, 7, 5), visitService: 'transfer' }),
  N(3, 'vehicle-doc-due', 'HC-02', at(TODAY, '06:00'), 'vehicle-add', { vehicleCode: 'HC-02', doc: 'inspection', date: H(1448, 7, 20), days: 16 }),
  // v1.3 Cancel with options (C 2026:5575, read): what patients did with suggested times.
  N(4, 'offer-accepted', 'NB-B-4768', at(TODAY, '09:55'), 'offer-time-booking', { patientId: 'p-219301', index: 0, amountHalalas: 0, destination: null, etaKey: null, at: at(TODAY, '09:55') }),
  N(5, 'offer-declined', 'NB-B-4769', at(TODAY, '09:20'), 'offer-time-booking', { patientId: 'p-219302', index: null, amountHalalas: 20000, destination: 'wallet', etaKey: 'wallet', method: 'mada', at: at(TODAY, '09:20') }),
  N(6, 'visit-offer-expired', 'NB-HV-4863', at(TODAY, '08:30'), 'offer-time-visit', { patientId: 'p-215032', index: null, amountHalalas: 30000, destination: 'original', etaKey: 'card', method: 'mada', at: at(TODAY, '08:30') }),
)
out('notifications', notifications)

const today = visits.filter((v) => v.date === TODAY && v.vehicleCode)
console.log(`vehicles seed written: ${vehicles.length} vehicles · ${kits.length} kits · ${kitChecks.length} kit checks · ` +
  `${visits.filter((v) => v.vehicleCode).length} visits on a vehicle (today ${today.length}) · 3 vehicle notifications`)
