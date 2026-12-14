// Wave 1 core seed (docs/WAVE1_MAP.md §4). Figma rows are word for word; rows marked `filled: true` were not drawn
// (Figma shows 8 of 27 clinics and 8 of 24 users) and were filled with realistic demo data. Run: node scripts/seed/core.mjs
import { writeFileSync, mkdirSync } from 'node:fs'
const out = (name, data) => writeFileSync(`data/seed/${name}.json`, JSON.stringify(data, null, 2) + '\n')
mkdirSync('data/seed', { recursive: true })
const t = (ar, en) => ({ ar, en })

out('org', {
  id: 'org-taiba', demo: true,
  name: t('مستشفى طيبة', 'Taiba Hospital'), initial: t('ط', 'T'), type: t('مستشفى عام', 'General hospital'),
  rating: { value: 4.6, count: 1284 }, verified: true,
  mohLicence: '1448-RYD-20417', cr: '1010458821', vat: '300458821700003', unifiedNumber: '920012345',
  email: 'care@taiba.sa', website: 'taiba.sa',
  address: t('الرياض، حي العزيزية، طريق ديراب', 'Riyadh, Al Aziziyah, Dirab Rd'),
  about: t('مستشفى طيبة يخدم الرياض من 1427، فيه 27 عيادة وزيارات منزلية في أحياء الجنوب والغرب.', 'Taiba Hospital has served Riyadh since 2006, with 27 clinics and home visits across the south and west.'),
  contract: { no: 'NB-CT-1447-0381', start: '1447-01-01H', renews: '1449-01-01H', noticeDays: 60, settlement: 'weekly-sunday',
    accountManager: { name: t('عبدالله الشهري', 'Abdullah Al-Shehri'), initials: t('عش', 'AS'), title: t('مدير حسابات المستشفيات · نبضي', 'Hospital accounts manager · Nabdi') } },
  commission: { nabdi: 0.1, nabdiPayAtClinic: 0.1, online: 0, walkin: 0, paymentFee: 0.025 },
  bank: { name: t('مصرف الراجحي', 'Al Rajhi Bank'), holder: t('شركة طيبة للخدمات الطبية', 'Taiba Medical Services Co.'), ibanMasked: 'SA•• •••• •••• •••• 4417', last4: '4417', verified: true },
  paymentMethods: { mada: true, cards: true, applePay: true, tamara: true, payAtClinic: true, bankTransfer: { on: false, locked: true } },
  channels: { nabdi: { on: true, bookings30d: 1912, share: 58 }, online: { on: true, bookings30d: 890, share: 27, embed: 'nabdi.sa/w/taiba' }, walkin: { on: true, bookings30d: 495, share: 15 } },
})

// Switchable per branch (Add branch sheet 2029:7524): home-care, services. Bookings & cases is always on.
out('branches', [
  { id: 'aziziyah', main: true, name: t('فرع العزيزية', 'Al Aziziyah branch'), short: t('فرع العزيزية', 'Aziziyah branch'),
    city: t('الرياض', 'Riyadh'), address: t('الرياض، حي العزيزية، طريق ديراب', 'Riyadh, Al Aziziyah, Dirab Rd'), phone: '011 456 2200',
    modulesOff: [], channelsOff: [], bookingsStatus: { status: 'accepting' } },
  { id: 'naseem', name: t('فرع النسيم', 'Al Naseem branch'), short: t('فرع النسيم', 'Al Naseem branch'),
    city: t('الرياض', 'Riyadh'), address: t('الرياض، حي النسيم، شارع حسان بن ثابت', 'Riyadh, Al Naseem, Hassan bin Thabit St'), phone: '011 456 2300',
    modulesOff: ['home-care'], channelsOff: [], bookingsStatus: { status: 'accepting' } },
  { id: 'sharaie', name: t('فرع الشرائع', 'Al Sharaie branch'), short: t('فرع الشرائع', 'Al Sharaie branch'),
    city: t('مكة', 'Makkah'), address: t('مكة، حي الشرائع، طريق الشرائع', 'Makkah, Al Sharaie, Al Sharaie Rd'), phone: '012 530 7700',
    modulesOff: ['home-care'], channelsOff: ['nabdi'], pausedUntil: '2026-12-19', // 10 Rajab 1448
    bookingsStatus: { status: 'paused', until: 'date', resumeAt: '2026-12-19T00:00:00+03:00' } },
])

