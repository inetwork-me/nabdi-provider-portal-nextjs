'use client'
// Showcase d-booking (Wave 0): booking sets from the DS file (A1–A9 of docs/WAVE0_DS_MAP.md). Owned by builder B.
// The first demo of each set uses the Figma sample copy (to compare with the set); the rest use the portal demo data
// (Taiba Hospital, Dr. Khalid / Dr. Rim, today = DEMO_TODAY, Sunday 4 Rajab 1448 = 13 Dec 2026).
import { useState } from 'react'
import { useLocale } from 'next-intl'
import { Section, Demo, useL } from './kit'
import { DEMO_TODAY, addDays, parseISO } from '@/lib/dates'
import { sar } from '@/lib/money'
import { OtpField } from '@/components/nabdi/otp-field'
import { DoctorCard } from '@/components/nabdi/doctor-card'
import { ClinicCard } from '@/components/nabdi/clinic-card'
import { AppointmentCard } from '@/components/nabdi/appointment-card'
import { TimeSlot, formatSlotTime } from '@/components/nabdi/time-slot'
import { DayChip } from '@/components/nabdi/day-chip'
import { TimeSlotPicker } from '@/components/nabdi/time-slot-picker'
import { Stepper } from '@/components/nabdi/stepper'
import { QrCheckinCard } from '@/components/nabdi/qr-checkin-card'
import { notify } from '@/components/nabdi/notify'

const FIGMA_DAY = '2026-12-09' // Wed 29 Jumada II 1448 = 9 Dec 2026 (the date drawn in the DS sets)
const FIGMA_STRIP = '2026-12-08' // the drawn strip starts Tue 28 Jumada II
const isFriday = (iso) => parseISO(iso).getUTCDay() === 5

const SLOTS = {
  morning: [
    { time: '09:00' },
    { time: '09:30' },
    { time: '10:00', booked: true },
    { time: '10:30' },
    { time: '11:00' },
    { time: '11:30' },
  ],
  evening: [
    { time: '16:00' },
    { time: '16:30' },
    { time: '17:00' },
    { time: '17:30', booked: true },
    { time: '18:00' },
    { time: '18:30' },
  ],
}
// Portal demo: Dr. Rim works 15-min slots in the evening today; the drawn slots on other days.
const rimSlots = (iso) =>
  iso === DEMO_TODAY
    ? { morning: [], evening: ['16:00', '16:15', '16:30', '16:45', '17:00', '17:15', '17:30', '17:45'].map((time, i) => ({ time, booked: i % 3 === 1 })) }
    : SLOTS

const C = {
  sara: { ar: 'د. سارة القحطاني', en: 'Dr. Sara Al-Qahtani' },
  saraSpec: { ar: 'استشارية تقويم الأسنان', en: 'Consultant orthodontist' },
  langs: { ar: 'عربي، إنجليزي', en: 'Arabic, English' },
  today430: { ar: 'اليوم 4:30 م', en: 'Today 4:30 PM' },
  khalid: { ar: 'د. خالد', en: 'Dr. Khalid' },
  khalidSpec: { ar: 'استشاري جراحة العظام', en: 'Consultant orthopaedic surgeon' },
  rim: { ar: 'د. ريم', en: 'Dr. Rim' },
  rimSpec: { ar: 'استشارية الجلدية', en: 'Consultant dermatologist' },
  today500: { ar: 'اليوم 5:00 م', en: 'Today 5:00 PM' },
  tomorrow930: { ar: 'بكرة 9:30 ص', en: 'Tomorrow 9:30 AM' },
  alNoor: { ar: 'مجمع النور الطبي', en: 'Al Noor Medical Center' },
  olaya: { ar: 'العليا، الرياض · 2.4 كم', en: 'Olaya, Riyadh · 2.4 km' },
  taiba: { ar: 'مستشفى طيبة', en: 'Taiba Hospital' },
  aziziyah: { ar: 'العزيزية، مكة · 3.1 كم', en: 'Al Aziziyah, Makkah · 3.1 km' },
  clinicLine: { ar: 'عيادة الأسنان · مجمع النور، فرع العليا', en: 'Dental clinic · Al Noor, Olaya branch' },
  taibaLine: { ar: 'عيادة العظام · مستشفى طيبة، فرع العزيزية', en: 'Orthopaedics clinic · Taiba Hospital, Al Aziziyah branch' },
  qrSummary: { ar: 'د. سارة القحطاني · الأربعاء 4:30 م', en: 'Dr. Sara Al-Qahtani · Wed 4:30 PM' },
  qrSummaryKhalid: { ar: 'د. خالد · الأحد 10:30 ص', en: 'Dr. Khalid · Sun 10:30 AM' },
  otp: { ar: 'رمز المريض', en: 'Patient code' },
}
const SPECIALTIES = [
  { ar: 'الأسنان', en: 'Dental' },
  { ar: 'الجلدية', en: 'Dermatology' },
  { ar: 'الأطفال', en: 'Pediatrics' },
  { ar: 'العظام', en: 'Orthopaedics' },
  { ar: 'العيون', en: 'Ophthalmology' },
  { ar: 'الباطنية', en: 'Internal medicine' },
  { ar: 'النساء والولادة', en: 'Obstetrics & gynaecology' },
  { ar: 'الأنف والأذن', en: 'ENT' },
]

