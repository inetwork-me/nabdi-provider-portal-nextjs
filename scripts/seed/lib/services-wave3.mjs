// Wave 3 · Services & prices catalog (docs/WAVE3_MAP.md §6.2, §9.3; lead decisions D7, D8 in docs/WAVE3_PLUMBING.md).
// File B owns the catalog list prices / durations. Wave 2 bookings, requests and case lines keep the prices they
// stored, so this runs AFTER the Wave 2 rows are built (scripts/seed/bookings.mjs) and only rewrites the catalog.
// Pure: wave3Catalog(wave2Rows) → { services, serviceRequests, serviceLog }. No PRNG.
const t = (ar, en) => ({ ar, en })
const at = (date, hhmm) => `${date}T${hhmm}:00+03:00`

// Hijri → Gregorian (Umm al-Qura, verified with src/lib/dates.js fromHijri at seed-writing time):
// 12 Jumada II 1448 = 2026-11-22 · 25 = 12-05 · 27 = 12-07 · 28 = 12-08 · 29 = 12-09 (Jumada II has 29 days)
// 1 Rajab = 12-10 · 2 Rajab = 12-11 · 3 Rajab = 12-12 · 4 Rajab = 12-13 · 6 Rajab = 12-15 · 7 Rajab = 12-16
const H = { j12: '2026-11-22', j25: '2026-12-05', j27: '2026-12-07', j28: '2026-12-08', j29: '2026-12-09', r1: '2026-12-10', r2: '2026-12-11', r3: '2026-12-12', r4: '2026-12-13', r6: '2026-12-15', r7: '2026-12-16' }
export const WAVE3_DATES = H

export const CATEGORIES = ['consult', 'dental', 'imaging', 'lab', 'physio', 'home-care']

/** Scale a case-plan range to a new list price (map §9.3): ×new/old, to the halala, then clamp min ≤ price ≤ max. */
export function rebaseRange(oldPrice, newPrice, { min, max }) {
  const k = newPrice / oldPrice
  const lo = Math.round(min * k)
  const hi = Math.round(max * k)
  return { min: Math.min(lo, newPrice), max: Math.max(hi, newPrice) }
}

const SPECIALTY = {
  'cl-az-int': t('الباطنة', 'Internal Medicine'),
  'cl-az-ortho': t('جراحة العظام', 'Orthopedics'),
  'cl-az-peds': t('طب الأطفال', 'Pediatrics'),
  'cl-az-dent': t('طب الأسنان', 'Dentistry'),
  'cl-az-obgyn': t('النساء والولادة', 'Obstetrics & Gynecology'),
  'cl-az-pt': t('العلاج الطبيعي', 'Physiotherapy'),
  'cl-az-rad': t('الأشعة', 'Radiology'),
  'cl-az-derm': t('الجلدية', 'Dermatology'),
  'cl-az-ent': t('الأنف والأذن والحنجرة', 'Ear, Nose & Throat'),
  'cl-az-eye': t('طب وجراحة العيون', 'Ophthalmology'),
  'cl-az-card': t('القلب والأوعية الدموية', 'Cardiology'),
  'cl-az-hhc': t('التمريض', 'Nursing'),
}
const LAB = t('المختبر', 'Laboratory')
const CATEGORY_OF = (row) => {
  if (row.clinicId === 'cl-az-dent') return 'dental'
  if (row.clinicId === 'cl-az-pt') return 'physio'
  if (row.clinicId === 'cl-az-rad') return 'imaging'
  if (row.clinicId === 'cl-az-hhc') return 'home-care'
  if (row.clinicId == null) return 'lab'
  return 'consult'
}
const CREATED = at('2026-09-01', '09:00') // catalog loaded at onboarding (Wave 2 rows had no stamps)

/** Wave 2 row → Wave 3 row (every Wave 2 field kept; new fields added). */
function upgrade(row, extra = {}) {
  const out = {
    ...row,
    branchIds: [row.branchId],
    category: CATEGORY_OF(row),
    nabdiSpecialty: SPECIALTY[row.clinicId] ?? LAB,
    visitType: 'clinic',
    description: null,
    status: 'live',
    visible: true,
    pendingRequestId: null,
    createdAt: CREATED,
    updatedAt: CREATED,
    deletedAt: null,
    ...extra,
  }
  out.approved = out.status === 'live' || out.status === 'price-review'
  return out
}