const C = (id, branchId, ar, en, specAr, specEn, doctors, services, onNabdi = true, staff, filled = false) =>
  ({ id, branchId, name: t(ar, en), specialty: t(specAr, specEn), doctors, services, onNabdi, ...(staff ? { staff } : {}), ...(filled ? { filled } : {}) })
// Where the clinic is in the building (Booking detail «الباطنة · الدور الثاني»; the others filled).
const LOCATION = {
  'cl-az-int': t('الدور الثاني', '2nd floor'),
  'cl-az-ortho': t('الدور الأول', '1st floor'),
  'cl-az-dent': t('الدور الأرضي', 'Ground floor'),
  'cl-az-peds': t('الدور الأول', '1st floor'),
  'cl-az-pt': t('الدور الأرضي', 'Ground floor'),
  'cl-az-rad': t('الدور الأرضي', 'Ground floor'),
}
out('clinics', [
  // Al Aziziyah · 12 (8 drawn, 2020:1902)
  C('cl-az-int', 'aziziyah', 'عيادة الباطنة العامة', 'General Internal Medicine Clinic', 'الباطنة', 'Internal Medicine', 3, 14, true, t('د. ماجد العتيبي وطبيبين', 'Dr. Majed Al-Otaibi + 2')),
  C('cl-az-ortho', 'aziziyah', 'عيادة العظام والمفاصل', 'Bone & Joint Clinic', 'جراحة العظام', 'Orthopedics', 2, 11, true, t('د. خالد المطيري وطبيب', 'Dr. Khalid Al-Mutairi + 1')),
  C('cl-az-dent', 'aziziyah', 'عيادة الأسنان', 'Dental Clinic', 'طب الأسنان', 'Dentistry', 4, 22, true, t('د. نوف الشهري و3 أطباء', 'Dr. Nouf Al-Shehri + 3')),
  C('cl-az-derm', 'aziziyah', 'عيادة الجلدية', 'Skin Clinic', 'الجلدية', 'Dermatology', 1, 9, true, t('د. ريم الزهراني', 'Dr. Rim Al-Zahrani')),
  C('cl-az-peds', 'aziziyah', 'عيادة الأطفال', "Children's Clinic", 'طب الأطفال', 'Pediatrics', 2, 8, true, t('د. فيصل العمري وطبيب', 'Dr. Faisal Al-Omari + 1')),
  C('cl-az-obgyn', 'aziziyah', 'عيادة النساء والولادة', "Women's Health Clinic", 'النساء والولادة', 'Obstetrics & Gynecology', 2, 12, true, t('د. هيفاء الدوسري وطبيبة', 'Dr. Haifa Al-Dossari + 1')),
  C('cl-az-pt', 'aziziyah', 'وحدة العلاج الطبيعي', 'Physiotherapy Unit', 'العلاج الطبيعي', 'Physiotherapy', 2, 6, true, t('أخصائيين اثنين', '2 therapists')),
  C('cl-az-rad', 'aziziyah', 'قسم الأشعة', 'Radiology Department', 'الأشعة', 'Radiology', 0, 5, false, t('بالتحويل من الأطباء فقط', 'Referral from doctors only')),
  C('cl-az-ent', 'aziziyah', 'عيادة الأنف والأذن والحنجرة', 'ENT Clinic', 'الأنف والأذن والحنجرة', 'Ear, Nose & Throat', 1, 7, true, null, true),
  C('cl-az-eye', 'aziziyah', 'عيادة العيون', 'Eye Clinic', 'طب وجراحة العيون', 'Ophthalmology', 1, 6, true, null, true),
  C('cl-az-card', 'aziziyah', 'عيادة القلب', 'Heart Clinic', 'القلب والأوعية الدموية', 'Cardiology', 1, 8, true, null, true),
  C('cl-az-hhc', 'aziziyah', 'وحدة الرعاية المنزلية', 'Home Care Unit', 'الرعاية الصحية المنزلية', 'Home healthcare', 0, 9, true, null, true),
  // Al Naseem · 9 (filled; no home-care units)
  ...[['int', 'عيادة الباطنة', 'Internal Medicine Clinic', 'الباطنة', 'Internal Medicine'], ['peds', 'عيادة الأطفال', "Children's Clinic", 'طب الأطفال', 'Pediatrics'],
    ['dent', 'عيادة الأسنان', 'Dental Clinic', 'طب الأسنان', 'Dentistry'], ['derm', 'عيادة الجلدية', 'Skin Clinic', 'الجلدية', 'Dermatology'],
    ['obgyn', 'عيادة النساء والولادة', "Women's Health Clinic", 'النساء والولادة', 'Obstetrics & Gynecology'], ['fm', 'عيادة طب الأسرة', 'Family Medicine Clinic', 'طب الأسرة', 'Family Medicine'],
    ['eye', 'عيادة العيون', 'Eye Clinic', 'طب وجراحة العيون', 'Ophthalmology'], ['ent', 'عيادة الأنف والأذن والحنجرة', 'ENT Clinic', 'الأنف والأذن والحنجرة', 'Ear, Nose & Throat'],
    ['pt', 'وحدة العلاج الطبيعي', 'Physiotherapy Unit', 'العلاج الطبيعي', 'Physiotherapy']].map(([k, ar, en, sa, se]) => C(`cl-na-${k}`, 'naseem', ar, en, sa, se, k === 'pt' ? 2 : 1, 6, true, null, true)),
  // Al Sharaie · 6 (filled; clinics only)
  ...[['int', 'عيادة الباطنة', 'Internal Medicine Clinic', 'الباطنة', 'Internal Medicine'], ['peds', 'عيادة الأطفال', "Children's Clinic", 'طب الأطفال', 'Pediatrics'],
    ['dent', 'عيادة الأسنان', 'Dental Clinic', 'طب الأسنان', 'Dentistry'], ['fm', 'عيادة طب الأسرة', 'Family Medicine Clinic', 'طب الأسرة', 'Family Medicine'],
    ['obgyn', 'عيادة النساء والولادة', "Women's Health Clinic", 'النساء والولادة', 'Obstetrics & Gynecology'], ['derm', 'عيادة الجلدية', 'Skin Clinic', 'الجلدية', 'Dermatology']].map(([k, ar, en, sa, se]) => C(`cl-sh-${k}`, 'sharaie', ar, en, sa, se, 1, 5, true, null, true)),
].map((c) => (LOCATION[c.id] ? { ...c, location: LOCATION[c.id] } : c)))