function OtpSection() {
  const L = useL()
  const [v, setV] = useState('')
  return (
    <Section id="input-otp" title="Input OTP" figma="10:219" code="ui/input-otp.jsx · nabdi/otp-field.jsx">
      <Demo label="State · Empty 10:175 · Typing 10:182 · Filled 10:193 · Invalid 10:206 (always LTR)" className="gap-8">
        <OtpField aria-label={L(C.otp)} value="" />
        <OtpField aria-label={L(C.otp)} value="482" demoActive={3} />
        <OtpField aria-label={L(C.otp)} value="482916" />
        <OtpField aria-label={L(C.otp)} value="482916" invalid />
      </Demo>
      <Demo label="interactive (type or paste; any code except 482916 is invalid) · disabled" className="gap-8">
        <OtpField aria-label={L(C.otp)} value={v} onChange={setV} invalid={v.length === 6 && v !== '482916'} />
        <OtpField aria-label={L(C.otp)} value="4829" disabled />
      </Demo>
    </Section>
  )
}

function DoctorCardSection() {
  const L = useL()
  return (
    <Section id="doctor-card" title="Doctor Card" figma="38:263" code="nabdi/doctor-card.jsx">
      <Demo label="Layout=Grid (38:124 / 38:179) · Figma copy · portal doctors · equal height, actions pinned" className="grid grid-cols-1 items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <DoctorCard name={L(C.sara)} specialty={L(C.saraSpec)} rating={4.9} reviews={312} years={12} languages={L(C.langs)} nextSlot={L(C.today430)} fee={sar(250)} />
        <DoctorCard name={L(C.khalid)} specialty={L(C.khalidSpec)} rating={4.8} reviews={540} years={18} languages={L(C.langs)} nextSlot={L(C.today500)} fee={sar(150)} />
        <DoctorCard name={L(C.rim)} specialty={L(C.rimSpec)} rating={4.7} reviews={286} years={9} languages={L(C.langs)} nextSlot={L(C.tomorrow930)} fee={sar(250)} />
      </Demo>
      <Demo label="Layout=List (38:232 / 38:248) · whole row is one link · hover / focus-visible on the card" className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <DoctorCard layout="list" name={L(C.sara)} specialty={L(C.saraSpec)} rating={4.9} reviews={312} />
        <DoctorCard layout="list" name={L(C.khalid)} specialty={L(C.khalidSpec)} rating={4.8} reviews={540} />
      </Demo>
    </Section>
  )
}

function ClinicCardSection() {
  const L = useL()
  const all = SPECIALTIES.map(L)
  return (
    <Section id="clinic-card" title="Clinic Card" figma="38:403" code="nabdi/clinic-card.jsx">
      <Demo label="Dir=LTR 38:264 / RTL 38:334 · Figma copy · portal branch · closed (no badge)" className="grid grid-cols-1 items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <ClinicCard name={L(C.alNoor)} location={L(C.olaya)} rating={4.9} reviews={312} specialties={all} />
        <ClinicCard name={L(C.taiba)} location={L(C.aziziyah)} rating={4.6} reviews={1284} specialties={[all[3], all[1], all[0], all[4]]} />
        <ClinicCard name={L(C.taiba)} open={false} location={L(C.aziziyah)} rating={4.6} reviews={1284} specialties={[all[3]]} />
      </Demo>
    </Section>
  )
}

