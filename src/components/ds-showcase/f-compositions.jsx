'use client'

// Showcase F — portal compositions (builder C, WAVE0 map C1–C8). Demo data = the Figma frames (Taiba Hospital,
// today Sunday 4 Rajab 1448 = 13 Dec 2026 = DEMO_TODAY, "now" 10:40 AM). Frame captions are showcase text.
import * as React from 'react'
import { useLocale } from 'next-intl'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Section, Demo, useL } from './kit'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Avatar } from '@/components/ui/avatar'
import { notify } from '@/components/nabdi/notify'
import { DEMO_TODAY, addDays, fromHijri } from '@/lib/dates'
import { sar } from '@/lib/money'
import { CountdownChip } from '@/components/portal/countdown-chip'
import { ChannelBarChart } from '@/components/portal/channel-bar-chart'
import { CalendarToolbar, CalendarLegend, DayGrid, WeekGrid, MonthGrid } from '@/components/portal/booking-calendar'
import { StaffWeekGrid } from '@/components/portal/staff-week-grid'
import { ShiftChip, ShiftLegend } from '@/components/portal/shift-chip'
import { PermissionsMatrix, PermissionKey } from '@/components/portal/permissions-matrix'
import { VisitTimeline } from '@/components/portal/visit-timeline'
import { MapPlaceholder } from '@/components/portal/map-placeholder'
import { RatingBreakdown, AspectBars } from '@/components/portal/rating-breakdown'
import { LoadBar } from '@/components/portal/load-bar'
import { PaymentCodeCard } from '@/components/portal/payment-code-card'
import { SendToPatient } from '@/components/portal/send-to-patient'

const NOW = Date.parse(`${DEMO_TODAY}T10:40:00+03:00`)
const at = (sec) => NOW + sec * 1000

/* ---------- framed preview: fixed content width, scrolls sideways on small screens ---------- */
function Frame({ label, width, className, children }) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      {label && <div className="type-label-xs text-muted-foreground">{label}</div>}
      <div className="overflow-x-auto rounded-xl border border-border bg-background">
        <div className={cn('p-6', className)} style={width ? { width } : undefined}>
          {children}
        </div>
      </div>
    </div>
  )
}
const W1440 = 1120 + 48 // 1440 content column (1120) + frame padding
const W768 = 656 + 48 // 768 − rail 64 − page padding 48 = 656

/* ================================================================== */
/* Demo data (Figma)                                                   */
/* ================================================================== */
const pair = (ar, en) => ({ ar, en })

const CHART_DAYS = [
  ['mon', pair('الإثنين', 'Mon'), [30, 14, 8]],
  ['tue', pair('الثلاثاء', 'Tue'), [27, 13, 7]],
  ['wed', pair('الأربعاء', 'Wed'), [32, 15, 8]],
  ['thu', pair('الخميس', 'Thu'), [20, 9, 5]],
  ['fri', pair('الجمعة', 'Fri'), null],
  ['sat', pair('السبت', 'Sat'), [17, 8, 4]],
  ['today', pair('اليوم', 'Today'), [28, 13, 7]],
]