// Wave 3 review: `sex` ('m'|'f') on every user (Arabic copy agrees with it: «اعتمدت» / «اعتمد», «د. نوف» …).
const FEMALE = new Set(['u-sarah', 'u-noura', 'u-mona', 'u-hind', 'u-haifa', 'u-nouf', 'u-rim', 'u-amal', 'u-maha', 'u-abeer', 'u-rima'])
const U = (id, role, ar, en, iar, ien, email, branchIds, status = 'active', extra = {}) =>
  ({ id, role, name: t(ar, en), initials: t(iar, ien), sex: FEMALE.has(id) ? 'f' : 'm', email, branchIds, status, twoStep: true, prefs: { sidebarCollapsed: false }, ...extra })
out('users', [
  // drawn (2023:2083)
  U('u-sarah', 'admin', 'سارة العتيبي', 'Sarah Al-Otaibi', 'سع', 'SA', 'sarah@taiba.sa', 'all', 'active', { title: t('مديرة النظام', 'System admin') }),
  U('u-noura', 'receptionist', 'نورة القحطاني', 'Noura Al-Qahtani', 'نق', 'NQ', 'noura.q@taiba.sa', ['aziziyah']),
  U('u-khalid', 'doctor', 'د. خالد المطيري', 'Dr. Khalid Al-Mutairi', 'خم', 'KM', 'k.mutairi@taiba.sa', ['aziziyah', 'naseem'], 'active', { clinicId: 'cl-az-ortho', room: '4', staffOrder: 4 }),
  U('u-faisal-h', 'coordinator', 'فيصل الحربي', 'Faisal Al-Harbi', 'فح', 'FH', 'f.harbi@taiba.sa', ['aziziyah']),
  U('u-mona', 'field', 'منى القحطاني', 'Mona Al-Qahtani', 'مق', 'MQ', 'mona.q@taiba.sa', ['aziziyah'], 'active', { title: t('ممارسة ميدانية', 'Field practitioner'), staffOrder: 5 }),
  U('u-abdulaziz', 'accountant', 'عبدالعزيز السبيعي', 'Abdulaziz Al-Subaie', 'عس', 'AS', 'a.subaie@taiba.sa', 'all'),
  U('u-hind', 'receptionist', 'هند الشمري', 'Hind Al-Shammari', 'هش', 'HS', 'hind.s@taiba.sa', ['naseem'], 'invited'),
  U('u-bandar', 'doctor', 'د. بندر الغامدي', 'Dr. Bandar Al-Ghamdi', 'بغ', 'BG', 'b.ghamdi@taiba.sa', ['sharaie'], 'paused'),
  // filled (16): branch managers, the other drawn doctors, front desk, home-care staff, a second accountant
  ...[
    ['u-turki', 'admin', 'تركي الراشد', 'Turki Al-Rashed', 'تر', 'TR', 't.rashed@taiba.sa', ['naseem'], { title: t('مدير فرع النسيم', 'Al Naseem branch manager') }],
    ['u-amal', 'admin', 'أمل الزهراني', 'Amal Al-Zahrani', 'أز', 'AZ', 'amal.z@taiba.sa', ['sharaie'], { title: t('مديرة فرع الشرائع', 'Al Sharaie branch manager') }],
    ['u-majed', 'doctor', 'د. ماجد العتيبي', 'Dr. Majed Al-Otaibi', 'مع', 'MO', 'm.otaibi@taiba.sa', ['aziziyah'], { clinicId: 'cl-az-int' }],
    ['u-nouf', 'doctor', 'د. نوف الدوسري', 'Dr. Nouf Al-Dosari', 'ند', 'ND', 'n.dosari@taiba.sa', ['aziziyah'], { clinicId: 'cl-az-dent', room: '2', staffOrder: 3 }],
    ['u-rim', 'doctor', 'د. ريم الشهري', 'Dr. Reem Al-Shehri', 'رش', 'RS', 'r.shehri@taiba.sa', ['aziziyah'], { clinicId: 'cl-az-int', room: '1', staffOrder: 1 }],
    ['u-faisal-o', 'doctor', 'د. فيصل العمري', 'Dr. Faisal Al-Omari', 'فع', 'FO', 'f.omari@taiba.sa', ['aziziyah'], { clinicId: 'cl-az-peds' }],
    ['u-haifa', 'doctor', 'د. هيفاء الدوسري', 'Dr. Haifa Al-Dossari', 'هد', 'HD', 'h.dossari@taiba.sa', ['aziziyah'], { clinicId: 'cl-az-obgyn' }],
    ['u-fahad', 'doctor', 'د. فهد العنزي', 'Dr. Fahad Al-Anazi', 'فع', 'FA', 'f.anazi@taiba.sa', ['aziziyah'], { clinicId: 'cl-az-peds', room: '3', staffOrder: 2 }],
    // Wave 3 D3: u-yousef → Abdullah Al-Harbi (Figma B staff grid «استقبال» + Services sender); total stays 24
    ['u-abdullah-h', 'receptionist', 'عبدالله الحربي', 'Abdullah Al-Harbi', 'عح', 'AH', 'a.harbi@taiba.sa', ['aziziyah'], { staffOrder: 6 }],
    ['u-maha', 'receptionist', 'مها العتيبي', 'Maha Al-Otaibi', 'مع', 'MO', 'maha.o@taiba.sa', ['sharaie'], {}],
    ['u-abeer', 'coordinator', 'عبير المطلق', 'Abeer Al-Mutlaq', 'عم', 'AM', 'a.mutlaq@taiba.sa', ['aziziyah'], {}],
    ['u-nawaf', 'field', 'نواف الزهراني', 'Nawaf Al-Zahrani', 'نز', 'NZ', 'n.zahrani@taiba.sa', ['aziziyah'], {}],
    // Wave 4 D1: u-rima renamed to the Figma B practitioner «ريما الحارثي» (pr-rima links here)
    ['u-rima', 'field', 'ريما الحارثي', 'Rima Al-Harthi', 'رح', 'RH', 'rima.h@taiba.sa', ['aziziyah'], {}],
    // Wave 3: the 2nd dentist at Aziziyah (cl-az-dent claims 4 doctors; LV-1 needs a same-clinic cover for Dr. Nouf)
    ['u-ahmed', 'doctor', 'د. أحمد الشهراني', 'Dr. Ahmed Al-Shahrani', 'أش', 'AS', 'a.shahrani@taiba.sa', ['aziziyah'], { clinicId: 'cl-az-dent', room: '5' }],
    // Wave 4 D1: u-lama re-identified as Majed Al-Subaie (Figma B physiotherapist; pr-majed links here). Users stay 24.
    ['u-majed-s', 'field', 'ماجد السبيعي', 'Majed Al-Subaie', 'مس', 'MS', 'm.subaie@taiba.sa', ['aziziyah'], {}],
    // Wave 3 D3: u-asma (2nd accountant) → Dr. Sultan Al-Nufaie, dermatology (Figma B Service detail, Sat 4–10 PM)
    ['u-sultan', 'doctor', 'د. سلطان النفيعي', 'Dr. Sultan Al-Nufaie', 'سن', 'SN', 's.nufaie@taiba.sa', ['aziziyah'], { clinicId: 'cl-az-derm' }],
  ].map(([id, role, ar, en, iar, ien, email, b, extra]) => U(id, role, ar, en, iar, ien, email, b, 'active', { ...extra, filled: true })),
])