function AppointmentCardSection() {
  const L = useL()
  const locale = useLocale()
  const time = formatSlotTime('16:30', locale)
  const t1030 = formatSlotTime('10:30', locale)
  return (
    <Section id="appointment-card" title="Appointment Card" figma="38:734" code="nabdi/appointment-card.jsx">
      <Demo label="Status · Upcoming 38:404/448 · Checked in 38:492/535 · Completed 38:578/621 · Cancelled 38:664/699 · equal height" className="grid grid-cols-1 items-stretch gap-4 md:grid-cols-2">
        {['upcoming', 'checkedIn', 'completed', 'cancelled'].map((s) => (
          <AppointmentCard key={s} status={s} iso={FIGMA_DAY} time={time} doctor={L(C.sara)} clinic={L(C.clinicLine)} />
        ))}
      </Demo>
      <Demo label="portal demo · Dr. Khalid · today 4 Rajab 1448" className="grid grid-cols-1 items-stretch gap-4 md:grid-cols-2">
        <AppointmentCard status="upcoming" iso={DEMO_TODAY} time={t1030} doctor={L(C.khalid)} clinic={L(C.taibaLine)} />
        <AppointmentCard status="checkedIn" iso={DEMO_TODAY} time={t1030} doctor={L(C.khalid)} clinic={L(C.taibaLine)} queue={{ position: 2, minutes: 10 }} />
      </Demo>
    </Section>
  )
}

function TimeSlotSection() {
  const L = useL()
  const locale = useLocale()
  const [sel, setSel] = useState('16:30')
  const label = formatSlotTime('16:30', locale)
  return (
    <Section id="time-slot" title="Time Slot" figma="39:282" code="nabdi/time-slot.jsx">
      <Demo label="State · Available · Hover 52:447 · Focus 52:449 · Selected · Booked (line-through, aria-disabled)">
        <div role="radiogroup" aria-label={L({ ar: 'حالات الوقت', en: 'Time Slot states' })} className="flex flex-wrap gap-3">
          <TimeSlot label={label} tabIndex={0} />
          <TimeSlot label={label} data-demo="hover" tabIndex={-1} />
          <TimeSlot label={label} data-demo="focus" tabIndex={-1} />
          <TimeSlot label={label} selected tabIndex={-1} />
          <TimeSlot label={label} booked tabIndex={-1} />
        </div>
      </Demo>
      <Demo label="interactive">
        <div role="radiogroup" aria-label={L({ ar: 'المساء', en: 'Evening' })} className="flex flex-wrap gap-2">
          {SLOTS.evening.map((s) => (
            <TimeSlot
              key={s.time}
              label={formatSlotTime(s.time, locale)}
              booked={s.booked}
              selected={sel === s.time}
              onSelect={() => setSel(s.time)}
              tabIndex={sel === s.time ? 0 : -1}
            />
          ))}
        </div>
      </Demo>
    </Section>
  )
}

function DayChipSection() {
  const L = useL()
  const wd = L({ ar: 'أربعاء', en: 'Wed' })
  return (
    <Section id="day-chip" title="Day Chip" figma="39:307" code="nabdi/day-chip.jsx">
      <Demo label="State · Default · Hover 52:455 · Focus 52:459 · Selected · Disabled (closed / fully booked)">
        <div role="radiogroup" aria-label={L({ ar: 'حالات اليوم', en: 'Day Chip states' })} className="flex flex-wrap gap-3">
          <DayChip weekday={wd} day={29} altDay={9} tabIndex={0} />
          <DayChip weekday={wd} day={29} altDay={9} data-demo="hover" tabIndex={-1} />
          <DayChip weekday={wd} day={29} altDay={9} data-demo="focus" tabIndex={-1} />
          <DayChip weekday={wd} day={29} altDay={9} selected tabIndex={-1} />
          <DayChip weekday={wd} day={29} altDay={9} disabled tabIndex={-1} />
        </div>
      </Demo>
    </Section>
  )
}