const DOCTORS = [
  { id: 'rim', name: pair('د. ريم الشهري', 'Dr. Rim Al-Shehri'), specialty: pair('الباطنة', 'Internal medicine'), count: 5 },
  { id: 'khalid', name: pair('د. خالد المطيري', 'Dr. Khalid Al-Mutairi'), specialty: pair('العظام', 'Orthopaedics'), count: 3 },
  { id: 'fahd', name: pair('د. فهد العنزي', 'Dr. Fahd Al-Anazi'), specialty: pair('الأطفال', 'Paediatrics'), count: 4 },
  { id: 'nouf', name: pair('د. نوف الدوسري', 'Dr. Nouf Al-Dosari'), specialty: pair('الأسنان', 'Dental'), count: 4 },
]
const bk = (id, start, minutes, ar, en, status = 'confirmed', service) => ({
  id,
  start,
  minutes,
  name: ar ? pair(ar, en) : null,
  status,
  service,
})
const DAY_BOOKINGS = {
  rim: [
    bk('r1', '9:00', 30, 'فيصل الدوسري', 'Faisal Al-Dosari', 'checked-in'),
    bk('r2', '10:00', 30, 'مها العسيري', 'Maha Al-Asiri'),
    bk('r3', '12:00', 60, null, null, 'break'),
    bk('r4', '14:00', 30, 'عمر باوزير', 'Omar Bawazir'),
    bk('r5', '16:00', 30, 'هند الغامدي', 'Hind Al-Ghamdi', 'awaiting'),
  ],
  khalid: [
    bk('k1', '10:30', 45, 'محمد القحطاني', 'Mohammed Al-Qahtani', 'checked-in'),
    bk('k2', '11:30', 45, 'بدر الشهراني', 'Badr Al-Shahrani'),
    bk('k3', '13:00', 60, null, null, 'break'),
    bk('k4', '15:00', 45, 'سلمان القرني', 'Salman Al-Qarni'),
  ],
  fahd: [
    bk('f1', '11:00', 30, 'نورة المالكي', 'Noura Al-Maliki', 'waiting'),
    bk('f2', '12:30', 30, 'ليان الغامدي', 'Layan Al-Ghamdi'),
    bk('f3', '16:30', 30, 'عبدالله الصاعدي', 'Abdullah Al-Saedi'),
    bk('f4', '18:30', 30, 'لمى السبيعي', 'Lama Al-Subaie', 'awaiting'),
  ],
  nouf: [
    bk('n1', '9:00', 45, 'تركي البقمي', 'Turki Al-Buqami', 'no-show'),
    bk('n2', '10:00', 60, 'رهف السلمي', 'Rahaf Al-Sulami', 'confirmed', pair('تقويم', 'Orthodontics')),
    bk('n3', '13:00', 45, 'ماجد الرشيدي', 'Majed Al-Rashidi'),
    bk('n4', '17:00', 45, 'دانة الفيفي', 'Dana Al-Faifi'),
  ],
}
const WEEK_BOOKINGS = (start) => ({
  [addDays(start, 0)]: [
    bk('w1', '9:00', 45, 'تركي البقمي', 'Turki Al-Buqami', 'no-show'),
    bk('w2', '10:00', 60, 'رهف السلمي', 'Rahaf Al-Sulami'),
    bk('w3', '13:00', 45, 'ماجد الرشيدي', 'Majed Al-Rashidi'),
    bk('w4', '17:00', 45, 'دانة الفيفي', 'Dana Al-Faifi'),
  ],
  [addDays(start, 1)]: [bk('w5', '10:00', 45, 'تركي العتيبي', 'Turki Al-Otaibi'), bk('w6', '13:00', 45, 'أمل الزهراني', 'Amal Al-Zahrani')],
  [addDays(start, 2)]: [
    bk('w7', '9:00', 45, 'خالد السهلي', 'Khalid Al-Sahli'),
    bk('w8', '11:00', 45, 'ريم القرشي', 'Reem Al-Qurashi'),
    bk('w9', '16:00', 45, 'سعود المري', 'Saud Al-Marri'),
  ],
  [addDays(start, 3)]: [bk('w10', '11:00', 45, 'يوسف الزهراني', 'Yousef Al-Zahrani', 'awaiting'), bk('w11', '14:00', 60, 'هيفاء العمري', 'Haifa Al-Omari')],
  [addDays(start, 4)]: [bk('w12', '9:00', 45, 'نايف الحربي', 'Naif Al-Harbi'), bk('w13', '12:00', 45, 'شهد البلوي', 'Shahad Al-Balawi')],
  [addDays(start, 6)]: [bk('w14', '10:00', 60, 'وعد الجهني', 'Waad Al-Juhani'), bk('w15', '15:00', 45, 'إياد الثبيتي', 'Iyad Al-Thubaiti')],
})
// Rajab 1448: day → [count, awaiting] (Fridays and the last days have none, as drawn).
const MONTH_COUNTS = {
  1: [14], 3: [11], 4: [18, 2], 5: [9, 1], 6: [12], 7: [15, 1], 8: [11], 10: [6], 11: [16, 1], 12: [13], 13: [14], 14: [10],
  15: [12], 17: [4], 18: [9], 19: [7], 20: [5], 21: [6], 22: [3], 24: [2], 25: [4], 26: [3], 27: [1],
}

const SH = {
  m: { kind: 'morning', detail: pair('8:00 ص إلى 4:00 م', '8 AM–4 PM') },
  e: { kind: 'evening', detail: pair('2:00 م إلى 10:00 م', '2 PM–10 PM') },
  eSat: { kind: 'evening', detail: pair('4:00 م إلى 10:00 م', '4 PM–10 PM') },
  leave: { kind: 'leave', label: pair('إجازة مرضية', 'Sick leave'), detail: pair('يوم كامل', 'Full day') },
  conflict: { kind: 'conflict', detail: pair('دوام بفرع الملز', 'Shift at Malaz') },
  off: { kind: 'off' },
}
const STAFF = [
  ['rim', pair('د. ريم الشهري', 'Dr. Rim Al-Shehri'), pair('جلدية', 'Dermatology'), pair('ري', 'RS'), ['m', 'm', 'm', 'm', 'm', null, 'off']],
  ['fahd', pair('د. فهد العنزي', 'Dr. Fahd Al-Anazi'), pair('باطنية', 'Internal medicine'), pair('فع', 'FA'), ['leave', 'e', 'e', 'e', 'm', null, 'eSat']],
  ['nouf', pair('د. نوف الدوسري', 'Dr. Nouf Al-Dosari'), pair('أطفال', 'Paediatrics'), pair('نو', 'ND'), ['m', 'm', 'm', 'm', 'm', null, 'eSat']],
  ['khalid', pair('د. خالد المطيري', 'Dr. Khalid Al-Mutairi'), pair('أسنان', 'Dental'), pair('خم', 'KM'), ['e', 'e', 'conflict', 'e', 'm', null, 'eSat']],
  ['mona', pair('منى القحطاني', 'Mona Al-Qahtani'), pair('تمريض', 'Nursing'), pair('من', 'MQ'), ['m', 'm', 'm', 'm', 'm', null, 'eSat']],
  ['abdullah', pair('عبدالله الحربي', 'Abdullah Al-Harbi'), pair('استقبال', 'Reception'), pair('عح', 'AH'), ['m', 'm', 'm', 'm', 'm', null, 'eSat']],
]