/** A new Wave 3 row (drawn in file B, or filled). */
function S(id, clinicId, ar, en, durationMin, price, min, max, extra = {}) {
  const group = extra.group ?? null
  return upgrade({
    id, branchId: 'aziziyah', clinicId, name: t(ar, en), durationMin, priceHalalas: price * 100, minHalalas: min * 100, maxHalalas: max * 100,
    kind: extra.kind ?? 'session', group, sub: null,
  }, extra.w3 ?? {})
}

export function wave3Catalog(wave2) {
  const byId = Object.fromEntries(wave2.map((s) => [s.id, s]))
  const services = wave2.map((s) => upgrade(s))
  const edit = (id, fn) => {
    const i = services.findIndex((s) => s.id === id)
    services[i] = fn(services[i])
    services[i].approved = services[i].status === 'live' || services[i].status === 'price-review'
  }
  // Drawn order on My services (Figma 2017:839): 1 derm · 2 peds · 3 teeth · 4 knee MRI · 5 CBC · 6 physio · 7 home nursing · 8 IV · 9 fluoride.
  // D7: peds 180.00 / 30 → 200.00 / 20; teeth 250.00 / 45 → 350.00 / 40 (price change in review → 450.00); knee MRI 30 → 45 min.
  edit('svc-peds-visit', (s) => {
    const r = rebaseRange(s.priceHalalas, 20000, { min: s.minHalalas, max: s.maxHalalas })
    return { ...s, name: t('كشف أطفال', 'Pediatrics consultation'), priceHalalas: 20000, durationMin: 20, minHalalas: r.min, maxHalalas: r.max, order: 2, updatedAt: at(H.j25, '09:00') }
  })
  edit('svc-dent-clean', (s) => {
    const r = rebaseRange(s.priceHalalas, 35000, { min: s.minHalalas, max: s.maxHalalas })
    return { ...s, priceHalalas: 35000, durationMin: 40, minHalalas: r.min, maxHalalas: r.max, status: 'price-review', pendingRequestId: 'SR-2', order: 3, updatedAt: at(H.r3, '09:05') }
  })
  edit('svc-rad-knee-mri', (s) => ({ ...s, durationMin: 45, order: 4, updatedAt: at(H.j25, '09:30') }))

  const home = { visitType: 'home', category: 'home-care' }
  services.push(
    S('svc-derm-consult', 'cl-az-derm', 'كشف جلدية', 'Dermatology consultation', 15, 250, 220, 280, {
      group: t('الجلدية', 'Dermatology'),
      w3: {
        branchIds: ['aziziyah', 'naseem'], // Figma «العزيزية · الملز»; D2 Malaz → Al Naseem
        description: t('كشف عند استشاري جلدية يشمل الفحص والتشخيص ووصف العلاج. ما يشمل الإجراءات التجميلية.', 'A visit with a consultant dermatologist: exam, diagnosis and treatment plan. Cosmetic procedures not included.'),
        order: 1, createdAt: at('2026-10-04', '10:00'), updatedAt: at(H.r4, '10:12'),
        // Demo stats until Finance (Wave 5) / Reviews (Wave 6) own them (map §6.2): Service detail 86 (+12) · 21,500.00 · 4.8 · 64.
        stats: { demo: true, bookingsMonth: 86, bookingsDelta: 12, revenueMonthHalalas: 2150000, rating: 4.8, ratingCount: 64 },
      },
    }),
    S('svc-lab-cbc', null, 'تحليل صورة دم كاملة', 'Complete blood count (CBC)', 10, 60, 50, 70, { kind: 'once', group: t('مختبر', 'Lab'), w3: { order: 5 } }),
    S('svc-pt-session', 'cl-az-pt', 'جلسة علاج طبيعي', 'Physiotherapy session', 45, 180, 160, 200, {
      group: t('علاج طبيعي', 'Physiotherapy'), w3: { visible: false, order: 6, updatedAt: at(H.j29, '16:15') },
    }),
    S('svc-hhc-nursing', 'cl-az-hhc', 'زيارة تمريض منزلية', 'Home nursing visit', 60, 300, 270, 330, {
      group: t('رعاية منزلية', 'Home care'), w3: { ...home, order: 7, updatedAt: at(H.j27, '13:00') },
    }),
    S('svc-hhc-iv', 'cl-az-hhc', 'محلول وريدي بالبيت', 'IV drip at home', 45, 220, 200, 240, {
      group: t('رعاية منزلية', 'Home care'),
      w3: { ...home, branchIds: ['aziziyah', 'naseem'], status: 'pending', visible: false, pendingRequestId: 'SR-1', order: 8, createdAt: at(H.r2, '11:20'), updatedAt: at(H.r2, '11:20') },
    }),
    S('svc-dent-fluoride', 'cl-az-dent', 'فلورايد للأطفال', 'Fluoride for children', 20, 120, 100, 140, {
      group: t('الأسنان', 'Dental'), w3: { status: 'declined', visible: false, order: 9, createdAt: at(H.j28, '12:00'), updatedAt: at(H.r1, '14:40') },
    }),
  )
  // 11 filled rows (not drawn) → 33 services in 6 categories, 28 visible + 5 hidden (map §6.2 + Wave 4 D6 wound dressing).
  const F = (id, clinicId, ar, en, d, p, mn, mx, o = {}) => S(id, clinicId, ar, en, d, p, mn, mx, { ...o, w3: { filled: true, ...(o.w3 ?? {}) } })
  services.push(
    F('svc-ent-consult', 'cl-az-ent', 'كشف أنف وأذن وحنجرة', 'ENT consultation', 20, 200, 180, 220, { group: t('الأنف والأذن والحنجرة', 'ENT') }),
    F('svc-eye-consult', 'cl-az-eye', 'كشف عيون', 'Eye consultation', 20, 200, 180, 220, { group: t('العيون', 'Eyes') }),
    F('svc-card-consult', 'cl-az-card', 'كشف قلب', 'Cardiology consultation', 30, 300, 270, 330, { group: t('القلب', 'Cardiology') }),
    F('svc-rad-xray-chest', 'cl-az-rad', 'أشعة سينية للصدر', 'Chest X-ray', 15, 150, 130, 170, { kind: 'once', group: t('أشعة', 'Imaging') }),
    F('svc-rad-us-abd', 'cl-az-rad', 'أشعة صوتية للبطن', 'Abdominal ultrasound', 30, 350, 320, 380, { kind: 'once', group: t('أشعة', 'Imaging'), w3: { visible: false } }),
    F('svc-lab-vitd', null, 'تحليل فيتامين د', 'Vitamin D test', 10, 120, 100, 140, { kind: 'once', group: t('مختبر', 'Lab') }),
    F('svc-lab-hba1c', null, 'تحليل السكر التراكمي', 'HbA1c test', 10, 90, 80, 100, { kind: 'once', group: t('مختبر', 'Lab') }),
    F('svc-lab-lipid', null, 'تحليل الدهون', 'Lipid profile', 10, 110, 100, 120, { kind: 'once', group: t('مختبر', 'Lab'), w3: { visible: false } }),
    F('svc-hhc-physio', 'cl-az-hhc', 'علاج طبيعي بالبيت', 'Home physiotherapy', 60, 350, 320, 380, { group: t('رعاية منزلية', 'Home care'), w3: home }),
    F('svc-hhc-sample', 'cl-az-hhc', 'سحب عينة بالبيت', 'Home sample collection', 30, 150, 130, 170, { kind: 'once', group: t('رعاية منزلية', 'Home care'), w3: home }),
    // Wave 4 D6: wound dressing (Figma B visit 4822 «تغيير ضماد جرح»; practitioner form «غيار جروح») → 33 services, 28 visible.
    F('svc-hhc-wound', 'cl-az-hhc', 'تغيير ضماد جرح', 'Wound dressing', 45, 120, 100, 140, { group: t('رعاية منزلية', 'Home care'), w3: home }),
  )
  void byId

  // Nabdi review requests (Pending review 2018:1832). replyBy stored as drawn (D10): 6 / 7 Rajab.
  const serviceRequests = [
    {
      id: 'SR-1', serviceId: 'svc-hhc-iv', branchId: 'aziziyah', type: 'new', fromHalalas: null, toHalalas: 22000, changePct: null, reason: null,
      proposed: { name: t('محلول وريدي بالبيت', 'IV drip at home'), category: 'home-care', nabdiSpecialty: SPECIALTY['cl-az-hhc'], visitType: 'home', durationMin: 45, priceHalalas: 22000, branchIds: ['aziziyah', 'naseem'] },
      sentBy: 'u-sarah', sentAt: at(H.r2, '11:20'), replyBy: H.r6, status: 'pending', decidedAt: null, nabdiReason: null,
    },
    {
      id: 'SR-2', serviceId: 'svc-dent-clean', branchId: 'aziziyah', type: 'price', fromHalalas: 35000, toHalalas: 45000, changePct: 28.6,
      reason: t('تغيّر سعر المواد', 'Supply costs went up'), proposed: null,
      sentBy: 'u-abdullah-h', sentAt: at(H.r3, '09:05'), replyBy: H.r7, status: 'pending', decidedAt: null, nabdiReason: null,
    },
    {
      id: 'SR-3', serviceId: 'svc-dent-fluoride', branchId: 'aziziyah', type: 'new', fromHalalas: null, toHalalas: 12000, changePct: null, reason: null,
      proposed: { name: t('فلورايد للأطفال', 'Fluoride for children'), category: 'dental', nabdiSpecialty: SPECIALTY['cl-az-dent'], visitType: 'clinic', durationMin: 20, priceHalalas: 12000, branchIds: ['aziziyah'] },
      sentBy: 'u-abdullah-h', sentAt: at(H.j28, '12:00'), replyBy: '2026-12-10', status: 'declined', decidedAt: at(H.r1, '14:40'),
      nabdiReason: t('نبضي: السعر أعلى من المعتاد بالمنطقة، المعتاد من 80 إلى 100 ر.س.', 'Nabdi: price is above the area norm of SAR 80 to 100.'),
    },
  ]

  // Change log (2019:2212) — the 7 drawn rows + the 12 Jumada II duration row from the Service detail (map §6.2).
  const name = (id) => services.find((s) => s.id === id).name
  const L = (id, when, serviceId, kind, from, to, by, result, requestId = null) => ({ id, at: when, serviceId, serviceName: name(serviceId), kind, from, to, by, result, requestId })
  const serviceLog = [
    L('SL-8', at(H.r4, '10:12'), 'svc-derm-consult', 'price', 24000, 25000, 'u-sarah', 'applied'),
    L('SL-7', at(H.r3, '09:05'), 'svc-dent-clean', 'price', 35000, 45000, 'u-abdullah-h', 'waiting', 'SR-2'),
    L('SL-6', at(H.r2, '11:20'), 'svc-hhc-iv', 'new', null, 22000, 'u-sarah', 'waiting', 'SR-1'),
    L('SL-5', at(H.r1, '14:40'), 'svc-dent-fluoride', 'new', null, 12000, 'u-abdullah-h', 'declined', 'SR-3'),
    L('SL-4', at(H.j29, '16:15'), 'svc-pt-session', 'hidden', null, null, 'u-sarah', 'hidden'),
    L('SL-3', at(H.j27, '13:00'), 'svc-hhc-nursing', 'duration', 45, 60, 'u-sarah', 'applied'),
    // Drawn «وافق نبضي» although +13.3% is under 15%: kept as drawn (an older rule; map §5.6).
    L('SL-2', at(H.j25, '09:30'), 'svc-rad-knee-mri', 'price', 75000, 85000, 'u-abdullah-h', 'approved'),
    L('SL-1', at(H.j12, '11:00'), 'svc-derm-consult', 'duration', 20, 15, 'u-sarah', 'applied'),
  ]
  // Wave 3 review S5: the 15% rule measures from the last Nabdi-approved price; seed = the current list price of every
  // live / price-review row (teeth cleaning: 350, its 450 is still in review). Pending / declined rows: none yet.
  // Log rows get a monotonic `seq` (order under the fixed clock = at, then seq).
  return {
    services: services.map((x) => ({ ...x, approvedPriceHalalas: x.status === 'live' || x.status === 'price-review' ? x.priceHalalas : null })),
    serviceRequests,
    serviceLog: serviceLog.map((r) => ({ ...r, seq: Number(r.id.slice(3)) })),
  }
}