// Permissions matrix (2023:3663): can | view | none per role; admin column locked to can.
const P = (group, key, ar, en, receptionist, doctor, coordinator, field, accountant) =>
  ({ group, key, label: t(ar, en), values: { admin: 'can', receptionist, doctor, coordinator, field, accountant } })
out('permissions', [
  P('bookings', 'reply-requests', 'قبول ورفض حجوزات نبضي', 'Accept or decline Nabdi bookings', 'can', 'none', 'none', 'none', 'none'),
  P('bookings', 'book-change-cancel', 'حجز وتعديل وإلغاء المواعيد', 'Book, change and cancel', 'can', 'view', 'none', 'none', 'none'),
  P('bookings', 'check-in-no-show', 'تسجيل الحضور وعدم الحضور', 'Check-in and no-show', 'can', 'can', 'none', 'none', 'none'),
  P('bookings', 'case-plan', 'فتح حالة وخطة علاج', 'Open a case and treatment plan', 'view', 'can', 'none', 'none', 'none'),
  P('schedule', 'working-days-rules', 'أيام العمل وقواعد المواعيد', 'Working days and booking rules', 'none', 'view', 'none', 'none', 'none'),
  P('schedule', 'request-leave', 'طلب إجازة', 'Request leave', 'can', 'can', 'can', 'can', 'can'),
  P('schedule', 'approve-leave', 'اعتماد الإجازات والعطل', 'Approve leave and holidays', 'none', 'none', 'none', 'none', 'none'),
  P('services-home-care', 'services-prices', 'إضافة الخدمات وتعديل الأسعار', 'Add services and edit prices', 'none', 'view', 'can', 'none', 'view'),
  P('services-home-care', 'dispatch', 'توزيع الزيارات المنزلية', 'Dispatch home visits', 'none', 'none', 'can', 'none', 'none'),
  P('services-home-care', 'visit-status', 'تحديث حالة الزيارة', 'Update visit status', 'none', 'none', 'can', 'can', 'none'),
  P('finance-reviews', 'settlements', 'التسويات والكشوف', 'Settlements and statements', 'none', 'none', 'none', 'none', 'can'),
  P('finance-reviews', 'refunds', 'الاسترداد', 'Refunds', 'none', 'none', 'none', 'none', 'can'),
  P('finance-reviews', 'invoices', 'الفواتير وإرسالها للمريض', 'Invoices and sending them', 'can', 'none', 'none', 'none', 'can'),
  P('finance-reviews', 'reply-reviews', 'الرد على التقييمات', 'Reply to reviews', 'none', 'view', 'none', 'none', 'none'),
  P('settings', 'users-permissions', 'المستخدمين والصلاحيات', 'Users and permissions', 'none', 'none', 'none', 'none', 'none'),
  P('settings', 'contract-bank', 'العقد والحساب البنكي', 'Contract and bank account', 'none', 'none', 'none', 'none', 'view'),
])

out('settings', {
  today: '2026-12-13', // Sunday 4 Rajab 1448 (DEMO_TODAY)
  now: '2026-12-13T10:40:00+03:00', // demo clock = Figma's pause dialog (now 10:40, «لساعة» → 11:40 AM); still morning («صباح الخير»)
  currentUserId: 'u-sarah',
  currentBranchId: 'aziziyah',
  // Demo clock (src/lib/server/clock.js): 'fixed' → every server rule and stamp uses `now`; 'real' → the wall clock.
  clock: 'fixed',
  // Wave 1 stand-ins until module seeds exist. Bookings is computed from data/seed/requests.json (Wave 2).
  demoCounts: { 'home-care': 3, reviews: 2, notifications: 5 },
  // New requests KPIs (Bookings 17:5975) that history rows can't back cheaply. src/lib/server/bookings.js
  // requestStats() adds the replies made since `asOf` (accept / decline actions) on top of these.
  bookingStats: { asOf: '2026-12-13T10:40:00+03:00', acceptancePct: 96, acceptanceDeltaPct: 2, avgReplyMin: 6, acceptedToday: 11, receivedToday: 12, declinedWeek: 2, declinedLastWeek: 5 },
})
console.log('core seed written')