const ROLE_KEYS = ['admin', 'reception', 'doctor', 'coordinator', 'field', 'accountant']
const P = (s) => Object.fromEntries(ROLE_KEYS.map((k, i) => [k, { c: 'can', v: 'view', n: 'none' }[s[i]]]))
const PERM_GROUPS = [
  [pair('الحجوزات', 'Bookings'), [
    [pair('قبول ورفض حجوزات نبضي', 'Accept and decline Nabdi bookings'), 'ccnnnn'],
    [pair('حجز وتعديل وإلغاء المواعيد', 'Book, change and cancel appointments'), 'ccvnnn'],
    [pair('تسجيل الحضور وعدم الحضور', 'Check-ins and no-shows'), 'cccnnn'],
    [pair('فتح حالة وخطة علاج', 'Open a case and treatment plan'), 'cvcnnn'],
  ]],
  [pair('الجدول', 'Schedule'), [
    [pair('أيام العمل وقواعد المواعيد', 'Working days and booking rules'), 'cnvnnn'],
    [pair('طلب إجازة', 'Request leave'), 'cccccc'],
    [pair('اعتماد الإجازات والعطل', 'Approve leave and holidays'), 'cnnnnn'],
  ]],
  [pair('الخدمات والرعاية المنزلية', 'Services and home care'), [
    [pair('إضافة الخدمات وتعديل الأسعار', 'Add services and change prices'), 'cnvcnv'],
    [pair('توزيع الزيارات المنزلية', 'Assign home visits'), 'cnncnn'],
    [pair('تحديث حالة الزيارة', 'Update visit status'), 'cnnccn'],
  ]],
  [pair('المالية والتقييمات', 'Finance and reviews'), [
    [pair('التسويات والكشوف', 'Settlements and statements'), 'cnnnnc'],
    [pair('الاسترداد', 'Refunds'), 'cnnnnc'],
    [pair('الفواتير وإرسالها للمريض', 'Invoices and sending them to the patient'), 'ccnnnc'],
    [pair('الرد على التقييمات', 'Replying to reviews'), 'cnvnnn'],
  ]],
  [pair('الإعدادات', 'Settings'), [
    [pair('المستخدمين والصلاحيات', 'Users and permissions'), 'cnnnnn'],
    [pair('العقد والحساب البنكي', 'Contract and bank account'), 'cnnnnv'],
  ]],
]

const VISIT_STEPS = [
  ['done', pair('انطلبت من نبضي', 'Booked on Nabdi'), pair('3 رجب · 8:12 م', '3 Rajab · 8:12 PM')],
  ['done', pair('توزّعت على نواف الزهراني', 'Assigned to Nawaf Al-Zahrani'), pair('4 رجب · 7:40 ص · تلقائي', '4 Rajab · 7:40 AM · auto')],
  ['done', pair('طلع للمريضة', 'Left for the patient'), pair('9:48 ص', '9:48 AM')],
  ['current', pair('في الطريق', 'On the way'), pair('يوصل تقريبًا 10:12 ص', 'ETA 10:12 AM')],
  ['upcoming', pair('وصل وسجّل دخول', 'Arrived and checked in'), pair('بالموقع', 'By location')],
  ['upcoming', pair('المريضة أكدت الجلسة برمزها', 'Patient confirmed with her code'), pair('6 أرقام من تطبيق نبضي أو رسالة', '6 digits from the Nabdi app or SMS')],
  ['upcoming', pair('خلصت وسجّل خروج', 'Done and checked out'), pair('المبلغ يدخل تسوية الأسبوع', 'Amount joins the weekly settlement')],
]
const ACTIVITY = [
  ['muted', pair('طلب المريض الحجز من تطبيق نبضي', 'Patient requested via the Nabdi app'), pair('2 رجب · 9:12 م', '2 Rajab · 9:12 PM')],
  ['primary', pair('قبلت سارة العتيبي الحجز', 'Sarah Al-Otaibi accepted the booking'), pair('2 رجب · 9:20 م', '2 Rajab · 9:20 PM')],
  ['primary', pair('انرسل التأكيد برسالة نصية وواتساب وتطبيق نبضي', 'Confirmation sent by SMS, WhatsApp and the Nabdi app'), pair('2 رجب · 9:20 م', '2 Rajab · 9:20 PM')],
  ['primary', pair('انرسل تذكير قبل الموعد بيوم', 'Reminder sent one day before'), pair('3 رجب · 2:00 م', '3 Rajab · 2:00 PM')],
]