function TimeSlotPickerSection() {
  const L = useL()
  const [d1, setD1] = useState(FIGMA_DAY)
  const [t1, setT1] = useState('16:30')
  const [d2, setD2] = useState(DEMO_TODAY)
  const [t2, setT2] = useState()
  const go = ({ date, time }) => notify.info(L({ ar: 'كمّلنا للخطوة الجاية', en: 'On to the next step' }), { description: `${date} · ${time}` })
  return (
    <Section id="time-slot-picker" title="Time-slot Picker" figma="39:508" code="nabdi/time-slot-picker.jsx">
      <Demo label="Dir=LTR 39:308 / RTL 39:410 · as drawn (strip from Tue 28 Jumada II, Fri closed) · portal: Dr. Rim from today, More dates link" className="items-start gap-8">
        <TimeSlotPicker
          start={FIGMA_STRIP}
          date={d1}
          onDateChange={(d) => {
            setD1(d)
            setT1(undefined)
          }}
          time={t1}
          onTimeChange={setT1}
          getSlots={() => SLOTS}
          isDayDisabled={isFriday}
          onContinue={go}
        />
        <TimeSlotPicker
          start={DEMO_TODAY}
          minDate={DEMO_TODAY}
          date={d2}
          onDateChange={(d) => {
            setD2(d)
            setT2(undefined)
          }}
          time={t2}
          onTimeChange={setT2}
          getSlots={rimSlots}
          isDayDisabled={(iso) => isFriday(iso) || iso === addDays(DEMO_TODAY, 6)}
          onContinue={go}
          onMoreDates={() => notify.info(L({ ar: 'يفتح منتقي التاريخ', en: 'Opens the Date Picker' }))}
        />
      </Demo>
    </Section>
  )
}

function BookingStepperSection() {
  const L = useL()
  const ds = [
    { label: L({ ar: 'الخدمة', en: 'Service' }) },
    { label: L({ ar: 'الطبيب', en: 'Doctor' }) },
    { label: L({ ar: 'الموعد', en: 'Date & time' }) },
    { label: L({ ar: 'بياناتك', en: 'Details' }) },
    { label: L({ ar: 'الدفع', en: 'Payment' }) },
  ]
  const portal = [
    { label: L({ ar: 'المريض', en: 'Patient' }) },
    { label: L({ ar: 'الخدمة', en: 'Service' }) },
    { label: L({ ar: 'الطبيب', en: 'Doctor' }) },
    { label: L({ ar: 'الموعد', en: 'Date & time' }) },
    { label: L({ ar: 'التأكيد', en: 'Confirm' }) },
  ]
  const [cur, setCur] = useState(3)
  const label = L({ ar: 'خطوات الحجز', en: 'Booking steps' })
  return (
    <Section id="booking-stepper" title="Booking Stepper" figma="39:585" code='nabdi/stepper.jsx · align="edges"'>
      <Demo label="Variant=Horizontal (39:509 / 39:540) · DS steps" className="block max-w-[720px]">
        <Stepper variant="horizontal" align="edges" steps={ds} current={2} label={label} />
      </Demo>
      <Demo label="Variant=Compact (39:571 / 39:578)" className="block max-w-[358px]">
        <Stepper variant="compact" steps={ds} current={2} label={label} />
      </Demo>
      <Demo label="portal New booking · responsive (Horizontal from md, Compact below) · done steps go back" className="block max-w-[720px]">
        <Stepper align="edges" steps={portal} current={cur} onStepClick={setCur} label={label} />
      </Demo>
    </Section>
  )
}

function QrSection() {
  const L = useL()
  const send = (ch) => notify.success(L({ ar: 'أرسلنا الرمز', en: 'Code sent' }), { description: ch })
  return (
    <Section id="qr-checkin-card" title="QR Check-in Card" figma="40:863" code="nabdi/qr-checkin-card.jsx · qrcode.react">
      <Demo label="Dir=LTR 40:566 / RTL 40:613 · Figma copy · portal demo with copy button (W4 brief; not drawn)" className="items-start gap-6">
        <QrCheckinCard code="NB-48213" summary={L(C.qrSummary)} onSend={send} />
        <QrCheckinCard code="NB-48213" summary={L(C.qrSummaryKhalid)} onSend={send} copyable />
      </Demo>
    </Section>
  )
}

export function ShowcaseD() {
  return (
    <>
      <OtpSection />
      <DoctorCardSection />
      <ClinicCardSection />
      <AppointmentCardSection />
      <TimeSlotSection />
      <DayChipSection />
      <TimeSlotPickerSection />
      <BookingStepperSection />
      <QrSection />
    </>
  )
}