const PRACTITIONERS = [
  [pair('منى القحطاني', 'Mona Al-Qahtani'), pair('ممرضة', 'Nurse'), pair('من', 'MQ'), 2, 5, 'success', pair('متاحة', 'Available')],
  [pair('ماجد السبيعي', 'Majed Al-Subaie'), pair('علاج طبيعي', 'Physiotherapy'), pair('ما', 'MS'), 3, 4, 'info', pair('في زيارة', 'On a visit')],
  [pair('نواف الزهراني', 'Nawaf Al-Zahrani'), pair('سحب عينات', 'Sample collection'), pair('نز', 'NZ'), 4, 6, 'primary', pair('في الطريق', 'On the way')],
  [pair('تركي الدوسري', 'Turki Al-Dosari'), pair('ممرض', 'Nurse'), pair('تد', 'TD'), 3, 5, 'destructive', pair('متأخر', 'Late')],
  [pair('ريما الحارثي', 'Rima Al-Harthi'), pair('علاج طبيعي', 'Physiotherapy'), pair('رح', 'RH'), 1, 4, 'success', pair('متاحة', 'Available')],
]

const SENT_TOAST = pair('انرسلت للمريض', 'Sent to the patient') // inferred toast copy
const MASKED = '+966 5• ••• 4821'

/* ================================================================== */
export function ShowcaseF() {
  const L = useL()
  const locale = useLocale()
  const loc = (list) => list.map((b) => ({ ...b, name: b.name ? L(b.name) : undefined, service: b.service && L(b.service) }))

  const [view, setView] = React.useState('day')
  const [group, setGroup] = React.useState('doctor')
  const [perms, setPerms] = React.useState({})
  const [paySeed, setPaySeed] = React.useState(0)

  const weekStart = DEMO_TODAY // Sunday 4 Rajab 1448
  const rajab = Object.fromEntries(
    Object.entries(MONTH_COUNTS).map(([d, [count, awaiting]]) => [fromHijri(1448, 7, Number(d)), { count, awaiting }]),
  )
  const doctors = DOCTORS.map((d) => ({ ...d, name: L(d.name), specialty: L(d.specialty) }))
  const dayBookings = Object.fromEntries(Object.entries(DAY_BOOKINGS).map(([k, list]) => [k, loc(list)]))
  const weekBookings = Object.fromEntries(Object.entries(WEEK_BOOKINGS(weekStart)).map(([k, list]) => [k, loc(list)]))
  const openBooking = (b) => notify.info(b.name)

  const titles = {
    day: { title: L(pair('الأحد 4 رجب 1448 · 13 ديسمبر 2026', 'Sunday 4 Rajab 1448 · 13 Dec 2026')), compact: L(pair('الأحد 4 رجب 1448', 'Sunday 4 Rajab 1448')) },
    week: { title: L(pair('من 4 إلى 10 رجب 1448 · 13 إلى 19 ديسمبر', '4–10 Rajab 1448 · 13–19 Dec')), compact: L(pair('من 4 إلى 10 رجب 1448', '4–10 Rajab 1448')) },
    month: { title: L(pair('رجب 1448 · ديسمبر 2026 إلى يناير 2027', 'Rajab 1448 · Dec 2026 – Jan 2027')), compact: L(pair('رجب 1448', 'Rajab 1448')) },
  }
  const groupBy = {
    value: group,
    onChange: setGroup,
    options: [
      { value: 'doctor', label: L(pair('حسب الطبيب', 'By doctor')) },
      { value: 'dental', label: L(pair('عيادة الأسنان', 'Dental clinic')) },
      { value: 'all', label: L(pair('كل العيادات', 'All clinics')) },
    ],
  }
  const noop = () => {}

  const staff = STAFF.map(([id, name, role, initials, days]) => ({
    id,
    name: L(name),
    role: L(role),
    initials: L(initials),
    shifts: Object.fromEntries(
      days
        .map((k, i) => [addDays(weekStart, i), k && SH[k]])
        .filter(([, s]) => s)
        .map(([iso, s]) => [iso, { kind: s.kind, label: s.label && L(s.label), detail: s.detail && L(s.detail) }]),
    ),
  }))
  const staffFooter = L(pair('6 من الطاقم · 228 ساعة هالأسبوع · إجازة وحدة · تعارض واحد', '6 staff · 228 hours this week · 1 leave · 1 conflict'))

  const permGroups = PERM_GROUPS.map(([label, rows], gi) => ({
    key: `g${gi}`,
    label: L(label),
    rows: rows.map(([rl, s], ri) => ({ key: `g${gi}r${ri}`, label: L(rl), values: P(s) })),
  }))

  const chartData = CHART_DAYS.map(([key, label, split]) => ({
    key,
    label: L(label),
    today: key === 'today',
    closed: !split,
    ...(split ? { nabdi: split[0], online: split[1], walkin: split[2] } : {}),
  }))

  const sendToast = () => notify.success(L(SENT_TOAST))

  return (
    <>
      {/* ---------------- C1 Countdown chip ---------------- */}
      <Section id="countdown-chip" title="Countdown chip" figma="17:6255 · 17:6307 · 56:5504" code="portal/countdown-chip.jsx">
        <Demo label={L(pair('الطلبات الجديدة (mm:ss · أحمر تحت 5 دقايق)', 'New requests (mm:ss · red under 5 min)'))}>
          <CountdownChip deadline={at(185)} now={NOW} />
          <CountdownChip deadline={at(495)} now={NOW} />
          <CountdownChip deadline={at(760)} now={NOW} />
          <CountdownChip deadline={at(860)} now={NOW} />
        </Demo>
        <Demo label={L(pair('الرئيسية (دقايق · أحمر تحت 15 دقيقة)', 'Dashboard (minutes · red under 15 min)'))}>
          <CountdownChip format="minutes" deadline={at(12 * 60)} now={NOW} urgentBelowSec={15 * 60} />
          <CountdownChip format="minutes" deadline={at(38 * 60)} now={NOW} urgentBelowSec={15 * 60} />
          <CountdownChip format="minutes" deadline={at(65 * 60)} now={NOW} urgentBelowSec={15 * 60} />
        </Demo>
        <Demo label={L(pair('عادي (warnBelowSec=600) · ينتهي بعد · يخلص بعد ثواني · خلصت', 'Normal (warnBelowSec=600) · Expires in · Ends in seconds · Expired'))}>
          <CountdownChip deadline={at(860)} now={NOW} warnBelowSec={600} />
          <CountdownChip variant="expires" deadline={at(582)} now={NOW} urgentBelowSec={60} />
          <CountdownChip deadline={at(6)} now={NOW} />
          <CountdownChip deadline={at(-1)} now={NOW} ticking={false} />
        </Demo>
      </Section>

      {/* ---------------- C8 Channel bar chart ---------------- */}
      <Section id="channel-bar-chart" title="Channel bar chart" figma="56:5612 · EN 61:6721" code="portal/channel-bar-chart.jsx">
        <div className="grid max-w-[1120px] gap-6 lg:grid-cols-2">
          <ChannelBarChart
            title={L(pair('الحجوزات آخر 7 أيام', 'Bookings, last 7 days'))}
            data={chartData}
            total={L(pair('229 حجز', '229 bookings'))}
            shares={{ nabdi: 58, online: 27, walkin: 15 }}
            note={L(pair('الجمعة مقفل في فرع العزيزية. اليوم لين الحين 48 حجز.', 'Friday is closed at Al Aziziyah. Today so far: 48 bookings.'))}
            footer={
              <Button variant="outline" size="sm">
                <Icon name="document-text" />
                {L(pair('تقرير القنوات', 'Channels report'))}
              </Button>
            }
          />
          <Card className="h-full gap-4 md:p-6">
            <CardTitle>{L(pair('بانتظار ردك', 'Awaiting your reply'))}</CardTitle>
            <p className="type-body-sm text-muted-foreground">
              {L(pair('بطاقة جنبها بنفس الطول (صفوف متساوية).', 'Neighbouring card, same height (equal rows).'))}
            </p>
          </Card>
        </div>
      </Section>

      {/* ---------------- C2 Booking calendar ---------------- */}
      <Section id="booking-calendar" title="Booking calendar" figma="21:6651 · 21:7769 · 22:7741 · 21:7282" code="portal/booking-calendar/">
        <Frame label={L(pair('1440 · التقويم (غيّر العرض من الأزرار)', '1440 · Calendar (switch the view)'))} width={W1440}>
          <div className="flex flex-col gap-4">
            <CalendarToolbar
              title={titles[view].title}
              compactTitle={titles[view].compact}
              view={view}
              onViewChange={setView}
              groupBy={groupBy}
              onPrev={noop}
              onNext={noop}
              onToday={noop}
            />
            {view === 'day' && <DayGrid doctors={doctors} bookings={dayBookings} now="10:40" onSelect={openBooking} label={titles.day.title} />}
            {view === 'week' && (
              <WeekGrid weekStart={weekStart} today={DEMO_TODAY} bookings={weekBookings} now="10:40" onSelect={openBooking} label={titles.week.title} />
            )}
            {view === 'month' && <MonthGrid year={1448} month={7} today={DEMO_TODAY} days={rajab} onSelectDay={() => setView('day')} />}
            {view !== 'month' && <CalendarLegend />}
          </div>
        </Frame>
        <Frame label={L(pair('768 · يوم: 3 أطباء + سحب، بدون «حسب»', '768 · Day: 3 doctors + swipe, no group-by'))} width={W768}>
          <div className="flex flex-col gap-4">
            <CalendarToolbar title={titles.day.title} compactTitle={titles.day.compact} view="day" groupBy={groupBy} onPrev={noop} onNext={noop} onToday={noop} />
            <DayGrid doctors={doctors} bookings={dayBookings} now="10:40" onSelect={openBooking} label={titles.day.compact} />
            <CalendarLegend />
          </div>
        </Frame>
        <Frame label={L(pair('1440 · أسبوع وشهر', '1440 · Week and month'))} width={W1440}>
          <div className="flex flex-col gap-8">
            <WeekGrid weekStart={weekStart} today={DEMO_TODAY} bookings={weekBookings} now="10:40" onSelect={openBooking} label={titles.week.title} />
            <MonthGrid year={1448} month={7} today={DEMO_TODAY} days={rajab} onSelectDay={noop} />
          </div>
        </Frame>
      </Section>

      {/* ---------------- C3a Staff week grid ---------------- */}
      <Section id="staff-week-grid" title="Staff week grid + Shift chip" figma="B 2007:1075 · 2007:1868 · EN 2016:8579" code="portal/staff-week-grid.jsx · shift-chip.jsx">
        <Demo label={L(pair('أنواع الدوام (آخر وحدة: 768 سطر واحد)', 'Shift kinds (last one: 768, one line)'))} className="items-stretch">
          {['m', 'e', 'leave', 'conflict', 'off'].map((k) => (
            <div key={k} className="w-32">
              <ShiftChip kind={SH[k].kind} label={SH[k].label && L(SH[k].label)} detail={SH[k].detail && L(SH[k].detail)} onClick={noop} />
            </div>
          ))}
          <div className="w-32">
            <ShiftChip kind="morning" compact detail={L(SH.m.detail)} />
          </div>
        </Demo>
        <Frame label="1440" width={W1440}>
          <div className="flex flex-col gap-4">
            <ShiftLegend />
            <Alert variant="warning">
              <AlertDescription>
                {L(pair('فيه تعارض: د. خالد المطيري عنده دوام بفرع الملز يوم الثلاثاء 6 رجب بنفس الوقت.', 'Conflict: Dr. Khalid Al-Mutairi has a shift at Malaz branch on Tue 6 Rajab at the same time.'))}
              </AlertDescription>
            </Alert>
            <StaffWeekGrid weekStart={weekStart} today={DEMO_TODAY} staff={staff} footer={staffFooter} onShiftClick={noop} onEmptyClick={noop} />
          </div>
        </Frame>
        <Frame label={L(pair('768 · سطر واحد بالشريحة، بدون صورة وتاريخ ميلادي', '768 · one line per chip, no avatar or Gregorian'))} width={W768}>
          <StaffWeekGrid weekStart={weekStart} today={DEMO_TODAY} staff={staff} footer={staffFooter} onShiftClick={noop} />
        </Frame>
      </Section>

      {/* ---------------- C3b Permissions matrix ---------------- */}
      <Section id="permissions-matrix" title="Permissions matrix" figma="C 2023:3663 · 2023:4425" code="portal/permissions-matrix.jsx">
        <Frame label={L(pair('1440 · اضغط أي خانة (عمود المدير مقفل)', '1440 · tap any cell (Admin column is locked)'))} width={848 + 48}>
          <div className="flex flex-col gap-4">
            <PermissionKey />
            <PermissionsMatrix groups={permGroups} value={perms} onChange={setPerms} />
            <Alert variant="info">
              <AlertDescription>
                {L(pair('الصلاحيات تنطبق على الفروع اللي المستخدم مضاف لها بس. مدير الفرع = مدير بصلاحيات فرعه.', 'Permissions apply only to the branches the user is added to. Branch manager = admin for their branch.'))}
              </AlertDescription>
            </Alert>
          </div>
        </Frame>
        <Frame label="768" width={W768}>
          <PermissionsMatrix groups={permGroups.slice(0, 2)} value={perms} onChange={setPerms} />
        </Frame>
      </Section>

      {/* ---------------- C4 Visit timeline + map ---------------- */}
      <Section id="visit-timeline" title="Visit timeline + Map placeholder" figma="B 2027:2910 · 2025:54 · A 27:9003" code="portal/visit-timeline.jsx · map-placeholder.jsx">
        <div className="grid max-w-[1120px] gap-6 lg:grid-cols-[1fr_380px]">
          <div className="flex flex-col gap-6">
            <Card className="gap-4 md:p-6">
              <CardHeader>
                <CardTitle>{L(pair('وين وصل', 'Live location'))}</CardTitle>
                <CardAction>
                  <Badge variant="primary">{L(pair('في الطريق', 'On the way'))}</Badge>
                </CardAction>
              </CardHeader>
              <MapPlaceholder
                pins={[
                  { key: 'p', kind: 'practitioner', x: 28, y: 35, label: L(pair('نواف الزهراني', 'Nawaf Al-Zahrani')) },
                  { key: 'h', kind: 'home', x: 68, y: 70, label: true },
                ]}
                stats={[
                  { icon: 'timer-1', text: L(pair('طلع 9:48 ص', 'Left 9:48 AM')) },
                  { icon: 'routing-2', text: L(pair('4.6 كم', '4.6 km')) },
                  { icon: 'clock', text: L(pair('يوصل بعد 12 دقيقة', 'Arrives in 12 min')) },
                ]}
              />
            </Card>
            <Card className="gap-6 md:p-6">
              <CardTitle>{L(pair('مراحل الزيارة', 'Visit timeline'))}</CardTitle>
              <VisitTimeline
                label={L(pair('مراحل الزيارة', 'Visit timeline'))}
                steps={VISIT_STEPS.map(([state, t, s], i) => ({ key: i, state, title: L(t), sub: L(s) }))}
              />
            </Card>
          </div>
          <div className="flex flex-col gap-6">
            <Card className="gap-4 md:p-6">
              <CardHeader>
                <CardTitle>{L(pair('على الخريطة', 'On the map'))}</CardTitle>
                <CardAction>
                  <Badge variant="success">{L(pair('مباشر', 'Live'))}</Badge>
                </CardAction>
              </CardHeader>
              <MapPlaceholder
                height={240}
                pins={[
                  { key: 1, kind: 'practitioner', x: 29, y: 30 },
                  { key: 2, kind: 'idle', x: 73, y: 25 },
                  { key: 3, kind: 'branch', x: 48, y: 50, label: true },
                  { key: 4, kind: 'awaiting', x: 79, y: 72 },
                  { key: 5, kind: 'awaiting', x: 58, y: 85 },
                  { key: 6, kind: 'late', x: 19, y: 78 },
                ]}
                legend={['awaiting', 'late', 'practitioner']}
              />
            </Card>
            <Card className="gap-6 md:p-6">
              <CardTitle>{L(pair('سجل الحجز', 'Booking activity'))}</CardTitle>
              <VisitTimeline
                connector
                label={L(pair('سجل الحجز', 'Booking activity'))}
                steps={ACTIVITY.map(([state, t, s], i) => ({ key: i, state, title: L(t), sub: L(s) }))}
              />
            </Card>
          </div>
        </div>
      </Section>

      {/* ---------------- C5 Rating breakdown + load bar ---------------- */}
      <Section id="rating-breakdown" title="Rating breakdown + Load bar" figma="C 2012:54 · B 2025:54 · 57:5753" code="portal/rating-breakdown.jsx · load-bar.jsx">
        <div className="grid max-w-[1120px] gap-6 md:grid-cols-2 lg:grid-cols-3">
          <Card className="h-full gap-4 md:p-6">
            <CardTitle>{L(pair('التقييم العام', 'Overall rating'))}</CardTitle>
            <RatingBreakdown average={4.6} total={1284} counts={{ 5: 892, 4: 241, 3: 78, 2: 41, 1: 32 }} />
          </Card>
          <Card className="h-full gap-4 md:p-6">
            <CardTitle>{L(pair('وش يقولون عنكم', 'What patients rate'))}</CardTitle>
            <AspectBars
              items={[
                { key: 'staff', label: L(pair('التعامل', 'Staff manner')), value: 4.8 },
                { key: 'clean', label: L(pair('النظافة', 'Cleanliness')), value: 4.7 },
                { key: 'time', label: L(pair('الالتزام بالموعد', 'Punctuality')), value: 4.2 },
                { key: 'price', label: L(pair('وضوح الأسعار', 'Price clarity')), value: 4.5 },
              ]}
            />
          </Card>
          <Card className="h-full gap-4 md:col-span-2 md:p-6 lg:col-span-1">
            <CardTitle>{L(pair('الممارسون اليوم', 'Practitioners today'))}</CardTitle>
            <ul className="flex flex-col gap-4">
              {PRACTITIONERS.map(([name, role, ini, done, cap, tone, status]) => (
                <li key={name.en} className="flex items-center gap-3">
                  <Avatar initials={L(ini)} />
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate type-label-sm text-foreground">{L(name)}</span>
                    <span className="type-caption text-muted-foreground">{L(role)}</span>
                  </div>
                  <LoadBar done={done} capacity={cap} />
                  <Badge variant={tone}>{L(status)}</Badge>
                </li>
              ))}
            </ul>
          </Card>
        </div>
        <Demo label={L(pair('شريط الرئيسية 140 (3 من 4 = برتقالي)', 'Dashboard bar 140 (3 of 4 = amber)'))}>
          <LoadBar done={2} capacity={5} className="w-[140px]" />
          <LoadBar done={3} capacity={4} className="w-[140px]" />
          <LoadBar done={1} capacity={4} className="w-[140px]" />
        </Demo>
      </Section>

      {/* ---------------- C6 Payment code card ---------------- */}
      <Section id="payment-code-card" title="Payment code card" figma="A 37:20988 · EN 41:23057" code="portal/payment-code-card.jsx">
        <div className="grid max-w-[1120px] gap-6 lg:grid-cols-2">
          <PaymentCodeCard
            key={paySeed}
            code="NB-P-5531"
            url="https://nabdi.sa/pay/NB-P-5531"
            amount={sar(2590)}
            expiresAt={at(582)}
            now={NOW}
            onNewCode={() => setPaySeed((s) => s + 1)}
            onPrint={() => notify.info(L(pair('اطبع الرمز', 'Print code')))}
          />
          <PaymentCodeCard code="NB-P-5531" url="https://nabdi.sa/pay/NB-P-5531" amount={sar(2590)} expired onNewCode={noop} onPrint={noop} />
        </div>
      </Section>

      {/* ---------------- C7 Send to patient ---------------- */}
      <Section id="send-to-patient" title="Send to patient" figma="A 27:9003 · C 2008:3537 · B 2027:2910" code="portal/send-to-patient.jsx">
        <div className="grid max-w-[1120px] gap-6 md:grid-cols-2 lg:grid-cols-3">
          <SendToPatient
            title={L(pair('أرسل للمريض', 'Send to patient'))}
            description={L(pair('نعرض الطرق اللي عندنا بياناتها في ملفه', 'Only channels with contact details in their file'))}
            layout="split"
            printAs="button"
            sendLabel={L(pair('أرسل التفاصيل', 'Send details'))}
            printLabel={L(pair('اطبعها', 'Print'))}
            onPrint={() => notify.info(L(pair('اطبعها', 'Print')))}
            onSend={sendToast}
            channels={[
              { key: 'sms', detail: MASKED, checked: true },
              { key: 'whatsapp', detail: MASKED, checked: true },
              { key: 'email', disabledReason: L(pair('ما عندنا بريده في الملف', 'No email in their file')) },
              { key: 'app', detail: L(pair('يوصله إشعار في التطبيق', 'Gets an in-app notification')), checked: true },
            ]}
          />
          <SendToPatient
            title={L(pair('أرسل الفاتورة للمريض', 'Send the invoice to the patient'))}
            description={L(pair('القنوات من بيانات المريض في ملفه', "Channels from the patient's profile"))}
            sendLabel={L(pair('أرسل الحين', 'Send now'))}
            onSend={sendToast}
            channels={[
              { key: 'sms', detail: L(pair('على جواله المسجّل', 'To his registered mobile')), checked: true },
              { key: 'whatsapp', detail: L(pair('على نفس الرقم', 'Same number')), checked: true },
              { key: 'app', detail: L(pair('انرسلت 3 رجب · 4:12 م', 'Sent 3 Rajab · 4:12 PM')) },
              { key: 'email', disabledReason: L(pair('ما عندنا بريده', 'No email on file')) },
              { key: 'print', detail: L(pair('اطبعها وسلّمها له بالعيادة', 'Print and hand it over at the clinic')) },
            ]}
          />
          <SendToPatient
            title={L(pair('أرسل رابط التتبع للمريضة', 'Send tracking link to patient'))}
            description={L(pair('القنوات من بيانات المريضة في ملفها', "Channels from the patient's profile"))}
            sendLabel={L(pair('أرسل الرابط', 'Send link'))}
            layout="start"
            onSend={sendToast}
            channels={[
              { key: 'sms', detail: L(pair('على جوالها المسجّل', 'To her registered mobile')), checked: true },
              { key: 'whatsapp', detail: L(pair('على نفس الرقم', 'Same number')), checked: true },
              { key: 'app', detail: L(pair('إشعار بالتطبيق', 'App notification')), checked: true },
              { key: 'email', disabledReason: L(pair('ما عندنا بريدها', 'No email on file')) },
            ]}
          />
        </div>
        <p className="type-caption text-muted-foreground">
          {locale === 'ar'
            ? 'الإرسال تجريبي: onSend(القنوات) يطلع تنبيه. القناة اللي ما لها بيانات تنقفل ويبين السبب، ما تنخفي.'
            : 'Sending is mocked: onSend(channels) shows a toast. A channel without contact details is disabled with its reason, never hidden.'}
        </p>
      </Section>
    </>
  )
}
